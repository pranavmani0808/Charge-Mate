"""Save the OpenStreetMap villages, roads and fuel stations that build-tn-locations.py checks stations against.

Usage: python3 scripts/fetch-tn-map.py <map folder>     (needs: pip install pyarrow shapely)
Villages and roads come from the latest monthly Overture Maps release, OpenStreetMap rows only (ODbL).
Businesses (fuel stations, showrooms, hotels, places to eat) come from Overture Places, which has no OpenStreetMap rows.
OpenStreetMap's own fuel stations, chargers and public toilets come from the public Overpass server, in squares of a degree.
That server is often busy: run the script again to fetch only the squares still missing.
"""
import json, math, os, pickle, re, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

import pyarrow.fs as fs
import pyarrow.parquet as pq
import shapely

HERE = os.path.dirname(os.path.abspath(__file__))
BUCKET = "overturemaps-us-west-2"
SOUTH, WEST, NORTH, EAST = 8.0, 76.1, 13.6, 80.45
OVERPASS = "https://overpass.kumi.systems/api/interpreter"
FOOT = {"footway", "steps", "path", "cycleway", "pedestrian", "bridleway"}


def listing(query):
    with urllib.request.urlopen(f"https://{BUCKET}.s3.amazonaws.com/?list-type=2&{query}", timeout=60) as r:
        return r.read().decode()


def overture(s3, release, kind, columns):
    keys, token = [], ""
    while True:
        page = listing(f"prefix=release/{release}/{kind}/" + (f"&continuation-token={urllib.parse.quote(token, safe='')}" if token else ""))
        keys += re.findall(r"<Key>([^<]+)</Key>", page)
        more = re.search(r"<NextContinuationToken>([^<]+)", page)
        if not more:
            break
        token = more[1]

    def read(key):
        f = pq.ParquetFile(s3.open_input_file(f"{BUCKET}/{key}"))
        meta, rows = f.metadata, []
        column = {meta.schema.column(i).path: i for i in range(meta.num_columns)}
        for i in range(meta.num_row_groups):
            stat = lambda name: meta.row_group(i).column(column[f"bbox.{name}"]).statistics
            if stat("xmin").min > EAST or stat("xmax").max < WEST or stat("ymin").min > NORTH or stat("ymax").max < SOUTH:
                continue
            for x in f.read_row_group(i, columns=["bbox", "names", "sources", "subtype", "class", *columns]).to_pylist():
                b = x["bbox"]
                if (b["xmin"] <= EAST and b["xmax"] >= WEST and b["ymin"] <= NORTH and b["ymax"] >= SOUTH
                        and x["sources"][0]["dataset"] == "OpenStreetMap"):
                    rows.append(x)
        return rows

    with ThreadPoolExecutor(8) as pool:
        return [x for part in pool.map(read, keys) for x in part]


def shops(s3, release):
    """Every business on Overture Places in the area, with only the fields the check needs."""
    keys = re.findall(r"<Key>([^<]+)</Key>", listing(f"prefix=release/{release}/theme=places/type=place/"))

    def read(key):
        f = pq.ParquetFile(s3.open_input_file(f"{BUCKET}/{key}"))
        meta, rows = f.metadata, []
        column = {meta.schema.column(i).path: i for i in range(meta.num_columns)}
        for i in range(meta.num_row_groups):
            stat = lambda name: meta.row_group(i).column(column[f"bbox.{name}"]).statistics
            if stat("xmin").min > EAST or stat("xmax").max < WEST or stat("ymin").min > NORTH or stat("ymax").max < SOUTH:
                continue
            for x in f.read_row_group(i, columns=["bbox", "names", "taxonomy", "basic_category", "confidence", "operating_status", "brand"]).to_pylist():
                b = x["bbox"]
                name = (x["names"] or {}).get("primary")
                if name and x["confidence"] is not None and WEST <= b["xmin"] <= EAST and SOUTH <= b["ymin"] <= NORTH:
                    rows.append({
                        "lat": b["ymin"], "lng": b["xmin"], "name": name, "confidence": x["confidence"],
                        "kind": (x["taxonomy"] or {}).get("primary") or x["basic_category"] or "",
                        "brand": ((x["brand"] or {}).get("names") or {}).get("primary"),
                        "operating_status": x["operating_status"],
                    })
        return rows

    with ThreadPoolExecutor(8) as pool:
        return [x for part in pool.map(read, keys) for x in part]


