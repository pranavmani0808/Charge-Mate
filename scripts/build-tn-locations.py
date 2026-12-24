"""Check every Tamil Nadu pin against OpenStreetMap and write src/lib/tn-locations.json.

Usage: python3 scripts/build-tn-locations.py <map folder> [station list csv]
Run fetch-tn-map.py first for the map folder. Needs: pip install shapely rapidfuzz pyshp
With the original Tamil Nadu list (the input of build-bee-stations.py) it also spots stations that two sources list.

No pin is moved and no coordinate is made up: pins stay as the source published them. For each station the file
gives the nearest village or area, the road the pin stands on, and how far the pin could be checked:
  map       VERIFIED, the only level the app shows: a second, separate source puts the same site within 100 m of the pin.
            That is a fuel station, showroom or charger of the same company, the venue named in the listing, a second
            listing of the same network, or a plus code in the address
  address   the village, area or road in the listed address is at the pin
  area      the address only fits the wider area (within 15 km)
  unchecked nothing to compare with; "why" says what is missing
Moving every pin 1 to 5 km at random and checking again shows how often a wrong pin would pass: see chance_rate().
It also writes src/lib/tn-amenities.json: named places to eat, tea and coffee places, food courts and public toilets
mapped within 200 m of a verified station, with the distance. A missing entry means unknown, never "no".
The output holds OpenStreetMap names, so it is ODbL 1.0, apart from the station files. Overture places are from Meta,
Microsoft, Foursquare, AllThePlaces and others (CDLA-Permissive-2.0, Apache-2.0, CC0).
"""
import collections, csv, json, math, os, pickle, random, re, sys

import shapely
from rapidfuzz import fuzz, process
from shapely.affinity import scale

from india import distance_m

LIB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "lib")
FUEL = {
    "BPCL": r"bharat|bpcl|\bbp\b", "IOCL": r"indian ?oil|iocl|\bioc\b", "HPCL": r"hindustan|hpcl|\bhp\b",
}
COMPANY = {"BPCL": "a Bharat Petroleum", "IOCL": "an Indian Oil", "HPCL": "a Hindustan Petroleum"}
SAME_NETWORK = {"eDrive BPCL (IN)": "BPCL", "Bharat Petroleum eDrive": "BPCL", "HP eCharge": "HPCL"}
LIST_NAMES = {"Ather": "Ather Grid", "Zeon charging": "Zeon Charging", "Reliance BP": "JIO BP Pulse (India)",
              "EESL": "EESL (IN)", "KAZAM": "Kazam", "OLA": "Ola Electric"}
SAME_SITE_M, ROAD_M, ON_ROAD_M, VILLAGE_M, AREA_M = 100, 150, 60, 3000, 15000
AMENITY_M, AMENITIES_EACH = 200, 2
# Names a network's own showroom, service centre or charger carries on the map
NETWORK_NAMES = {
    "Ather Grid": r"\bather\b", "Zeon Charging": r"\bzeon\b", "Relux Electric (India)": r"\brelux\b", "Statiq (IN)": r"\bstatiq\b",
    "Vida": r"\bvida\b", "JIO BP Pulse (India)": r"jio-?\s?bp", "Shell Recharge (IN)": r"\bshell\b", "Kazam": r"\bkazam\b",
}
NOT_FUEL = r"gas agenc|indane|bharat ?gas|hp ?gas|\blpg\b|cylinder|vayu"
FOOD = r"restaurant|bakery|indian_sweets_shop|diner|sandwich_shop|delicatessen|cafeteria"
TEA = r"^(cafe|coffee_shop|tea_room|coffee_roastery)$"
# Words too common in venue names to tell one venue from another
VENUE_WORDS = """restaurant hotels veg vegetarian bhavan cafe charging charger electric vehicle fuels fuel pump parking mall
showroom motors motor private limited store shop office tower complex center centre park resort resorts mobility energy
circle green chennai coimbatore madurai""".split()
# Words that name no place on their own
GENERIC = """village taluk district road main street nagar salai north south east west colony estate bazaar market city town
post dealer dealers indian indianoil oil petrol bunk agencies agency bharat petroleum anna gandhi new old kovil temple college
school hospital hotel bus stand stop highway national state junction bypass bye pass industrial railway station tamil nadu block
ward india service corporation adhoc limited survey near opposite complex nadu the from fuels express grand trunk outer inner
ring cross first second third link high""".split()
TWO_WORDS = """gandhi nagar|anna nagar|main road|bus stand|housing board|bharathi nagar|nehru nagar|mgr nagar|kamaraj nagar
|srinivasa nagar|east street|west street|north street|south street|main street|bazaar street|railway station|industrial estate|trunk road""".replace("\n", "").split("|")
SPELLINGS = [("zh", "l"), ("oo", "u"), ("ou", "u"), ("ee", "i"), ("ea", "i"), ("aa", "a"), ("th", "t"), ("dh", "d"), ("sh", "s"),
             ("ch", "s"), ("kh", "k"), ("gh", "g"), ("bh", "b"), ("ph", "p"), ("w", "v"), ("ck", "k"), ("c", "k"), ("y ", "i "), ("ng", "n")]
