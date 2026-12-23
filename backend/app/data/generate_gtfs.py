"""
Generates a small, realistic GTFS-style dataset for a Delhi Metro
last-mile bus feeder network. Run once to populate stops.csv, routes.csv,
trips.csv and stop_times.csv inside this folder.

    python generate_gtfs.py
"""
import csv
import os
import random

random.seed(42)

HERE = os.path.dirname(os.path.abspath(__file__))

# ---------------------------------------------------------------------------
# 1. STOPS  (real Delhi Metro station names used as feeder-bus anchor stops)
# ---------------------------------------------------------------------------
STOPS = [
    # stop_id, stop_name, lat, lon, line_color
    ("S01", "Rajiv Chowk",         28.6328, 77.2197, "#FFC800"),
    ("S02", "Kashmere Gate",       28.6675, 77.2280, "#FFC800"),
    ("S03", "Chandni Chowk",       28.6506, 77.2303, "#FFC800"),
    ("S04", "Connaught Place",     28.6315, 77.2167, "#FFC800"),
    ("S05", "Karol Bagh",          28.6514, 77.1906, "#0057B7"),
    ("S06", "Rajouri Garden",      28.6461, 77.1211, "#0057B7"),
    ("S07", "Dwarka Sector 21",    28.5522, 77.0589, "#0057B7"),
    ("S08", "Janakpuri West",      28.6299, 77.0827, "#0057B7"),
    ("S09", "Hauz Khas",           28.5433, 77.2066, "#D6006C"),
    ("S10", "INA",                 28.5745, 77.2093, "#D6006C"),
    ("S11", "AIIMS",               28.5672, 77.2100, "#D6006C"),
    ("S12", "Saket",               28.5245, 77.2103, "#D6006C"),
    ("S13", "Nehru Place",         28.5487, 77.2513, "#00C48C"),
    ("S14", "Lajpat Nagar",        28.5677, 77.2434, "#00C48C"),
    ("S15", "Kalkaji Mandir",      28.5504, 77.2591, "#00C48C"),
    ("S16", "Govindpuri",          28.5382, 77.2607, "#00C48C"),
    ("S17", "Rohini Sector 18",    28.7137, 77.1065, "#B14FFF"),
    ("S18", "Netaji Subhash Place",28.6957, 77.1522, "#B14FFF"),
    ("S19", "Vasant Vihar",        28.5581, 77.1587, "#FF3D68"),
    ("S20", "Munirka",             28.5535, 77.1729, "#FF3D68"),
]

# ---------------------------------------------------------------------------
# 2. ROUTES  (5 feeder corridors, mirroring metro line colors)
# ---------------------------------------------------------------------------
ROUTES = [
    ("R1", "Yellow Feeder 1", ["S01", "S04", "S03", "S02"], "#FFC800"),
    ("R2", "Blue Feeder 2",   ["S05", "S06", "S08", "S07"], "#0057B7"),
    ("R3", "Magenta Feeder 3",["S09", "S11", "S10", "S12"], "#D6006C"),
    ("R4", "Green Feeder 4",  ["S14", "S13", "S15", "S16"], "#00C48C"),
    ("R5", "Pink Feeder 5",   ["S17", "S18", "S20", "S19"], "#B14FFF"),
]

# Average minutes between consecutive stops on a corridor (varies a little)
def segment_minutes():
    return random.randint(6, 14)

# ---------------------------------------------------------------------------
# 3. TRIPS + STOP_TIMES  (trips every 20-40 min from 06:00 to 23:00, both directions)
# ---------------------------------------------------------------------------
def build():
    stops_path = os.path.join(HERE, "stops.csv")
    routes_path = os.path.join(HERE, "routes.csv")
    trips_path = os.path.join(HERE, "trips.csv")
    stop_times_path = os.path.join(HERE, "stop_times.csv")

    with open(stops_path, "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["stop_id", "stop_name", "stop_lat", "stop_lon", "line_color"])
        w.writerows(STOPS)

    with open(routes_path, "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["route_id", "route_long_name", "route_color"])
        for route_id, name, _, color in ROUTES:
            w.writerow([route_id, name, color])

    trip_rows = []
    stop_time_rows = []
    trip_counter = 1

    for route_id, name, stop_sequence, color in ROUTES:
        directions = [stop_sequence, list(reversed(stop_sequence))]
        for direction_id, seq in enumerate(directions):
            minute_of_day = 6 * 60  # 06:00
            while minute_of_day <= 23 * 60:
                trip_id = f"T{trip_counter:04d}"
                trip_counter += 1
                trip_rows.append([trip_id, route_id, direction_id])

                t = minute_of_day
                for stop_seq, stop_id in enumerate(seq, start=1):
                    hh = (t // 60) % 24
                    mm = t % 60
                    arrival = f"{hh:02d}:{mm:02d}:00"
                    stop_time_rows.append([trip_id, arrival, arrival, stop_id, stop_seq])
                    t += segment_minutes()

                minute_of_day += random.randint(20, 40)

    with open(trips_path, "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["trip_id", "route_id", "direction_id"])
        w.writerows(trip_rows)

    with open(stop_times_path, "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["trip_id", "arrival_time", "departure_time", "stop_id", "stop_sequence"])
        w.writerows(stop_time_rows)

    print(f"Generated {len(STOPS)} stops, {len(ROUTES)} routes, "
          f"{len(trip_rows)} trips, {len(stop_time_rows)} stop_times.")


if __name__ == "__main__":
    build()
