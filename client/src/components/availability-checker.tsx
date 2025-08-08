import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Calendar, CheckCircle, AlertTriangle, Clock } from "lucide-react";
import { format } from "date-fns";

interface AvailabilityCheckerProps {
  trigger?: React.ReactNode;
}

export default function AvailabilityChecker({ trigger }: AvailabilityCheckerProps) {
  const [open, setOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [checkResult, setCheckResult] = useState<{
    available: boolean;
    conflicts?: any[];
    message: string;
  } | null>(null);
  const { toast } = useToast();

  const handleCheckAvailability = async () => {
    if (!selectedDate) {
      toast({
        title: "Please select a date",
        description: "Choose a date to check your availability.",
        variant: "destructive",
      });
      return;
    }

    setIsChecking(true);
    setCheckResult(null);

    try {
      // Convert the date to ISO format for the API
      const checkDate = new Date(selectedDate);
      
      // Check for conflicts on the selected date
      const response = await apiRequest("POST", "/api/gigs/check-conflicts", {
        date: checkDate.toISOString(),
        time: null, // Check the whole day
        bufferHours: 0, // No buffer for availability check
      });

      const result = await response.json();
      
      console.log("Availability check result:", result);
      
      const hasAnyGig = result.hasConflict;
      const conflictingGigs = result.conflictingGigs || [];

      let message = "";
      let available = true;

      if (hasAnyGig) {
        available = false;
        const gigCount = conflictingGigs.length;
        const gigWord = gigCount === 1 ? "gig" : "gigs";
        message = `You have ${gigCount} ${gigWord} already scheduled on ${format(checkDate, 'EEEE, MMMM d, yyyy')}.`;
      } else {
        message = `You're completely free on ${format(checkDate, 'EEEE, MMMM d, yyyy')}! This date is available for booking.`;
      }

      setCheckResult({
        available,
        conflicts: conflictingGigs,
        message,
      });

      // Show toast notification
      toast({
        title: available ? "Date Available!" : "Date Unavailable",
        description: message,
        variant: available ? "default" : "destructive",
      });

    } catch (error) {
      console.error("Error checking availability:", error);
      toast({
        title: "Check Failed",
        description: "There was an error checking your availability. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsChecking(false);
    }
  };

  const defaultTrigger = (
    <Button variant="outline" className="w-full">
      <Clock className="mr-2 h-4 w-4" />
      Availability Checker
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || defaultTrigger}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Availability Checker
          </DialogTitle>
          <DialogDescription>
            Pick a date to quickly see if you're available for an event.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="check-date">Date</Label>
            <Input
              id="check-date"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              placeholder="mm/dd/yyyy"
            />
          </div>

          {/* Results Display */}
          {checkResult && (
            <div className={`p-4 rounded-lg border ${
              checkResult.available 
                ? 'bg-green-50 border-green-200 text-green-800' 
                : 'bg-orange-50 border-orange-200 text-orange-800'
            }`}>
              <div className="flex items-center gap-2 mb-2">
                {checkResult.available ? (
                  <CheckCircle className="h-5 w-5 text-green-600" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-orange-600" />
                )}
                <span className="font-semibold">
                  {checkResult.available ? "Available!" : "Busy Day"}
                </span>
              </div>
              <p className="text-sm mb-3">{checkResult.message}</p>
              
              {!checkResult.available && checkResult.conflicts && checkResult.conflicts.length > 0 && (
                <div className="text-sm">
                  <div className="font-medium mb-1">Existing gigs:</div>
                  <ul className="list-disc list-inside space-y-1">
                    {checkResult.conflicts.map((gig) => (
                      <li key={gig.id} className="text-xs">
                        {gig.title} at {gig.venueName} {gig.time && `(${gig.time})`}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={() => setOpen(false)}
              className="flex-1"
            >
              Close
            </Button>
            <Button 
              onClick={handleCheckAvailability}
              disabled={isChecking}
              className="flex-1"
            >
              {isChecking ? "Checking..." : "Check Availability"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}