PLUS = "23456789CFGHJMPQRVWX"


def sound(text):
    """One spelling for the many ways Tamil names are written in English."""
    text = re.sub(r"[^a-z ]+", " ", text.lower())
    for a, b in SPELLINGS:
        text = text.replace(a, b)
    return re.sub(r"\s+", " ", re.sub(r"(.)\1+", r"\1", text)).strip()


SKIP = {sound(w) for w in GENERIC + TWO_WORDS}


def phrases(text):
    """Runs of one to three words of an address, also joined up, that could name a place."""
    out = set()
    for part in re.split(r"[,/().\-&;:|]", text or ""):
        words = sound(part).split()
        for i in range(len(words)):
            for n in (1, 2, 3):
                run = words[i:i + n]
                if len(run) == n and not all(w in SKIP for w in run):
                    out |= {p for p in (" ".join(run), "".join(run) if len("".join(run)) >= 7 else "") if len(p) >= 5 and p not in SKIP}
    return out


def plus_code_pin(address, s):
    """The point a plus code in the address stands for. Short codes repeat every degree, so the pin picks the degree."""
    m = re.search(rf"(?<![A-Z0-9])([{PLUS}]{{4}})\+([{PLUS}]{{2}})[{PLUS}]?(?![A-Z0-9])", (address or "").upper())
    if not m:
        return None
    d = [PLUS.index(c) for c in m[1] + m[2]]
    part = [d[k] / 20 + d[k + 2] / 400 + d[k + 4] / 8000 + 1 / 16000 for k in (0, 1)]
    return {"lat": round(s["lat"] - part[0]) + part[0], "lng": round(s["lng"] - part[1]) + part[1]}


class Places:
    def __init__(self, rows):
        self.by_sound, self.points = collections.defaultdict(list), []
        for x in rows:
            kind = x["class"] or x["subtype"]
            if x["subtype"] in ("county", "region") or not x["names"]:
                continue
            english = [v for k, v in x["names"]["common"] or [] if k == "en"]
            names = [n for n in english + [x["names"]["primary"]] if n and re.fullmatch(r"[\w\s.'()&-]+", n) and not re.search(r"[\u0900-\u0dff]", n)]
            if not names or re.match(r"ward \d", names[0], re.I):
                continue
            p = shapely.from_wkb(x["geometry"]).centroid
            place = {"name": names[0], "kind": kind, "lat": p.y, "lng": p.x}
            self.points.append(place)
            for key in {sound(n) for n in names}:
                if len(key) >= 5 and key not in SKIP:
                    self.by_sound[key].append(place)
        self.initial = collections.defaultdict(list)
        for key in self.by_sound:
            self.initial[key[0]].append(key)
        self.tree = shapely.STRtree([shapely.Point(p["lng"], p["lat"]) for p in self.points])
        self.towns = {k for k, ps in self.by_sound.items() if any(p["kind"] in ("city", "town") for p in ps)}
        self.found = {}

    def named(self, phrase):
        if phrase not in self.found:
            keys = {phrase} & self.by_sound.keys()
            if len(phrase) >= 7:
                keys |= {k for k, _, _ in process.extract(phrase, self.initial[phrase[0]], scorer=fuzz.ratio, score_cutoff=88, limit=6)}
            self.found[phrase] = [p for k in keys for p in self.by_sound[k]]
        return self.found[phrase]

    def near(self, s, metres):
        idx = self.tree.query(shapely.Point(s["lng"], s["lat"]).buffer(metres / 108000))
        hits = sorted(((distance_m(s, self.points[i]), int(i)) for i in idx))
        return [(d, self.points[i]) for d, i in hits if d <= metres]


