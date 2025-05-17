import React from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { format } from 'date-fns';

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
  selectedDate
}: BookingConflictDialogProps) {
  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent className="border-2 border-red-600">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-xl text-red-600 font-bold">
            Booking Conflict Detected
          </AlertDialogTitle>
          <AlertDialogDescription className="space-y-3">
            <p className="font-medium text-gray-800 dark:text-gray-200">
              You already have a gig scheduled at this exact date and time.
              Booking multiple gigs at the same time is not allowed.
            </p>
            
            <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 rounded-md">
              <h4 className="font-medium mb-2">Existing gig(s) at this time:</h4>
              <ul className="list-disc pl-5 space-y-1">
                {conflictingGigs && conflictingGigs.length > 0 ? (
                  conflictingGigs.map((gig, index) => (
                    <li key={gig.id || index} className="text-sm">
                      {gig.title} at {gig.venueName} ({gig.time || format(selectedDate || new Date(), "HH:mm")})
                    </li>
                  ))
                ) : (
                  <li className="text-sm">Another gig is scheduled for the same time slot</li>
                )}
              </ul>
            </div>
            
            <p className="text-sm text-gray-700 dark:text-gray-300 mt-3">
              Please select a different time to continue.
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction onClick={onClose} className="bg-red-600 hover:bg-red-700">
            OK, I'll Change the Time
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}