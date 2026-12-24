"""Build src/lib/bee-stations.json (shown) and bee-flagged.json (held back) from the Tamil Nadu station list.

Usage: python3 scripts/build-bee-stations.py <tamil-nadu-stations.csv>
Run it after build-ocm-stations.py and build-osm-stations.py, because it leaves out stations they already list.

Source: Bureau of Energy Efficiency (BEE), "EV Public Charging Stations Data till 26th October 2025",
extracted by https://github.com/shrinivas-sn/ev-charging-stations-api. BEE publishes no licence for the list.
OpenStreetMap rows in the CSV are only matched, never copied in, so this file holds BEE data alone.
Nothing is invented: BEE gives no names, prices or hours, and an unclear port count stays null.
"""
import collections, csv, json, os, re, statistics, sys

from india import distance_m, town_name

LIB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "lib")
CONNECTORS = {
    "CCS2": "CCS2", "TYPE2_AC": "Type 2", "CHADEMO": "CHAdeMO", "BHARAT_DC001": "Bharat DC-001",
    "BHARAT_AC001": "Bharat AC-001", "LEV_AC": "LEV AC (2W/3W)", "LEV_DC": "LEV DC (2W/3W)",
}
# Spellings the other two files already use.
OPERATORS = {
    "Ather": "Ather Grid", "Zeon charging": "Zeon Charging", "Reliance BP": "JIO BP Pulse (India)",
    "EESL": "EESL (IN)", "KAZAM": "Kazam", "OLA": "Ola Electric",
}
SAME_NETWORK = {"EESL": "EESL (IN)", "eDrive BPCL (IN)": "BPCL", "Bharat Petroleum eDrive": "BPCL"}
FUEL = {"BPCL", "IOCL", "HPCL"}
TOWNS = {
    "tiruchchirappalli": "Tiruchirappalli", "virudunagar": "Virudhunagar", "teni": "Theni",
    "thiruvarur": "Tiruvarur", "thiruvannamalai": "Tiruvannamalai", "tiruvallur": "Thiruvallur",
    "viluppuram": "Villupuram", "kancheepuram": "Kanchipuram", "sivagangai": "Sivaganga",
}
SAME_NETWORK_M = 250  # same network, pins placed on opposite sides of one site
SAME_SITE_M = 100  # same network again, or one record names no network
FUEL_SITE_M = 50  # BEE names the fuel company, the map listing the network that runs its charger
TOWN_M, NEAR_TOWN_M = 15000, 25000
WRONG_DISTRICT_M = 300000  # further than a mislabelled neighbouring district could explain


def town(raw):
    name = town_name(raw)
    return TOWNS.get(name.lower(), name)


def network(raw):
    if not raw or "unknown operator" in raw.lower() or raw == "Operator not listed":
        return None
    return SAME_NETWORK.get(raw, raw)


def number(raw):
    n = float(raw)
    return int(n) if n.is_integer() else n


def connectors(detail, points):
    """'CCS2/TYPE2_AC (Combo) 22/60 kW per gun x 2 chargers; ...' to rows. A mixed rating is AC/DC."""
    groups = []
    for part in detail.split("; "):
        m = re.fullmatch(r"([A-Z0-9_/]+) \(.*\) ([\d.]+)(?:/([\d.]+))? kW per gun x (\d+) chargers?", part)
        if not m:
            raise ValueError(f"unreadable charger detail: {part}")
        kinds = m[1].split("/")
        ac, dc = number(m[2]), number(m[3] or m[2])
        groups.append(([(CONNECTORS[k], ac if k == "TYPE2_AC" else dc) for k in kinds], int(m[4])))
    # The list gives guns per station, not per connector, so a split is only stated when it adds up.
    adds_up = points == sum(len(rows) * n for rows, n in groups)
    only_one = len(groups) == 1 and len(groups[0][0]) == 1
    out = {}
    for rows, n in groups:
        for key in rows:
            count = points if only_one else n if adds_up else None
            out[key] = out[key] + count if key in out and count is not None else count
    return [{"type": t, "kw": kw, "count": n} for (t, kw), n in out.items()]


