import { useState, useEffect, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  CalendarIcon, 
  ClockIcon, 
  MapPinIcon, 
  DollarSignIcon,
  UsersIcon,
  WrenchIcon,
  MusicIcon,
  UserIcon,
  MessageSquareIcon,
  ArrowLeftIcon,
  X
} from 'lucide-react';

interface DemoGigDetailProps {
  gigId: number;
  onClose?: () => void;
  onBack?: () => void;
  onTriggerWaitlist?: () => void;
}

// Mock gig data based on the demo gigs
const DEMO_GIGS_DATA: Record<number, any> = {
  1: {
    id: 1,
    title: "Jazz Night at The Blue Note",
    venue: "The Blue Note",
    address: "131 W 3rd St, New York, NY 10012",
    date: "2025-11-20",
    startTime: "20:00",
    endTime: "23:00",
    amount: 450,
    paymentStatus: "deposit_paid",
    status: "confirmed",
    description: "Weekly jazz night featuring a mix of standards and original compositions. Three sets with breaks.",
    notes: "Bring the portable PA system. Parking available at the venue.",
    genre: "Jazz",
    clientName: "Michael Thompson",
    clientEmail: "michael@bluenote.com",
    clientPhone: "+1 (212) 555-0123",
    deposit: 200,
    balanceDue: 250,
    members: [
      { name: "Sarah Johnson", role: "Vocalist", fee: 150 },
      { name: "Marcus Lee", role: "Bass", fee: 120 },
      { name: "David Chen", role: "Drums", fee: 100 }
    ],
    gear: [
      { item: "Portable PA System", packed: false },
      { item: "Microphones (x3)", packed: true },
      { item: "Music Stands", packed: true }
    ],
    playlist: [
      { song: "Blue in Green", artist: "Miles Davis", duration: "5:23" },
      { song: "Giant Steps", artist: "John Coltrane", duration: "4:43" },
      { song: "All Blues", artist: "Miles Davis", duration: "11:33" }
    ]
  },
  2: {
    id: 2,
    title: "Wedding Reception - Smith & Johnson",
    venue: "Grand Hotel Ballroom",
    address: "500 Park Avenue, New York, NY 10022",
    date: "2025-11-25",
    startTime: "18:00",
    endTime: "23:00",
    amount: 1200,
    paymentStatus: "not_paid",
    status: "confirmed",
    description: "Wedding reception entertainment. Mix of jazz standards, pop covers, and dance music.",
    notes: "Black tie event. Sound system provided by venue. First dance song: 'At Last' by Etta James",
    genre: "Jazz, Pop",
    clientName: "Emily Smith",
    clientEmail: "emily.smith@email.com",
    clientPhone: "+1 (917) 555-0456",
    deposit: 0,
    balanceDue: 1200,
    members: [
      { name: "Sarah Johnson", role: "Vocalist", fee: 300 },
      { name: "Marcus Lee", role: "Bass", fee: 250 },
      { name: "David Chen", role: "Drums", fee: 250 }
    ],
    gear: [
      { item: "Formal Attire", packed: false },
      { item: "Backup Microphone", packed: false },
      { item: "Set List Binder", packed: true }
    ],
    playlist: [
      { song: "At Last", artist: "Etta James", duration: "3:01" },
      { song: "Fly Me to the Moon", artist: "Frank Sinatra", duration: "2:28" },
      { song: "Isn't She Lovely", artist: "Stevie Wonder", duration: "6:34" }
    ]
  }
};

