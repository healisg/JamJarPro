import ical, { ICalEventStatus } from 'ical-generator';
import * as nodeIcal from 'node-ical';
import path from 'path';
import fs from 'fs';
import { Gig, type InsertGig } from '../shared/schema';
import { storage } from './storage';

// Helper to format a date object to YYYY-MM-DD string (for schema compatibility)
function formatDateToString(date: Date): string {
  return date.toISOString().split('T')[0];
}

// Function to generate an iCal file for a single gig
export function generateICalForSingleGig(gig: Gig): string {
  const calendar = ical({
    name: 'JamJar Gig',
    prodId: { company: 'JamJar', product: 'Gig Manager' },
    timezone: 'UTC'
  });

  const startDate = new Date(gig.date);
  
  // If time is provided, parse it, otherwise set to noon
  if (gig.time) {
    const [hours, minutes] = gig.time.split(':').map(Number);
    startDate.setHours(hours || 12, minutes || 0, 0);
  } else {
    startDate.setHours(12, 0, 0);
  }
  
  // Create end date - use endTime if available, otherwise 3 hours after start
  const endDate = new Date(startDate);
  if (gig.endTime) {
    const [hours, minutes] = gig.endTime.split(':').map(Number);
    endDate.setHours(hours || 15, minutes || 0, 0);
  } else {
    endDate.setHours(endDate.getHours() + 3);
  }
  
  // Build location string
  const locationParts = [gig.venueName];
  if (gig.venueAddress) locationParts.push(gig.venueAddress);
  if (gig.city) locationParts.push(gig.city);
  if (gig.country) locationParts.push(gig.country);
  
  calendar.createEvent({
    id: gig.id.toString(),
    start: startDate,
    end: endDate,
    summary: gig.title,
    description: gig.notes || '',
    location: locationParts.join(', '),
    url: `${process.env.BASE_URL || ''}/gigs/${gig.id}`,
    organizer: {
      name: 'JamJar',
      email: 'noreply@jamjar.app'
    },
    status: gig.status === 'confirmed' ? ICalEventStatus.CONFIRMED : gig.status === 'cancelled' ? ICalEventStatus.CANCELLED : ICalEventStatus.TENTATIVE,
    created: gig.createdAt,
    lastModified: new Date()
  });
  
  return calendar.toString();
}

// Function to generate an iCal file from gigs
export async function generateICalFromGigs(userId: number): Promise<string> {
  try {
    // Get all gigs for this user
    const gigs = await storage.getGigsByUserId(userId);
    
    // Create a new calendar
    const calendar = ical({
      name: 'JamJar Gigs',
      prodId: { company: 'JamJar', product: 'Gig Manager' },
      timezone: 'UTC'
    });
    
    // Add each gig as an event
    gigs.forEach(gig => {
      const startDate = new Date(gig.date);
      
      // If time is provided, parse it, otherwise set to midnight
      if (gig.time) {
        const [hours, minutes] = gig.time.split(':').map(Number);
        startDate.setHours(hours || 0, minutes || 0, 0);
      }
      
      // Create end date (default: 3 hours after start time)
      const endDate = new Date(startDate);
      endDate.setHours(endDate.getHours() + 3);
      
      // Add the event to the calendar
      calendar.createEvent({
        id: gig.id.toString(),
        start: startDate,
        end: endDate,
        summary: gig.title,
        description: gig.notes || '',
        location: `${gig.venueName}${gig.venueAddress ? `, ${gig.venueAddress}` : ''}${gig.city ? `, ${gig.city}` : ''}${gig.country ? `, ${gig.country}` : ''}`,
        url: `${process.env.BASE_URL || ''}/gigs/${gig.id}`,
        organizer: {
          name: 'JamJar',
          email: 'noreply@jamjar.app'
        },
        status: gig.status === 'confirmed' ? ICalEventStatus.CONFIRMED : gig.status === 'cancelled' ? ICalEventStatus.CANCELLED : ICalEventStatus.TENTATIVE,
        created: gig.createdAt,
        lastModified: new Date()
      });
    });
    
    // Return the calendar as a string
    return calendar.toString();
  } catch (error) {
    console.error('Error generating iCal', error);
    throw new Error('Failed to generate iCal file');
  }
}

// Function to process an uploaded iCal file and create gigs
export async function processICalFile(fileContent: string, userId: number): Promise<Gig[]> {
  try {
    // Parse the iCal data
    const events = nodeIcal.parseICS(fileContent);
    
    const createdGigs: Gig[] = [];
    
    // Process each event
    for (const eventId in events) {
      const event = events[eventId];
      
      // Skip anything that's not a VEVENT
      if (event.type !== 'VEVENT') continue;
      
      // Extract time information
      const start = event.start;
      let timeString = '';
      
      if (start) {
        const hours = start.getHours().toString().padStart(2, '0');
        const minutes = start.getMinutes().toString().padStart(2, '0');
        timeString = `${hours}:${minutes}`;
      }
      
      // Parse location field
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
      
      // Create a new gig
      const gigData: InsertGig & { userId: number } = {
        userId,
        title: event.summary || 'Imported Gig',
        venueName: venueName || 'Unknown Venue',
        venueAddress,
        city,
        country,
        date: formatDateToString(start ? new Date(start) : new Date()),
        time: timeString,
        amount: null,
        status: event.status?.toLowerCase() === 'confirmed' ? 'confirmed' : 
                event.status?.toLowerCase() === 'cancelled' ? 'cancelled' : 'pending',
        paymentStatus: 'not_paid',
        invoice: null,
        notes: event.description || ''
      };
      
      // Save the gig to the database
      const gig = await storage.createGig(gigData);
      createdGigs.push(gig);
    }
    
    return createdGigs;
  } catch (error) {
    console.error('Error processing iCal file', error);
    throw new Error('Failed to process iCal file');
  }
}

// Function to create temp file for iCal download and return its path
export function saveICalToTempFile(icalContent: string): string {
  try {
    // Create uploads/temp directory if it doesn't exist
    const tempDir = path.join(process.cwd(), 'uploads', 'temp');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }
    
    // Create a unique filename
    const filename = `calendar_${Date.now()}.ics`;
    const filePath = path.join(tempDir, filename);
    
    // Write the content to the file
    fs.writeFileSync(filePath, icalContent);
    
    return `/uploads/temp/${filename}`;
  } catch (error) {
    console.error('Error saving iCal file', error);
    throw new Error('Failed to save iCal file');
  }
}