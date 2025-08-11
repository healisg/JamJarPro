import { useState, useEffect } from 'react';
import { useRoute, useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import { getQueryFn, apiRequest, queryClient } from '@/lib/queryClient';
import { formatCurrency, formatDate, formatDateShort, getStatusColor, getPaymentStatusColor } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import Layout from '@/components/layout';
import GigForm from '@/components/gig-form';
import { MapPinIcon, CalendarIcon, DollarSignIcon, ClockIcon, Edit2Icon, ArrowLeftIcon, Trash2Icon, FileTextIcon } from 'lucide-react';
import InvoiceUploader from '@/components/gigs/invoice-uploader';
import { Skeleton } from '@/components/ui/skeleton';
import { Gig } from '@shared/schema';
import { Link } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import GigServicesSection from '@/components/services/gig-services-section';

export default function GigDetailPage() {
  const [_, params] = useRoute('/gigs/:id');
  const gigId = params?.id ? parseInt(params.id) : undefined;
  const [isEditGigOpen, setIsEditGigOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [__, navigate] = useLocation();
  const { toast } = useToast();

  // Fetch gig details
  const {
    data: gig,
    isLoading,
    error,
  } = useQuery<Gig>({
    queryKey: ['/api/gigs', gigId],
    queryFn: getQueryFn({ on401: 'throw' }),
    enabled: !!gigId,
  });

  // Delete gig mutation
  const deleteGigMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/gigs/${id}`);
    },
    onSuccess: () => {
      // Invalidate gigs query cache
      queryClient.invalidateQueries({ queryKey: ['/api/gigs'] });
      // Invalidate stats query cache
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      // Show success toast
      toast({
        title: "Gig deleted",
        description: "The gig has been deleted successfully",
      });
      // Navigate back to gigs list after successful deletion
      navigate('/gigs');
    },
    onError: (error: any) => {
      toast({
        title: "Error deleting gig",
        description: error.message || "An error occurred while deleting the gig",
        variant: "destructive",
      });
    }
  });

  if (isLoading) {
    return (
      <Layout pageTitle="Gig Details">
        <div className="flex items-center mb-4">
          <Button variant="ghost" className="mr-2" asChild>
            <Link to="/gigs">
              <ArrowLeftIcon className="h-4 w-4 mr-2" />
              Back
            </Link>
          </Button>
          <Skeleton className="h-8 w-48" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <Skeleton className="h-8 w-32" />
              </CardHeader>
              <CardContent className="space-y-4">
                <Skeleton className="h-6 w-full" />
                <Skeleton className="h-6 w-full" />
                <Skeleton className="h-6 w-2/3" />
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <Skeleton className="h-6 w-32" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-52 w-full" />
              </CardContent>
            </Card>
          </div>
        </div>
      </Layout>
    );
  }

  if (error || !gig) {
    return (
      <Layout pageTitle="Error">
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <h2 className="text-2xl font-bold mb-2">Gig Not Found</h2>
          <p className="text-gray-500 mb-4">The gig you're looking for doesn't exist or you don't have permission to view it.</p>
          <Button asChild>
            <Link to="/gigs">Back to Gigs</Link>
          </Button>
        </div>
      </Layout>
    );
  }

  const handleEditGig = () => {
    setIsEditGigOpen(true);
  };

  // Format address parts for display
  const formattedAddress = [
    gig.venueAddress,
    gig.city,
    gig.country
  ].filter(Boolean).join(', ');

  // Safely format the date without time to avoid Invalid time value errors
  const formattedDate = gig.date ? new Date(gig.date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }) : 'Date not specified';

  return (
    <Layout pageTitle={gig.title}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <Button variant="ghost" className="mr-2" asChild>
            <Link to="/gigs">
              <ArrowLeftIcon className="h-4 w-4 mr-2" />
              Back
            </Link>
          </Button>
          <h1 className="text-2xl font-bold">{gig.title}</h1>
        </div>
        <div className="flex items-center space-x-2">
          <Button 
            variant="outline" 
            className="flex items-center"
            onClick={() => {
              // Invalidate gigs cache to ensure fresh data in documents page
              queryClient.invalidateQueries({ queryKey: ['/api/gigs'] });
              const url = `/documents?gig=${gigId}&tab=created-invoices`;
              
              navigate(url);
            }}
          >
            <FileTextIcon className="h-4 w-4 mr-2" />
            Create Invoice
          </Button>
          <Button onClick={handleEditGig} className="flex items-center">
            <Edit2Icon className="h-4 w-4 mr-2" />
            Edit
          </Button>

          <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" className="flex items-center">
                <Trash2Icon className="h-4 w-4 mr-2" />
                Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently delete this gig. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction 
                  onClick={() => {
                    if (gigId) {
                      deleteGigMutation.mutate(gigId);
                    }
                  }}
                  className="bg-red-600 hover:bg-red-700"
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Gig Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-start">
                  <MapPinIcon className="h-5 w-5 text-primary mr-2 mt-0.5" />
                  <div>
                    <p className="font-medium">{gig.venueName}</p>
                    <p className="text-sm text-gray-500">{formattedAddress}</p>
                  </div>
                </div>

                <div className="flex items-start">
                  <CalendarIcon className="h-5 w-5 text-primary mr-2 mt-0.5" />
                  <div>
                    <p className="font-medium">{formattedDate}</p>
                    <p className="text-sm text-gray-500">
                      {gig.time || 'Time not specified'}
                    </p>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-start">
                  <DollarSignIcon className="h-5 w-5 text-primary mr-2 mt-0.5" />
                  <div>
                    <p className="font-medium">{gig.amount ? formatCurrency(Number(gig.amount)) : 'Not specified'}</p>
                    <div className="flex items-center">
                      <Badge variant="outline" className={gig.paymentStatus ? getPaymentStatusColor(gig.paymentStatus) : ''}>
                        {gig.paymentStatus === 'not_paid' ? 'Not Paid' : 
                         gig.paymentStatus === 'deposit_paid' ? 'Deposit Paid' : 
                         gig.paymentStatus === 'fully_paid' ? 'Fully Paid' : 'Unknown'}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="flex items-start">
                  <ClockIcon className="h-5 w-5 text-primary mr-2 mt-0.5" />
                  <div>
                    <p className="font-medium">Status</p>
                    <Badge variant="outline" className={gig.status ? getStatusColor(gig.status) : ''}>
                      {gig.status === 'enquiry' ? 'Enquiry' : 
                       gig.status === 'offer_made' ? 'Offer Made' :
                       gig.status === 'offer_accepted' ? 'Offer Accepted' :
                       gig.status === 'pending_confirmation' ? 'Pending Confirmation' :
                       gig.status === 'pending_members' ? 'Pending Members' :
                       gig.status === 'awaiting_confirmation' ? 'Awaiting Confirmation' :
                       gig.status === 'confirmed' ? 'Confirmed' : 
                       gig.status === 'cancelled' ? 'Cancelled' : 'Unknown'}
                    </Badge>
                  </div>
                </div>
              </div>

              {gig.notes && (
                <>
                  <Separator />
                  <div>
                    <p className="font-medium mb-2">Notes</p>
                    <p className="text-sm text-gray-600">{gig.notes}</p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <GigServicesSection gigId={gigId!} />
        </div>

        <div className="space-y-6">
          <Tabs defaultValue="invoice" className="w-full">
            <TabsList className="grid w-full grid-cols-1">
              <TabsTrigger value="invoice">Invoice</TabsTrigger>
            </TabsList>
            <TabsContent value="invoice" className="mt-4">
              <InvoiceUploader
                gigId={gigId!}
                existingInvoicePath={gig.invoice || null}
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {isEditGigOpen && (
        <GigForm
          open={isEditGigOpen}
          onOpenChange={setIsEditGigOpen}
          gigId={gigId}
          defaultValues={{
            title: gig.title,
            venueName: gig.venueName,
            address: gig.venueAddress || '',
            city: gig.city || '',
            country: gig.country || '',
            date: gig.date ? new Date(gig.date) : new Date(),
            status: gig.status as any,
            amount: Number(gig.amount) || 0,
            paymentStatus: gig.paymentStatus as any,
            notes: gig.notes || '',
          }}
        />
      )}

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this gig. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (gigId) {
                  deleteGigMutation.mutate(gigId);
                }
              }}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
}