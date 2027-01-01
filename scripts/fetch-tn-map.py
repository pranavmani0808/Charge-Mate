"""Save the OpenStreetMap villages, roads and fuel stations that build-tn-locations.py checks stations against.

Usage: python3 scripts/fetch-tn-map.py <map folder> [osm]     (needs: pip install pyarrow shapely)
Villages and roads come from the latest monthly Overture Maps release, OpenStreetMap rows only (ODbL).
Businesses (fuel stations, showrooms, hotels, places to eat) come from Overture Places, which has no OpenStreetMap rows,
and from Foursquare's open places list (Apache-2.0, February 2025, the last one on Source Cooperative).
OpenStreetMap's own fuel stations, chargers, toilets, hotels, showrooms and places to eat come from the public Overpass
server, in squares of half a degree.
That server is often busy: run the script again with "osm" to fetch only the squares still missing.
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


def foursquare(s3):
    """Every open place on Foursquare's list in the area. The files are sorted by location, so few are read."""
    bucket, prefix = "us-west-2.opendata.source.coop", "fused/fsq-os-places/2025-02-06/places/"
    with urllib.request.urlopen(f"https://s3.us-west-2.amazonaws.com/{bucket}?list-type=2&prefix={prefix}", timeout=60) as r:
        keys = re.findall(r"<Key>([^<]+\.parquet)</Key>", r.read().decode())
    columns = ["fsq_place_id", "name", "latitude", "longitude", "country", "date_refreshed", "date_closed", "fsq_category_labels"]

    def read(key):
        f = pq.ParquetFile(s3.open_input_file(f"{bucket}/{key}"))
        meta, rows = f.metadata, []
        column = {meta.schema.column(i).path: i for i in range(meta.num_columns)}
        for i in range(meta.num_row_groups):
            lat, lng = (meta.row_group(i).column(column[c]).statistics for c in ("latitude", "longitude"))
            if lat is None or lat.min > NORTH or lat.max < SOUTH or lng.min > EAST or lng.max < WEST:
                continue
            for x in f.read_row_group(i, columns=columns).to_pylist():
                if (x["country"] == "IN" and x["name"] and not x["date_closed"]
                        and SOUTH <= x["latitude"] <= NORTH and WEST <= x["longitude"] <= EAST):
                    rows.append({"id": x["fsq_place_id"], "lat": x["latitude"], "lng": x["longitude"], "name": x["name"],
                                 "kind": " | ".join(x["fsq_category_labels"] or []), "refreshed": x["date_refreshed"]})
        return rows

    with ThreadPoolExecutor(8) as pool:
        return [x for part in pool.map(read, keys) for x in part]


WANTED = ('nwr[amenity~"^(fuel|toilets|food_court|charging_station|restaurant|fast_food|cafe)$"];'
          'nwr[tourism=hotel];nwr[shop~"^(mall|car|motorcycle)$"];')


def overpass(path, box):
    if os.path.exists(path):
        return True
    query = f"[out:json][timeout:60][bbox:{box}];({WANTED});out center tags;"
    for _ in range(40):
        try:
            body = urllib.parse.urlencode({"data": query}).encode()
            request = urllib.request.Request(OVERPASS, body, {"User-Agent": "station-location-check/1.0"})
            with urllib.request.urlopen(request, timeout=75) as r:
                data = json.load(r)
            if "remark" not in data:
                json.dump(data, open(path, "w", encoding="utf-8"), ensure_ascii=False)
                return True
        except (OSError, ValueError):
            pass
        time.sleep(10)  # what the server asks for when it is busy
    print("  still missing:", os.path.basename(path))
    return False


def main(folder, only=None):
    os.makedirs(folder, exist_ok=True)
    here = stations()
    if only == "osm":  # the squares still missing, without reading the other sources again
        return squares(folder, here)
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

    found = foursquare(s3)
    pickle.dump(found, open(os.path.join(folder, "foursquare.pkl"), "wb"))
    print(f"{len(found)} Foursquare places")
    squares(folder, here)


def squares(folder, here):
    corners = sorted({(math.floor(s["lat"] * 2) / 2, math.floor(s["lng"] * 2) / 2) for s in here})
    # A little overlap, so a station on an edge still sees what is across it
    square = lambda c: overpass(
        os.path.join(folder, f"osm_{c[0]}_{c[1]}.json"), f"{c[0] - 0.003},{c[1] - 0.003},{c[0] + 0.503},{c[1] + 0.503}")
    with ThreadPoolExecutor(2) as pool:
        done = sum(pool.map(square, corners))
    print(f"OpenStreetMap squares: {done} of {len(corners)}")


if __name__ == "__main__":
    main(*sys.argv[1:])
