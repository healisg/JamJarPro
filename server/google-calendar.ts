import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import { Gig } from '@shared/schema';
import { storage } from './storage';

// Determine the correct redirect URI for Google OAuth
let REDIRECT_URI = 'http://localhost:5000/api/calendar/google/callback';

// FORCE OVERRIDE: Always use Replit domain for now until custom domain is properly configured
if (process.env.REPLIT_DOMAINS) {
  REDIRECT_URI = `https://${process.env.REPLIT_DOMAINS}/api/calendar/google/callback`;
  console.log('[DOMAIN CONFIG] FORCED using Replit domain for OAuth callbacks');
}

// Commenting out the custom domain logic for now
/*
if (process.env.CUSTOM_DOMAIN) {
  REDIRECT_URI = `https://${process.env.CUSTOM_DOMAIN}/api/calendar/google/callback`;
  console.log('[DOMAIN CONFIG] Using custom domain for OAuth callbacks');
} else if (process.env.REPLIT_DOMAINS) {
  REDIRECT_URI = `https://${process.env.REPLIT_DOMAINS}/api/calendar/google/callback`;
  console.log('[DOMAIN CONFIG] Falling back to Replit domain for OAuth callbacks');
}
*/

// Print all environment information for debugging
console.log('=== Google OAuth Debug Information ===');
console.log('REDIRECT_URI:', REDIRECT_URI);
console.log('process.env.REPLIT_DOMAINS:', process.env.REPLIT_DOMAINS);
console.log('process.env.CUSTOM_DOMAIN:', process.env.CUSTOM_DOMAIN);
console.log('client_id available:', !!process.env.GOOGLE_CLIENT_ID);
console.log('client_secret available:', !!process.env.GOOGLE_CLIENT_SECRET);
console.log('======================================');

// Calendar API scopes and People API for user profile
const SCOPES = [
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile'
];

/**
 * Create a brand-new OAuth2 client instance.
 *
 * IMPORTANT: We intentionally never share a single module-level OAuth2Client
 * across requests. Each call site must construct its own instance and set
 * credentials on that local instance only. Node.js interleaves async
 * requests, so a shared client's credentials could be overwritten by a
 * different user's request between an `await` and the next use, causing one
 * user's Google Calendar operations to run against another user's account.
 */
function createOAuth2Client(): OAuth2Client {
  return new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    REDIRECT_URI
  );
}

/**
 * Get the URL for OAuth authorization
 */
export function getAuthUrl(): string {
  const oauth2Client = createOAuth2Client();
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent' // Force to get refresh token every time
  });
}

/**
 * Set credentials from the authorization code
 */
export async function setCredentialsFromCode(code: string): Promise<{ 
  tokens: any, 
  userInfo?: { email: string, name: string } 
}> {
  const oauth2Client = createOAuth2Client();
  const { tokens } = await oauth2Client.getToken(code);
  oauth2Client.setCredentials(tokens);
  
  // Get user information
  let name = '';
  let email = '';
  
  try {
    // Try to get user info from People API first
    const people = google.people({ version: 'v1', auth: oauth2Client });
    const userInfoResponse = await people.people.get({
      resourceName: 'people/me',
      personFields: 'names,emailAddresses',
    });
    
    name = userInfoResponse.data.names?.[0]?.displayName || '';
    email = userInfoResponse.data.emailAddresses?.[0]?.value || '';
  } catch (peopleError) {
    console.warn('Error getting user info from People API:', peopleError);
    // Fallback to userinfo endpoint if People API fails
    try {
      const oauth2 = google.oauth2('v2');
      const userInfo = await oauth2.userinfo.get({ auth: oauth2Client });
      name = userInfo.data.name || '';
      email = userInfo.data.email || '';
    } catch (userinfoError) {
      console.error('Error getting user info from userinfo endpoint:', userinfoError);
      // Continue without user info
    }
  }
  
  return { 
    tokens,
    userInfo: { email, name }
  };
}

/**
 * Export gigs to Google Calendar
 */
export async function exportGigsToGoogleCalendar(
  userId: number, 
  tokens: any
): Promise<{ exported: number, errors: number }> {
  try {
    // Use a per-call OAuth2 client so concurrent requests from other users
    // can never overwrite these credentials mid-flight.
    const oauth2Client = createOAuth2Client();
    oauth2Client.setCredentials(tokens);
    
    // Get the Calendar API
    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
    
    // Get all gigs for this user
    const gigs = await storage.getGigsByUserId(userId);
    
    // Results tracking
    let exported = 0;
    let errors = 0;
    
    // Process each gig
    for (const gig of gigs) {
      try {
        // Parse date and time
        const startDate = new Date(gig.date);
        if (gig.time) {
          const [hours, minutes] = gig.time.split(':').map(Number);
          startDate.setHours(hours || 0, minutes || 0, 0);
        }
        
        // Create end date (default: 3 hours after start time)
        const endDate = new Date(startDate);
        endDate.setHours(endDate.getHours() + 3);
        
        // Create event
        await calendar.events.insert({
          calendarId: 'primary',
          requestBody: {
            summary: gig.title,
            location: `${gig.venueName}${gig.venueAddress ? `, ${gig.venueAddress}` : ''}${gig.city ? `, ${gig.city}` : ''}${gig.country ? `, ${gig.country}` : ''}`,
            description: `JamJar Gig\n\n${gig.notes || ''}`,
            start: {
              dateTime: startDate.toISOString(),
              timeZone: 'UTC'
            },
            end: {
              dateTime: endDate.toISOString(),
              timeZone: 'UTC'
            },
            status: gig.status === 'confirmed' ? 'confirmed' : 
                   gig.status === 'cancelled' ? 'cancelled' : 'tentative',
            extendedProperties: {
              private: {
                jamjarGigId: gig.id.toString(),
                paymentStatus: gig.paymentStatus || 'not_paid'
              }
            }
          }
        });
        
        exported++;
      } catch (error) {
        console.error(`Error exporting gig ${gig.id} to Google Calendar:`, error);
        errors++;
      }
    }
    
    return { exported, errors };
  } catch (error) {
    console.error('Error exporting gigs to Google Calendar:', error);
    throw new Error('Failed to export gigs to Google Calendar');
  }
}

