import React from "react";
import { AlertCircle } from "lucide-react";
import { 
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";

interface BookingConflictAlertProps {
  conflictingGigs: any[];
}

export default function BookingConflictAlert({ conflictingGigs }: BookingConflictAlertProps) {
  if (!conflictingGigs || conflictingGigs.length === 0) {
    return null;
  }

  return (
    <Alert className="mt-2 border-2 border-red-600 bg-red-100 dark:bg-red-950/30 text-red-900 dark:text-red-200">
      <AlertCircle className="h-5 w-5 text-red-600" />
      <AlertTitle className="text-lg font-bold">BOOKING ERROR</AlertTitle>
      <AlertDescription className="space-y-2">
        <p className="font-semibold text-red-700">
          You already have a gig scheduled at this exact date and time.
          Booking multiple gigs at the same time is not allowed.
        </p>
        
        <div className="text-sm mt-3">
          <div className="font-medium mb-1">Existing gig(s) at this time:</div>
          <ul className="list-disc pl-4 space-y-1">
            {conflictingGigs.map((gig: any) => (
              <li key={gig.id || Math.random()}>
                {gig.title} at {gig.venueName} ({gig.time || "same time"})
              </li>
            ))}
            {conflictingGigs.length === 0 && (
              <li>Another gig is already scheduled for this time slot</li>
            )}
          </ul>
        </div>
        
        <p className="text-sm mt-2 font-medium text-red-700">
          Please select a different time to continue.
        </p>
      </AlertDescription>
    </Alert>
  );
}