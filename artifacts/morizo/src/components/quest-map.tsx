import { useEffect, useRef, useState } from "react";
import { loadYandexMaps, NIZHNY_NOVGOROD } from "@/lib/yandex-maps";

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
  const mapRef = useRef<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!containerRef.current || points.length === 0) return;

    loadYandexMaps()
      .then((ymaps) => {
        if (cancelled || !containerRef.current) return;
        const center: [number, number] = [points[0].lat, points[0].lng];
        const map = new ymaps.Map(containerRef.current, {
          center,
          zoom: 14,
          controls: ["zoomControl", "fullscreenControl"],
        });
        mapRef.current = map;

        // Polyline route between points
        if (points.length > 1) {
          const line = new ymaps.Polyline(
            points.map((p) => [p.lat, p.lng]),
            {},
            {
              strokeColor: "#22d3ee",
              strokeWidth: 3,
              strokeStyle: "shortdash",
            },
          );
          map.geoObjects.add(line);
        }

        points.forEach((p) => {
          const color = p.done ? "#22c55e" : p.active ? "#f59e0b" : "#a1a1aa";
          const placemark = new ymaps.Placemark(
            [p.lat, p.lng],
            {
              balloonContent: `<strong>${p.index + 1}. ${escapeHtml(p.name)}</strong>`,
              iconCaption: String(p.index + 1),
            },
            {
              preset: "islands#circleIcon",
              iconColor: color,
            },
          );
          map.geoObjects.add(placemark);
        });

        try {
          map.setBounds(map.geoObjects.getBounds(), {
            checkZoomRange: true,
            zoomMargin: 30,
          });
        } catch {}
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      });

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.destroy();
        mapRef.current = null;
      }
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

  if (error) {
    return (
      <div
        style={{ height }}
        className="border-2 border-destructive bg-destructive/5 flex flex-col items-center justify-center text-destructive font-mono text-xs p-4 text-center"
      >
        <span className="font-black uppercase mb-2">Карта недоступна</span>
        <span>{error}</span>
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

export { NIZHNY_NOVGOROD };
