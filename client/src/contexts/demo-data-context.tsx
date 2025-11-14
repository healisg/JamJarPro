import { createContext, useContext, ReactNode, useEffect, useRef } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Sample demo data matching real schema types
const DEMO_USER = {
  id: 1,
  username: 'demo_musician',
  email: 'demo@jamjarpro.com',
  fullName: 'Alex Morgan',
  genre: 'jazz',
  accountType: 'individual' as const,
  subscriptionStatus: 'active' as const,
  googleCalendarConnected: false,
};

const DEMO_STATS = {
  totalIncome: 2450,
  pendingGigs: 8,
  totalExpenses: 380,
  gigCount: 12,
};

const DEMO_GIGS = [
  {
    id: 1,
    userId: 1,
    title: 'Jazz Night',
    venueName: 'Blue Note Jazz Club',
    venueAddress: '131 W 3rd St',
    city: 'New York',
    country: 'USA',
    date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 3 days from now
    time: '20:00',
    endTime: '23:00',
    amount: '450',
    status: 'confirmed' as const,
    paymentStatus: 'deposit_paid' as const,
    notes: 'Bring portable PA system',
    createdAt: new Date().toISOString(),
  },
  {
    id: 2,
    userId: 1,
    title: 'Wedding Reception',
    venueName: 'The Grand Ballroom',
    venueAddress: '789 Park Avenue',
    city: 'Chicago',
    country: 'USA',
    date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 14 days from now
    time: '18:00',
    endTime: '22:00',
    amount: '800',
    status: 'confirmed' as const,
    paymentStatus: 'deposit_paid' as const,
    notes: 'First dance song: "At Last" by Etta James',
    createdAt: new Date().toISOString(),
  },
  {
    id: 3,
    userId: 1,
    title: 'Corporate Event',
    venueName: 'Tech Hub Conference Center',
    venueAddress: '555 Silicon Valley Dr',
    city: 'San Francisco',
    country: 'USA',
    date: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 21 days from now
    time: '19:00',
    endTime: '21:00',
    amount: '650',
    status: 'offer_accepted' as const,
    paymentStatus: 'not_paid' as const,
    notes: 'Jazz standards and light background music',
    createdAt: new Date().toISOString(),
  },
  {
    id: 4,
    userId: 1,
    title: 'Summer Jazz Festival',
    venueName: 'Riverside Park',
    venueAddress: 'Waterfront Promenade',
    city: 'Portland',
    country: 'USA',
    date: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 45 days from now
    time: '15:00',
    endTime: '16:30',
    amount: '550',
    status: 'confirmed' as const,
    paymentStatus: 'not_paid' as const,
    notes: 'Outdoor stage - bring weather protection for equipment',
    createdAt: new Date().toISOString(),
  },
  // Past gigs for completed count
  {
    id: 5,
    userId: 1,
    title: 'Jazz Brunch',
    venueName: 'Cafe Melody',
    venueAddress: '42 Main Street',
    city: 'Boston',
    country: 'USA',
    date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 7 days ago
    time: '11:00',
    endTime: '14:00',
    amount: '300',
    status: 'confirmed' as const,
    paymentStatus: 'fully_paid' as const,
    createdAt: new Date().toISOString(),
  },
];

