import React, { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LeafletMap } from "@/components/ui/leaflet-map";
import { MapPinIcon, SaveIcon, XIcon } from "lucide-react";

const locationFormSchema = z.object({
  venueName: z.string().min(1, "Venue name is required"),
  venueAddress: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  what3words: z.string().optional(),
  parking: z.string().optional(),
  loadIn: z.string().optional(),
  locationNotes: z.string().optional(),
  venueContact: z.string().optional(),
  venuePhone: z.string().optional(),
  venueEmail: z.string().email("Invalid email format").optional().or(z.literal("")),
});

type LocationFormData = z.infer<typeof locationFormSchema>;

interface LocationFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: LocationFormData) => Promise<void>;
  initialData?: Partial<LocationFormData>;
  isLoading?: boolean;
}

export function LocationForm({ isOpen, onClose, onSubmit, initialData, isLoading = false }: LocationFormProps) {
  const [coordinates, setCoordinates] = useState<{lat: number, lng: number} | null>(null);

  const form = useForm<LocationFormData>({
    resolver: zodResolver(locationFormSchema),
    defaultValues: {
      venueName: initialData?.venueName || "",
      venueAddress: initialData?.venueAddress || "",
      city: initialData?.city || "",
      country: initialData?.country || "",
      what3words: initialData?.what3words || "",
      parking: initialData?.parking || "",
      loadIn: initialData?.loadIn || "",
      locationNotes: initialData?.locationNotes || "",
      venueContact: initialData?.venueContact || "",
      venuePhone: initialData?.venuePhone || "",
      venueEmail: initialData?.venueEmail || "",
    },
  });

  const handleSubmit = async (data: LocationFormData) => {
    try {
      await onSubmit(data);
      form.reset();
      onClose();
    } catch (error) {
      console.error("Error submitting location form:", error);
    }
  };

  const handleAddressChange = (address: string) => {
    form.setValue("venueAddress", address);
    
    // Simple address parsing - in a real app, you'd use Google Maps API
    const parts = address.split(",").map(part => part.trim());
    if (parts.length >= 2) {
      form.setValue("city", parts[parts.length - 2] || "");
      form.setValue("country", parts[parts.length - 1] || "");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPinIcon className="h-5 w-5" />
            {initialData ? "Edit Location" : "Add New Location"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
          {/* Basic Info Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Venue Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="venueName">Venue Name *</Label>
                <Input
                  id="venueName"
                  {...form.register("venueName")}
                  placeholder="Enter venue name"
                  className="mt-1"
                />
                {form.formState.errors.venueName && (
                  <p className="text-sm text-red-600 mt-1">
                    {form.formState.errors.venueName.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="venueAddress">Address</Label>
                <Textarea
                  id="venueAddress"
                  value={form.watch("venueAddress") || ""}
                  placeholder="Enter full address"
                  rows={2}
                  className="mt-1"
                  onChange={(e) => handleAddressChange(e.target.value)}
                />
                <p className="text-sm text-muted-foreground mt-1">
                  This is used to power the map, before saving check the map is showing the correct location.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    {...form.register("city")}
                    placeholder="City"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="country">Country</Label>
                  <Input
                    id="country"
                    {...form.register("country")}
                    placeholder="Country"
                    className="mt-1"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Map Preview */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Map Preview</CardTitle>
            </CardHeader>
            <CardContent>
              <LeafletMap 
                address={form.watch("venueAddress")}
                height="200px"
                onLocationChange={(lat, lng) => setCoordinates({ lat, lng })}
              />
              <p className="text-sm text-muted-foreground mt-2">
                {coordinates 
                  ? `Location detected: ${coordinates.lat.toFixed(6)}, ${coordinates.lng.toFixed(6)}`
                  : "Enter an address above to see the location on the map"
                }
              </p>
            </CardContent>
          </Card>

          {/* Location Details Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Location Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="what3words">what3words</Label>
                <Input
                  id="what3words"
                  {...form.register("what3words")}
                  placeholder="///example.location.here"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="parking">Parking</Label>
                <Textarea
                  id="parking"
                  {...form.register("parking")}
                  placeholder="Parking information, restrictions, costs, etc."
                  rows={2}
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="loadIn">Load-in</Label>
                <Textarea
                  id="loadIn"
                  {...form.register("loadIn")}
                  placeholder="Load-in instructions, access details, etc."
                  rows={2}
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="locationNotes">Location Notes</Label>
                <Textarea
                  id="locationNotes"
                  {...form.register("locationNotes")}
                  placeholder="Additional notes about the venue location, access, etc."
                  rows={3}
                  className="mt-1"
                />
              </div>
            </CardContent>
          </Card>

          {/* Contact Details Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Venue Contact Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="venueContact">Venue Contact</Label>
                <Input
                  id="venueContact"
                  {...form.register("venueContact")}
                  placeholder="Contact person name"
                  className="mt-1"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="venuePhone">Venue Phone</Label>
                  <Input
                    id="venuePhone"
                    {...form.register("venuePhone")}
                    placeholder="Phone number"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="venueEmail">Venue Email</Label>
                  <Input
                    id="venueEmail"
                    {...form.register("venueEmail")}
                    placeholder="email@venue.com"
                    className="mt-1"
                    type="email"
                  />
                  {form.formState.errors.venueEmail && (
                    <p className="text-sm text-red-600 mt-1">
                      {form.formState.errors.venueEmail.message}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
            >
              <XIcon className="h-4 w-4 mr-2" />
              Close
            </Button>
            <Button type="submit" disabled={isLoading}>
              <SaveIcon className="h-4 w-4 mr-2" />
              {isLoading ? "Saving..." : "Save Location"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}