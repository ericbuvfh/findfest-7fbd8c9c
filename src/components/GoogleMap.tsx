import { useEffect, useRef } from "react";
import type { Event } from "@/data/events";
import "leaflet/dist/leaflet.css";

const locationCoords: Record<string, { lat: number; lng: number }> = {
  "Mombasa": { lat: -4.0435, lng: 39.6682 },
  "Diani Beach": { lat: -4.3477, lng: 39.5682 },
  "Nairobi": { lat: -1.2921, lng: 36.8219 },
  "Westlands, Nairobi": { lat: -1.2674, lng: 36.8110 },
  "Watamu": { lat: -3.3540, lng: 40.0190 },
  "Kilimani, Nairobi": { lat: -1.2890, lng: 36.7860 },
  "iHub, Nairobi": { lat: -1.2900, lng: 36.7830 },
  "KICC, Nairobi": { lat: -1.2864, lng: 36.8172 },
  "Sarit Centre, Nairobi": { lat: -1.2614, lng: 36.8030 },
  "K1 Klubhouse, Nairobi": { lat: -1.2630, lng: 36.8080 },
  "Uhuru Gardens, Nairobi": { lat: -1.3100, lng: 36.8200 },
  "Carnivore, Nairobi": { lat: -1.3114, lng: 36.7870 },
};

interface GoogleMapProps {
  events: Event[];
  onEventClick: (eventId: string) => void;
}

const GoogleMapComponent = ({ events, onEventClick }: GoogleMapProps) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    import("leaflet").then((L) => {
      if (!mapRef.current) return;

      const map = L.map(mapRef.current).setView([-1.2921, 36.8219], 7);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      mapInstanceRef.current = { map, L };
    });

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.map.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const { map, L } = mapInstanceRef.current;

    // Clear existing markers
    map.eachLayer((layer: any) => {
      if (layer instanceof L.Marker) map.removeLayer(layer);
    });

    const bounds: any[] = [];

    events.forEach((event) => {
      const coords = locationCoords[event.location];
      if (!coords) return;

      const icon = L.divIcon({
        className: "custom-marker",
        html: `<div style="background:#e8720c;color:white;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:11px;border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.3)">${event.title[0]}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const marker = L.marker([coords.lat, coords.lng], { icon }).addTo(map);
      marker.bindPopup(`<strong>${event.title}</strong><br>${event.date}`);
      marker.on("click", () => onEventClick(event.id));
      bounds.push([coords.lat, coords.lng]);
    });

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [events, onEventClick]);

  return <div ref={mapRef} className="h-full w-full rounded-xl" />;
};

export default GoogleMapComponent;
