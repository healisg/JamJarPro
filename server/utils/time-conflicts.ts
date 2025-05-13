import { Gig } from "@shared/schema";
import { storage } from "../storage";

interface TimeConflictResult {
  hasConflict: boolean;
  conflictingGigs: Gig[];
}

/**
 * Checks if a gig date conflicts with existing gigs.
 * 
 * Per requirements, users are not allowed to book multiple gigs on the same day,
 * regardless of time difference. We still check for time proximity conflicts
 * for informational warnings.
 * 
 * @param userId The user ID to check gigs for
 * @param date The date of the new gig
 * @param time The time of the new gig (in HH:MM format)
 * @param bufferHours The number of hours to consider as a soft conflict (default: 2)
 * @param gigId Optional: ID of the gig being updated (to exclude from conflict check)
 * @returns Object containing conflict status and any conflicting gigs
 */
export async function checkTimeConflict(
  userId: number,
  date: Date,
  time: string | null,
  bufferHours: number = 2,
  gigId?: number
): Promise<TimeConflictResult & { hasSameDayConflict: boolean }> {
  // Get all gigs for this user
  const userGigs = await storage.getGigsByUserId(userId);
  
  // Create date object for the new gig
  const newGigDate = new Date(date);
  if (time) {
    const [hours, minutes] = time.split(':').map(Number);
    newGigDate.setHours(hours || 0, minutes || 0, 0);
  }
  
  // Buffer time in milliseconds
  const bufferTime = bufferHours * 60 * 60 * 1000;
  
  // Calculate time range for conflict
  const earliestTime = new Date(newGigDate.getTime() - bufferTime);
  const latestTime = new Date(newGigDate.getTime() + bufferTime);
  
  // For same-day conflict check, create date-only versions (midnight)
  const newGigDateOnly = new Date(date);
  newGigDateOnly.setHours(0, 0, 0, 0);
  
  // Arrays for conflicting gigs
  let sameDayConflicts: typeof userGigs = [];
  let timeProximityConflicts: typeof userGigs = [];
  
  // Check for conflicts
  userGigs.forEach(gig => {
    // Skip if it's the gig being updated
    if (gigId && gig.id === gigId) {
      return;
    }
    
    // Skip canceled gigs as they don't create conflicts
    if (gig.status === 'cancelled') {
      return;
    }
    
    // Convert gig date to Date object
    const gigDate = new Date(gig.date);
    
    // Create a date-only version for same-day comparison (midnight)
    const gigDateOnly = new Date(gigDate);
    gigDateOnly.setHours(0, 0, 0, 0);
    
    // Check for same-day conflict
    if (gigDateOnly.getTime() === newGigDateOnly.getTime()) {
      sameDayConflicts.push(gig);
    }
    
    // If time is specified, check for time proximity conflict
    if (gig.time) {
      const [hours, minutes] = gig.time.split(':').map(Number);
      gigDate.setHours(hours || 0, minutes || 0, 0);
      
      // Check if the existing gig is within the buffer time range
      if (gigDate >= earliestTime && gigDate <= latestTime) {
        timeProximityConflicts.push(gig);
      }
    }
  });
  
  return {
    // Time proximity conflicts (for warning only)
    hasConflict: timeProximityConflicts.length > 0,
    conflictingGigs: timeProximityConflicts,
    
    // Same-day conflicts (for blocking)
    hasSameDayConflict: sameDayConflicts.length > 0
  };
}