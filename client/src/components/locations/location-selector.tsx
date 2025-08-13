import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPinIcon, PlusIcon, CheckIcon, PhoneIcon, MailIcon, CarIcon, TruckIcon, StickyNoteIcon } from "lucide-react";
import { Location } from "@shared/schema";

interface LocationSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (location: Location) => void;
  onCreateNew: () => void;
}

export function LocationSelector({ isOpen, onClose, onSelect, onCreateNew }: LocationSelectorProps) {
  const [selectedLocationId, setSelectedLocationId] = useState<number | null>(null);

  const { data: locations, isLoading } = useQuery({
    queryKey: ["/api/locations"],
    queryFn: async () => {
      const response = await fetch("/api/locations");
      if (!response.ok) throw new Error("Failed to fetch locations");
      return response.json() as Location[];
    },
    enabled: isOpen,
  });

  const handleSelectLocation = (location: Location) => {
    setSelectedLocationId(location.id);
    onSelect(location);
    onClose();
  };

  const handleCreateNewClick = () => {
    onClose();
    onCreateNew();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPinIcon className="h-5 w-5" />
            Choose Location
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Create New Location Button */}
          <Card className="border-dashed border-2 hover:border-primary/50 transition-colors">
            <CardContent className="p-6">
              <Button
                onClick={handleCreateNewClick}
                variant="ghost"
                className="w-full h-auto p-4 flex-col space-y-2 hover:bg-primary/5"
              >
                <div className="bg-primary/10 rounded-full p-3 mb-2">
                  <PlusIcon className="h-6 w-6 text-primary" />
                </div>
                <div className="text-center">
                  <p className="font-medium">Add a new location below</p>
                  <p className="text-sm text-muted-foreground">
                    Create a new venue location for future use
                  </p>
                </div>
              </Button>
            </CardContent>
          </Card>

          {/* Loading State */}
          {isLoading && (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Loading saved locations...</p>
            </div>
          )}

          {/* No Locations State */}
          {!isLoading && (!locations || locations.length === 0) && (
            <div className="text-center py-8">
              <MapPinIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No saved locations yet</p>
              <p className="text-sm text-muted-foreground">Create your first location to get started</p>
            </div>
          )}

          {/* Locations List */}
          {locations && locations.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
                Saved Locations ({locations.length})
              </h3>
              
              <div className="grid grid-cols-1 gap-3">
                {locations.map((location) => (
                  <Card
                    key={location.id}
                    className="hover:shadow-md transition-all cursor-pointer border-l-4 border-l-primary/20 hover:border-l-primary"
                    onClick={() => handleSelectLocation(location)}
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-lg flex items-center gap-2">
                            <MapPinIcon className="h-5 w-5 text-primary" />
                            {location.venueName}
                          </CardTitle>
                          {(location.venueAddress || location.city || location.country) && (
                            <p className="text-sm text-muted-foreground mt-1">
                              {[location.venueAddress, location.city, location.country]
                                .filter(Boolean)
                                .join(", ")}
                            </p>
                          )}
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="ml-2"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectLocation(location);
                          }}
                        >
                          <CheckIcon className="h-4 w-4 mr-1" />
                          Select
                        </Button>
                      </div>
                    </CardHeader>
                    
                    <CardContent className="pt-0 space-y-3">
                      {/* Quick Info Tags */}
                      <div className="flex flex-wrap gap-2">
                        {location.what3words && (
                          <Badge variant="secondary" className="text-xs">
                            what3words: {location.what3words}
                          </Badge>
                        )}
                        {location.venueContact && (
                          <Badge variant="outline" className="text-xs">
                            Contact: {location.venueContact}
                          </Badge>
                        )}
                      </div>

                      {/* Details Grid */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                        {location.venuePhone && (
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <PhoneIcon className="h-4 w-4" />
                            <span className="truncate">{location.venuePhone}</span>
                          </div>
                        )}
                        
                        {location.venueEmail && (
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <MailIcon className="h-4 w-4" />
                            <span className="truncate">{location.venueEmail}</span>
                          </div>
                        )}
                        
                        {location.parking && (
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <CarIcon className="h-4 w-4" />
                            <span className="truncate">Parking info</span>
                          </div>
                        )}
                        
                        {location.loadIn && (
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <TruckIcon className="h-4 w-4" />
                            <span className="truncate">Load-in info</span>
                          </div>
                        )}
                      </div>

                      {/* Notes Preview */}
                      {location.notes && (
                        <div className="flex items-start gap-2 text-sm">
                          <StickyNoteIcon className="h-4 w-4 mt-0.5 text-muted-foreground flex-shrink-0" />
                          <p className="text-muted-foreground line-clamp-2">
                            {location.notes}
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}