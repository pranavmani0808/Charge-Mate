"""Build src/lib/osm-stations.json from two Overpass API responses.

Usage: python3 scripts/build-osm-stations.py <chargers folder> <datameet maps>/States/Admin2.shp
Run it after build-ocm-stations.py. It leaves out stations already listed there or in bee-stations.json.

chargers folder: overture.json from fetch-osm-chargers.py. Fresher Overpass responses can be added for parts of
the country; a file that sorts later wins where both have a station, so name them overture-update-*.json:
  [out:json][timeout:60]; nwr["amenity"="charging_station"](8,76,13.7,80.5); out center tags;

india-towns.json gives "Near X" labels: Wikidata (CC0) and Natural Earth (public domain) town centres.

The output is an ODbL 1.0 database derived from OpenStreetMap, kept apart from ocm-stations.json.
Nothing is invented: a missing name, operator, connector, power or price stays null or empty.
"""
import collections, glob, json, os, re, sys

from india import States, distance_m, town_name

LIB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "lib")
OUT = os.path.join(LIB, "osm-stations.json")
SOCKETS = {
    "type2_combo": "CCS2",
    "type2": "Type 2",
    "type2_cable": "Type 2",
    "chademo": "CHAdeMO",
    "type7": "Type 7 (two-wheeler)",
    "bs546": "BS 546 wall socket",
}
# One spelling per network; shared networks use the Open Charge Map spelling.
OPERATORS = [
    ("zeon", "Zeon Charging"), ("ather", "Ather Grid"), ("chargezone", "Chargezone (India)"),
    ("relux", "Relux Electric (India)"), ("jio", "JIO BP Pulse (India)"), ("tata", "Tata Power"),
    ("kseb", "KSEB"), ("keralastateelectricity", "KSEB"), ("bharatpetroleum", "BPCL"), ("goego", "goEgo"), ("electriva", "ElectriVa"),
    ("statiq", "Statiq (IN)"), ("goec", "GO EC (IN)"), ("vida", "Vida"), ("eesl", "EESL (IN)"),
    ("chargemod", "ChargeMod (IN)"), ("shell", "Shell Recharge (IN)"), ("boltearth", "Bolt.Earth (IN)"),
    ("hyundai", "Hyundai"), ("procharge", "ProCharge"),
]
SAME_OPERATOR_M = 250  # same network, pins placed on opposite sides of one site
UNKNOWN_OPERATOR_M = 100  # one record names no operator
SAME_SITE_M = 50  # two OSM records of the same network
NEAR_TOWN_M = 25000
SWAP_NETWORKS = {"yuma", "sun mobility", "honda", "yulu", "indofast energy"}
FUEL = {"BPCL", "IOCL", "HPCL"}  # BEE names the fuel company, a mapper the network running its charger


def operator_name(raw):
    if not raw or "unknown operator" in raw.lower() or raw in ("Operator not listed", "Electric Vehicle Charging Station"):
        return None
    key = re.sub(r"[^a-z]", "", raw.lower())
    return next((label for k, label in OPERATORS if k in key), raw.strip())


def duplicate_of(s, ocm, kept):
    """Different named networks at one site are separate stations, not duplicates."""
    for others, same_m in ((ocm, SAME_OPERATOR_M), (kept, SAME_SITE_M)):
        close = [o for o in others if abs(o["lat"] - s["lat"]) < 0.003 and abs(o["lng"] - s["lng"]) < 0.003]
        for o in sorted(close, key=lambda o: distance_m(s, o)):
            a, b = s["operator"], operator_name(o["operator"])
            limit = same_m if a and a == b else 0 if a and b else UNKNOWN_OPERATOR_M
            if a and b in FUEL and a != b and {c["type"] for c in s.get("connectors", [])} & {c["type"] for c in o.get("connectors", [])}:
                limit = SAME_SITE_M
            if distance_m(s, o) <= limit:
                return o
    return None


def connectors(tags):
    rows = []
    for key, label in SOCKETS.items():
        count, output = tags.get(f"socket:{key}"), tags.get(f"socket:{key}:output")
        if count == "no" or (count is None and output is None):
            continue
        # Mappers write mixed sites as parallel lists: "2;2;2" with "120 kW;90 kW;60 kW".
        powers = [re.fullmatch(r"(\d+(?:\.\d+)?)\s*(?:kw)?", p.strip(), re.I) for p in (output or "").split(";")]
        counts = [c.strip() for c in (count or "").split(";")]
        for i, p in enumerate(powers):
            n = counts[i] if len(counts) == len(powers) else ""
            row = {"type": label, "kw": float(p[1]) if p else None, "count": int(n) if n.isdigit() else None}
            if row["kw"] and row["kw"].is_integer():
                row["kw"] = int(row["kw"])
            if row not in rows:
                rows.append(row)
    return rows


def swap_only(s, tags):
    """Battery-swap points for scooters: nothing to plug into, unless the mapper also gives a socket or power."""
    if s["connectors"] or any("output" in k for k in tags):
        return False
    says_swap = "swap" in " ".join(tags.values()).lower() or tags.get("charging_station:battery_swapping") in ("yes", "only")
    return says_swap or (s["operator"] or "").lower() in SWAP_NETWORKS


