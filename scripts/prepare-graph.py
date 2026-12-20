"""
scripts/prepare-graph.py
Template tiền xử lý mạng lưới đường bộ Quy Nhơn thực tế bằng OSMnx
để xuất ra tệp public/data/quynhon-graph.json theo đúng schema của QMap.

Cài đặt phụ thuộc (chỉ chạy ngoại tuyến khi muốn thay thế dữ liệu demo):
    pip install osmnx networkx

Chạy thử:
    python scripts/prepare-graph.py --place "Quy Nhon, Binh Dinh, Vietnam" --out public/data/quynhon-graph.real.json
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path


def main() -> None:
    parser = argparse.ArgumentParser(description="Trích xuất đồ thị đường bộ Quy Nhơn từ OSMnx cho QMap")
    parser.add_argument("--place", default="Quy Nhon, Binh Dinh, Vietnam")
    parser.add_argument("--network-type", default="drive")
    parser.add_argument("--out", default="public/data/quynhon-graph.real.json")
    args = parser.parse_args()

    try:
        import osmnx as ox  # type: ignore
    except ImportError as exc:
        raise SystemExit(
            "Chưa cài OSMnx. Hãy chạy `pip install osmnx networkx` trước khi thực thi script này."
        ) from exc

    print(f"Đang tải mạng lưới '{args.network_type}' cho: {args.place} ...")
    graph = ox.graph_from_place(args.place, network_type=args.network_type, simplify=True)
    graph = ox.add_edge_speeds(graph)
    graph = ox.add_edge_travel_times(graph)

    nodes = []
    for node_id, data in graph.nodes(data=True):
        nodes.append(
            {
                "id": str(node_id),
                "name": str(node_id),
                "latitude": float(data["y"]),
                "longitude": float(data["x"]),
                "heuristicKm": None,
            }
        )

    edges = []
    for idx, (u, v, data) in enumerate(graph.edges(data=True)):
        length_m = float(data.get("length", 100.0))
        travel_s = float(data.get("travel_time", length_m / 8.33))
        coords = None
        if "geometry" in data:
            coords = [[float(lat), float(lon)] for lon, lat in data["geometry"].coords]
        edges.append(
            {
                "id": f"E{idx + 1}",
                "from": str(u),
                "to": str(v),
                "directed": not bool(graph.has_edge(v, u)),
                "distanceMeters": round(length_m, 1),
                "estimatedDurationSeconds": round(travel_s, 1),
                "roadName": str(data.get("name", "")) or None,
                "geometry": coords,
            }
        )

    payload = {
        "id": "quynhon-osmnx-real",
        "name": f"Mạng lưới đường bộ {args.place} (OSMnx)",
        "dataStatus": "real",
        "sourceNote": "Trích xuất từ OpenStreetMap qua OSMnx (scripts/prepare-graph.py).",
        "defaultStart": nodes[0]["id"] if nodes else "",
        "defaultGoal": nodes[-1]["id"] if nodes else "",
        "nodes": nodes,
        "edges": edges,
    }

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Đã xuất {len(nodes)} đỉnh và {len(edges)} cạnh tới {out_path}")


if __name__ == "__main__":
    main()
