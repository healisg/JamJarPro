import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { MessageCircle, Calendar as CalendarIcon, Clock, Wifi } from 'lucide-react';
import CalendarSync from '@/components/calendar/calendar-sync';

export default function CalendarPage() {
  const { toast } = useToast();
  const [googleConnected, setGoogleConnected] = useState(false);
  
  const handleGoogleSignIn = () => {
    toast({
      title: 'Google Calendar',
      description: 'This feature is coming soon. Currently only iCal import/export is supported.',
    });
  };
  
  return (
    <DashboardLayout title="Calendar Integration">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Calendar Sync Card - First Column */}
        <div className="md:col-span-2">
          <CalendarSync />
        </div>
        
        {/* Integrations - Second Column */}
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
                >
                  {googleConnected ? 'Disconnect' : 'Connect'}
                </Button>
              </div>
              
              <div className="p-4 border rounded-md">
                <div className="flex justify-between items-center mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                      <Clock className="h-5 w-5 text-blue-500" />
                    </div>
                    <div>
                      <h3 className="font-medium">Sync Settings</h3>
                      <p className="text-sm text-muted-foreground">Configure auto-sync options</p>
                    </div>
                  </div>
                </div>
                
                <div className="mt-2 space-y-3">
                  <div className="flex items-center space-x-2">
                    <input 
                      type="checkbox" 
                      id="auto-sync" 
                      className="rounded border-gray-300" 
                      disabled
                    />
                    <label htmlFor="auto-sync" className="text-sm">
                      Auto-sync gigs (coming soon)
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
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}