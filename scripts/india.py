"""Shared helpers for the station builders: state lookup, town spelling and distance.

State outlines: DataMeet "States/Admin2" shapefile (CC BY 4.0), https://github.com/datameet/maps
Needs: pip install shapely pyshp
"""
import math, re

import shapefile
from shapely.geometry import Point, shape
from shapely.prepared import prep

STATE_NAMES = {"Andaman & Nicobar": "Andaman and Nicobar Islands", "Jammu & Kashmir": "Jammu and Kashmir"}
# One current English spelling per city, so a city filter does not split its stations.
TOWNS = {
    "bangalore": "Bengaluru", "bengalore": "Bengaluru", "banglore": "Bengaluru", "mysore": "Mysuru",
    "mangalore": "Mangaluru", "hubli": "Hubballi", "belgaum": "Belagavi", "calicut": "Kozhikode",
    "trivandrum": "Thiruvananthapuram", "cochin": "Kochi", "ernakulam": "Kochi", "trichur": "Thrissur",
    "gurgaon": "Gurugram", "bombay": "Mumbai", "madras": "Chennai", "trichy": "Tiruchirappalli",
    "udhagamandalam": "Ooty", "thoothukudi": "Tuticorin", "pondicherry": "Puducherry", "new delhi": "Delhi",
    "tirupur": "Tiruppur", "vizag": "Visakhapatnam", "vishakhapatnam": "Visakhapatnam", "alleppey": "Alappuzha", "palghat": "Palakkad",
}


def distance_m(a, b):
    r = math.pi / 180
    h = (math.sin((b["lat"] - a["lat"]) * r / 2) ** 2
         + math.cos(a["lat"] * r) * math.cos(b["lat"] * r) * math.sin((b["lng"] - a["lng"]) * r / 2) ** 2)
    return 12742000 * math.asin(math.sqrt(h))


def town_name(raw):
    town = re.sub(r"\s+", " ", raw or "").strip(" ,.")
    return TOWNS.get(town.lower(), town.title() if town.islower() or town.isupper() else town)


class States:
    def __init__(self, shp_path):
        rows = shapefile.Reader(shp_path, encoding="latin1").shapeRecords()
        self.shapes = [(STATE_NAMES.get(r.record[0], r.record[0]), shape(r.shape.__geo_interface__)) for r in rows]
        self.prepared = [(name, prep(g)) for name, g in self.shapes]

    def at(self, lat, lng):
        """State containing the point; within ~2 km of an outline (coast, border) the nearest one; else None."""
        p = Point(lng, lat)
        inside = next((name for name, g in self.prepared if g.contains(p)), None)
        if inside:
            return inside
        d, name = min((g.distance(p), name) for name, g in self.shapes)
        return name if d < 0.02 else None
