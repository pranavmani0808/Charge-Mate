"""Builds public/roads/ (India's main road network and town list) for the trip planner.

Source: Overture Maps, which takes these roads and towns from OpenStreetMap.
Licence: ODbL 1.0, (c) OpenStreetMap contributors, Overture Maps Foundation. Keep that credit in the app.

Run:  pip install pyarrow numpy scipy shapely
      python3 scripts/build-road-network.py [release] [work folder]
Needs about 1 GB of downloads, 8 GB of memory and 3 minutes. Steps:
  1. download motorway, trunk and primary roads inside India, and Indian cities and towns
  2. split them at junctions, keep one-way rules, keep the largest connected network
  3. merge pieces between junctions, and junctions within about 150 m of each other
  4. write a compact binary file that src/lib/road-network.ts reads
"""
import collections
import concurrent.futures as cf
import gzip
import json
import os
import re
import struct
import sys
import time

import numpy as np
import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.fs as fs
import pyarrow.parquet as pq
import shapely
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

RELEASE = sys.argv[1] if len(sys.argv) > 1 else "2026-12-16.0"
WORK = sys.argv[2] if len(sys.argv) > 2 else "/tmp/road-network"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "roads")
ROOT = f"overturemaps-us-west-2/release/{RELEASE}/"
INDIA_BOX = (68, 6.5, 97.5, 36)  # west, south, east, north
ROADS = pa.array(["motorway", "trunk", "primary"])
# Average km/h for a car on a long drive, including towns and tolls
SPEED = {"motorway": 90, "trunk": 62, "primary": 46}
CELL = 0.0015  # degrees; junctions in one cell become one
s3 = fs.S3FileSystem(anonymous=True, region="us-west-2")
started = time.time()


def log(*args):
    print(f"{time.time() - started:6.1f}s", *args, flush=True)


def matching_groups(path, covers=False):
    """Row groups whose bounding box touches (or covers) India."""
    files = [f.path for f in s3.get_file_info(fs.FileSelector(ROOT + path)) if f.path.endswith(".parquet")]

    def scan(file):
        meta = pq.ParquetFile(file, filesystem=s3).metadata
        names = [meta.schema.column(i).path for i in range(meta.num_columns)]
        cols = [names.index("bbox." + c) for c in ("xmin", "ymin", "xmax", "ymax")]
        w, s, e, n = INDIA_BOX
        found = []
        for g in range(meta.num_row_groups):
            a = [meta.row_group(g).column(i).statistics for i in cols]
            if any(x is None for x in a):
                found.append(g)
            elif a[0].min <= e and a[2].max >= w and a[1].min <= n and a[3].max >= s:
                if not covers or (a[0].min <= w + 1 and a[2].max >= e - 1):
                    found.append(g)
        return [(file, g) for g in found]

    with cf.ThreadPoolExecutor(16) as ex:
        return [x for part in ex.map(scan, files) for x in part]


def fetch(path, columns, keep, covers=False):
    def read(job):
        table = pq.ParquetFile(job[0], filesystem=s3).read_row_group(job[1], columns=columns, use_threads=False)
        return table.filter(keep(table))

    with cf.ThreadPoolExecutor(16) as ex:
        return pa.concat_tables(ex.map(read, matching_groups(path, covers)))


def cached(name, make):
    file = os.path.join(WORK, f"{name}-{RELEASE}.parquet")
    if not os.path.exists(file):
        pq.write_table(make(), file)
    table = pq.read_table(file)
    log(name, table.num_rows)
    return table


