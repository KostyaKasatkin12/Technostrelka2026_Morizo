import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

type Point = {
  lat: number;
  lng: number;
  name: string;
  index: number;
  active?: boolean;
  done?: boolean;
};

export function QuestMap({
  points,
  height = 360,
}: {
  points: Point[];
  height?: number;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current || points.length === 0) return;

    const map = L.map(containerRef.current, {
      zoomControl: true,
      scrollWheelZoom: false,
    });
    mapRef.current = map;

    L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution: "© OpenStreetMap",
        maxZoom: 19,
      },
    ).addTo(map);

    const latlngs: L.LatLngTuple[] = points.map((p) => [p.lat, p.lng]);
    const polyline = L.polyline(latlngs, {
      color: "#22d3ee",
      weight: 3,
      dashArray: "6 6",
    }).addTo(map);

    points.forEach((p) => {
      const color = p.done ? "#22c55e" : p.active ? "#f59e0b" : "#a1a1aa";
      const icon = L.divIcon({
        className: "morizo-marker",
        html: `<div style="background:${color};color:#fff;border:2px solid #0a0a0a;border-radius:9999px;width:32px;height:32px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:14px;font-family:monospace;box-shadow:0 2px 6px rgba(0,0,0,.3)">${p.index + 1}</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });
      L.marker([p.lat, p.lng], { icon }).bindPopup(
        `<strong>${p.index + 1}. ${escapeHtml(p.name)}</strong>`,
      ).addTo(map);
    });

    map.fitBounds(polyline.getBounds().pad(0.2));

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [points]);

  if (points.length === 0) {
    return (
      <div
        style={{ height }}
        className="border-2 border-dashed border-border bg-card/50 flex items-center justify-center text-muted-foreground font-mono text-sm"
      >
        Нет точек на карте
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      style={{ height }}
      className="border-2 border-border z-0"
    />
  );
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
