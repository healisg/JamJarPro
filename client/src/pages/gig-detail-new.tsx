import { useQuery } from '@tanstack/react-query';
import { useParams } from 'wouter';
import { getQueryFn } from '@/lib/queryClient';
import { Gig } from '@shared/schema';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency, getPaymentStatusColor } from '@/lib/utils';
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
  ArrowLeftIcon
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLocation } from 'wouter';

// Import tab components
import { GigOverviewTab } from '@/components/gigs/tabs/gig-overview-tab';
import { BandMembersTab } from '@/components/gigs/tabs/band-members-tab';
import { BudgetPaymentsTab } from '@/components/gigs/tabs/budget-payments-tab';
import { GearSetupTab } from '@/components/gigs/tabs/gear-setup-tab';
import { PlaylistTab } from '@/components/gigs/tabs/playlist-tab';
import { ClientDetailsTab } from '@/components/gigs/tabs/client-details-tab';
import { MessagesTab } from '@/components/gigs/tabs/messages-tab';

export default function GigDetailNew() {
  const params = useParams();
  const [, navigate] = useLocation();
  const gigId = parseInt(params.id || '0');

  const { data: gig, isLoading, error } = useQuery<Gig>({
    queryKey: ['/api/gigs', gigId],
    queryFn: getQueryFn({ on401: 'throw' }),
    enabled: !!gigId && !isNaN(gigId),
  });

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-32 mt-2" />
        </div>
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (error || !gig) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Gig Not Found</h1>
          <p className="text-gray-600 mb-4">
            The gig you're looking for doesn't exist or you don't have access to it.
          </p>
          <Button onClick={() => navigate('/dashboard')}>
            <ArrowLeftIcon className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  const formattedDate = new Date(gig.date).toLocaleDateString('en-GB', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-4">
            <Button 
              variant="ghost" 
              onClick={() => navigate('/dashboard')}
              className="flex items-center"
            >
              <ArrowLeftIcon className="h-4 w-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{gig.title}</h1>
              <p className="text-lg text-gray-600">{formattedDate}</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <Badge 
              variant="outline" 
              className={gig.paymentStatus ? getPaymentStatusColor(gig.paymentStatus) : ''}
            >
              {gig.paymentStatus === 'not_paid' ? 'Not Paid' : 
               gig.paymentStatus === 'deposit_paid' ? 'Deposit Paid' : 
               gig.paymentStatus === 'fully_paid' ? 'Fully Paid' : 'Unknown'}
            </Badge>
            <Badge variant="outline" className="capitalize">
              {gig.status || 'Unknown'}
            </Badge>
          </div>
        </div>

        {/* Quick Info Bar */}
        <Card>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="flex items-center space-x-2">
                <CalendarIcon className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm font-medium">Date</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(gig.date).toLocaleDateString('en-GB')}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <ClockIcon className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm font-medium">Time</p>
                  <p className="text-xs text-muted-foreground">
                    {gig.time || 'Not specified'}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <MapPinIcon className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm font-medium">Venue</p>
                  <p className="text-xs text-muted-foreground">
                    {gig.venueName || 'Not specified'}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <DollarSignIcon className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm font-medium">Fee</p>
                  <p className="text-xs text-muted-foreground">
                    {gig.amount ? formatCurrency(Number(gig.amount)) : 'Not specified'}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabbed Interface */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-7">
          <TabsTrigger value="overview" className="flex items-center space-x-1">
            <CalendarIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Overview</span>
          </TabsTrigger>
          <TabsTrigger value="members" className="flex items-center space-x-1">
            <UsersIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Members</span>
          </TabsTrigger>
          <TabsTrigger value="budget" className="flex items-center space-x-1">
            <DollarSignIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Budget</span>
          </TabsTrigger>
          <TabsTrigger value="gear" className="flex items-center space-x-1">
            <WrenchIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Gear</span>
          </TabsTrigger>
          <TabsTrigger value="playlist" className="flex items-center space-x-1">
            <MusicIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Playlist</span>
          </TabsTrigger>
          <TabsTrigger value="client" className="flex items-center space-x-1">
            <UserIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Client</span>
          </TabsTrigger>
          <TabsTrigger value="messages" className="flex items-center space-x-1">
            <MessageSquareIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Messages</span>
          </TabsTrigger>
        </TabsList>

        <div className="mt-6">
          <TabsContent value="overview">
            <GigOverviewTab gig={gig} gigId={gigId} />
          </TabsContent>

          <TabsContent value="members">
            <BandMembersTab gigId={gigId} />
          </TabsContent>

          <TabsContent value="budget">
            <BudgetPaymentsTab gig={gig} gigId={gigId} />
          </TabsContent>

          <TabsContent value="gear">
            <GearSetupTab gigId={gigId} />
          </TabsContent>

          <TabsContent value="playlist">
            <PlaylistTab gigId={gigId} />
          </TabsContent>

          <TabsContent value="client">
            <ClientDetailsTab gig={gig} gigId={gigId} />
          </TabsContent>

          <TabsContent value="messages">
            <MessagesTab gigId={gigId} />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}