def download():
    border = cached("border", lambda: fetch(
        "theme=divisions/type=division_area/", ["country", "subtype", "geometry"],
        lambda t: pc.and_(pc.equal(t["country"], "IN"), pc.equal(t["subtype"], "country")), covers=True))
    india = max((shapely.from_wkb(g) for g in border["geometry"].to_pylist()), key=lambda g: g.area)
    india = shapely.simplify(india, 0.01).buffer(0.03)
    shapely.prepare(india)
    towns = cached("towns", lambda: fetch(
        "theme=divisions/type=division/", ["country", "subtype", "class", "region", "population", "names", "geometry"],
        lambda t: pc.and_(pc.equal(t["country"], "IN"), pc.is_in(t["class"], pa.array(["city", "town"])))))

    def in_box(t):
        b = t["bbox"].combine_chunks()
        w, s, e, n = INDIA_BOX
        keep = pc.is_in(t["class"], ROADS)
        for col, test, value in (("xmin", pc.less_equal, e), ("xmax", pc.greater_equal, w),
                                 ("ymin", pc.less_equal, n), ("ymax", pc.greater_equal, s)):
            keep = pc.and_(keep, test(b.field(col), value))
        return keep

    roads = cached("roads", lambda: fetch(
        "theme=transportation/type=segment/",
        ["class", "connectors", "geometry", "routes", "access_restrictions", "bbox"], in_box))
    shapes = shapely.from_wkb(roads["geometry"].to_numpy())
    centre = shapely.centroid(shapely.envelope(shapes))
    inside = shapely.contains_xy(india, shapely.get_x(centre), shapely.get_y(centre))
    return roads.filter(pa.array(inside)), shapes[inside], towns


def allowed_ways(restrictions):
    """(forward, backward) for a car, ignoring rules limited to a time, vehicle or stretch."""
    forward = backward = True
    for r in restrictions or ():
        when = r["when"] or {}
        limited = any(when.get(k) for k in ("mode", "during", "using", "recognized", "vehicle"))
        if r["access_type"] != "denied" or limited or r["between"]:
            continue
        heading = when.get("heading")
        if heading != "forward":
            backward = False
        if heading != "backward":
            forward = False
    return forward, backward


def highway_number(routes):
    for r in routes or ():
        network = r["network"] or ""
        if r["ref"] and network.startswith("IN:NH") and not (r["name"] or "").lower().startswith("old"):
            return "NH " + r["ref"].replace("NH", "").strip()
    return ""


def split_at_junctions(roads, shapes):
    ids, coords, edges = {}, [], []  # edge: from, to, km, points, class, highway, one-way
    columns = [roads[c].to_pylist() for c in ("class", "connectors", "access_restrictions", "routes")]
    for shape, cls, connectors, rules, routes in zip(shapes, *columns):
        forward, backward = allowed_ways(rules)
        if len(connectors) < 2 or not (forward or backward):
            continue
        a = shapely.get_coordinates(shape)
        step = np.hypot(np.diff(a[:, 0]) * np.cos(np.radians(a[0, 1])), np.diff(a[:, 1])) * 111.195
        cum = np.concatenate([[0], np.cumsum(step)])
        ref = highway_number(routes)
        connectors.sort(key=lambda c: c["at"])
        for p, q in zip(connectors, connectors[1:]):
            lo, hi = p["at"] * cum[-1], q["at"] * cum[-1]
            if hi <= lo:
                continue
            ends = [np.array([np.interp(x, cum, a[:, 0]), np.interp(x, cum, a[:, 1])]) for x in (lo, hi)]
            for c, at in zip((p, q), ends):
                if c["connector_id"] not in ids:
                    ids[c["connector_id"]] = len(coords)
                    coords.append(at)
            points = np.vstack([ends[0], a[(cum > lo + 1e-6) & (cum < hi - 1e-6)], ends[1]])
            u, v = ids[p["connector_id"]], ids[q["connector_id"]]
            if not forward:
                u, v, points = v, u, points[::-1]
            edges.append((u, v, hi - lo, points, cls, ref, not (forward and backward)))
    log("edges", len(edges))

    u, v, one = (np.array([e[i] for e in edges]) for i in (0, 1, 6))
    rows, cols = np.concatenate([u, v[~one]]), np.concatenate([v, u[~one]])
    n = len(coords)
    _, part = connected_components(
        coo_matrix((np.ones(len(rows)), (rows, cols)), shape=(n, n)), directed=True, connection="strong")
    main = np.argmax(np.bincount(part))
    return np.array(coords), [e for e in edges if part[e[0]] == main and part[e[1]] == main]