const DEMO_EXPENSES = [
  {
    id: 1,
    userId: 1,
    title: 'Fuel - Travel to Brighton',
    amount: '45',
    date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    category: 'travel' as const,
    taxDeductible: true,
    notes: 'Round trip for Blue Note gig',
    createdAt: new Date().toISOString(),
  },
  {
    id: 2,
    userId: 1,
    title: 'XLR Cable',
    amount: '25',
    date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    category: 'equipment' as const,
    taxDeductible: true,
    notes: 'Replacement for damaged cable',
    createdAt: new Date().toISOString(),
  },
  {
    id: 3,
    userId: 1,
    title: 'Sheet Music',
    amount: '12',
    date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    category: 'other' as const,
    taxDeductible: true,
    notes: 'New arrangements for wedding set',
    createdAt: new Date().toISOString(),
  },
  {
    id: 4,
    userId: 1,
    title: 'Hotel - NYC',
    amount: '120',
    date: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    category: 'lodging' as const,
    taxDeductible: true,
    notes: 'Overnight stay for Blue Note gig',
    createdAt: new Date().toISOString(),
  },
  {
    id: 5,
    userId: 1,
    title: 'Strings - Guitar',
    amount: '18',
    date: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    category: 'equipment' as const,
    taxDeductible: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 6,
    userId: 1,
    title: 'Business Cards',
    amount: '35',
    date: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    category: 'marketing' as const,
    taxDeductible: true,
    notes: 'New batch with updated website',
    createdAt: new Date().toISOString(),
  },
  {
    id: 7,
    userId: 1,
    title: 'Parking - Festival',
    amount: '15',
    date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    category: 'transportation' as const,
    taxDeductible: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 8,
    userId: 1,
    title: 'Microphone Stand',
    amount: '65',
    date: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    category: 'equipment' as const,
    taxDeductible: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 9,
    userId: 1,
    title: 'Website Hosting',
    amount: '45',
    date: new Date(Date.now() - 50 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    category: 'marketing' as const,
    taxDeductible: true,
    notes: 'Annual domain and hosting renewal',
    createdAt: new Date().toISOString(),
  },
];

interface DemoDataContextValue {
  isDemo: boolean;
}

const DemoDataContext = createContext<DemoDataContextValue>({ isDemo: false });

export const useDemoData = () => useContext(DemoDataContext);

// Custom query client for demo mode
const createDemoQueryClient = () => {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Override default fetcher for demo mode
        queryFn: async ({ queryKey }) => {
          const url = queryKey[0] as string;
          
          // Mock API responses based on endpoint
          if (url === '/api/stats') {
            return DEMO_STATS;
          }
          if (url === '/api/gigs') {
            return DEMO_GIGS;
          }
          if (url === '/api/expenses') {
            return DEMO_EXPENSES;
          }
          if (url === '/api/user') {
            return DEMO_USER;
          }
          
          // Default empty response for unknown endpoints
          return {};
        },
        retry: false,
        refetchOnWindowFocus: false,
      },
    },
  });
};

interface DemoDataProviderProps {
  children: ReactNode;
}

// Store original fetch globally
let originalFetchRef: typeof fetch | null = null;
let fetchOverrideActive = false;

export function DemoDataProvider({ children }: DemoDataProviderProps) {
  const demoQueryClient = createDemoQueryClient();

  // Override fetch synchronously before rendering children
  if (!fetchOverrideActive) {
    originalFetchRef = window.fetch;
    fetchOverrideActive = true;

    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      
      // Intercept API calls and return mock data
      if (url.includes('/api/stats')) {
        return Promise.resolve(new Response(JSON.stringify(DEMO_STATS), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        }));
      }
      if (url.includes('/api/gigs')) {
        return Promise.resolve(new Response(JSON.stringify(DEMO_GIGS), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        }));
      }
      if (url.includes('/api/expenses')) {
        return Promise.resolve(new Response(JSON.stringify(DEMO_EXPENSES), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        }));
      }
      if (url.includes('/api/user')) {
        return Promise.resolve(new Response(JSON.stringify(DEMO_USER), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        }));
      }
      
      // For non-intercepted calls, use original fetch
      return originalFetchRef!(input, init);
    };
  }

  // Cleanup: restore original fetch when component unmounts
  useEffect(() => {
    return () => {
      if (originalFetchRef && fetchOverrideActive) {
        window.fetch = originalFetchRef;
        fetchOverrideActive = false;
        originalFetchRef = null;
      }
    };
  }, []);

  return (
    <DemoDataContext.Provider value={{ isDemo: true }}>
      <QueryClientProvider client={demoQueryClient}>
        {children}
      </QueryClientProvider>
    </DemoDataContext.Provider>
  );
}
