import { Gig } from "@shared/schema";
import { storage } from "../storage";

interface TimeConflictResult {
  hasConflict: boolean;
  conflictingGigs: Gig[];
}

/**
 * Checks if a gig date and time conflicts with existing gigs
 * A conflict is defined as a gig occurring within the buffer time (in hours)
 * before or after another gig.
 * 
 * @param userId The user ID to check gigs for
 * @param date The date of the new gig
 * @param time The time of the new gig (in HH:MM format)
 * @param bufferHours The number of hours to consider as a conflict (default: 2)
 * @param gigId Optional: ID of the gig being updated (to exclude from conflict check)
 * @returns Object containing conflict status and any conflicting gigs
 */
export async function checkTimeConflict(
  userId: number,
  date: Date,
  time: string | null,
  bufferHours: number = 2,
  gigId?: number
): Promise<TimeConflictResult> {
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
  
  // Find conflicting gigs (excluding the gig being updated if provided)
  const conflictingGigs = userGigs.filter(gig => {
    // Skip if it's the gig being updated
    if (gigId && gig.id === gigId) {
      return false;
    }
    
    // Skip canceled gigs as they don't create conflicts
    if (gig.status === 'cancelled') {
      return false;
    }
    
    // Convert gig date to Date object
    const gigDate = new Date(gig.date);
    
    // If time is specified, add it to the date
    if (gig.time) {
      const [hours, minutes] = gig.time.split(':').map(Number);
      gigDate.setHours(hours || 0, minutes || 0, 0);
    }
    
    // Check if the existing gig is within the buffer time range
    return gigDate >= earliestTime && gigDate <= latestTime;
  });
  
  return {
    hasConflict: conflictingGigs.length > 0,
    conflictingGigs
  };
}