class Graph:
    """out[a][b] = (hours, km, ((edge, reversed), ...), {highway: km}), fastest link only."""

    def __init__(self, size):
        self.out = [{} for _ in range(size)]
        self.into = [set() for _ in range(size)]

    def put(self, a, b, link):
        old = self.out[a].get(b)
        if old is None or link[0] < old[0]:
            self.out[a][b] = link
            self.into[b].add(a)

    def drop(self, a, b):
        if b in self.out[a]:
            del self.out[a][b]
            self.into[b].discard(a)

    def used(self):
        return [i for i in range(len(self.out)) if self.out[i] or self.into[i]]

    def contract(self):
        """Removes points that are not junctions, and dead ends under 4 km."""
        def join(x, y):
            refs = dict(x[3])
            for k, km in y[3].items():
                refs[k] = refs.get(k, 0) + km
            return (x[0] + y[0], x[1] + y[1], x[2] + y[2], refs)

        todo = list(range(len(self.out)))
        while todo:
            x = todo.pop()
            near = set(self.out[x]) | self.into[x]
            if len(near) == 1:
                y = next(iter(near))
                link = self.out[y].get(x) or self.out[x].get(y)
                if link[1] < 4 or not (y in self.out[x] and x in self.out[y]):
                    self.drop(x, y)
                    self.drop(y, x)
                    todo.append(y)
            elif len(near) == 2:
                a, b = near
                there = a in self.into[x] and b in self.out[x]
                back = b in self.into[x] and a in self.out[x]
                links = len(self.out[x]) + len(self.into[x])
                if not ((there and back and links == 4) or (there != back and links == 2)):
                    continue
                if there:
                    self.put(a, b, join(self.out[a][x], self.out[x][b]))
                if back:
                    self.put(b, a, join(self.out[b][x], self.out[x][a]))
                for y in (a, b):
                    self.drop(x, y)
                    self.drop(y, x)
                todo += [a, b]


def simplify_network(coords, edges):
    g = Graph(len(coords))
    for i, (u, v, km, _, cls, ref, one_way) in enumerate(edges):
        if u == v:
            continue
        hours, refs = km / SPEED[cls], {ref: km} if ref else {}
        g.put(u, v, (hours, km, ((i, 0),), refs))
        if not one_way:
            g.put(v, u, (hours, km, ((i, 1),), refs))
    g.contract()

    used = np.array(g.used())
    cell = np.round(coords[used] / CELL).astype(np.int64)
    unique, group = np.unique(cell[:, 0] * 1_000_000 + cell[:, 1], return_inverse=True)
    group = group.ravel()
    centres = np.zeros((len(unique), 2))
    np.add.at(centres, group, coords[used])
    centres /= np.bincount(group)[:, None]
    where = dict(zip(used.tolist(), group.tolist()))
    merged = Graph(len(unique))
    for a in used.tolist():
        for b, link in g.out[a].items():
            if where[a] != where[b]:
                merged.put(where[a], where[b], link)
    merged.contract()
    return centres, merged


def write_roads(centres, graph, edges):
    nodes = graph.used()
    index = {n: i for i, n in enumerate(nodes)}
    refs, rows, geom, total = {"": 0}, [], bytearray(), 0.0

    def varint(value):
        z = value * 2 if value >= 0 else -value * 2 - 1
        while z >= 128:
            geom.append(z & 127 | 128)
            z >>= 7
        geom.append(z)

    def length(p):
        a = np.radians(p)
        d = np.diff(a, axis=0)
        return 6371 * np.hypot(d[:, 0] * np.cos((a[:-1, 1] + a[1:, 1]) / 2), d[:, 1]).sum()

    for a in nodes:
        for b, (hours, km, parts, names) in graph.out[a].items():
            both = a in graph.out[b]
            if both and b < a:
                continue
            pieces = [edges[i][3][::-1] if rev else edges[i][3] for i, rev in parts]
            points = np.vstack([pieces[0], *[p[1:] for p in pieces[1:]]])
            points = np.vstack([centres[a], points[1:-1], centres[b]])
            true_km = length(points)
            seconds = hours * true_km / max(km, 0.01) * 3600
            line = shapely.get_coordinates(shapely.simplify(shapely.LineString(points), 0.0006))
            before, start = np.round(centres[a] * 1e4).astype(int), len(geom)
            for p in np.round(line * 1e4).astype(int)[1:-1]:
                varint(int(p[0] - before[0]))
                varint(int(p[1] - before[1]))
                before = p
            name = max(names, key=names.get) if names and max(names.values()) > true_km * 0.3 else ""
            rows.append((index[a], index[b], round(true_km * 100), round(seconds / 2), len(geom) - start,
                         refs.setdefault(name, len(refs)), 0 if both else 1))
            total += true_km
    rows = np.array(rows)
    assert rows[:, 2:6].max() < 65536, "a value no longer fits in 16 bits"

    header = json.dumps({"nodes": len(nodes), "edges": len(rows), "geomBytes": len(geom), "refs": list(refs)},
                        separators=(",", ":")).encode()
    header += b" " * (-len(header) % 4)
    data = struct.pack("<4sI", b"CMRD", len(header)) + header
    data += np.round(centres[nodes] * 1e4).astype("<i4").tobytes()
    data += rows[:, 0].astype("<u4").tobytes() + rows[:, 1].astype("<u4").tobytes()
    for c in (2, 3, 4, 5):  # km/100, seconds/2, geometry bytes, highway
        data += rows[:, c].astype("<u2").tobytes()
    data += rows[:, 6].astype("u1").tobytes() + bytes(geom)
    with open(os.path.join(OUT, "india-roads.bin"), "wb") as f:
        f.write(data)
    log(f"{len(nodes)} junctions, {len(rows)} roads, {total:.0f} km, {len(data)} bytes, {len(gzip.compress(data))} gzipped")


