import { useEffect, useRef, useState } from 'react';
import { Loader2, MapPinIcon, ExternalLink } from 'lucide-react';
import { Button } from './button';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface LeafletMapProps {
  address?: string;
  latitude?: number | string | null;
  longitude?: number | string | null;
  zoom?: number;
  height?: string;
  onLocationChange?: (lat: number, lng: number) => void;
  className?: string;
}

const defaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

L.Marker.prototype.options.icon = defaultIcon;

export function LeafletMap({ 
  address, 
  latitude, 
  longitude, 
  zoom = 15, 
  height = "300px",
  onLocationChange,
  className = ""
}: LeafletMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);
  const markerInstance = useRef<L.Marker | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentCoords, setCurrentCoords] = useState<{ lat: number; lng: number } | null>(null);

  const geocodeAddress = async (addr: string): Promise<{ lat: number; lng: number } | null> => {
    try {
      const encodedAddress = encodeURIComponent(addr);
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodedAddress}&limit=1`,
        {
          headers: {
            'User-Agent': 'JamJarPro/1.0'
          }
        }
      );
      const data = await response.json();
      
      if (data && data.length > 0) {
        return {
          lat: parseFloat(data[0].lat),
          lng: parseFloat(data[0].lon)
        };
      }
      return null;
    } catch (err) {
      console.error('Geocoding error:', err);
      return null;
    }
  };

  const initializeMap = async () => {
    if (!mapContainerRef.current) return;

    try {
      let lat = 51.5074;
      let lng = -0.1278;
      
      if (latitude && longitude) {
        lat = typeof latitude === 'string' ? parseFloat(latitude) : latitude;
        lng = typeof longitude === 'string' ? parseFloat(longitude) : longitude;
      } else if (address) {
        const coords = await geocodeAddress(address);
        if (coords) {
          lat = coords.lat;
          lng = coords.lng;
          if (onLocationChange) {
            onLocationChange(lat, lng);
          }
        }
      }

      setCurrentCoords({ lat, lng });

      if (mapInstance.current) {
        mapInstance.current.remove();
      }

      mapInstance.current = L.map(mapContainerRef.current, {
        center: [lat, lng],
        zoom,
        zoomControl: true,
        scrollWheelZoom: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(mapInstance.current);

      markerInstance.current = L.marker([lat, lng]).addTo(mapInstance.current);
      
      if (address) {
        markerInstance.current.bindPopup(address);
      }

      setIsLoading(false);
    } catch (err) {
      console.error('Error initializing map:', err);
      setError('Failed to load map');
      setIsLoading(false);
    }
  };

  useEffect(() => {
    initializeMap();

    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapInstance.current || !markerInstance.current) return;

    const updateMap = async () => {
      let lat: number | null = null;
      let lng: number | null = null;

      if (latitude && longitude) {
        lat = typeof latitude === 'string' ? parseFloat(latitude) : latitude;
        lng = typeof longitude === 'string' ? parseFloat(longitude) : longitude;
      } else if (address) {
        const coords = await geocodeAddress(address);
        if (coords) {
          lat = coords.lat;
          lng = coords.lng;
          if (onLocationChange) {
            onLocationChange(lat, lng);
          }
        }
      }

      if (lat !== null && lng !== null) {
        setCurrentCoords({ lat, lng });
        mapInstance.current?.setView([lat, lng], zoom);
        markerInstance.current?.setLatLng([lat, lng]);
        if (address) {
          markerInstance.current?.bindPopup(address);
        }
      }
    };

    updateMap();
  }, [address, latitude, longitude]);

  const openInGoogleMaps = () => {
    if (currentCoords) {
      const url = `https://www.google.com/maps?q=${currentCoords.lat},${currentCoords.lng}`;
      window.open(url, '_blank');
    } else if (address) {
      const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
      window.open(url, '_blank');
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
    <div className={`relative ${className} z-0`} style={{ height }}>
      {isLoading && (
        <div 
          className="absolute inset-0 bg-muted rounded-lg flex items-center justify-center z-10"
        >
          <div className="text-center text-muted-foreground">
            <Loader2 className="h-6 w-6 mx-auto mb-2 animate-spin" />
            <p className="text-sm">Loading map...</p>
          </div>
        </div>
      )}
      <div 
        ref={mapContainerRef} 
        className="w-full h-full rounded-lg"
        style={{ minHeight: height }}
      />
      <Button
        variant="secondary"
        size="sm"
        className="absolute bottom-2 right-2 z-[1000] gap-1 text-xs shadow-md"
        onClick={openInGoogleMaps}
        data-testid="button-open-google-maps"
      >
        <ExternalLink className="h-3 w-3" />
        Open in Maps
      </Button>
    </div>
  );
}
