
import json
import random
import sys
from datetime import datetime, timedelta, timezone

# -----------------------------------------
# CONFIGURATION
# -----------------------------------------

IN_FILE = r"D:\Somaiya MCA\Projects\urlshortner\tests\uuids.txt"
OUT_FILE = r"D:\Somaiya MCA\Projects\urlshortner\tests\click_data.json"

RECORDS_PER_KEY = 100
FK_FIELD = "url_id"
DAYS_RANGE = 90

# -----------------------------------------
# DEVICE, OS AND BROWSER PROFILES
# -----------------------------------------

PROFILES = [
    ("Mobile", "Android", ["Chrome", "Firefox", "Samsung Internet", "Opera"]),
    ("Mobile", "iOS", ["Safari", "Chrome", "Firefox"]),
    ("Desktop", "Windows", ["Chrome", "Edge", "Firefox", "Opera"]),
    ("Desktop", "macOS", ["Safari", "Chrome", "Firefox"]),
    ("Desktop", "Linux", ["Chrome", "Firefox"]),
    ("Tablet", "iPadOS", ["Safari", "Chrome"]),
    ("Tablet", "Android", ["Chrome", "Samsung Internet"]),
]

WEIGHTS = [30, 22, 22, 10, 4, 6, 6]

# -----------------------------------------
# SYNTHETIC LOCATION DATA
# -----------------------------------------

LOCATIONS = [
    ("Mumbai", "India"),
    ("Pune", "India"),
    ("Delhi", "India"),
    ("Bengaluru", "India"),
    ("Hyderabad", "India"),
    ("Chennai", "India"),
    ("Ahmedabad", "India"),
    ("Kolkata", "India"),
    ("Jaipur", "India"),
    ("Nagpur", "India"),
    ("London", "United Kingdom"),
    ("New York", "United States"),
    ("Toronto", "Canada"),
    ("Dubai", "United Arab Emirates"),
    ("Singapore", "Singapore"),
    ("Sydney", "Australia"),
    ("Berlin", "Germany"),
    ("Tokyo", "Japan"),
]

# -----------------------------------------
# GENERATE TEST IP ADDRESS
# -----------------------------------------

def random_ip():
    """
    Uses reserved documentation IP ranges.
    These are synthetic test addresses, not real visitor IPs.
    """

    ranges = [
        (192, 0, 2),
        (198, 51, 100),
        (203, 0, 113)
    ]

    a, b, c = random.choice(ranges)
    d = random.randint(1, 254)

    return f"{a}.{b}.{c}.{d}"


# -----------------------------------------
# GENERATE RANDOM TIMESTAMP
# -----------------------------------------

def random_time(days=DAYS_RANGE):
    now = datetime.now(timezone.utc)

    random_seconds = random.randint(0, days * 86400)

    timestamp = now - timedelta(seconds=random_seconds)

    return timestamp.strftime("%Y-%m-%dT%H:%M:%SZ")


# -----------------------------------------
# LOAD URL UUIDS
# -----------------------------------------

try:
    with open(IN_FILE, "r", encoding="utf-8") as file:
        keys = [line.strip() for line in file if line.strip()]

except FileNotFoundError:
    print("Error: UUID input file not found:", IN_FILE)
    sys.exit(1)


if not keys:
    print("No URL UUIDs found in the input file.")
    sys.exit(1)


# Remove duplicate UUIDs
keys = list(dict.fromkeys(keys))

print("Total unique URL IDs:", len(keys))


# -----------------------------------------
# GENERATE ANALYTICS RECORDS
# -----------------------------------------

records = []

for key in keys:

    for _ in range(RECORDS_PER_KEY):

        device, os_name, browsers = random.choices(
            PROFILES,
            weights=WEIGHTS
        )[0]

        city, country = random.choice(LOCATIONS)

        records.append({

            FK_FIELD: key,

            "ip_address": random_ip(),

            "os": os_name,

            "device": device,

            "browser": random.choice(browsers),

            "city": city,

            "country": country,

            "created_at": random_time()

        })


# -----------------------------------------
# SORT RECORDS
# -----------------------------------------

records.sort(
    key=lambda record: (
        record[FK_FIELD],
        record["created_at"]
    )
)


# -----------------------------------------
# SAVE JSON FILE
# -----------------------------------------

with open(OUT_FILE, "w", encoding="utf-8") as file:

    json.dump(
        records,
        file,
        indent=2
    )


# -----------------------------------------
# SUMMARY
# -----------------------------------------

print("\nAnalytics data generated successfully!")

print("-----------------------------------")
print("Unique URLs:", len(keys))
print("Clicks per URL:", RECORDS_PER_KEY)
print("Total click records:", len(records))
print("Location fields: city, country")
print("Timestamp range: Last", DAYS_RANGE, "days")
print("Output file:", OUT_FILE)
print("-----------------------------------")
