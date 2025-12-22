import React, { useEffect, useRef, useState } from 'react';
import { Loader2, MapPinIcon } from 'lucide-react';

declare global {
  interface Window {
    google: any;
    initMap: () => void;
  }
}

interface GoogleMapProps {
  address?: string;
  latitude?: number | string | null;
  longitude?: number | string | null;
  zoom?: number;
  height?: string;
  onLocationChange?: (lat: number, lng: number) => void;
  className?: string;
}

let isScriptLoaded = false;
let isScriptLoading = false;
const scriptCallbacks: (() => void)[] = [];

const loadGoogleMapsScript = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (isScriptLoaded) {
      resolve();
      return;
    }

    if (isScriptLoading) {
      scriptCallbacks.push(() => resolve());
      return;
    }

    isScriptLoading = true;

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${import.meta.env.VITE_GOOGLE_API_KEY}&libraries=places`;
    script.async = true;
    script.defer = true;
    
    script.onload = () => {
      isScriptLoaded = true;
      isScriptLoading = false;
      resolve();
      scriptCallbacks.forEach(callback => callback());
      scriptCallbacks.length = 0;
    };
    
    script.onerror = () => {
      isScriptLoading = false;
      reject(new Error('Failed to load Google Maps script'));
    };
    
    document.head.appendChild(script);
  });
};

export function GoogleMap({ 
  address, 
  latitude, 
  longitude, 
  zoom = 15, 
  height = "300px",
  onLocationChange,
  className = ""
}: GoogleMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);
  const markerInstance = useRef<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const initializeMap = async () => {
    if (!mapRef.current) return;

    try {
      await loadGoogleMapsScript();
      
      const { google } = window;
      
      // Default to London if no coordinates
      let lat = 51.5074;
      let lng = -0.1278;
      
      // Use provided coordinates if available
      if (latitude && longitude) {
        lat = typeof latitude === 'string' ? parseFloat(latitude) : latitude;
        lng = typeof longitude === 'string' ? parseFloat(longitude) : longitude;
      }

      // Create map
      mapInstance.current = new google.maps.Map(mapRef.current, {
        center: { lat, lng },
        zoom,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
      });

      // Create marker
      markerInstance.current = new google.maps.Marker({
        position: { lat, lng },
        map: mapInstance.current,
        title: address || 'Location',
      });

      // If we have an address but no coordinates, geocode it
      if (address && (!latitude || !longitude)) {
        const geocoder = new google.maps.Geocoder();
        geocoder.geocode({ address }, (results: any[], status: string) => {
          if (status === 'OK' && results[0]) {
            const location = results[0].geometry.location;
            const newLat = location.lat();
            const newLng = location.lng();
            
            mapInstance.current.setCenter(location);
            markerInstance.current.setPosition(location);
            
            if (onLocationChange) {
              onLocationChange(newLat, newLng);
            }
          }
        });
      }

      setIsLoading(false);
    } catch (err) {
      console.error('Error loading Google Maps:', err);
      setError('Failed to load map');
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!import.meta.env.VITE_GOOGLE_API_KEY) {
      setError('Google Maps API key not configured');
      setIsLoading(false);
      return;
    }

    initializeMap();
  }, []);

  // Update map when address or coordinates change
  useEffect(() => {
    if (!mapInstance.current || !window.google || !markerInstance.current) return;

    const { google } = window;

    if (latitude && longitude) {
      const lat = typeof latitude === 'string' ? parseFloat(latitude) : latitude;
      const lng = typeof longitude === 'string' ? parseFloat(longitude) : longitude;
      const position = { lat, lng };
      
      mapInstance.current.setCenter(position);
      markerInstance.current.setPosition(position);
    } else if (address) {
      const geocoder = new google.maps.Geocoder();
      geocoder.geocode({ address }, (results: any[], status: string) => {
        if (status === 'OK' && results[0]) {
          const location = results[0].geometry.location;
          const newLat = location.lat();
          const newLng = location.lng();
          
          if (mapInstance.current && markerInstance.current) {
            mapInstance.current.setCenter(location);
            markerInstance.current.setPosition(location);
            
            if (onLocationChange) {
              onLocationChange(newLat, newLng);
            }
          }
        }
      });
    }
  }, [address, latitude, longitude]);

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
    <div className={`relative ${className}`} style={{ height }}>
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
        ref={mapRef} 
        className="w-full h-full rounded-lg"
        style={{ minHeight: height }}
      />
    </div>
  );
}