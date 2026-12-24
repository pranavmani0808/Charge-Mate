"""Save every OpenStreetMap charging station in and around India, in Overpass JSON form.

Usage: python3 scripts/fetch-osm-chargers.py <chargers folder>     (needs: pip install pyarrow)
Then run build-osm-stations.py on the same folder.

Reads the OpenStreetMap copy in the latest monthly Overture Maps release (ODbL), because the public
Overpass servers often time out on India. Takes one to two minutes.
"""
import json, os, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor

import pyarrow.compute as pc
import pyarrow.fs as fs
import pyarrow.parquet as pq

BUCKET = "overturemaps-us-west-2"
SOUTH, WEST, NORTH, EAST = 6.5, 68, 35.7, 97.5
KINDS = {"n": "node", "w": "way", "r": "relation"}


def listing(query):
    with urllib.request.urlopen(f"https://{BUCKET}.s3.amazonaws.com/?list-type=2&{query}", timeout=60) as r:
        return r.read().decode()


def read(s3, key):
    f = pq.ParquetFile(s3.open_input_file(f"{BUCKET}/{key}"))
    meta, rows = f.metadata, []
    column = {meta.schema.column(i).path: i for i in range(meta.num_columns)}
    for i in range(meta.num_row_groups):
        stat = lambda name: meta.row_group(i).column(column[f"bbox.{name}"]).statistics
        if stat("xmin").min > EAST or stat("xmax").max < WEST or stat("ymin").min > NORTH or stat("ymax").max < SOUTH:
            continue
        t = f.read_row_group(i, columns=["class", "bbox", "names", "sources", "source_tags"])
        rows += t.filter(pc.equal(t["class"], "charging_station")).to_pylist()
    return rows


def element(row):
    box, source = row["bbox"], row["sources"][0]
    lat, lon = (box["ymin"] + box["ymax"]) / 2, (box["xmin"] + box["xmax"]) / 2
    if source["dataset"] != "OpenStreetMap" or not (SOUTH < lat < NORTH and WEST < lon < EAST):
        return None
    tags = dict(row["source_tags"])
    if row["names"] and row["names"]["primary"]:
        tags.setdefault("name", row["names"]["primary"])
    osm_id = source["record_id"].split("@")[0]
    return {"type": KINDS[osm_id[0]], "id": int(osm_id[1:]), "lat": round(lat, 6), "lon": round(lon, 6), "tags": tags}


def main(folder):
    release = sorted(re.findall(r"<Prefix>release/([^<]+)/</Prefix>", listing("prefix=release/&delimiter=/")))[-1]
    keys = re.findall(r"<Key>([^<]+)</Key>", listing(f"prefix=release/{release}/theme=base/type=infrastructure/"))
    options = {"proxy_options": os.environ["HTTPS_PROXY"]} if os.environ.get("HTTPS_PROXY") else {}
    if os.environ.get("SSL_CERT_FILE"):
        options["tls_ca_file_path"] = os.environ["SSL_CERT_FILE"]
    s3 = fs.S3FileSystem(anonymous=True, region="us-west-2", **options)
    with ThreadPoolExecutor(8) as pool:
        rows = [r for part in pool.map(lambda k: read(s3, k), keys) for r in part]
    elements = [e for e in map(element, rows) if e]
    os.makedirs(folder, exist_ok=True)
    out = os.path.join(folder, "overture.json")
    json.dump({"release": release, "elements": elements}, open(out, "w", encoding="utf-8"), ensure_ascii=False)
    print(f"Overture {release}: {len(elements)} charging stations saved to {out}")


if __name__ == "__main__":
    main(sys.argv[1])
