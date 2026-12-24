"""Build src/lib/ocm-stations.json from an Open Charge Map export.

Usage: python3 scripts/build-ocm-stations.py <ocm-export>/data/IN <datameet maps>/States/Admin2.shp
Export: https://github.com/openchargemap/ocm-export

Keeps published, operational charge points across India with a known connector and power.
Nothing is invented: a missing price stays null, and a missing town becomes "Near <closest listed town>".
"""
import glob, json, os, re, sys

from india import States, distance_m, town_name

SRC = sys.argv[1]
STATES = States(sys.argv[2])
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "lib", "ocm-stations.json")
REF = json.load(open(os.path.join(SRC, "..", "referencedata.json"), encoding="utf-8"))
OPERATORS = {o["ID"]: o["Title"] for o in REF["Operators"]}
CONN_TITLE = {c["ID"]: c["Title"].strip() for c in REF["ConnectionTypes"]}
PROVIDERS = {p["ID"]: p for p in REF["DataProviders"]}
CONN_MAP = {
    "CCS (Type 2)": "CCS2",
    "Type 2 (Tethered Connector)": "Type 2",
    "Type 2 (Socket Only)": "Type 2",
    "CHAdeMO": "CHAdeMO",
    "GB-T DC - GB/T 20234.3": "GB/T DC",
    "IEC 60309 3-pin": "IEC 60309 socket",
    "CEE 3 Pin": "IEC 60309 socket",
}
PRICE = re.compile(r"(\d+(?:\.\d+)?)\s*/?\s*kwh", re.I)
UNKNOWN = ("(Unknown Operator)", "Operator not listed")
SAME_SITE_M = 50  # same network listed twice at one site
NEAR_TOWN_M = 25000


def join_address(parts):
    """Skips a part the text before it already contains, so the city and state are not repeated."""
    out = ""
    for p in (re.sub(r"\s+", " ", p or "").strip(" ,") for p in parts):
        if p and p.lower() not in out.lower():
            out += (", " if out else "") + p
    return out


stations, skipped = [], {}
skip = lambda why: skipped.__setitem__(why, skipped.get(why, 0) + 1)
for path in sorted(glob.glob(os.path.join(SRC, "*.json"))):
    x = json.load(open(path, encoding="utf-8"))
    a = x["AddressInfo"]
    if x.get("StatusTypeID") != 50 or x.get("SubmissionStatusTypeID") != 200:
        skip("not operational or not published")
        continue
    # 370 records uploaded on 28 Feb 2026 are copied from Google Maps, whose terms forbid that.
    if "google place id" in json.dumps(x).lower():
        skip("copied from Google Maps")
        continue
    if x.get("UsageTypeID") == 2:
        skip("private")
        continue
    state = STATES.at(a["Latitude"], a["Longitude"])
    if not state:
        skip("coordinates outside India")
        continue
    counts = {}
    for c in x.get("Connections") or []:
        kind = CONN_MAP.get(CONN_TITLE.get(c.get("ConnectionTypeID"), ""))
        kw = c.get("PowerKW")
        if not kind or not kw:
            continue
        kw = round(kw, 1)
        kw = int(kw) if kw == int(kw) else kw
        counts[(kind, kw)] = counts.get((kind, kw), 0) + (c.get("Quantity") or 1)
    if not counts:
        skip("no known connector with a power rating")
        continue
    price = PRICE.search(x.get("UsageCost") or "")
    provider = PROVIDERS.get(x.get("DataProviderID"), {})
    town = town_name(a.get("Town"))
    parts = [a.get("AddressLine1"), a.get("AddressLine2"), a.get("Town"), state]
    stations.append({
        "id": f"ocm-{x['ID']}",
        "name": a["Title"].strip(),
        "operator": OPERATORS.get(x.get("OperatorID")) or "Operator not listed",
        "town": town,
        "state": state,
        "address": join_address(parts),
        "lat": a["Latitude"],
        "lng": a["Longitude"],
        "connectors": [{"type": t, "kw": kw, "count": n} for (t, kw), n in sorted(counts.items())],
        "pricePerKwh": float(price.group(1)) if price else None,
        "usageCost": x.get("UsageCost") or None,
        "usage": None,
        "lastVerified": (x.get("DateLastVerified") or "")[:10] or None,
        "source": {"name": "Open Charge Map", "poi": x["ID"], "licence": provider.get("License", "See Open Charge Map"), "dataProvider": provider.get("Title")},
    })

# The oldest listing at a site keeps its id; connectors only a later one has are added to it.
kept = []
for s in sorted(stations, key=lambda s: s["source"]["poi"]):
    twin = next((k for k in kept if abs(k["lat"] - s["lat"]) < 0.001 and distance_m(k, s) <= SAME_SITE_M
                 and k["operator"] == s["operator"]
                 and (s["operator"] not in UNKNOWN or k["name"].lower() == s["name"].lower())), None)
    if not twin:
        kept.append(s)
        continue
    skip("same network listed twice at one site")
    have = {(c["type"], c["kw"]) for c in twin["connectors"]}
    twin["connectors"] += [c for c in s["connectors"] if (c["type"], c["kw"]) not in have]

towns = [s for s in kept if s["town"]]
named = {id(s) for s in towns}
for s in kept:
    s["maxKw"] = max(c["kw"] for c in s["connectors"])
    if id(s) not in named:
        near = min((t for t in towns if t["state"] == s["state"]), key=lambda t: distance_m(s, t), default=None)
        s["near"] = near["town"] if near and distance_m(s, near) <= NEAR_TOWN_M else None
for s in kept:
    if "near" in s:
        near = s.pop("near")
        s["town"] = f"Near {near}" if near else s["state"]

kept.sort(key=lambda s: s["id"])
with open(OUT, "w", encoding="utf-8") as f:
    json.dump(kept, f, ensure_ascii=False, indent=1)
print(f"wrote {len(kept)} stations to {os.path.normpath(OUT)}, skipped {skipped}")
