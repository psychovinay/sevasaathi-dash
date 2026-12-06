"""Local geocoding database for Mumbai, Thane, Kalyan, Dombivli, Navi Mumbai.
Calculates accurate geographical distances with Haversine formula.
No external API calls required, 100% free and reliable.
"""
from __future__ import annotations

import math
import re

# Comprehensive mapping of localities and pincodes in the Mumbai Metropolitan Region (MMR)
# Coordinates: (lat, lon)
GEO_DATABASE: dict[str, tuple[float, float]] = {
    # Kalyan
    "kalyan": (19.2403, 73.1305),
    "kalyan west": (19.2437, 73.1355),
    "kalyan east": (19.2312, 73.1412),
    "khadakpada": (19.2552, 73.1384),
    "gandhari": (19.2625, 73.1401),
    "chikanghar": (19.2480, 73.1320),
    "kolsewadi": (19.2270, 73.1430),
    "tisgaon": (19.2215, 73.1480),
    "katemanivali": (19.2240, 73.1450),
    "shahad": (19.2580, 73.1550),

    # Dombivli
    "dombivli": (19.2184, 73.0867),
    "dombivli east": (19.2150, 73.0950),
    "dombivli west": (19.2210, 73.0810),
    "manpada": (19.2080, 73.1020),
    "palava": (19.1820, 73.0840),
    "lodha palava": (19.1820, 73.0840),
    "koper": (19.2280, 73.0830),
    "thakurli": (19.2290, 73.1040),

    # Ulhasnagar / Ambernath / Badlapur
    "ulhasnagar": (19.2215, 73.1645),
    "ambernath": (19.1980, 73.1920),
    "badlapur": (19.1550, 73.2650),

    # Thane
    "thane": (19.2183, 72.9781),
    "thane west": (19.2050, 72.9720),
    "thane east": (19.1870, 72.9750),
    "ghodbunder road": (19.2650, 72.9340),
    "majiwada": (19.2170, 72.9830),
    "vartak nagar": (19.2120, 72.9640),
    "naupada": (19.1890, 72.9700),
    "panchpakhadi": (19.1940, 72.9640),
    "wagle estate": (19.1820, 72.9510),
    "kalwa": (19.1960, 72.9980),
    "mumbra": (19.1750, 73.0180),
    "diva": (19.1890, 73.0460),

    # Navi Mumbai
    "navi mumbai": (19.0330, 73.0297),
    "vashi": (19.0771, 72.9986),
    "kopar khairane": (19.1020, 73.0110),
    "ghansoli": (19.1240, 73.0120),
    "airoli": (19.1570, 72.9980),
    "nerul": (19.0330, 73.0160),
    "belapur": (19.0180, 73.0390),
    "cbd belapur": (19.0180, 73.0390),
    "kharghar": (19.0470, 73.0690),
    "panvel": (18.9894, 73.1175),
    "kamothe": (19.0200, 73.0880),
    "seawoods": (19.0170, 73.0170),
    "sanpada": (19.0650, 73.0120),

    # Mumbai City & Suburbs
    "mumbai": (19.0760, 72.8777),
    "mulund": (19.1726, 72.9565),
    "mulund west": (19.1750, 72.9510),
    "mulund east": (19.1710, 72.9610),
    "bhandup": (19.1480, 72.9370),
    "kanjurmarg": (19.1290, 72.9280),
    "vikhroli": (19.1110, 72.9280),
    "ghatkopar": (19.0860, 72.9090),
    "vidyavihar": (19.0790, 72.8970),
    "kurla": (19.0650, 72.8790),
    "sion": (19.0430, 72.8630),
    "dadar": (19.0178, 72.8478),
    "bandra": (19.0596, 72.8295),
    "andheri": (19.1136, 72.8697),
    "andheri east": (19.1170, 72.8680),
    "andheri west": (19.1210, 72.8340),
    "borivali": (19.2307, 72.8567),
    "kandivali": (19.2045, 72.8522),
    "malad": (19.1860, 72.8485),
    "goregaon": (19.1550, 72.8490),
    "jogeshwari": (19.1350, 72.8510),
    "powai": (19.1176, 72.9060),
    "chembur": (19.0522, 72.8994),

    # PIN codes
    "421301": (19.2437, 73.1355),  # Kalyan West
    "421306": (19.2312, 73.1412),  # Kalyan East
    "421201": (19.2150, 73.0950),  # Dombivli East
    "421202": (19.2210, 73.0810),  # Dombivli West
    "421204": (19.2080, 73.1020),  # Manpada / Palava
    "400601": (19.2050, 72.9720),  # Thane West
    "400602": (19.1940, 72.9640),  # Thane West (Panchpakhadi)
    "400603": (19.1870, 72.9750),  # Thane East
    "400604": (19.1820, 72.9510),  # Wagle Estate
    "400605": (19.1960, 72.9980),  # Kalwa
    "400612": (19.1750, 73.0180),  # Mumbra
    "400703": (19.0771, 72.9986),  # Vashi
    "400705": (19.0180, 73.0390),  # Belapur
    "400708": (19.1570, 72.9980),  # Airoli
    "410210": (19.0470, 73.0690),  # Kharghar
    "410206": (18.9894, 73.1175),  # Panvel
    "400080": (19.1726, 72.9565),  # Mulund
    "400078": (19.1480, 72.9370),  # Bhandup
    "400076": (19.1176, 72.9060),  # Powai
    "400071": (19.0522, 72.8994),  # Chembur
    "400069": (19.1136, 72.8697),  # Andheri East
    "400053": (19.1210, 72.8340),  # Andheri West
    "400092": (19.2307, 72.8567),  # Borivali
}


def geocode_address(area: str | None = None, city: str | None = None, pincode: str | None = None) -> tuple[float, float] | None:
    """Attempts to geocode an address using the local MMR knowledge base.
    Checks pincode first, then specific area, then city.
    Returns None if not found, allowing callers to handle invalid/unknown areas gracefully.
    """
    if pincode:
        cleaned_pin = pincode.strip()
        if cleaned_pin in GEO_DATABASE:
            return GEO_DATABASE[cleaned_pin]

    if area:
        cleaned_area = area.strip().lower()
        if cleaned_area in GEO_DATABASE:
            return GEO_DATABASE[cleaned_area]
        
        # Check partial tokens
        for key, coords in GEO_DATABASE.items():
            if not key.isdigit() and (key in cleaned_area or cleaned_area in key):
                return coords

    if city:
        cleaned_city = city.strip().lower()
        if cleaned_city in GEO_DATABASE:
            return GEO_DATABASE[cleaned_city]

    # Return None if not found
    return None


def calculate_haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculates great-circle distance between two points in Kilometers.
    """
    R = 6371.0  # Earth's radius in KM

    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(R * c, 2)
