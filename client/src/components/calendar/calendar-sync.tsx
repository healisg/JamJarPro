import { useState, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, Download, Upload, Calendar, FileText } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { queryClient } from '@/lib/queryClient';
import { Gig } from '@shared/schema';

interface CalendarSyncProps {
  className?: string;
}

export default function CalendarSync({ className }: CalendarSyncProps) {
  const { toast } = useToast();
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importedGigs, setImportedGigs] = useState<Gig[]>([]);
  const [importSuccess, setImportSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = async () => {
    try {
      setIsExporting(true);
      // Direct browser to download the file
      window.location.href = '/api/calendar/export';
      
      // Show success toast after a delay to allow browser to start download
      setTimeout(() => {
        toast({
          title: "Calendar Export Successful",
          description: "Your gigs have been exported to iCal format.",
          variant: "default",
        });
        setIsExporting(false);
      }, 1000);
    } catch (error) {
      console.error('Error exporting calendar:', error);
      toast({
        title: "Export Failed",
        description: "There was an error exporting your calendar. Please try again.",
        variant: "destructive",
      });
      setIsExporting(false);
    }
  };

  const handleImportClick = () => {
    // Trigger the hidden file input
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsImporting(true);
      setImportSuccess(false);
      setImportedGigs([]);

      const formData = new FormData();
      formData.append('calendar', file);

      const response = await fetch('/api/calendar/import', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to import calendar');
      }

      const data = await response.json();
      
      if (data.success) {
        // Update state with imported gigs
        setImportedGigs(data.gigs);
        setImportSuccess(true);
        
        // Show success toast
        toast({
          title: "Calendar Import Successful",
          description: `Successfully imported ${data.gigs.length} gigs.`,
          variant: "default",
        });
        
        // Invalidate gigs query to refresh the list
        queryClient.invalidateQueries({ queryKey: ['/api/gigs'] });
      }
    } catch (error) {
      console.error('Error importing calendar:', error);
      toast({
        title: "Import Failed",
        description: "There was an error importing your calendar. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsImporting(false);
      // Reset the file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-xl flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Calendar Sync
        </CardTitle>
        <CardDescription>
          Import and export your gigs to sync with your calendar apps
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="export" id="calendar-tabs">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="export">Export Calendar</TabsTrigger>
            <TabsTrigger value="import">Import Calendar</TabsTrigger>
          </TabsList>
          
          <TabsContent value="export" className="py-4">
            <div className="space-y-4">
              <p>
                Export your gigs to an iCal (.ics) file that can be imported into applications 
                like Google Calendar, Apple Calendar, or Outlook.
              </p>
              
              <div className="p-4 bg-muted rounded-md">
                <h3 className="font-medium mb-2">What's included in the export?</h3>
                <ul className="list-disc list-inside space-y-1">
                  <li>All your current gigs with dates, times, and venue information</li>
                  <li>Payment status and gig notes</li>
                  <li>Gig status (confirmed, pending, or cancelled)</li>
                </ul>
              </div>
              
              <Button 
                variant="default" 
                onClick={handleExport}
                disabled={isExporting}
                className="w-full mt-4"
              >
                {isExporting ? (
                  <>
                    <span className="animate-spin mr-2">⏳</span>
                    Exporting...
                  </>
                ) : (
                  <>
                    <Download className="mr-2 h-4 w-4" />
                    Export Calendar
                  </>
                )}
              </Button>
            </div>
          </TabsContent>
          
          <TabsContent value="import" className="py-4">
            <div className="space-y-4">
              <p>
                Import gigs from an iCal (.ics) file. This works with calendars exported from 
                Google Calendar, Apple Calendar, or any app that supports the iCal format.
              </p>
              
              <div className="p-4 bg-muted rounded-md">
                <h3 className="font-medium mb-2">How importing works:</h3>
                <ul className="list-disc list-inside space-y-1">
                  <li>Each calendar event will be converted to a gig</li>
                  <li>Event location will be parsed as venue information</li>
                  <li>Event description will be added as gig notes</li>
                  <li>Payment status will default to "not paid"</li>
                </ul>
              </div>
              
              {importSuccess && importedGigs.length > 0 && (
                <Alert className="border-green-600 bg-green-50 dark:bg-green-900/20">
                  <FileText className="h-4 w-4" />
                  <AlertTitle>Import Successful</AlertTitle>
                  <AlertDescription>
                    {`${importedGigs.length} gig${importedGigs.length > 1 ? 's' : ''} imported successfully.`}
                  </AlertDescription>
                </Alert>
              )}
              
              <input 
                type="file" 
                ref={fileInputRef}
                className="hidden"
                accept=".ics,.ical,.icalendar" 
                onChange={handleFileChange}
              />
              
              <Button 
                variant="default" 
                onClick={handleImportClick}
                disabled={isImporting}
                className="w-full mt-4"
              >
                {isImporting ? (
                  <>
                    <span className="animate-spin mr-2">⏳</span>
                    Importing...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Import Calendar
                  </>
                )}
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
      <CardFooter className="border-t pt-4">
        <div className="text-xs text-muted-foreground w-full text-center">
          Need help? Check out our <a href="#" className="text-primary hover:underline">calendar sync guide</a>
        </div>
      </CardFooter>
    </Card>
  );
}