STATES = {
    "TN": "Tamil Nadu",
    "KA": "Karnataka",
    "KL": "Kerala",
    "AP": "Andhra Pradesh",
    "TG": "Telangana",
    "TS": "Telangana",
    "PY": "Puducherry",
    "MH": "Maharashtra",
    "GA": "Goa",
    "GJ": "Gujarat",
    "RJ": "Rajasthan",
    "MP": "Madhya Pradesh",
    "CT": "Chhattisgarh",
    "CG": "Chhattisgarh",
    "OR": "Odisha",
    "OD": "Odisha",
    "WB": "West Bengal",
    "JH": "Jharkhand",
    "BR": "Bihar",
    "UP": "Uttar Pradesh",
    "UT": "Uttarakhand",
    "UK": "Uttarakhand",
    "HR": "Haryana",
    "PB": "Punjab",
    "HP": "Himachal Pradesh",
    "JK": "Jammu and Kashmir",
    "LA": "Ladakh",
    "DL": "Delhi",
    "CH": "Chandigarh",
    "AS": "Assam",
    "ML": "Meghalaya",
    "TR": "Tripura",
    "MZ": "Mizoram",
    "MN": "Manipur",
    "NL": "Nagaland",
    "AR": "Arunachal Pradesh",
    "SK": "Sikkim",
    "AN": "Andaman and Nicobar Islands",
    "DH": "Dadra and Nagar Haveli and Daman and Diu",
    "DN": "Dadra and Nagar Haveli",
    "DD": "Daman and Diu",
    "LD": "Lakshadweep",
}


def write_towns(towns):
    latin = re.compile(r"[A-Za-z .'()/-]+")
    out = []
    for t in towns.to_pylist():
        if t["subtype"] != "locality":
            continue
        names = t["names"]
        name = dict(names["common"] or []).get("en") or names["primary"]
        if not latin.fullmatch(name):
            continue
        others = {names["primary"], *[r["value"] for r in names["rules"] or []]}
        others = sorted({o.strip() for o in others if re.fullmatch(r"[A-Za-z .'-]+", o.strip())} - {name})[:4]
        p = shapely.from_wkb(t["geometry"])
        state = STATES.get((t["region"] or "")[3:], "")
        if not state and p.x > 91.5 and p.y > 26.5:
            state = "Arunachal Pradesh"  # the source lists no region there
        row = [name, state, round(p.y, 4), round(p.x, 4), 0 if t["class"] == "city" else 1, *others]
        out.append((row[4], -(t["population"] or 0), name, state, row))
    out.sort(key=lambda x: x[:4])  # largest first, so it wins when names repeat
    largest = {}
    for x in out:
        largest.setdefault((x[2], x[3]), x[4])
    rows = list(largest.values())
    text = json.dumps(rows, separators=(",", ":"), ensure_ascii=False).replace("],[", "],\n[")
    with open(os.path.join(OUT, "india-places.json"), "w") as f:
        f.write(text + "\n")
    log(len(rows), "towns")


if __name__ == "__main__":
    os.makedirs(WORK, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)
    roads, shapes, towns = download()
    write_towns(towns)
    coords, edges = split_at_junctions(roads, shapes)
    write_roads(*simplify_network(coords, edges), edges)
