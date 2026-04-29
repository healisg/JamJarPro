import { useState } from 'react';
import { useParams } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Expense, Gig } from '@shared/schema';
import { getQueryFn, apiRequest, queryClient } from '@/lib/queryClient';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Link, useLocation } from 'wouter';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  ArrowLeft as ArrowLeftIcon, 
  Edit2 as Edit2Icon, 
  DollarSign as DollarSignIcon, 
  Calendar as CalendarIcon, 
  Tag as TagIcon, 
  Receipt as ReceiptIcon, 
  FileText as FileTextIcon, 
  MapPin as MapPinIcon,
  Upload as UploadIcon,
  Camera as CameraIcon,
  ExternalLink as ExternalLinkIcon,
  Trash2 as Trash2Icon
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import { MobileExpenseForm } from '@/components/expenses/mobile-expense-form';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

// Category colors for icons
const categoryColors: Record<string, string> = {
  travel: "text-blue-600 bg-blue-100",
  lodging: "text-purple-600 bg-purple-100",
  equipment: "text-amber-600 bg-amber-100",
  transportation: "text-green-600 bg-green-100",
  food: "text-orange-600 bg-orange-100",
  marketing: "text-pink-600 bg-pink-100",
  merchandise: "text-indigo-600 bg-indigo-100",
  other: "text-muted-foreground bg-muted"
};