export function DemoGigDetail({ gigId, onClose, onBack, onTriggerWaitlist }: DemoGigDetailProps) {
  const [hasScrolled, setHasScrolled] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [popupTriggered, setPopupTriggered] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  
  const gig = DEMO_GIGS_DATA[gigId] || DEMO_GIGS_DATA[1];

  // Trigger waitlist popup helper
  const triggerWaitlistPopup = () => {
    if (!popupTriggered && onTriggerWaitlist) {
      setPopupTriggered(true);
      onTriggerWaitlist();
    }
  };

  // Track scroll within the modal container for waitlist popup trigger
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const scrolled = container.scrollTop > 300;
      if (scrolled && !hasScrolled && !popupTriggered) {
        setHasScrolled(true);
        // Trigger waitlist popup after scrolling
        setTimeout(() => {
          triggerWaitlistPopup();
        }, 1500);
      }
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, [hasScrolled, popupTriggered]);

  // Fallback timer - ensure waitlist popup appears after 10 seconds
  useEffect(() => {
    const fallbackTimer = setTimeout(() => {
      if (!popupTriggered) {
        triggerWaitlistPopup();
      }
    }, 10000); // 10 seconds

    return () => clearTimeout(fallbackTimer);
  }, [popupTriggered]);

  // Track tab clicks for waitlist popup trigger
  const handleTabClick = () => {
    if (!hasInteracted && !popupTriggered) {
      setHasInteracted(true);
      // Trigger waitlist popup after clicking tabs
      setTimeout(() => {
        triggerWaitlistPopup();
      }, 2000);
    }
  };

  const formattedDate = new Date(gig.date).toLocaleDateString('en-GB', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const formatCurrency = (amount: number) => `£${amount.toFixed(2)}`;

  return (
    <div 
      ref={scrollContainerRef}
      className="relative min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 p-6 overflow-y-auto max-h-[90vh]"
    >
      {/* Close button */}
      {onClose && (
        <Button
          onClick={onClose}
          variant="ghost"
          size="icon"
          className="absolute top-4 right-4 rounded-full hover:bg-neutral-200 z-50"
          data-testid="button-close-demo"
        >
          <X className="h-4 w-4" />
        </Button>
      )}

      <div className="max-w-6xl mx-auto">
        {/* Header with Back Button */}
        <div className="mb-6">
          {onBack && (
            <Button 
              variant="ghost" 
              onClick={onBack}
              className="mb-4 -ml-2 hover:bg-neutral-200 rounded-full"
              data-testid="button-back-to-dashboard"
            >
              <ArrowLeftIcon className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          )}
          
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-neutral-900 mb-2">{gig.title}</h1>
              <p className="text-lg text-neutral-600">{formattedDate}</p>
            </div>
            <Badge className="bg-green-500 text-white px-4 py-2 text-sm">
              Demo Preview
            </Badge>
          </div>
        </div>

        {/* Vibrant Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card className="bg-gradient-to-r from-blue-500 to-purple-600 text-white border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm opacity-90 mb-1">Status</p>
                  <p className="text-2xl font-bold capitalize">{gig.status}</p>
                </div>
                <CalendarIcon className="h-10 w-10 opacity-80" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-green-500 to-emerald-600 text-white border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm opacity-90 mb-1">Gig Fee</p>
                  <p className="text-2xl font-bold">{formatCurrency(gig.amount)}</p>
                </div>
                <DollarSignIcon className="h-10 w-10 opacity-80" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-orange-500 to-pink-600 text-white border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm opacity-90 mb-1">Payment Status</p>
                  <p className="text-2xl font-bold">
                    {gig.paymentStatus === 'not_paid' ? 'Not Paid' : 
                     gig.paymentStatus === 'deposit_paid' ? 'Deposit Paid' : 'Fully Paid'}
                  </p>
                </div>
                <DollarSignIcon className="h-10 w-10 opacity-80" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabbed Interface */}
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-4 md:grid-cols-7 h-12 bg-neutral-200 rounded-full p-1">
            <TabsTrigger 
              value="overview" 
              className="flex items-center space-x-1 rounded-full data-[state=active]:bg-white data-[state=active]:shadow-sm"
              onClick={handleTabClick}
            >
              <CalendarIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Overview</span>
            </TabsTrigger>
            <TabsTrigger 
              value="members" 
              className="flex items-center space-x-1 rounded-full data-[state=active]:bg-white data-[state=active]:shadow-sm"
              onClick={handleTabClick}
            >
              <UsersIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Members</span>
            </TabsTrigger>
            <TabsTrigger 
              value="budget" 
              className="flex items-center space-x-1 rounded-full data-[state=active]:bg-white data-[state=active]:shadow-sm"
              onClick={handleTabClick}
            >
              <DollarSignIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Budget</span>
            </TabsTrigger>
            <TabsTrigger 
              value="gear" 
              className="flex items-center space-x-1 rounded-full data-[state=active]:bg-white data-[state=active]:shadow-sm"
              onClick={handleTabClick}
            >
              <WrenchIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Gear</span>
            </TabsTrigger>
            <TabsTrigger 
              value="playlist" 
              className="hidden md:flex items-center space-x-1 rounded-full data-[state=active]:bg-white data-[state=active]:shadow-sm"
              onClick={handleTabClick}
            >
              <MusicIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Playlist</span>
            </TabsTrigger>
            <TabsTrigger 
              value="client" 
              className="hidden md:flex items-center space-x-1 rounded-full data-[state=active]:bg-white data-[state=active]:shadow-sm"
              onClick={handleTabClick}
            >
              <UserIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Client</span>
            </TabsTrigger>
            <TabsTrigger 
              value="messages" 
              className="hidden md:flex items-center space-x-1 rounded-full data-[state=active]:bg-white data-[state=active]:shadow-sm"
              onClick={handleTabClick}
            >
              <MessageSquareIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Messages</span>
            </TabsTrigger>
          </TabsList>

          <div className="mt-6">
            <TabsContent value="overview">
              <Card>
                <CardContent className="p-6 space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-2 flex items-center">
                      <MapPinIcon className="h-5 w-5 mr-2 text-neutral-600" />
                      Venue Details
                    </h3>
                    <p className="text-neutral-700">{gig.venue}</p>
                    <p className="text-neutral-600 text-sm">{gig.address}</p>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold mb-2 flex items-center">
                      <ClockIcon className="h-5 w-5 mr-2 text-neutral-600" />
                      Time
                    </h3>
                    <p className="text-neutral-700">{gig.startTime} - {gig.endTime}</p>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold mb-2">Description</h3>
                    <p className="text-neutral-700">{gig.description}</p>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold mb-2">Notes</h3>
                    <p className="text-neutral-700">{gig.notes}</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="members">
              <Card>
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold mb-4">Band Members</h3>
                  <div className="space-y-3">
                    {gig.members.map((member: any, index: number) => (
                      <div key={index} className="flex justify-between items-center p-4 bg-neutral-50 rounded-lg">
                        <div>
                          <p className="font-medium">{member.name}</p>
                          <p className="text-sm text-neutral-600">{member.role}</p>
                        </div>
                        <p className="font-semibold text-green-600">{formatCurrency(member.fee)}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="budget">
              <Card>
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold mb-4">Budget Breakdown</h3>
                  <div className="space-y-4">
                    <div className="flex justify-between p-4 bg-green-50 rounded-lg">
                      <span className="font-medium">Total Gig Fee</span>
                      <span className="font-bold text-green-600">{formatCurrency(gig.amount)}</span>
                    </div>
                    <div className="flex justify-between p-4 bg-blue-50 rounded-lg">
                      <span className="font-medium">Deposit Paid</span>
                      <span className="font-bold text-blue-600">{formatCurrency(gig.deposit)}</span>
                    </div>
                    <div className="flex justify-between p-4 bg-orange-50 rounded-lg">
                      <span className="font-medium">Balance Due</span>
                      <span className="font-bold text-orange-600">{formatCurrency(gig.balanceDue)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="gear">
              <Card>
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold mb-4">Gear Checklist</h3>
                  <div className="space-y-2">
                    {gig.gear.map((item: any, index: number) => (
                      <div key={index} className="flex items-center p-3 bg-neutral-50 rounded-lg">
                        <input 
                          type="checkbox" 
                          checked={item.packed} 
                          readOnly
                          className="mr-3 h-5 w-5"
                        />
                        <span className={item.packed ? 'text-neutral-600 line-through' : 'text-neutral-900'}>
                          {item.item}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="playlist">
              <Card>
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold mb-4">Set List</h3>
                  <div className="space-y-3">
                    {gig.playlist.map((song: any, index: number) => (
                      <div key={index} className="flex justify-between items-center p-4 bg-neutral-50 rounded-lg">
                        <div>
                          <p className="font-medium">{song.song}</p>
                          <p className="text-sm text-neutral-600">{song.artist}</p>
                        </div>
                        <span className="text-neutral-600 text-sm">{song.duration}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="client">
              <Card>
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold mb-4">Client Information</h3>
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm text-neutral-600">Name</p>
                      <p className="font-medium">{gig.clientName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-neutral-600">Email</p>
                      <p className="font-medium">{gig.clientEmail}</p>
                    </div>
                    <div>
                      <p className="text-sm text-neutral-600">Phone</p>
                      <p className="font-medium">{gig.clientPhone}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="messages">
              <Card>
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold mb-4">Messages</h3>
                  <div className="text-center py-8 text-neutral-600">
                    <MessageSquareIcon className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>No messages yet for this gig</p>
                    <p className="text-sm mt-2">Demo feature - messages would appear here</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </div>
        </Tabs>

        {/* Demo Footer Note */}
        <div className="mt-8 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <p className="text-sm text-blue-800 text-center">
            ✨ This is a demo preview. Sign up to manage your real gigs with all these features!
          </p>
        </div>
      </div>
    </div>
  );
}
