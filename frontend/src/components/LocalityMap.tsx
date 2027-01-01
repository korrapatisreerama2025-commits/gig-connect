import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

interface MapPoint {
  label: string;
  sublabel?: string;
  lat: number;
  lon: number;
  radius?: number;
  color?: string;
}

export const LocalityMap: React.FC<{ points: MapPoint[]; height?: number }> = ({
  points,
  height = 300,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    if (!mapRef.current) {
      mapRef.current = L.map(containerRef.current).setView([17.425, 78.425], 11);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(mapRef.current);
    }

    const map = mapRef.current;
    const layer = L.layerGroup().addTo(map);
    const bounds: [number, number][] = [];

    points.forEach((p) => {
      if (Number.isFinite(p.lat) && Number.isFinite(p.lon)) {
        const circle = L.circleMarker([p.lat, p.lon], {
          radius: p.radius ?? 9,
          color: p.color ?? '#14532D',
          fillColor: p.color ?? '#16A34A',
          fillOpacity: 0.72,
          weight: 2,
        }).bindPopup(`<strong>${p.label}</strong>${p.sublabel ? `<br/>${p.sublabel}` : ''}`);
        circle.addTo(layer);
        bounds.push([p.lat, p.lon]);
      }
    });

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [30, 30], maxZoom: 13 });
    }

    return () => {
      map.removeLayer(layer);
    };
  }, [points]);

  return <div ref={containerRef} style={{ height }} className="w-full overflow-hidden rounded-xl border border-slate-200" />;
};
