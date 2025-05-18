/**
 * Utility functions for handling booking conflicts
 */

import { format } from "date-fns";

/**
 * Extract conflict information from an error response
 */
export function extractConflictInfo(errorResponse: any) {
  try {
    // Try to get conflicts from the response structure
    const conflictingGigs = 
      (errorResponse.conflicts?.conflictingGigs) || 
      (errorResponse.conflictingGigs) || 
      [];
    
    // Create the conflict state object
    return {
      hasConflict: true,
      hasExactTimeConflict: true,
      hasSameDayConflict: true,
      conflictingGigs
    };
  } catch (err) {
    console.error("Error parsing conflict info:", err);
    return {
      hasConflict: true,
      hasExactTimeConflict: true,
      hasSameDayConflict: true,
      conflictingGigs: []
    };
  }
}