class Roads:
    K, M = math.cos(math.radians(11)), 111195

    def __init__(self, rows):
        self.rows = rows
        self.lines = [scale(shapely.from_wkb(x["geometry"]), self.K, 1, origin=(0, 0)) for x in rows]
        self.tree = shapely.STRtree(self.lines)

    def near(self, s, metres):
        p = shapely.Point(s["lng"] * self.K, s["lat"])
        hits = sorted((self.lines[i].distance(p) * self.M, int(i)) for i in self.tree.query(p.buffer(metres / self.M)))
        return [(d, *self.label(self.rows[i])) for d, i in hits if d <= metres]

    @staticmethod
    def label(x):
        names = x["names"] or {}
        name = dict(names.get("common") or []).get("en") or names.get("primary")
        if name and re.search(r"[\u0900-\u0dff]", name):
            name = None
        refs = set()
        for r in x["routes"] or []:
            number = re.fullmatch(r"(?:NH|SH)?[ -]?(\d+[A-Z]?)", r["ref"] or "")
            if number and (r["network"] or "").startswith(("IN:NH", "IN:SH")):
                refs.add(f"{r['network'][3:5]} {number[1]}")
        return name, sorted(refs)


def road_label(roads):
    for d, name, refs in roads:
        if d > ON_ROAD_M:
            break
        # Route titles such as "Salem Villupuram" say less than the highway number
        if name and refs and not re.search(r"road|salai|street|highway|bypass|expressway", name, re.I):
            name = None
        if name or refs:
            return f"{name} ({refs[0]})" if name and refs and refs[0] not in name else name or refs[0]
    return None


def fuel_company(tags):
    text = " ".join(tags.get(k, "") for k in ("brand", "operator", "name", "brand:en", "name:en")).lower()
    if re.search("jio|reliance", text):  # Jio-bp is another network
        return None
    hits = [c for c, pattern in FUEL.items() if re.search(pattern, text)]
    return hits[0] if len(hits) == 1 else None


class Shops:
    """Businesses on Overture Maps: fuel stations, showrooms, hotels, places to eat."""

    def __init__(self, rows, places):
        self.rows = [x for x in rows if x["confidence"] >= 0.5 and x["operating_status"] != "permanently_closed"]
        self.tree = shapely.STRtree(shapely.points([x["lng"] for x in self.rows], [x["lat"] for x in self.rows]))
        self.common = SKIP | {sound(w) for w in VENUE_WORDS} | places.by_sound.keys()

    def near(self, s, metres):
        idx = self.tree.query(shapely.Point(s["lng"], s["lat"]).buffer(metres / 105000))
        hits = sorted((distance_m(s, self.rows[i]), int(i)) for i in idx)
        return [(d, self.rows[i]) for d, i in hits if d <= metres]

    def telling(self, text):
        return {w for w in sound(text).split() if len(w) >= 4 and w not in self.common}

    def proof(self, s):
        """A business at the pin that shows the station is there, or None."""
        company = SAME_NETWORK.get(s["operator"], s["operator"])
        network = NETWORK_NAMES.get(company)
        text = f"{s.get('name') or ''},{s.get('address') or ''}"
        parts = [p for p in re.split(r"[,/()|;:]| - |\bopp\b|\bnear\b", text, flags=re.I) if p.strip()]
        for d, x in self.near(s, SAME_SITE_M):
            name = x["name"]
            if company in FUEL and re.search("gas_station|fuel", x["kind"]) and not re.search(NOT_FUEL, name, re.I):
                if fuel_company({"name": name, "brand": x["brand"] or ""}) == company:
                    return f"{COMPANY[company]} fuel station", x
            if network and re.search(network, name, re.I):
                return name, x
            words = self.telling(name)
            if words and any(words & self.telling(p) and fuzz.token_sort_ratio(sound(p), sound(name)) >= 85 for p in parts):
                return f"{name}, named in the listing,", x
        return None


def verify(s, fuel, second, shops, chargers):
    """Second source for the exact site, or None."""
    code = plus_code_pin(s.get("address"), s)
    company = SAME_NETWORK.get(s["operator"], s["operator"])
    if code and distance_m(s, code) <= SAME_SITE_M:
        return {"why": "The plus code in the address is at this pin"}
    pump = min(((distance_m(s, f), f["id"]) for f in fuel[company]), default=(1e9, None)) if company in fuel else (1e9, None)
    if pump[0] <= SAME_SITE_M:
        return {"why": f"OpenStreetMap has {COMPANY[company]} fuel station at this pin", "osm": pump[1]}
    if s["id"] in second:
        return {"why": "A second station list puts the same network at this pin"}
    found = shops.proof(s)
    if found:
        return {"why": f"Overture Maps has {found[0]} at this pin"}
    network = NETWORK_NAMES.get(company) or FUEL.get(company)
    if network and not s["id"].startswith("osm-"):
        for c in chargers:
            if distance_m(s, c) <= SAME_SITE_M and re.search(network, c["name"], re.I):
                return {"why": "OpenStreetMap has a charger of the same network at this pin"}
    return None