def stations():
    lib = os.path.join(HERE, "..", "src", "lib")
    rows = [s for n in ("bee", "ocm", "osm") for s in json.load(open(os.path.join(lib, f"{n}-stations.json"), encoding="utf-8"))]
    return [s for s in rows if s.get("state", "Tamil Nadu") == "Tamil Nadu"]


def overpass(path, box, what):
    if os.path.exists(path):
        return True
    query = f"[out:json][timeout:90][bbox:{box}];nwr[{what}];out center tags;"
    for _ in range(40):
        try:
            body = urllib.parse.urlencode({"data": query}).encode()
            request = urllib.request.Request(OVERPASS, body, {"User-Agent": "station-location-check/1.0"})
            with urllib.request.urlopen(request, timeout=100) as r:
                data = json.load(r)
            if "remark" not in data:
                json.dump(data, open(path, "w", encoding="utf-8"), ensure_ascii=False)
                return True
        except (OSError, ValueError):
            pass
        time.sleep(8)
    print("  still missing:", os.path.basename(path))
    return False


def main(folder):
    os.makedirs(folder, exist_ok=True)
    here = stations()
    release = sorted(re.findall(r"<Prefix>release/([^<]+)/</Prefix>", listing("prefix=release/&delimiter=/")))[-1]
    options = {"proxy_options": os.environ["HTTPS_PROXY"]} if os.environ.get("HTTPS_PROXY") else {}
    if os.environ.get("SSL_CERT_FILE"):
        options["tls_ca_file_path"] = os.environ["SSL_CERT_FILE"]
    s3 = fs.S3FileSystem(anonymous=True, region="us-west-2", **options)

    places = overture(s3, release, "theme=divisions/type=division", ["geometry"])
    pickle.dump(places, open(os.path.join(folder, "places.pkl"), "wb"))
    roads = [x for x in overture(s3, release, "theme=transportation/type=segment", ["routes", "geometry"])
             if x["subtype"] == "road" and x["class"] not in FOOT]
    tree = shapely.STRtree([shapely.Point(s["lng"], s["lat"]) for s in here])
    edge = lambda k, pad: [x["bbox"][k] + pad for x in roads]
    boxes = shapely.box(edge("xmin", -0.003), edge("ymin", -0.003), edge("xmax", 0.003), edge("ymax", 0.003))
    roads = [roads[i] for i in sorted(set(tree.query(boxes)[0].tolist()))]
    pickle.dump(roads, open(os.path.join(folder, "roads.pkl"), "wb"))
    print(f"Overture {release}: {len(places)} places, {len(roads)} roads near stations")

    found = shops(s3, release)
    pickle.dump(found, open(os.path.join(folder, "shops.pkl"), "wb"))
    print(f"{len(found)} businesses")

    points = 'amenity~"^(toilets|food_court|charging_station)$"'
    overpass(os.path.join(folder, "osm_points.json"), f"{SOUTH},{WEST},{NORTH},{EAST}", points)
    corners = sorted({(math.floor(s["lat"]), math.floor(s["lng"] - 0.1) + 0.1) for s in here})
    square = lambda c: overpass(
        os.path.join(folder, f"fuel_{c[0]}_{c[1]}.json"), f"{c[0]},{c[1]},{c[0] + 1},{c[1] + 1}", "amenity=fuel")
    with ThreadPoolExecutor(2) as pool:
        done = sum(pool.map(square, corners))
    print(f"fuel stations: {done} of {len(corners)} squares")


if __name__ == "__main__":
    main(sys.argv[1])
