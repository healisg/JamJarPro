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

interface ConflictAlertProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conflicts: any[];
  date?: Date;
}

export default function ConflictAlert({ open, onOpenChange, conflicts, date }: ConflictAlertProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md border-2 border-red-600">
        <DialogHeader>
          <DialogTitle className="text-xl text-red-600 font-bold">Booking Conflict Detected</DialogTitle>
          <DialogDescription className="pt-2 text-gray-700 dark:text-gray-300">
            You already have a gig scheduled at this time. Multiple gigs at the same time are not allowed.
          </DialogDescription>
        </DialogHeader>
        
        <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-md">
          <h4 className="font-medium mb-2">Existing gig(s):</h4>
          <ul className="list-disc pl-5 space-y-1">
            {conflicts && conflicts.length > 0 ? (
              conflicts.map((gig, index) => (
                <li key={gig.id || index} className="text-sm">
                  {gig.title} at {gig.venueName} ({gig.time || (date ? format(date, "HH:mm") : "same time")})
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
            onClick={() => onOpenChange(false)} 
            className="bg-red-600 hover:bg-red-700"
          >
            OK, I'll Change the Time
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}