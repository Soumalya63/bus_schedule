"""
Builds a weighted stop-to-stop graph from stop_times.csv (edge weight =
average travel minutes between consecutive stops on any trip) and answers
shortest-path queries with networkx — the productionised version of the
notebook's `build_graph` / `get_route` functions.
"""
import os
from datetime import datetime

import networkx as nx
import pandas as pd

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data")


def _to_minutes(hhmmss: str) -> int:
    h, m, s = hhmmss.split(":")
    return int(h) * 60 + int(m)


class TransitGraph:
    def __init__(self):
        self.stops = pd.read_csv(os.path.join(DATA_DIR, "stops.csv"))
        self.routes = pd.read_csv(os.path.join(DATA_DIR, "routes.csv"))
        self.trips = pd.read_csv(os.path.join(DATA_DIR, "trips.csv"))
        self.stop_times = pd.read_csv(os.path.join(DATA_DIR, "stop_times.csv"))
        self.stop_lookup = self.stops.set_index("stop_id").to_dict("index")
        self.name_to_id = {row["stop_name"]: sid for sid, row in self.stop_lookup.items()}
        self.graph = self._build_graph()

    def _build_graph(self):
        G = nx.Graph()
        for sid, row in self.stop_lookup.items():
            G.add_node(sid, name=row["stop_name"], lat=row["stop_lat"], lon=row["stop_lon"])

        st = self.stop_times.sort_values(["trip_id", "stop_sequence"])
        for _, group in st.groupby("trip_id"):
            prev_stop, prev_time = None, None
            for _, row in group.iterrows():
                stop_id = row["stop_id"]
                minutes = _to_minutes(row["arrival_time"])
                if prev_stop is not None:
                    travel = max(1, minutes - prev_time)
                    if G.has_edge(prev_stop, stop_id):
                        G[prev_stop][stop_id]["weight"] = min(G[prev_stop][stop_id]["weight"], travel)
                    else:
                        G.add_edge(prev_stop, stop_id, weight=travel)
                prev_stop, prev_time = stop_id, minutes
        return G

    def list_stops(self):
        return [
            {"stop_id": sid, "stop_name": row["stop_name"],
             "lat": row["stop_lat"], "lon": row["stop_lon"]}
            for sid, row in self.stop_lookup.items()
        ]

    def list_routes(self):
        return self.routes.to_dict("records")

    def network_lines(self):
        """Returns each route as an ordered list of stops (direction 0's
        first trip), for drawing an animated line-map on the frontend."""
        lines = []
        trips_by_route = self.trips[self.trips["direction_id"] == 0]
        for _, route in self.routes.iterrows():
            route_trips = trips_by_route[trips_by_route["route_id"] == route["route_id"]]
            if route_trips.empty:
                continue
            first_trip_id = route_trips.iloc[0]["trip_id"]
            seq = self.stop_times[self.stop_times["trip_id"] == first_trip_id] \
                .sort_values("stop_sequence")

            ordered_stops = []
            for _, row in seq.iterrows():
                info = self.stop_lookup.get(row["stop_id"])
                if info:
                    ordered_stops.append({
                        "stop_id": row["stop_id"],
                        "stop_name": info["stop_name"],
                        "lat": info["stop_lat"],
                        "lon": info["stop_lon"],
                    })

            lines.append({
                "route_id": route["route_id"],
                "route_long_name": route["route_long_name"],
                "route_color": route["route_color"],
                "stops": ordered_stops,
            })
        return lines


    def gtfs_analytics(self):
        """GTFS frequency analytics mirroring the exploratory notebook:
        top 10 busiest stops and stop-event counts per route."""
        merged = (
            self.stop_times
            .merge(self.trips[["trip_id", "route_id"]], on="trip_id")
            .merge(self.routes[["route_id", "route_long_name", "route_color"]], on="route_id")
            .merge(self.stops[["stop_id", "stop_name"]], on="stop_id")
        )
        top_stops_series = merged["stop_name"].value_counts().head(10)
        top_stops = [
            {"stop_name": str(name), "departures": int(count)}
            for name, count in top_stops_series.items()
        ]
        route_counts = merged["route_id"].value_counts().to_dict()
        route_volumes = []
        for _, r in self.routes.iterrows():
            rid = r["route_id"]
            route_volumes.append({
                "route_id": rid,
                "route_long_name": r["route_long_name"],
                "route_color": r["route_color"],
                "stop_events": int(route_counts.get(rid, 0)),
            })
        route_volumes.sort(key=lambda x: x["stop_events"], reverse=True)
        return {
            "summary": {
                "total_stops": int(len(self.stops)),
                "total_routes": int(len(self.routes)),
                "total_trips": int(len(self.trips)),
                "total_stop_events": int(len(self.stop_times)),
            },
            "top_stops": top_stops,
            "route_volumes": route_volumes,
        }

    def _resolve(self, value):
        """Accepts either a stop_id or a stop_name."""
        if value in self.stop_lookup:
            return value
        if value in self.name_to_id:
            return self.name_to_id[value]
        return None

    def shortest_route(self, source, destination):
        s = self._resolve(source)
        d = self._resolve(destination)
        if s is None:
            raise ValueError(f"Unknown source stop '{source}'")
        if d is None:
            raise ValueError(f"Unknown destination stop '{destination}'")
        if not nx.has_path(self.graph, s, d):
            raise LookupError(f"No feeder-bus path currently connects these two stops.")

        path_ids = nx.shortest_path(self.graph, s, d, weight="weight")
        total_minutes = nx.shortest_path_length(self.graph, s, d, weight="weight")

        stops = []
        for sid in path_ids:
            info = self.stop_lookup[sid]
            stops.append({"stop_id": sid, "stop_name": info["stop_name"],
                           "lat": info["stop_lat"], "lon": info["stop_lon"]})

        return {
            "path": stops,
            "stop_count": len(stops),
            "estimated_minutes": int(total_minutes),
        }


_graph_singleton = None


def get_graph():
    global _graph_singleton
    if _graph_singleton is None:
        _graph_singleton = TransitGraph()
    return _graph_singleton
