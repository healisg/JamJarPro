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
  Download
} from 'lucide-react';
import CalendarSync from '@/components/calendar/calendar-sync';
import CalendarView from '@/components/calendar/calendar-view-new';
import { useAuth } from '@/hooks/use-auth';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { queryClient } from '@/lib/queryClient';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useLocation } from 'wouter';

export default function CalendarPage() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [location, setLocation] = useLocation();
  const [googleConnected, setGoogleConnected] = useState(false);
  const [googleSyncEnabled, setGoogleSyncEnabled] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  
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
      // Clean up URL without triggering page reload
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (error) {
      // Show different error messages based on error type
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
      // Clean up URL without triggering page reload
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
    enabled: false // Don't auto-fetch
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
        
        // Refresh gigs data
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
      // Disconnect from Google Calendar
      disconnectMutation.mutate();
    } else {
      // Get auth URL and redirect to Google sign-in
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
  
  return (
    <DashboardLayout title="Calendar Management">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Main Calendar Area - First and Second Columns */}
        <div className="md:col-span-2">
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
        </div>
        
        {/* Integrations - Third Column */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-xl flex items-center gap-2">
                <Wifi className="h-5 w-5" />
                External Integrations
              </CardTitle>
              <CardDescription>
                Connect your favorite calendar apps
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Connection status alert */}
              {googleConnected && (
                <Alert className="bg-green-50 border-green-600 dark:bg-green-900/20 mb-4">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <AlertTitle>Google Calendar Connected</AlertTitle>
                  <AlertDescription>
                    Your Google Calendar is connected and ready to sync.
                  </AlertDescription>
                </Alert>
              )}
              
              {/* Google Calendar Connection */}
              <div className="p-4 border rounded-md flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
                    <CalendarIcon className="h-5 w-5 text-red-500" />
                  </div>
                  <div>
                    <h3 className="font-medium">Google Calendar</h3>
                    <p className="text-sm text-muted-foreground">Sync your gigs with Google Calendar</p>
                  </div>
                </div>
                <Button 
                  variant={googleConnected ? "outline" : "default"} 
                  onClick={handleGoogleSignIn}
                  disabled={disconnectMutation.isPending}
                >
                  {disconnectMutation.isPending ? (
                    <span className="flex items-center gap-1">
                      <span className="h-4 w-4 animate-spin">⏳</span> Processing...
                    </span>
                  ) : googleConnected ? 'Disconnect' : 'Connect'}
                </Button>
              </div>
              
              {/* Sync actions */}
              {googleConnected && (
                <div className="p-4 border rounded-md space-y-3">
                  <h3 className="font-medium mb-2">Sync Actions</h3>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <Button 
                      variant="outline" 
                      onClick={handleGoogleExport}
                      disabled={exportMutation.isPending || !googleConnected}
                      className="w-full"
                    >
                      {exportMutation.isPending ? (
                        <span className="flex items-center gap-1">
                          <span className="h-4 w-4 animate-spin">⏳</span> Exporting...
                        </span>
                      ) : (
                        <span className="flex items-center gap-1">
                          <Upload className="h-4 w-4" /> Export to Google
                        </span>
                      )}
                    </Button>
                    
                    <Button 
                      variant="outline" 
                      onClick={handleGoogleImport}
                      disabled={importMutation.isPending || !googleConnected}
                      className="w-full"
                    >
                      {importMutation.isPending ? (
                        <span className="flex items-center gap-1">
                          <span className="h-4 w-4 animate-spin">⏳</span> Importing...
                        </span>
                      ) : (
                        <span className="flex items-center gap-1">
                          <Download className="h-4 w-4" /> Import from Google
                        </span>
                      )}
                    </Button>
                  </div>
                </div>
              )}
              
              {/* Sync Settings */}
              <div className="p-4 border rounded-md">
                <div className="flex justify-between items-center mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                      <Clock className="h-5 w-5 text-blue-500" />
                    </div>
                    <div>
                      <h3 className="font-medium">Sync Settings</h3>
                      <p className="text-sm text-muted-foreground">Configure sync options</p>
                    </div>
                  </div>
                </div>
                
                <div className="mt-2 space-y-3">
                  <div className="flex items-center space-x-2">
                    <input 
                      type="checkbox" 
                      id="google-sync-enabled" 
                      className="rounded border-gray-300" 
                      checked={googleSyncEnabled}
                      onChange={handleToggleSync}
                      disabled={!googleConnected || toggleSyncMutation.isPending}
                    />
                    <label htmlFor="google-sync-enabled" className="text-sm">
                      Enable Google Calendar sync
                    </label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <input 
                      type="checkbox" 
                      id="two-way-sync" 
                      className="rounded border-gray-300" 
                      disabled
                    />
                    <label htmlFor="two-way-sync" className="text-sm">
                      Two-way sync (coming soon)
                    </label>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="text-xl flex items-center gap-2">
                <MessageCircle className="h-5 w-5" />
                Need Help?
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm mb-4">
                Having trouble with calendar sync? Here are some resources:
              </p>
              <ul className="list-disc list-inside space-y-1 text-sm">
                <li>Make sure your iCal file is in a valid format</li>
                <li>For Google Calendar integration, ensure you've authorized JamJar</li>
                <li>Location information should be formatted as: Venue, Address, City, Country</li>
                <li>If sync fails, try disconnecting and reconnecting your account</li>
                <li>Keep your gigs updated with accurate date and time information</li>
              </ul>
              
              <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-md text-sm">
                <h4 className="font-medium mb-1 flex items-center">
                  <AlertCircle className="h-4 w-4 mr-1 text-blue-600" /> Google Calendar Tips
                </h4>
                <p className="text-sm mb-2">
                  For best results with Google Calendar:
                </p>
                <ul className="list-disc list-inside space-y-1 text-xs">
                  <li>Make sure you're logged into the correct Google account</li>
                  <li>Allow all requested permissions during authorization</li>
                  <li>Import events from calendars you own or have edit access to</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}