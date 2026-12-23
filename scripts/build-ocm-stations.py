"""Build src/lib/ocm-stations.json from an Open Charge Map export.

Usage: python3 scripts/build-ocm-stations.py <ocm-export>/data/IN
Keeps published, operational Tamil Nadu charge points with a usable connector.
Nothing is invented: a missing price or power rating stays null or is dropped.
"""
import glob, json, os, re, sys

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "lib", "ocm-stations.json")
REF = json.load(open(os.path.join(SRC, "..", "referencedata.json")))
OPERATORS = {o["ID"]: o["Title"] for o in REF["Operators"]}
CONN_TITLE = {c["ID"]: c["Title"] for c in REF["ConnectionTypes"]}
PROVIDERS = {p["ID"]: p for p in REF["DataProviders"]}
CONN_MAP = {"CCS (Type 2)": "CCS2", "Type 2 (Tethered Connector)": "Type 2", "CHAdeMO": "CHAdeMO"}
PRICE = re.compile(r"(\d+(?:\.\d+)?)\s*/?\s*kwh", re.I)

def in_tamil_nadu(state, lat, lng):
    s = (state or "").lower().replace(" ", "")
    return ("tamilnadu" in s or s == "chennai") and 8 <= lat <= 13.6 and 76.2 <= lng <= 80.4

stations = []
for path in sorted(glob.glob(os.path.join(SRC, "*.json"))):
    x = json.load(open(path))
    a = x["AddressInfo"]
    if x.get("StatusTypeID") != 50 or x.get("SubmissionStatusTypeID") != 200:
        continue
    if not in_tamil_nadu(a.get("StateOrProvince"), a["Latitude"], a["Longitude"]):
        continue
    counts = {}
    for c in x.get("Connections") or []:
        kind = CONN_MAP.get(CONN_TITLE.get(c.get("ConnectionTypeID"), ""))
        kw = c.get("PowerKW")
        if not kind or not kw:
            continue
        key = (kind, kw)
        counts[key] = counts.get(key, 0) + (c.get("Quantity") or 1)
    if not counts:
        continue
    connectors = [{"type": t, "kw": kw, "count": n} for (t, kw), n in sorted(counts.items())]
    price = PRICE.search(x.get("UsageCost") or "")
    provider = PROVIDERS.get(x.get("DataProviderID"), {})
    stations.append({
        "id": f"ocm-{x['ID']}",
        "name": a["Title"].strip(),
        "operator": OPERATORS.get(x.get("OperatorID")) or "Operator not listed",
        "town": (a.get("Town") or "").strip() or "Tamil Nadu",
        "address": ", ".join(p for p in [a.get("AddressLine1"), a.get("AddressLine2"), a.get("Town"), "Tamil Nadu"] if p and p.strip()),
        "lat": a["Latitude"],
        "lng": a["Longitude"],
        "maxKw": max(c["kw"] for c in connectors),
        "connectors": connectors,
        "pricePerKwh": float(price.group(1)) if price else None,
        "usageCost": x.get("UsageCost") or None,
        "usage": None,
        "lastVerified": (x.get("DateLastVerified") or "")[:10] or None,
        "source": {"name": "Open Charge Map", "poi": x["ID"], "licence": provider.get("License", "See Open Charge Map"), "dataProvider": provider.get("Title")},
    })

stations.sort(key=lambda s: s["id"])
os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump(stations, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"wrote {len(stations)} stations to {os.path.normpath(OUT)}")
