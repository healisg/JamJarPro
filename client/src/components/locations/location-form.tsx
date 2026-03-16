import React, { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { GoogleMap } from "@/components/ui/google-map";
import { MapPinIcon, SaveIcon } from "lucide-react";

const locationFormSchema = z.object({
  venueName: z.string().min(1, "Venue name is required"),
  venueAddress: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  what3words: z.string().optional(),
  parking: z.string().optional(),
  loadIn: z.string().optional(),
  notes: z.string().optional(),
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

function SectionHeader({ title }: { title: string }) {
  return (
    <div className="pt-3 pb-1">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/70">{title}</h3>
      <div className="mt-2 border-b border-border/40" />
    </div>
  );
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
      notes: initialData?.notes || "",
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

        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-5">
          <SectionHeader title="Venue Information" />

          <div className="space-y-5">
            <div>
              <Label htmlFor="venueName" className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Venue Name *</Label>
              <Input
                id="venueName"
                {...form.register("venueName")}
                placeholder="Enter venue name"
                className="mt-1.5 h-11"
              />
              {form.formState.errors.venueName && (
                <p className="text-sm text-red-600 mt-1">
                  {form.formState.errors.venueName.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="venueAddress" className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Address</Label>
              <Textarea
                id="venueAddress"
                {...form.register("venueAddress")}
                placeholder="Enter full address"
                rows={2}
                className="mt-1.5"
                onChange={(e) => handleAddressChange(e.target.value)}
              />
              <p className="text-sm text-muted-foreground mt-1">
                This is used to power the map, before saving check the map is showing the correct location.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="city" className="text-xs font-medium uppercase tracking-wide text-muted-foreground">City</Label>
                <Input
                  id="city"
                  {...form.register("city")}
                  placeholder="City"
                  className="mt-1.5 h-11"
                />
              </div>
              <div>
                <Label htmlFor="country" className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Country</Label>
                <Input
                  id="country"
                  {...form.register("country")}
                  placeholder="Country"
                  className="mt-1.5 h-11"
                />
              </div>
            </div>
          </div>

          <SectionHeader title="Map Preview" />

          <div>
            <GoogleMap 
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
          </div>

          <SectionHeader title="Location Details" />

          <div className="space-y-5">
            <div>
              <Label htmlFor="what3words" className="text-xs font-medium uppercase tracking-wide text-muted-foreground">what3words</Label>
              <Input
                id="what3words"
                {...form.register("what3words")}
                placeholder="///example.location.here"
                className="mt-1.5 h-11"
              />
            </div>

            <div>
              <Label htmlFor="parking" className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Parking</Label>
              <Textarea
                id="parking"
                {...form.register("parking")}
                placeholder="Parking information, restrictions, costs, etc."
                rows={2}
                className="mt-1.5"
              />
            </div>

            <div>
              <Label htmlFor="loadIn" className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Load-in</Label>
              <Textarea
                id="loadIn"
                {...form.register("loadIn")}
                placeholder="Load-in instructions, access details, etc."
                rows={2}
                className="mt-1.5"
              />
            </div>

            <div>
              <Label htmlFor="notes" className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Notes</Label>
              <Textarea
                id="notes"
                {...form.register("notes")}
                placeholder="Additional notes about the venue"
                rows={3}
                className="mt-1.5"
              />
            </div>
          </div>

          <SectionHeader title="Venue Contact Details" />

          <div className="space-y-5">
            <div>
              <Label htmlFor="venueContact" className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Venue Contact</Label>
              <Input
                id="venueContact"
                {...form.register("venueContact")}
                placeholder="Contact person name"
                className="mt-1.5 h-11"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="venuePhone" className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Venue Phone</Label>
                <Input
                  id="venuePhone"
                  {...form.register("venuePhone")}
                  placeholder="Phone number"
                  className="mt-1.5 h-11"
                />
              </div>
              <div>
                <Label htmlFor="venueEmail" className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Venue Email</Label>
                <Input
                  id="venueEmail"
                  {...form.register("venueEmail")}
                  placeholder="email@venue.com"
                  className="mt-1.5 h-11"
                  type="email"
                />
                {form.formState.errors.venueEmail && (
                  <p className="text-sm text-red-600 mt-1">
                    {form.formState.errors.venueEmail.message}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 pt-6">
            <Button type="submit" disabled={isLoading} className="w-full h-12 text-sm font-semibold">
              <SaveIcon className="h-4 w-4 mr-2" />
              {isLoading ? "Saving..." : "Save Location"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
              className="w-full h-11 text-sm"
            >
              Cancel
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}