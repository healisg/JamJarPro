import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { AlertCircle } from "lucide-react";

interface BookingConflictDialogProps {
  isOpen: boolean;
  onClose: () => void;
  conflictingGigs: any[];
  selectedDate?: Date;
}

export default function BookingConflictDialog({
  isOpen,
  onClose,
  conflictingGigs,
  selectedDate,
}: BookingConflictDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md border-2 border-red-600">
        <DialogHeader>
          <DialogTitle className="flex items-center text-xl text-red-600 font-bold">
            <AlertCircle className="h-5 w-5 mr-2" />
            Booking Error
          </DialogTitle>
          <DialogDescription className="pt-2 text-gray-700 dark:text-gray-300">
            You already have a gig scheduled at this time. Multiple gigs at the same time are not allowed.
          </DialogDescription>
        </DialogHeader>
        
        <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-md">
          <h4 className="font-medium mb-2">Existing gig(s):</h4>
          <ul className="list-disc pl-5 space-y-1">
            {conflictingGigs && conflictingGigs.length > 0 ? (
              conflictingGigs.map((gig, index) => (
                <li key={gig.id || index} className="text-sm">
                  {gig.title} at {gig.venueName} ({gig.time || (selectedDate ? format(selectedDate, "HH:mm") : "same time")})
                </li>
              ))
            ) : (
              <li className="text-sm">Another gig is scheduled for the same time slot</li>
            )}
          </ul>
        </div>
        
        <p className="text-sm text-red-600 mt-2 font-medium">
          Please select a different time to continue.
        </p>
        
        <DialogFooter>
          <Button 
            onClick={onClose} 
            className="bg-red-600 hover:bg-red-700"
          >
            OK, I'll Change the Time
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}