export default function ExpenseDetailPage() {
  const params = useParams();
  const [, navigate] = useLocation();
  const expenseId = parseInt(params.id || '0');
  const [isEditExpenseOpen, setIsEditExpenseOpen] = useState(false);
  const [editInitialStep, setEditInitialStep] = useState<number>(0);
  const { toast } = useToast();

  // Fetch expense details
  const {
    data: expense,
    isLoading,
    error,
    refetch: refetchExpense
  } = useQuery<Expense>({
    queryKey: [`/api/expenses/${expenseId}`],
    queryFn: getQueryFn({ on401: 'throw' }),
    enabled: !!expenseId && !isNaN(expenseId),
  });

  // Fetch associated gig details if expense has gigId
  const {
    data: associatedGig,
    isLoading: gigLoading
  } = useQuery<Gig>({
    queryKey: [`/api/gigs/${expense?.gigId}`],
    queryFn: getQueryFn({ on401: 'throw' }),
    enabled: !!expense?.gigId,
  });

  if (isLoading) {
    return (
      <DashboardLayout title="Expense Details">
        <div className="container mx-auto px-4 py-8">
          <div className="mb-6">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-32 mt-2" />
          </div>
          <Skeleton className="h-96 w-full" />
        </div>
      </DashboardLayout>
    );
  }

  if (error || !expense) {
    return (
      <DashboardLayout title="Error">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-foreground mb-4">Expense Not Found</h1>
            <p className="text-muted-foreground mb-4">
              The expense you're looking for doesn't exist or you don't have access to it.
            </p>
            <Button onClick={() => navigate('/expenses')}>
              <ArrowLeftIcon className="h-4 w-4 mr-2" />
              Back to Expenses
            </Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const handleOpenEditExpense = () => {
    setEditInitialStep(0);
    setIsEditExpenseOpen(true);
  };

  const handleOpenAddReceipt = () => {
    setEditInitialStep(2); // Jump to step 3 (index 2)
    setIsEditExpenseOpen(true);
  };

  const handleEditExpense = (data: any) => {
    // Handle expense update via mobile form
    const updateData = {
      title: data.title,
      amount: parseFloat(data.amount),
      category: data.category,
      date: format(data.date, 'yyyy-MM-dd'),
      gigId: data.gigId || null,
      notes: data.notes || '',
      receipt: data.receiptUrl || ''
    };

    fetch(`/api/expenses/${expenseId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(updateData)
    })
    .then(response => {
      if (response.ok) {
        toast({ title: 'Expense updated successfully' });
        setIsEditExpenseOpen(false);
        refetchExpense();
        queryClient.invalidateQueries({ queryKey: ['/api/expenses'] });
      } else {
        throw new Error('Failed to update expense');
      }
    })
    .catch(error => {
      toast({ title: 'Error updating expense', variant: 'destructive' });
    });
  };

  const getCategoryColor = (category: string) => {
    return categoryColors[category] || categoryColors.other;
  };

  return (
    <DashboardLayout title={expense.title}>
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <Button 
            variant="ghost" 
            onClick={() => navigate('/expenses')}
            className="mb-4 -ml-2 hover:bg-muted rounded-full"
            data-testid="button-back"
          >
            <ArrowLeftIcon className="h-4 w-4 mr-2" />
            Back to Expenses
          </Button>
          
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="text-expense-title">{expense.title}</h1>
              <p className="text-lg text-muted-foreground" data-testid="text-expense-date">{formatDate(expense.date)}</p>
            </div>
            <Button 
              onClick={handleOpenEditExpense}
              className="rounded-full shadow-lg"
              data-testid="button-edit-expense"
            >
              <Edit2Icon className="h-4 w-4 mr-2" />
              Edit Expense
            </Button>
          </div>
        </div>

        {/* Vibrant Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card className="bg-gradient-to-r from-purple-500 to-indigo-600 text-white border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm opacity-90 mb-1">Category</p>
                  <p className="text-2xl font-bold capitalize">
                    {expense.category || 'other'}
                  </p>
                </div>
                <TagIcon className="h-10 w-10 opacity-80" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-red-500 to-pink-600 text-white border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm opacity-90 mb-1">Amount</p>
                  <p className="text-2xl font-bold">
                    {formatCurrency(Number(expense.amount))}
                  </p>
                </div>
                <DollarSignIcon className="h-10 w-10 opacity-80" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-blue-500 to-cyan-600 text-white border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm opacity-90 mb-1">Date</p>
                  <p className="text-2xl font-bold">
                    {new Date(expense.date).toLocaleDateString('en-GB', { 
                      day: 'numeric', 
                      month: 'short',
                      year: 'numeric'
                    })}
                  </p>
                </div>
                <CalendarIcon className="h-10 w-10 opacity-80" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabbed Content */}
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="receipt">Receipt</TabsTrigger>
            {associatedGig && <TabsTrigger value="gig">Related Gig</TabsTrigger>}
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Expense Details */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <FileTextIcon className="h-5 w-5 mr-2" />
                    Expense Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-muted-foreground">Title</span>
                    <span className="text-sm font-medium">{expense.title}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-muted-foreground">Amount</span>
                    <span className="text-lg font-bold text-red-600">{formatCurrency(Number(expense.amount))}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-muted-foreground">Category</span>
                    <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getCategoryColor(expense.category || 'other')}`}>
                      {(expense.category || 'other').charAt(0).toUpperCase() + (expense.category || 'other').slice(1)}
                    </div>
                  </div>
                  <Separator />
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-muted-foreground">Date</span>
                    <div className="flex items-center text-sm">
                      <CalendarIcon className="h-4 w-4 mr-1" />
                      {formatDate(expense.date)}
                    </div>
                  </div>
                  {expense.notes && (
                    <>
                      <Separator />
                      <div>
                        <span className="text-sm font-medium text-muted-foreground block mb-2">Notes</span>
                        <p className="text-sm text-foreground bg-muted p-3 rounded-md">{expense.notes}</p>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Associated Gig (if any) */}
              {associatedGig && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <MapPinIcon className="h-5 w-5 mr-2" />
                      Associated Gig
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Link href={`/gigs/${associatedGig.id}`}>
                        <h3 className="text-lg font-semibold text-blue-600 hover:text-blue-800 cursor-pointer transition-colors">
                          {associatedGig.title}
                          <ExternalLinkIcon className="h-4 w-4 ml-1 inline" />
                        </h3>
                      </Link>
                      <p className="text-sm text-muted-foreground mt-1">{associatedGig.venueName}</p>
                    </div>
                    <Separator />
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-muted-foreground">Date</span>
                      <span className="text-sm">{formatDate(associatedGig.date)}</span>
                    </div>
                    {associatedGig.amount && (
                      <>
                        <Separator />
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium text-muted-foreground">Gig Fee</span>
                          <span className="text-sm font-medium text-green-600">{formatCurrency(Number(associatedGig.amount))}</span>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* Receipt Tab */}
          <TabsContent value="receipt" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <ReceiptIcon className="h-5 w-5 mr-2" />
                  Receipt Management
                </CardTitle>
              </CardHeader>
              <CardContent>
                {expense.receipt ? (
                  <div className="space-y-4">
                    <div className="text-sm text-muted-foreground mb-4">
                      Receipt uploaded for this expense:
                    </div>
                    <div className="border rounded-lg p-4 bg-muted">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <ReceiptIcon className="h-8 w-8 text-muted-foreground mr-3" />
                          <div>
                            <p className="font-medium">Receipt Image</p>
                            <p className="text-sm text-muted-foreground">Uploaded receipt for {expense.title}</p>
                          </div>
                        </div>
                        <div className="flex space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={async () => {
                              try {
                                const res = await fetch(`/api/expenses/${expenseId}/receipt/url`, { credentials: 'include' });
                                if (!res.ok) throw new Error('Failed');
                                const { url } = await res.json();
                                window.open(url, '_blank');
                              } catch {
                                toast({ title: 'Could not open receipt', variant: 'destructive' });
                              }
                            }}
                          >
                            <ExternalLinkIcon className="h-4 w-4 mr-1" />
                            View
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-gradient-to-b from-blue-50 to-white rounded-2xl py-16 text-center">
                    <div className="w-16 h-16 mx-auto mb-6 bg-blue-100 rounded-full flex items-center justify-center">
                      <ReceiptIcon className="h-8 w-8 text-blue-600" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2 text-foreground">No Receipt Uploaded</h3>
                    <p className="text-muted-foreground max-w-lg mx-auto mb-6">
                      Upload a receipt image to keep track of your expense documentation.
                    </p>
                    <Button onClick={handleOpenAddReceipt} className="rounded-full shadow-lg">
                      <UploadIcon className="h-4 w-4 mr-2" />
                      Add Receipt
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Related Gig Tab */}
          {associatedGig && (
            <TabsContent value="gig" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <MapPinIcon className="h-5 w-5 mr-2" />
                    Gig Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div>
                        <h3 className="font-semibold text-lg">{associatedGig.title}</h3>
                        <p className="text-muted-foreground">{associatedGig.venueName}</p>
                      </div>
                      
                      <div className="space-y-2">
                        <div className="flex items-center text-sm">
                          <CalendarIcon className="h-4 w-4 mr-2 text-muted-foreground" />
                          <span>{formatDate(associatedGig.date)}</span>
                          {associatedGig.time && <span className="ml-2">at {associatedGig.time}</span>}
                        </div>
                        
                        {associatedGig.city && (
                          <div className="flex items-center text-sm">
                            <MapPinIcon className="h-4 w-4 mr-2 text-muted-foreground" />
                            <span>{associatedGig.city}, {associatedGig.country}</span>
                          </div>
                        )}
                        
                        {associatedGig.amount && (
                          <div className="flex items-center text-sm">
                            <DollarSignIcon className="h-4 w-4 mr-2 text-muted-foreground" />
                            <span className="font-medium text-green-600">{formatCurrency(Number(associatedGig.amount))}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-2">Status</p>
                        <Badge variant={associatedGig.status === 'confirmed' ? 'default' : 'outline'}>
                          {associatedGig.status ? associatedGig.status.charAt(0).toUpperCase() + associatedGig.status.slice(1) : 'Unknown'}
                        </Badge>
                      </div>
                      
                      {associatedGig.notes && (
                        <div>
                          <p className="text-sm font-medium text-muted-foreground mb-2">Notes</p>
                          <p className="text-sm text-foreground bg-muted p-3 rounded-md">{associatedGig.notes}</p>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="pt-4 border-t">
                    <Button asChild className="w-full">
                      <Link href={`/gigs/${associatedGig.id}`}>
                        <ExternalLinkIcon className="h-4 w-4 mr-2" />
                        View Full Gig Details
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>

        {/* Edit Expense Modal */}
        <MobileExpenseForm 
          open={isEditExpenseOpen}
          onOpenChange={setIsEditExpenseOpen}
          onSubmit={handleEditExpense}
          initialStep={editInitialStep}
          defaultValues={{
            title: expense.title,
            amount: expense.amount.toString(),
            category: expense.category as any,
            date: new Date(expense.date),
            gigId: expense.gigId || undefined,
            notes: expense.notes || "",
            receiptUrl: expense.receipt || "",
          }}
        />
      </div>
    </DashboardLayout>
  );
}