def address(raw, city):
    text = re.sub(r",?\s*City=.*$", "", raw)
    text = re.sub(r"(?<!\d)[6-9]\d{9}(?!\d)", "", text)  # dealers' phone numbers
    parts = []
    for p in (re.sub(r"\s+", " ", p).strip(" .:") for p in text.split(",")):
        if p and p.lower() not in (q.lower() for q in parts):
            parts.append(p)
    city = town(city)
    if parts and city and city.lower() not in " ".join(parts).lower():
        parts.append(city)
    return ", ".join(parts) or None


def match(s, others, near_rivals):
    """The listing that already covers this station, if any. Rival named networks at one site stay separate."""
    close = [o for o in others if abs(o["lat"] - s["lat"]) < 0.003 and abs(o["lng"] - s["lng"]) < 0.003]
    for o in sorted(close, key=lambda o: distance_m(s, o)):
        a, b, d = s["operator"], network(o["operator"]), distance_m(s, o)
        shared = {c["type"] for c in s["connectors"]} & {c["type"] for c in o["connectors"]}
        if a == b:
            # Beyond one site's width the listing belongs to the closest BEE station of that network.
            if d <= SAME_SITE_M or (d <= SAME_NETWORK_M and not near_rivals(o, a, d)):
                return o, "same network"
        elif b is None and d <= SAME_SITE_M and (shared or not o["connectors"]):
            return o, "listing names no network"
        elif b and a in FUEL and d <= FUEL_SITE_M and shared:
            return o, "fuel station whose charger is listed under its network"
    return None, None


def place_town(s, city, towns):
    """The published city is often only the district, so it is used only when the pin is near that town."""
    if city in towns and distance_m(s, towns[city]) <= TOWN_M:
        return city
    near = min(towns, key=lambda n: distance_m(s, towns[n]))
    if distance_m(s, towns[near]) <= NEAR_TOWN_M:
        return f"Near {near}"
    return f"{s['district']} district" if s["district"] else "Tamil Nadu"


def write(name, rows):
    text = "[\n" + ",\n".join(json.dumps(r, ensure_ascii=False) for r in rows) + "\n]\n"
    assert not re.search(r"[<>]", text), "markup in station data"
    with open(os.path.join(LIB, name), "w", encoding="utf-8") as f:
        f.write(text)


