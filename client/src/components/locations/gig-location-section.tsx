import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { LeafletMap } from "@/components/ui/leaflet-map";
import { useToast } from "@/hooks/use-toast";
import { LocationForm } from "./location-form";
import { LocationSelector } from "./location-selector";
import { 
  MapPinIcon, 
  EditIcon, 
  PhoneIcon, 
  MailIcon, 
  CarIcon, 
  TruckIcon, 
  StickyNoteIcon,
  HashIcon,
  PlusIcon
} from "lucide-react";
import { Location, InsertLocation } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";

interface GigLocationSectionProps {
  gig: {
    id: number;
    venueName: string;
    venueAddress?: string | null;
    city?: string | null;
    country?: string | null;
    what3words?: string | null;
    parking?: string | null;
    loadIn?: string | null;
    locationNotes?: string | null;
    venueContact?: string | null;
    venuePhone?: string | null;
    venueEmail?: string | null;
    locationId?: number | null;
  };
}

export function GigLocationSection({ gig }: GigLocationSectionProps) {
  const [isLocationFormOpen, setIsLocationFormOpen] = useState(false);
  const [isLocationSelectorOpen, setIsLocationSelectorOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Check if gig has location details
  const hasLocationDetails = Boolean(
    gig.what3words || gig.parking || gig.loadIn || gig.locationNotes || 
    gig.venueContact || gig.venuePhone || gig.venueEmail
  );

  // Mutation to update gig with location data
  const updateGigMutation = useMutation({
    mutationFn: (data: any) => apiRequest("PATCH", `/api/gigs/${gig.id}`, data),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/gigs"] });
      await queryClient.invalidateQueries({ queryKey: [`/api/gigs/${gig.id}`] });
      await queryClient.refetchQueries({ queryKey: [`/api/gigs/${gig.id}`] });
      toast({
        title: "Success",
        description: "Gig location updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update gig location",
        variant: "destructive",
      });
    }
  });

  // Mutation to create new location
  const createLocationMutation = useMutation({
    mutationFn: (data: InsertLocation) => apiRequest("POST", "/api/locations", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
      toast({
        title: "Success",
        description: "Location saved for future use",
      });
    },
  });

  const handleLocationSelect = async (location: Location) => {
    setIsLoading(true);
    try {
      // Update gig with selected location data
      await updateGigMutation.mutateAsync({
        locationId: location.id,
        venueName: location.venueName,
        venueAddress: location.venueAddress,
        city: location.city,
        country: location.country,
        what3words: location.what3words,
        parking: location.parking,
        loadIn: location.loadIn,
        venueContact: location.venueContact,
        venuePhone: location.venuePhone,
        venueEmail: location.venueEmail,
        latitude: location.latitude,
        longitude: location.longitude,
      });
    } catch (error) {
      console.error("Error selecting location:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLocationFormSubmit = async (data: any) => {
    setIsLoading(true);
    try {
      // Update the gig with location data
      await updateGigMutation.mutateAsync({
        venueName: data.venueName,
        venueAddress: data.venueAddress,
        city: data.city,
        country: data.country,
        what3words: data.what3words,
        parking: data.parking,
        loadIn: data.loadIn,
        locationNotes: data.locationNotes,
        venueContact: data.venueContact,
        venuePhone: data.venuePhone,
        venueEmail: data.venueEmail,
        latitude: data.latitude,
        longitude: data.longitude,
      });

      // Save location for future use (don't await this)
      createLocationMutation.mutate(data);
      
      setIsLocationFormOpen(false);
    } catch (error) {
      console.error("Error saving location:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <MapPinIcon className="h-5 w-5 text-primary" />
              Location
            </CardTitle>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setIsLocationFormOpen(true)}
              disabled={isLoading}
            >
              <EditIcon className="h-4 w-4 mr-2" />
              Edit Location
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {!hasLocationDetails ? (
            // Empty state with map preview
            <div className="space-y-4">
              {/* Map Preview */}
              <div className="mb-4">
                <LeafletMap 
                  key={`empty-${gig.id}-${gig.venueAddress || gig.venueName || 'default'}`}
                  address={gig.venueAddress || gig.venueName || [gig.city, gig.country].filter(Boolean).join(", ") || "London, UK"}
                  latitude={(gig as any).latitude}
                  longitude={(gig as any).longitude}
                  height="200px"
                />
              </div>
              
              <div className="text-center space-y-4">
                <div>
                  <h3 className="font-medium text-lg mb-2">Set the event location!</h3>
                  <p className="text-muted-foreground text-sm mb-4">
                    Add where this event is taking place.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 justify-center">
                  <Button 
                    onClick={() => setIsLocationSelectorOpen(true)}
                    disabled={isLoading}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    Choose Location
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => setIsLocationFormOpen(true)}
                    disabled={isLoading}
                  >
                    <PlusIcon className="h-4 w-4 mr-2" />
                    Add New Location
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            // Location details display
            <div className="space-y-4">
              {/* Basic venue info */}
              <div>
                <h3 className="font-semibold text-lg">{gig.venueName}</h3>
                {(gig.venueAddress || gig.city || gig.country) && (
                  <p className="text-muted-foreground">
                    {[gig.venueAddress, gig.city, gig.country]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                )}
              </div>

              <Separator />

              {/* Map Preview */}
              {(gig.venueAddress || (gig.city && gig.country)) && (
                <>
                  <div className="mb-4">
                    <LeafletMap 
                      key={`full-${gig.id}-${[gig.venueAddress, gig.city, gig.country].filter(Boolean).join("-")}-${(gig as any).latitude}-${(gig as any).longitude}`}
                      address={[gig.venueAddress, gig.city, gig.country].filter(Boolean).join(", ")}
                      latitude={(gig as any).latitude}
                      longitude={(gig as any).longitude}
                      height="250px"
                    />
                  </div>
                  <Separator />
                </>
              )}

              {/* Location details grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {gig.what3words && (
                  <div className="flex items-center gap-2">
                    <HashIcon className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">what3words</p>
                      <p className="text-sm text-muted-foreground">{gig.what3words}</p>
                    </div>
                  </div>
                )}

                {gig.venueContact && (
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 rounded-full bg-primary/20 flex items-center justify-center">
                      <span className="text-xs text-primary font-bold">C</span>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Contact</p>
                      <p className="text-sm text-muted-foreground">{gig.venueContact}</p>
                    </div>
                  </div>
                )}

                {gig.venuePhone && (
                  <div className="flex items-center gap-2">
                    <PhoneIcon className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Phone</p>
                      <p className="text-sm text-muted-foreground">{gig.venuePhone}</p>
                    </div>
                  </div>
                )}

                {gig.venueEmail && (
                  <div className="flex items-center gap-2">
                    <MailIcon className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Email</p>
                      <p className="text-sm text-muted-foreground">{gig.venueEmail}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Parking and Load-in */}
              {(gig.parking || gig.loadIn) && (
                <>
                  <Separator />
                  <div className="space-y-3">
                    {gig.parking && (
                      <div className="flex items-start gap-2">
                        <CarIcon className="h-4 w-4 text-muted-foreground mt-0.5" />
                        <div>
                          <p className="text-sm font-medium">Parking</p>
                          <p className="text-sm text-muted-foreground">{gig.parking}</p>
                        </div>
                      </div>
                    )}

                    {gig.loadIn && (
                      <div className="flex items-start gap-2">
                        <TruckIcon className="h-4 w-4 text-muted-foreground mt-0.5" />
                        <div>
                          <p className="text-sm font-medium">Load-in</p>
                          <p className="text-sm text-muted-foreground">{gig.loadIn}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Location notes */}
              {gig.locationNotes && (
                <>
                  <Separator />
                  <div className="flex items-start gap-2">
                    <StickyNoteIcon className="h-4 w-4 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm font-medium">Location Notes</p>
                      <p className="text-sm text-muted-foreground">{gig.locationNotes}</p>
                    </div>
                  </div>
                </>
              )}

              {/* Action button for saved locations */}
              <div className="pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsLocationSelectorOpen(true)}
                  disabled={isLoading}
                  className="w-full sm:w-auto"
                >
                  Choose Different Location
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Location Form Dialog */}
      <LocationForm
        isOpen={isLocationFormOpen}
        onClose={() => setIsLocationFormOpen(false)}
        onSubmit={handleLocationFormSubmit}
        initialData={{
          venueName: gig.venueName,
          venueAddress: gig.venueAddress || "",
          city: gig.city || "",
          country: gig.country || "",
          what3words: gig.what3words || "",
          parking: gig.parking || "",
          loadIn: gig.loadIn || "",
          locationNotes: gig.locationNotes || "",
          venueContact: gig.venueContact || "",
          venuePhone: gig.venuePhone || "",
          venueEmail: gig.venueEmail || "",
        }}
        isLoading={isLoading}
      />

      {/* Location Selector Dialog */}
      <LocationSelector
        isOpen={isLocationSelectorOpen}
        onClose={() => setIsLocationSelectorOpen(false)}
        onSelect={handleLocationSelect}
        onCreateNew={() => {
          setIsLocationSelectorOpen(false);
          setIsLocationFormOpen(true);
        }}
      />
    </>
  );
}