def chance_rate(rows, *sources):
    """How many pins would still pass after a move of 1 to 5 km in a random direction."""
    random.seed(7)
    passed = 0
    for s in rows:
        angle, far = random.random() * 2 * math.pi, random.uniform(1, 5) / 111.2
        moved = {**s, "lat": s["lat"] + far * math.sin(angle), "lng": s["lng"] + far * math.cos(angle) / math.cos(math.radians(11))}
        passed += bool(verify(moved, sources[0], set(), *sources[1:]))
    return passed


def amenities(s, shops, toilets):
    out = []
    for kind, pattern in (("food court", "^food_court$"), ("food", FOOD), ("cafe", TEA)):
        seen = set()
        for d, x in shops.near(s, AMENITY_M):
            # Some places filed as food courts are single shops, so the name has to say it too
            court = x["kind"] == "food_court" and re.search(r"food ?(court|street|plaza)", x["name"], re.I)
            group = "restaurant" if x["kind"] == "food_court" and not court else x["kind"]
            if x["confidence"] >= 0.7 and re.search(pattern, group) and x["name"].lower() not in seen and len(seen) < AMENITIES_EACH:
                seen.add(x["name"].lower())
                out.append({"kind": kind, "name": x["name"], "m": max(10, round(d, -1))})
    near = sorted((distance_m(s, t), t["kind"], t["name"]) for t in toilets if abs(t["lat"] - s["lat"]) < 0.003)
    for kind, count in (("restroom", 1), ("food court", 1)):
        out += [{"kind": kind, "name": n, "m": max(10, round(d, -1))} for d, k, n in near if k == kind and d <= AMENITY_M][:count]
    return [{**a, "m": int(a["m"])} for a in out]


def check(s, places, roads, proof):
    address = s.get("address") or ""
    here = roads.near(s, ROAD_M)
    named = [(distance_m(s, p), p) for phrase in phrases(address) for p in places.named(phrase)]
    named.sort(key=lambda h: h[0])
    local = next(((d, p) for d, p in named if d <= VILLAGE_M and p["kind"] != "city"), None)
    around = places.near(s, VILLAGE_M)
    # A town in the address says less than the village the pin is in, unless the pin is in the middle of that town
    named_here = local if local and (local[1]["kind"] != "town" or local[0] <= 1000) else None
    pick = named_here or next(((d, p) for d, p in around if p["kind"] != "microhood"), None)
    out = {"place": pick[1]["name"] if pick else None, "road": road_label(here)}

    if proof:
        return {**out, "check": "map", **proof}

    if local:
        return {**out, "check": "address", "why": f"{local[1]['name']}, named in the address, is {max(local[0], 100) / 1000:.1f} km from this pin"}
    said = {w for w in phrases(address) if " " not in w}
    in_area = bool(named and named[0][0] <= AREA_M)
    # "Coimbatore" alone fits every road of the city, so a road needs two shared words or one that is not a town
    shared = lambda name: {w for w in sound(name).split() if w in said}
    street = next((name for d, name, _ in here if name and (len(shared(name)) >= 2 or shared(name) - places.towns)), None)
    if street and in_area:
        return {**out, "check": "address", "why": f"{street}, named in the address, runs past this pin"}
    if in_area:
        return {**out, "check": "area", "why": f"The address only places it around {named[0][1]['name']}, {named[0][0] / 1000:.0f} km from this pin"}
    if not phrases(address):
        why = "The listing gives no usable address"
    elif named and all(p["kind"] in ("city", "town") for _, p in named):
        why = "The address names only a larger town, or a village OpenStreetMap does not have under that spelling"
    else:
        why = "OpenStreetMap does not have the place in the address under that spelling"
    return {**out, "check": "unchecked", "why": why}


def load(name):
    return json.load(open(os.path.join(LIB, name), encoding="utf-8"))


def write(name, rows):
    with open(os.path.join(LIB, name), "w", encoding="utf-8") as f:
        f.write("{\n" + ",\n".join(f"{json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}" for k, v in sorted(rows.items())) + "\n}\n")


