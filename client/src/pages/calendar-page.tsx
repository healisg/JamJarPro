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
  
  useEffect(() => {
    if (user) {
      setGoogleConnected(!!user.googleCalendarConnected);
      setGoogleSyncEnabled(!!user.googleCalendarSyncEnabled);
    }
  }, [user]);
  
  const getAuthUrlQuery = useQuery({
    queryKey: ['/api/calendar/google/auth'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/calendar/google/auth');
      return res.json();
    },
    enabled: false
  });
  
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
      <div className="min-h-screen bg-gray-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Page Header */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-[28px] font-semibold text-gray-900 tracking-tight">Calendar</h1>
              <p className="text-sm text-gray-600">
                {googleConnected ? '🟢 Google Calendar synced' : 'Manage your gigs and schedules'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button 
                onClick={handleQuickAddGig}
                className="flex items-center gap-2 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white shadow-lg"
                data-testid="button-quick-add-gig"
              >
                <Plus className="h-4 w-4" />
                Quick Add
              </Button>
              {!isMobile && (
                <AvailabilityChecker
                  trigger={
                    <Button 
                      variant="outline"
                      className="flex items-center gap-2 bg-white border-gray-200"
                      data-testid="button-availability-checker"
                    >
                      <Clock className="h-4 w-4" />
                      Check Availability
                    </Button>
                  }
                />
              )}
            </div>
          </div>

          {/* Main Grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Calendar View - Spans 2 columns */}
            <Card className="lg:col-span-2 bg-white border border-gray-100 rounded-2xl shadow-lg shadow-gray-200/50">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-[18px] tracking-tight font-semibold text-gray-900">
                      Your Schedule
                    </CardTitle>
                    <CardDescription className="text-xs text-gray-500 mt-1">
                      View and manage all your gigs
                    </CardDescription>
                  </div>
                  {!isMobile && (
                    <Tabs defaultValue="view" className="w-auto">
                      <TabsList className="bg-gray-100">
                        <TabsTrigger value="view" className="text-xs">
                          <CalendarIcon className="h-3.5 w-3.5 mr-1" /> View
                        </TabsTrigger>
                        <TabsTrigger value="sync" className="text-xs">
                          <RefreshCw className="h-3.5 w-3.5 mr-1" /> Sync
                        </TabsTrigger>
                      </TabsList>
                    </Tabs>
                  )}
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                {!isMobile ? (
                  <Tabs defaultValue="view" className="w-full">
                    <TabsContent value="view" className="mt-0">
                      <CalendarView />
                    </TabsContent>
                    <TabsContent value="sync" className="mt-0">
                      <CalendarSync />
                    </TabsContent>
                  </Tabs>
                ) : (
                  <CalendarView />
                )}
              </CardContent>
            </Card>

            {/* Sidebar Cards */}
            <div className="space-y-6">
              {/* Integrations Card */}
              <Card className="bg-white border border-gray-100 rounded-2xl shadow-lg shadow-gray-200/50">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-[18px] tracking-tight font-semibold text-gray-900 flex items-center gap-2">
                        <Wifi className="h-5 w-5 text-violet-600" />
                        Integrations
                      </CardTitle>
                      <CardDescription className="text-xs text-gray-500 mt-1">
                        Connect your calendar apps
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="space-y-4">
                    {/* Connection Status */}
                    {googleConnected && (
                      <Alert className="bg-emerald-50 border-emerald-200">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        <AlertTitle className="text-sm font-semibold text-emerald-900">Connected</AlertTitle>
                        <AlertDescription className="text-xs text-emerald-700">
                          Google Calendar is syncing
                        </AlertDescription>
                      </Alert>
                    )}
                    
                    {/* Google Calendar Connection */}
                    <div className="p-4 border border-gray-200 rounded-xl bg-gradient-to-br from-gray-50 to-white">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center shadow-md">
                          <CalendarIcon className="h-5 w-5 text-white" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-sm text-gray-900">Google Calendar</h3>
                          <p className="text-xs text-gray-600">Sync your gigs automatically</p>
                        </div>
                      </div>
                      
                      <Button 
                        variant={googleConnected ? "outline" : "default"} 
                        onClick={handleGoogleSignIn}
                        disabled={disconnectMutation.isPending}
                        className={`w-full text-sm ${!googleConnected ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white' : ''}`}
                        size="sm"
                        data-testid={googleConnected ? "button-disconnect-google" : "button-connect-google"}
                      >
                        {disconnectMutation.isPending ? "Processing..." : googleConnected ? 'Disconnect' : 'Connect Now'}
                      </Button>
                    </div>
                    
                    {/* Sync Settings */}
                    {googleConnected && (
                      <div className="p-4 border border-gray-200 rounded-xl bg-gradient-to-br from-blue-50 to-white">
                        <div className="flex items-center gap-2 mb-3">
                          <Settings className="h-4 w-4 text-blue-600" />
                          <h3 className="font-semibold text-sm text-gray-900">Sync Settings</h3>
                        </div>
                        
                        <div className="space-y-3">
                          <div className="flex items-center space-x-2">
                            <input 
                              type="checkbox" 
                              id="google-sync-enabled" 
                              className="rounded border-gray-300" 
                              checked={googleSyncEnabled}
                              onChange={handleToggleSync}
                              disabled={!googleConnected || toggleSyncMutation.isPending}
                              data-testid="checkbox-auto-sync"
                            />
                            <label htmlFor="google-sync-enabled" className="text-xs text-gray-700">
                              Auto-sync enabled
                            </label>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-2">
                            <Button 
                              variant="outline" 
                              onClick={handleGoogleExport}
                              disabled={exportMutation.isPending || !googleConnected}
                              size="sm"
                              className="text-xs"
                              data-testid="button-export-google"
                            >
                              <Upload className="mr-1 h-3 w-3" />
                              Export
                            </Button>
                            
                            <Button 
                              variant="outline" 
                              onClick={handleGoogleImport}
                              disabled={importMutation.isPending || !googleConnected}
                              size="sm"
                              className="text-xs"
                              data-testid="button-import-google"
                            >
                              <Download className="mr-1 h-3 w-3" />
                              Import
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
              
              {/* Quick Actions Mobile */}
              {isMobile && (
                <Card className="bg-white border border-gray-100 rounded-2xl shadow-lg shadow-gray-200/50">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-[18px] tracking-tight font-semibold text-gray-900 flex items-center gap-2">
                      <Zap className="h-5 w-5 text-fuchsia-600" />
                      Quick Actions
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4">
                    <div className="space-y-2">
                      <AvailabilityChecker
                        trigger={
                          <Button 
                            variant="outline"
                            className="w-full"
                            data-testid="button-availability-mobile"
                          >
                            <Clock className="mr-2 h-4 w-4" />
                            Check Availability
                          </Button>
                        }
                      />
                    </div>
                  </CardContent>
                </Card>
              )}
              
              {/* Tips Card */}
              <Card className="bg-white border border-gray-100 rounded-2xl shadow-lg shadow-gray-200/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-[18px] tracking-tight font-semibold text-gray-900 flex items-center gap-2">
                    <MessageCircle className="h-5 w-5 text-blue-600" />
                    Tips
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="space-y-3 text-xs text-gray-600">
                    <div className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-violet-500 mt-1.5 flex-shrink-0"></div>
                      <p>Tap any day to add a gig quickly</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-fuchsia-500 mt-1.5 flex-shrink-0"></div>
                      <p>Connect Google Calendar for automatic sync</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 flex-shrink-0"></div>
                      <p>Export events to share your schedule</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0"></div>
                      <p>Check availability before booking new gigs</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
      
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