def record(x, places, states):
    t = x["tags"]
    pos = x.get("center", x)
    s = {"lat": pos["lat"], "lng": pos["lon"]}
    state = states.at(**s)
    if not state:
        return None
    near = min(places, key=lambda p: (p["lat"] - s["lat"]) ** 2 + (p["lng"] - s["lng"]) ** 2)
    price = re.search(r"(?:INR|₹|Rs\.?)\s*(\d+(?:\.\d+)?)\s*/\s*kwh|(\d+(?:\.\d+)?)\s*(?:INR|₹|Rs\.?)\s*/\s*kwh", t.get("charge", ""), re.I)
    city = t.get("addr:city")
    street = " ".join(p for p in [t.get("addr:housenumber"), t.get("addr:street")] if p)
    parts = [p for p in [street, t.get("addr:place"), city] if p]
    element = f"{x['type']}/{x['id']}"
    return {
        "id": f"osm-{x['type']}-{x['id']}",
        "name": t.get("name"),
        "operator": operator_name(t.get("brand") or t.get("operator") or t.get("network")),
        "town": town_name(city) if city else f"Near {near['name']}" if distance_m(s, near) <= NEAR_TOWN_M else state,
        "state": state,
        "address": t.get("addr:full") or t.get("address") or ", ".join(parts) or None,
        **s,
        "connectors": connectors(t),
        "pricePerKwh": float(price[1] or price[2]) if price else None,
        "free": t.get("fee") == "no",
        "hours": t.get("opening_hours"),
        "access": t.get("access"),
        "lastVerified": t.get("check_date"),
        "source": {
            "name": "OpenStreetMap",
            "url": f"https://www.openstreetmap.org/{element}",
            "licence": "Open Database License (ODbL) 1.0",
            "attribution": "© OpenStreetMap contributors",
        },
    }


def main(chargers_path, states_path):
    states = States(states_path)
    ocm = json.load(open(os.path.join(LIB, "ocm-stations.json"), encoding="utf-8"))
    bee = json.load(open(os.path.join(LIB, "bee-stations.json"), encoding="utf-8"))
    # Boxes may overlap, so each element is kept once.
    chargers = list({(x["type"], x["id"]): x for f in sorted(glob.glob(os.path.join(chargers_path, "*.json")))
                     for x in json.load(open(f, encoding="utf-8"))["elements"]}.values())
    towns = os.path.join(os.path.dirname(os.path.abspath(__file__)), "india-towns.json")
    places = json.load(open(towns, encoding="utf-8"))
    kept, skipped = [], collections.Counter()
    # Records that name an operator go first, so an anonymous pin is the one dropped.
    records = [(record(x, places, states), x["tags"]) for x in chargers]
    skipped["outside India"] = sum(s is None for s, _ in records)
    todo = sorted((r for r in records if r[0]), key=lambda r: (r[0]["operator"] is None, r[0]["id"]))
    for s, t in todo:
        dup = duplicate_of(s, ocm + bee, kept)
        if t.get("access") in ("private", "no"):
            reason = "private"
        elif t.get("disused") == "yes" or t.get("abandoned") == "yes" or t.get("operational_status") in ("closed", "broken"):
            reason = "disused"
        elif swap_only(s, t):
            reason = "battery swap only"
        elif dup:
            reason = "duplicate of " + ("OpenStreetMap record" if dup in kept else "BEE station" if dup["id"].startswith("bee-") else "Open Charge Map station")
            print(f"  {s['id']} ({s['name']}, {s['operator']}) = {dup['id']} ({dup.get('name')}, {dup['operator']}) {distance_m(s, dup):.0f} m")
        else:
            kept.append(s)
            continue
        skipped[reason] += 1
    kept.sort(key=lambda s: s["id"])
    text = json.dumps(kept, ensure_ascii=False, indent=1)
    # Map tooltips render names as HTML and anyone can edit OpenStreetMap.
    assert not re.search(r"[<>]", text), "markup in OpenStreetMap data"
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(text + "\n")
    print(f"fetched {len(chargers)}, wrote {len(kept)}, skipped {dict(skipped)}")


def self_check():
    here = {"lat": 11.0, "lng": 77.0}
    at = lambda m, op: {"lat": 11.0 + m / 111195, "lng": 77.0, "operator": op}
    zeon, anon = {**here, "operator": "Zeon Charging"}, {**here, "operator": None}
    assert duplicate_of(zeon, [at(200, "Zeon Charging")], [])
    assert not duplicate_of(zeon, [], [at(200, "Zeon Charging")])
    assert not duplicate_of(zeon, [at(5, "Statiq (IN)")], [])
    assert duplicate_of(anon, [at(90, "Statiq (IN)")], []) and not duplicate_of(anon, [at(110, "Statiq (IN)")], [])
    assert connectors({"socket:type2_combo": "2;1", "socket:type2_combo:output": "120 kW;60 kW"}) == [
        {"type": "CCS2", "kw": 120, "count": 2}, {"type": "CCS2", "kw": 60, "count": 1}]
    assert swap_only({"connectors": [], "operator": None}, {"charging_station:battery_swapping": "yes"})
    assert not swap_only({"connectors": [], "operator": "ElectriVa"}, {"brand": "ElectriVa"})
    assert connectors({"socket:type2": "yes"}) == [{"type": "Type 2", "kw": None, "count": None}]


if __name__ == "__main__":
    self_check()
    main(*sys.argv[1:3])