/**
 * Import events from Google Calendar
 */
export async function importEventsFromGoogleCalendar(
  userId: number,
  tokens: any
): Promise<{ imported: Gig[], errors: number }> {
  try {
    // Use a per-call OAuth2 client so concurrent requests from other users
    // can never overwrite these credentials mid-flight.
    const oauth2Client = createOAuth2Client();
    oauth2Client.setCredentials(tokens);
    
    // Get the Calendar API
    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
    
    // Get future events
    const now = new Date();
    const response = await calendar.events.list({
      calendarId: 'primary',
      timeMin: now.toISOString(),
      maxResults: 100,
      singleEvents: true,
      orderBy: 'startTime'
    });
    
    const events = response.data.items || [];
    
    // Results tracking
    const imported: Gig[] = [];
    let errors = 0;
    
    // Process each event
    for (const event of events) {
      try {
        // Skip events that are already linked to JamJar
        const isJamJarEvent = event.extendedProperties?.private?.jamjarGigId;
        if (isJamJarEvent) continue;
        
        // Skip events without a start date/time
        if (!event.start?.dateTime) continue;
        
        // Parse event details
        const startDate = new Date(event.start.dateTime);
        
        // Format time string (HH:MM)
        const hours = startDate.getHours().toString().padStart(2, '0');
        const minutes = startDate.getMinutes().toString().padStart(2, '0');
        const timeString = `${hours}:${minutes}`;
        
        // Parse location
        let venueName = '';
        let venueAddress = '';
        let city = '';
        let country = '';
        
        if (event.location) {
          const locationParts = event.location.split(',').map(part => part.trim());
          venueName = locationParts[0] || '';
          venueAddress = locationParts[1] || '';
          city = locationParts[2] || '';
          country = locationParts[3] || '';
        }
        
        // Create gig object
        const gigData = {
          userId,
          title: event.summary || 'Imported from Google Calendar',
          venueName: venueName || 'Unknown Venue',
          venueAddress,
          city,
          country,
          date: startDate.toISOString().split('T')[0],
          time: timeString,
          amount: null,
          status: 'pending' as const,
          paymentStatus: 'not_paid' as const,
          notes: event.description || '',
          invoice: null
        };
        
        // Save to database
        const gig = await storage.createGig(gigData);
        imported.push(gig);
        
        // Update the Google Calendar event with JamJar gig ID for future reference
        await calendar.events.patch({
          calendarId: 'primary',
          eventId: event.id as string,
          requestBody: {
            extendedProperties: {
              private: {
                jamjarGigId: gig.id.toString()
              }
            }
          }
        });
      } catch (error) {
        console.error('Error importing event from Google Calendar:', error);
        errors++;
      }
    }
    
    return { imported, errors };
  } catch (error) {
    console.error('Error importing events from Google Calendar:', error);
    throw new Error('Failed to import events from Google Calendar');
  }
}

/**
 * Verify if tokens are still valid, refresh if necessary
 */
export async function verifyTokens(tokens: any): Promise<{ valid: boolean, tokens?: any }> {
  // Use a per-call OAuth2 client so concurrent requests from other users
  // can never overwrite these credentials mid-flight.
  const oauth2Client = createOAuth2Client();
  try {
    oauth2Client.setCredentials(tokens);
    
    // Try a simple API call to verify credentials
    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
    await calendar.calendarList.list({ maxResults: 1 });
    
    // If we got here, the tokens are valid
    return { valid: true, tokens: oauth2Client.credentials };
  } catch (error) {
    console.error('Error verifying Google Calendar tokens:', error);
    
    // Try to refresh the token if we have a refresh token
    if (tokens.refresh_token) {
      try {
        oauth2Client.setCredentials({
          refresh_token: tokens.refresh_token
        });
        
        const { credentials } = await oauth2Client.refreshAccessToken();
        return { valid: true, tokens: credentials };
      } catch (refreshError) {
        console.error('Error refreshing Google Calendar tokens:', refreshError);
        return { valid: false };
      }
    }
    
    return { valid: false };
  }
}