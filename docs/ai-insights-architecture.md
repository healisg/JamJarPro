
# AI Insights Architecture Documentation

## Overview
The WelcomeCard component currently implements a sophisticated mock AI insights system that rotates through personalized recommendations based on user profile data.

## Current Architecture

### Core Components
- **File**: `client/src/components/dashboard/welcome-card.tsx`
- **Function**: `generatePersonalizedInsights()`
- **Update Cycle**: 8-second rotation via `useEffect` with `setInterval`

### Data Sources (Currently Mock)
- User Genre (Rock, Jazz, Pop, Classical, Folk)
- Account Type (Band vs Solo Artist)
- Profile Completeness (Website, Google Calendar integration)
- Simulated market data and booking trends

### Insight Types
- `venue`: Genre-specific venue recommendations
- `resource`: Management tips and tools
- `opportunity`: Market opportunities and missing features
- `tip`: Actionable advice for user type
- `local`: Location-based market insights

## Real-Time Implementation Plan

### 1. Location Services Integration
```typescript
const getUserLocation = async () => {
  if (navigator.geolocation) {
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition((position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
      });
    });
  }
};
```

### 2. External APIs Needed
- Venue booking platforms (Eventbrite, Bandsintown)
- Music industry analytics APIs
- Local event calendar services
- Market pricing data sources

### 3. Backend Processing
- Server-side insight generation endpoint
- Real-time data fetching and caching
- Priority scoring algorithm for insights

### 4. Real-Time Updates
- WebSocket connection for live updates
- Polling mechanism for market data
- Background sync for location-based insights

## Current Mock System Features
- Priority scoring (1-10)
- Action buttons with routing
- Smooth animations and transitions
- Genre-specific recommendations
- Profile completion tracking

## Implementation Notes
- All insights include actionable next steps
- System respects user privacy preferences
- Graceful fallback to profile prompts when incomplete
- Mobile-responsive design with proper animations

## Next Steps
1. Set up location permission handling
2. Research and integrate venue booking APIs
3. Create backend processing pipeline
4. Implement WebSocket real-time updates
5. Add user preference controls for insight types
