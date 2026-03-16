import { useEffect, useRef, useState } from 'react';
import { Loader2, MapPinIcon, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface GoogleMapProps {
  address?: string;
  latitude?: number | string | null;
  longitude?: number | string | null;
  zoom?: number;
  height?: string;
  onLocationChange?: (lat: number, lng: number) => void;
  className?: string;
}

declare global {
  interface Window {
    L: any;
  }
}

let leafletLoading: Promise<void> | null = null;

function loadLeaflet(): Promise<void> {
  if (window.L) return Promise.resolve();
  if (leafletLoading) return leafletLoading;

  leafletLoading = new Promise((resolve, reject) => {
    // Load CSS
    if (!document.querySelector('link[href*="leaflet"]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    // Load JS
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Leaflet'));
    document.head.appendChild(script);
  });

  return leafletLoading;
}

async function geocodeAddress(address: string): Promise<{ lat: number; lng: number } | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&limit=1`,
      { headers: { 'Accept-Language': 'en' } }
    );
    const data = await res.json();
    if (data && data.length > 0) {
      return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
    }
    return null;
  } catch {
    return null;
  }
}

export function GoogleMap({
  address,
  latitude,
  longitude,
  zoom = 15,
  height = '300px',
  onLocationChange,
  className = '',
}: GoogleMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      setIsLoading(true);
      setError(null);

      // Resolve coordinates
      let lat = 51.5074;
      let lng = -0.1278;

      if (latitude && longitude) {
        lat = typeof latitude === 'string' ? parseFloat(latitude) : (latitude as number);
        lng = typeof longitude === 'string' ? parseFloat(longitude) : (longitude as number);
      } else if (address) {
        const result = await geocodeAddress(address);
        if (cancelled) return;
        if (result) {
          lat = result.lat;
          lng = result.lng;
          if (onLocationChange) onLocationChange(lat, lng);
        }
      }

      if (cancelled) return;
      setCoords({ lat, lng });

      try {
        await loadLeaflet();
      } catch {
        if (!cancelled) setError('Failed to load map');
        setIsLoading(false);
        return;
      }

      if (cancelled || !containerRef.current) return;

      // Destroy previous instance
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }

      const L = window.L;
      const map = L.map(containerRef.current, {
        center: [lat, lng],
        zoom,
        scrollWheelZoom: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution:
          'Leaflet | &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      L.marker([lat, lng])
        .addTo(map)
        .bindPopup(address || 'Event Location');

      mapRef.current = map;
      setIsLoading(false);
    }

    init();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [address, latitude, longitude, zoom]);

  const openInMaps = () => {
    if (coords) {
      window.open(
        `https://www.openstreetmap.org/?mlat=${coords.lat}&mlon=${coords.lng}#map=15/${coords.lat}/${coords.lng}`,
        '_blank'
      );
    } else if (address) {
      window.open(
        `https://www.openstreetmap.org/search?query=${encodeURIComponent(address)}`,
        '_blank'
      );
    }
  };

  if (error) {
    return (
      <div
        className={`bg-muted rounded-lg flex items-center justify-center ${className}`}
        style={{ height }}
      >
        <div className="text-center text-muted-foreground">
          <MapPinIcon className="h-8 w-8 mx-auto mb-2" />
          <p className="text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative rounded-lg overflow-hidden border border-gray-200 ${className}`}
      style={{ height, isolation: 'isolate' }}
    >
      {isLoading && (
        <div className="absolute inset-0 bg-muted rounded-lg flex items-center justify-center z-10">
          <div className="text-center text-muted-foreground">
            <Loader2 className="h-6 w-6 mx-auto mb-2 animate-spin" />
            <p className="text-sm">Loading map...</p>
          </div>
        </div>
      )}
      <div ref={containerRef} className="w-full h-full" style={{ minHeight: height }} />
      {!isLoading && (
        <Button
          size="sm"
          className="absolute bottom-3 right-3 z-[1000] bg-green-600 hover:bg-green-700 text-white shadow-lg"
          onClick={openInMaps}
        >
          <ExternalLink className="h-4 w-4 mr-1" />
          Open in Maps
        </Button>
      )}
    </div>
  );
}