def main(path):
    load = lambda name: json.load(open(os.path.join(LIB, name), encoding="utf-8"))
    ocm, osm = load("ocm-stations.json"), load("osm-stations.json")
    # Town centres from Wikidata (CC0)
    towns = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "tn-towns.json"), encoding="utf-8"))
    osm_by_id = {o["id"]: o for o in osm}
    rows = list(csv.DictReader(open(path, encoding="utf-8-sig")))
    added, flagged, skipped = [], [], collections.Counter()
    osm_only = [r for r in rows if not r["BEE record id"]]
    stations = []
    for r in rows:
        if not r["BEE record id"]:
            continue
        stations.append({
            "id": "bee-" + r["BEE record id"].removeprefix("evs_"),
            "operator": OPERATORS.get(r["Operator"], r["Operator"]) or None,
            "town": town(r["City / locality"] or r["District"]),
            "district": r["District"],
            "address": address(r["Address"], r["City / locality"]),
            "lat": float(r["Latitude"]),
            "lng": float(r["Longitude"]),
            "connectors": connectors(r["Charger detail (BEE)"], int(r["No. of points (guns)"])),
            "note": " | ".join(f for f in r["Checks / flags"].split(" | ") if f and "OSM" not in f) or None,
            "source": {"name": "BEE", "record": r["BEE record id"], "listRow": r["Row ID"]},
            "osm": ["osm-" + i.strip().replace("/", "-") for i in re.split(r"[;,|]", r["OSM id(s)"]) if i.strip()],
        })

    district = collections.defaultdict(list)
    for s in stations:
        district[s["district"]].append(s)
    centre = {d: {k: statistics.median(s[k] for s in g) for k in ("lat", "lng")} for d, g in district.items()}
    good = []
    for s in stations:
        reason = s["note"] if s["note"] and s["note"].startswith("Coordinates") else None
        if not reason and s["district"] and distance_m(s, centre[s["district"]]) > WRONG_DISTRICT_M:
            reason = f"Pin is {distance_m(s, centre[s['district']]) / 1000:.0f} km from the other {s['district']} stations"
        if reason:
            s.pop("osm")
            flagged.append({**s, "note": reason})
        else:
            good.append(s)

    nearest_bee = lambda o, net, d: any(s["operator"] == net and distance_m(s, o) < d for s in good)
    for s in good:
        ids = [i for i in s.pop("osm") if i in osm_by_id]
        twin, why = (osm_by_id[ids[0]], "matched OpenStreetMap record") if ids else match(s, ocm + osm, nearest_bee)
        if twin and twin["connectors"]:
            skipped[why] += 1
            print(f"  skip {s['source']['listRow']} {s['operator']} = {twin['id']} ({twin['operator']}, {twin['name']}) "
                  f"{distance_m(s, twin):.0f} m, {why}")
            continue
        if twin:  # a bare OpenStreetMap pin: the fuller BEE record is shown in its place
            s["replaces"] = twin["id"]
            print(f"  replace {twin['id']} ({twin['operator']}, {twin['name']}) with {s['source']['listRow']} {s['operator']} {distance_m(s, twin):.0f} m")
        added.append(s)

    for s in added:
        s["town"] = place_town(s, s["town"], towns)
        del s["district"]
    # OpenStreetMap rows: already in osm-stations.json, or left out there as a copy of an Open Charge Map site.
    for r in osm_only:
        ids = ["osm-" + i.strip().replace("/", "-") for i in re.split(r"[;,|]", r["OSM id(s)"]) if i.strip()]
        if any(i in osm_by_id for i in ids):
            skipped["OpenStreetMap row already listed"] += 1
            continue
        here = {"lat": float(r["Latitude"]), "lng": float(r["Longitude"])}
        near = min(ocm + osm, key=lambda o: distance_m(here, o))
        skipped["OpenStreetMap row next to a listed station"] += 1
        print(f"  skip {r['Row ID']} {r['Operator']} ({r['Name']}) = {near['id']} ({near['operator']}, {near['name']}) {distance_m(here, near):.0f} m")
        assert distance_m(here, near) <= SAME_NETWORK_M, f"{r['Row ID']} is a new OpenStreetMap station: rebuild osm-stations.json"
    added.sort(key=lambda s: s["id"])
    write("bee-stations.json", added)
    write("bee-flagged.json", flagged)
    replaced = {s["replaces"] for s in added if "replaces" in s}
    print(f"rows {len(rows)}, added {len(added)} (replacing {len(replaced)} bare pins), "
          f"skipped {sum(skipped.values())} {dict(skipped)}, flagged {len(flagged)}")
    assert len(rows) == len(added) + sum(skipped.values()) + len(flagged)


def self_check():
    combo = "CCS2/CHADEMO/TYPE2_AC (Combo (CCS-II + CHAdeMo + Type II)) 22/60 kW per gun x 2 chargers; BHARAT_DC001 (Bharat DC-001) 15 kW per gun x 1 charger"
    assert [(c["type"], c["kw"], c["count"]) for c in connectors(combo, 7)] == [
        ("CCS2", 60, 2), ("CHAdeMO", 60, 2), ("Type 2", 22, 2), ("Bharat DC-001", 15, 1)]
    assert {c["count"] for c in connectors(combo, 8)} == {None}
    assert connectors("CCS2 (CCS) 60 kW per gun x 1 charger", 2) == [{"type": "CCS2", "kw": 60, "count": 2}]
    assert address("OPP CHURCH, MAIN ROAD, 9443292222, , City=OKKUR, District=SIVAGANGA, State=Tamil Nadu", "OKKUR") == "OPP CHURCH, MAIN ROAD, Okkur"


if __name__ == "__main__":
    self_check()
    main(sys.argv[1])
