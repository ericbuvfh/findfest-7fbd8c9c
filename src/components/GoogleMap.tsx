import { useEffect, useRef, useState, useCallback } from "react";
import { Loader } from "@googlemaps/js-api-loader";
import type { Event } from "@/data/events";

const GOOGLE_MAPS_API_KEY = "YOUR_GOOGLE_MAPS_API_KEY"; // Replace with your actual key

// Nairobi coordinates as default center
const DEFAULT_CENTER = { lat: -1.2921, lng: 36.8219 };

// Simulated coordinates for event locations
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

const GoogleMap = ({ events, onEventClick }: GoogleMapProps) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.marker.AdvancedMarkerElement[]>([]);
  const [mapError, setMapError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearMarkers = useCallback(() => {
    markersRef.current.forEach((m) => (m.map = null));
    markersRef.current = [];
  }, []);

  // Initialize map
  useEffect(() => {
    if (!mapRef.current) return;

    if (GOOGLE_MAPS_API_KEY === "YOUR_GOOGLE_MAPS_API_KEY") {
      setMapError("Add your Google Maps API key in src/components/GoogleMap.tsx");
      setIsLoading(false);
      return;
    }

    const loader = new Loader({
      apiKey: GOOGLE_MAPS_API_KEY,
      version: "weekly",
      libraries: ["marker"],
    });

    loader
      .importLibrary("maps")
      .then(({ Map }) => {
        if (!mapRef.current) return;
        const map = new Map(mapRef.current, {
          center: DEFAULT_CENTER,
          zoom: 7,
          mapId: "findfest-map",
          disableDefaultUI: true,
          zoomControl: true,
          gestureHandling: "greedy",
          styles: [
            { featureType: "poi", stylers: [{ visibility: "off" }] },
            { featureType: "transit", stylers: [{ visibility: "off" }] },
          ],
        });
        mapInstanceRef.current = map;
        setIsLoading(false);
      })
      .catch(() => {
        setMapError("Failed to load Google Maps. Check your API key.");
        setIsLoading(false);
      });

    return () => {
      clearMarkers();
    };
  }, [clearMarkers]);

  // Update markers when events change
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    clearMarkers();

    events.forEach((event) => {
      const coords = locationCoords[event.location];
      if (!coords) return;

      const pinEl = document.createElement("div");
      pinEl.className = "findfest-pin";
      pinEl.innerHTML = `
        <div style="display:flex;flex-direction:column;align-items:center;cursor:pointer;">
          <div style="background:hsl(24,90%,48%);border-radius:50%;padding:6px;box-shadow:0 2px 8px rgba(0,0,0,0.3);">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>
            </svg>
          </div>
          <div style="margin-top:4px;background:white;border-radius:4px;padding:2px 6px;box-shadow:0 1px 4px rgba(0,0,0,0.15);max-width:90px;">
            <p style="font-size:9px;font-weight:600;color:#1a1a1a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:0;">${event.title}</p>
            <p style="font-size:8px;color:#888;margin:0;">${event.price}</p>
          </div>
        </div>
      `;

      const marker = new google.maps.marker.AdvancedMarkerElement({
        map,
        position: coords,
        content: pinEl,
        title: event.title,
      });

      marker.addListener("click", () => onEventClick(event.id));
      markersRef.current.push(marker);
    });

    // Fit bounds if markers exist
    if (markersRef.current.length > 0) {
      const bounds = new google.maps.LatLngBounds();
      events.forEach((e) => {
        const c = locationCoords[e.location];
        if (c) bounds.extend(c);
      });
      map.fitBounds(bounds, 50);
    }
  }, [events, onEventClick, clearMarkers]);

  if (mapError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-xl bg-muted/50 p-6">
        <div className="rounded-full bg-primary/10 p-3">
          <svg className="h-6 w-6 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" />
          </svg>
        </div>
        <p className="text-center text-xs font-medium text-muted-foreground">{mapError}</p>
        <p className="text-center text-[10px] text-muted-foreground/70">
          Get a key at{" "}
          <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noreferrer" className="text-primary underline">
            Google Cloud Console
          </a>
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      {isLoading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-muted/50">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      )}
      <div ref={mapRef} className="h-full w-full rounded-xl" />
    </div>
  );
};

export default GoogleMap;
