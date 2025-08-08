
import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { 
  MessageCircle, 
  Calendar as CalendarIcon, 
  Clock, 
  Wifi, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle,
  Upload,
  Download,
  Plus,
  Settings,
  Zap
} from 'lucide-react';
import CalendarSync from '@/components/calendar/calendar-sync';
import CalendarView from '@/components/calendar/calendar-view-new';
import GigForm from '@/components/gig-form';
import AvailabilityChecker from '@/components/availability-checker';
import { useAuth } from '@/hooks/use-auth';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { queryClient } from '@/lib/queryClient';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useLocation } from 'wouter';
import { useIsMobile } from '@/hooks/use-mobile';

export default function CalendarPage() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [location, setLocation] = useLocation();
  const [googleConnected, setGoogleConnected] = useState(false);
  const [googleSyncEnabled, setGoogleSyncEnabled] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [gigFormOpen, setGigFormOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const isMobile = useIsMobile();
  
  // Parse URL search parameters for connection status
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const connected = searchParams.get('connected') === 'true';
    const error = searchParams.get('error');
    
    if (connected) {
      toast({
        title: "Google Calendar Connected",
        description: "Your Google Calendar has been successfully connected.",
        variant: "default",
      });
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (error) {
      let errorTitle = "Connection Failed";
      let errorDescription = "There was an error connecting to Google Calendar. Please try again.";
      
      if (error === 'invalid_client') {
        errorDescription = "Google authentication failed. The application's credentials may be invalid or misconfigured.";
      } else if (error === 'invalid_grant') {
        errorDescription = "The authorization was invalid or has expired. Please try connecting again.";
      } else if (error === 'redirect_uri_mismatch') {
        errorDescription = "Google authentication failed due to a redirect configuration issue.";
      }
      
      toast({
        title: errorTitle,
        description: errorDescription,
        variant: "destructive",
      });
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [toast, location]);
  
  // Check user's Google Calendar connection status
  useEffect(() => {
    if (user) {
      setGoogleConnected(!!user.googleCalendarConnected);
      setGoogleSyncEnabled(!!user.googleCalendarSyncEnabled);
    }
  }, [user]);
  
  // Get Google Auth URL
  const getAuthUrlQuery = useQuery({
    queryKey: ['/api/calendar/google/auth'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/calendar/google/auth');
      return res.json();
    },
    enabled: false
  });
  
  // Google Calendar Disconnect Mutation
  const disconnectMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/calendar/google/disconnect');
      return res.json();
    },
    onSuccess: () => {
      setGoogleConnected(false);
      setGoogleSyncEnabled(false);
      toast({
        title: "Google Calendar Disconnected",
        description: "Your Google Calendar has been disconnected.",
        variant: "default",
      });
      queryClient.invalidateQueries({queryKey: ['/api/user']});
    },
    onError: (error) => {
      toast({
        title: "Disconnect Failed",
        description: "There was an error disconnecting from Google Calendar.",
        variant: "destructive",
      });
    }
  });
  
  // Google Calendar Export Mutation
  const exportMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/calendar/google/export');
      return res.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Export Successful",
        description: `Exported ${data.exported} gigs to Google Calendar.`,
        variant: "default",
      });
    },
    onError: (error) => {
      toast({
        title: "Export Failed",
        description: "There was an error exporting gigs to Google Calendar.",
        variant: "destructive",
      });
    }
  });
  
  // Google Calendar Import Mutation
  const importMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/calendar/google/import');
      return res.json();
    },
    onSuccess: (data) => {
      if (data.imported && data.imported.length > 0) {
        toast({
          title: "Import Successful",
          description: `Imported ${data.imported.length} events from Google Calendar.`,
          variant: "default",
        });
        queryClient.invalidateQueries({queryKey: ['/api/gigs']});
      } else {
        toast({
          title: "No New Events",
          description: "No new events were found to import from Google Calendar.",
          variant: "default",
        });
      }
    },
    onError: (error) => {
      toast({
        title: "Import Failed",
        description: "There was an error importing events from Google Calendar.",
        variant: "destructive",
      });
    }
  });
  
  // Toggle Google Calendar Sync Setting
  const toggleSyncMutation = useMutation({
    mutationFn: async (enabled: boolean) => {
      const res = await apiRequest('POST', '/api/calendar/google/sync/toggle', { enabled });
      return res.json();
    },
    onSuccess: (data) => {
      setGoogleSyncEnabled(data.googleCalendarSyncEnabled);
      toast({
        title: data.googleCalendarSyncEnabled ? "Sync Enabled" : "Sync Disabled",
        description: data.googleCalendarSyncEnabled 
          ? "Google Calendar sync has been enabled." 
          : "Google Calendar sync has been disabled.",
        variant: "default",
      });
    },
    onError: (error) => {
      toast({
        title: "Setting Update Failed",
        description: "There was an error updating Google Calendar sync settings.",
        variant: "destructive",
      });
    }
  });
  
  const handleGoogleSignIn = async () => {
    if (googleConnected) {
      disconnectMutation.mutate();
    } else {
      try {
        const result = await getAuthUrlQuery.refetch();
        if (result.data?.authUrl) {
          window.location.href = result.data.authUrl;
        }
      } catch (error) {
        toast({
          title: "Authorization Failed",
          description: "Could not get Google authorization URL.",
          variant: "destructive",
        });
      }
    }
  };
  
  const handleGoogleExport = () => {
    setIsExporting(true);
    exportMutation.mutate();
  };
  
  const handleGoogleImport = () => {
    setIsImporting(true);
    importMutation.mutate();
  };
  
  const handleToggleSync = (e: React.ChangeEvent<HTMLInputElement>) => {
    toggleSyncMutation.mutate(e.target.checked);
  };

  const handleQuickAddGig = () => {
    setSelectedDate(new Date());
    setGigFormOpen(true);
  };
  
  return (
    <DashboardLayout title="Calendar Management">
      {/* Mobile-First Quick Actions */}
      {isMobile && (
        <div className="mb-4">
          <div className="grid grid-cols-3 gap-2 mb-4">
            <Button 
              onClick={handleQuickAddGig}
              className="h-12 flex flex-col items-center justify-center gap-1"
            >
              <Plus className="h-5 w-5" />
              <span className="text-xs">Quick Add</span>
            </Button>
            <AvailabilityChecker
              trigger={
                <Button 
                  variant="outline"
                  className="h-12 flex flex-col items-center justify-center gap-1 w-full"
                >
                  <Clock className="h-4 w-4" />
                  <span className="text-xs">Availability</span>
                </Button>
              }
            />
            <Button 
              variant="outline"
              onClick={handleGoogleImport}
              disabled={!googleConnected || importMutation.isPending}
              className="h-12 flex flex-col items-center justify-center gap-1"
            >
              <Download className="h-4 w-4" />
              <span className="text-xs">Import</span>
            </Button>
          </div>
          
          {/* Connection Status Alert for Mobile */}
          {googleConnected ? (
            <Alert className="bg-green-50 border-green-200 mb-4">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-sm">
                Google Calendar connected & syncing
              </AlertDescription>
            </Alert>
          ) : (
            <Alert className="bg-blue-50 border-blue-200 mb-4">
              <AlertCircle className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-sm">
                <span>Connect Google Calendar for auto-sync </span>
                <Button 
                  variant="link" 
                  className="p-0 h-auto text-blue-600 underline"
                  onClick={handleGoogleSignIn}
                >
                  Connect now
                </Button>
              </AlertDescription>
            </Alert>
          )}
        </div>
      )}

      <div className={`grid ${isMobile ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'} gap-4`}>
        {/* Main Calendar Area */}
        <div className={isMobile ? '' : 'md:col-span-2'}>
          {isMobile ? (
            /* Mobile: Simple Calendar View */
            <CalendarView />
          ) : (
            /* Desktop: Tabbed Interface */
            <Tabs defaultValue="view" className="w-full">
              <TabsList className="mb-4">
                <TabsTrigger value="view" className="flex items-center gap-1">
                  <CalendarIcon className="h-4 w-4" /> Calendar View
                </TabsTrigger>
                <TabsTrigger value="sync" className="flex items-center gap-1">
                  <RefreshCw className="h-4 w-4" /> Import/Export
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="view">
                <CalendarView />
              </TabsContent>
              
              <TabsContent value="sync">
                <CalendarSync />
              </TabsContent>
            </Tabs>
          )}
        </div>
        
        {/* Sidebar - Hidden on Mobile, Shown on Desktop */}
        {!isMobile && (
          <div className="space-y-4">
            {/* Quick Actions Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Zap className="h-5 w-5" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button 
                  onClick={handleQuickAddGig}
                  className="w-full"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add New Gig
                </Button>
                
                <AvailabilityChecker />
                
                <div className="grid grid-cols-2 gap-2">
                  <Button 
                    variant="outline" 
                    onClick={handleGoogleExport}
                    disabled={exportMutation.isPending || !googleConnected}
                    className="text-xs"
                  >
                    <Upload className="mr-1 h-3 w-3" />
                    Export
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    onClick={handleGoogleImport}
                    disabled={importMutation.isPending || !googleConnected}
                    className="text-xs"
                  >
                    <Download className="mr-1 h-3 w-3" />
                    Import
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Integrations Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Wifi className="h-5 w-5" />
                  Integrations
                </CardTitle>
                <CardDescription>
                  Connect your calendar apps
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Connection status alert */}
                {googleConnected && (
                  <Alert className="bg-green-50 border-green-200 dark:bg-green-900/20">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <AlertTitle className="text-sm">Connected</AlertTitle>
                    <AlertDescription className="text-xs">
                      Google Calendar is syncing
                    </AlertDescription>
                  </Alert>
                )}
                
                {/* Google Calendar Connection */}
                <div className="p-3 border rounded-md">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
                      <CalendarIcon className="h-4 w-4 text-red-500" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-sm">Google Calendar</h3>
                      <p className="text-xs text-muted-foreground">Sync your gigs</p>
                    </div>
                  </div>
                  
                  <Button 
                    variant={googleConnected ? "outline" : "default"} 
                    onClick={handleGoogleSignIn}
                    disabled={disconnectMutation.isPending}
                    className="w-full text-sm"
                    size="sm"
                  >
                    {disconnectMutation.isPending ? "Processing..." : googleConnected ? 'Disconnect' : 'Connect'}
                  </Button>
                </div>
                
                {/* Sync Settings */}
                {googleConnected && (
                  <div className="p-3 border rounded-md">
                    <div className="flex items-center gap-2 mb-2">
                      <Settings className="h-4 w-4 text-blue-500" />
                      <h3 className="font-medium text-sm">Sync Settings</h3>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <input 
                          type="checkbox" 
                          id="google-sync-enabled" 
                          className="rounded border-gray-300" 
                          checked={googleSyncEnabled}
                          onChange={handleToggleSync}
                          disabled={!googleConnected || toggleSyncMutation.isPending}
                        />
                        <label htmlFor="google-sync-enabled" className="text-xs">
                          Auto-sync enabled
                        </label>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
            
            {/* Help Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <MessageCircle className="h-5 w-5" />
                  Tips
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-xs">
                  <div className="flex items-start gap-2">
                    <div className="w-1 h-1 rounded-full bg-primary mt-2 flex-shrink-0"></div>
                    <p>Tap any day to add a gig quickly</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="w-1 h-1 rounded-full bg-primary mt-2 flex-shrink-0"></div>
                    <p>Connect Google Calendar for automatic sync</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="w-1 h-1 rounded-full bg-primary mt-2 flex-shrink-0"></div>
                    <p>Export events to share your schedule</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Mobile Sync Options - Sheet/Modal Alternative */}
      {isMobile && (
        <div className="mt-4">
          <Tabs defaultValue="calendar" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="calendar">Calendar</TabsTrigger>
              <TabsTrigger value="sync">Sync & Export</TabsTrigger>
            </TabsList>
            
            <TabsContent value="sync" className="mt-4">
              <div className="space-y-4">
                {/* Google Calendar Integration */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Google Calendar</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {!googleConnected ? (
                      <Button 
                        onClick={handleGoogleSignIn}
                        className="w-full"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        Connect Google Calendar
                      </Button>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm">Auto-sync</span>
                          <input 
                            type="checkbox" 
                            checked={googleSyncEnabled}
                            onChange={handleToggleSync}
                            disabled={toggleSyncMutation.isPending}
                            className="rounded border-gray-300"
                          />
                        </div>
                        
                        <div className="grid grid-cols-2 gap-2">
                          <Button 
                            variant="outline" 
                            onClick={handleGoogleExport}
                            disabled={exportMutation.isPending}
                            size="sm"
                          >
                            <Upload className="mr-1 h-3 w-3" />
                            Export
                          </Button>
                          
                          <Button 
                            variant="outline" 
                            onClick={handleGoogleImport}
                            disabled={importMutation.isPending}
                            size="sm"
                          >
                            <Download className="mr-1 h-3 w-3" />
                            Import
                          </Button>
                        </div>
                        
                        <Button 
                          variant="destructive"
                          onClick={handleGoogleSignIn}
                          size="sm"
                          className="w-full"
                        >
                          Disconnect
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      )}
      
      {/* Quick Add Gig Form */}
      {selectedDate && (
        <GigForm 
          open={gigFormOpen} 
          onOpenChange={setGigFormOpen}
          defaultValues={{
            date: selectedDate,
            status: "pending" as "pending",
            paymentStatus: "not_paid" as "not_paid",
          }}
        />
      )}
    </DashboardLayout>
  );
}