def two_sources(rows, path):
    """Stations of the same network that the government list and a map listing put within 100 m of each other."""
    if not path:
        return set()
    listed = [{"operator": LIST_NAMES.get(r["Operator"], r["Operator"]), "lat": float(r["Latitude"]), "lng": float(r["Longitude"])}
              for r in csv.DictReader(open(path, encoding="utf-8-sig")) if r["BEE record id"]]
    others = [s for s in rows if not s["id"].startswith("bee-")]
    near = lambda s, group: any(SAME_NETWORK.get(o["operator"], o["operator"]) == SAME_NETWORK.get(s["operator"], s["operator"])
                                and distance_m(s, o) <= SAME_SITE_M for o in group)
    return ({s["id"] for s in others if s["operator"] and near(s, listed)}
            | {s["id"] for s in rows if s["id"].startswith("bee-") and near(s, others)})


def main(folder, station_list=None):
    pick = lambda name: pickle.load(open(os.path.join(folder, name), "rb"))
    bee, hidden = load("bee-stations.json"), load("wrong-pins.json")
    replaced = {s.get("replaces") for s in bee}
    rows = [s for s in bee + load("ocm-stations.json") + load("osm-stations.json")
            if s.get("state", "Tamil Nadu") == "Tamil Nadu" and s["id"] not in replaced]
    places, roads = Places(pick("places.pkl")), Roads(pick("roads.pkl"))
    fuel, squares = collections.defaultdict(list), 0
    for name in sorted(os.listdir(folder)):
        if re.fullmatch(r"fuel_.*\.json", name):
            squares += 1
            for e in json.load(open(os.path.join(folder, name), encoding="utf-8"))["elements"]:
                at, company = e.get("center", e), fuel_company(e.get("tags", {}))
                if company:
                    fuel[company].append({"id": f"{e['type']}/{e['id']}", "lat": at["lat"], "lng": at["lon"]})
    second = two_sources(rows, station_list)
    shops = Shops(pick("shops.pkl"), places)
    chargers, toilets = [], []
    for e in json.load(open(os.path.join(folder, "osm_points.json"), encoding="utf-8"))["elements"]:
        at, tags = e.get("center", e), e["tags"]
        name = tags.get("name:en") or tags.get("name") or ""
        point = {"lat": at["lat"], "lng": at["lon"]}
        if tags["amenity"] == "charging_station":
            chargers.append({**point, "name": " ".join(tags.get(k, "") for k in ("name", "operator", "brand", "network"))})
        elif tags.get("access") not in ("private", "no", "customers", "permit"):
            kind = "restroom" if tags["amenity"] == "toilets" else "food court"
            toilets.append({**point, "kind": kind, "name": "Public toilet" if kind == "restroom" else name or "Food court"})
    proofs = {s["id"]: verify(s, fuel, second, shops, chargers) for s in rows}
    out = {s["id"]: {k: v for k, v in check(s, places, roads, proofs[s["id"]]).items() if v} for s in rows}
    write("tn-locations.json", out)
    verified = [s for s in rows if proofs[s["id"]] and s["id"] not in hidden]
    near = {s["id"]: a for s in verified if (a := amenities(s, shops, toilets))}
    write("tn-amenities.json", near)
    print(f"{len(verified)} verified; after a random move of 1 to 5 km {chance_rate(rows, fuel, shops, chargers)} of {len(rows)} would pass")
    kinds = collections.Counter(k for a in near.values() for k in {x["kind"] for x in a})
    print(f"{len(near)} verified stations with a known amenity within {AMENITY_M} m: {dict(kinds)}")
    shown = [v for k, v in out.items() if k not in hidden]
    print(f"{squares} fuel squares, {({c: len(v) for c, v in fuel.items()})}, {len(second)} in two lists")
    print(f"{len(shown)} shown stations:", dict(collections.Counter(v["check"] for v in shown)))
    print("with a place:", sum("place" in v for v in shown), " with a road:", sum("road" in v for v in shown))


def self_check():
    assert sound("Kancheepuram") == sound("Kanchipuram") and sound("Thiruvallur") == sound("Tiruvalur")
    assert "main road" not in phrases("Main Road") and sound("Ariyalur") in phrases("OPP CHURCH, ARIYALUR")
    pin = plus_code_pin("35QF+7V6, Mogappair", {"lat": 13.0882, "lng": 80.1747})
    assert distance_m(pin, {"lat": 13.088284, "lng": 80.174713}) < 30
    assert fuel_company({"brand": "Bharat Petroleum"}) == "BPCL" and fuel_company({"name": "HP Petrol Bunk"}) == "HPCL"
    assert fuel_company({"name": "Jio-bp"}) is None


if __name__ == "__main__":
    self_check()
    main(*sys.argv[1:])
