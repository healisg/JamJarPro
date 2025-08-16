import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { formatCurrency, formatDate, getPaymentStatusColor } from '@/lib/utils';
import { 
  CalendarIcon, 
  ClockIcon, 
  DollarSignIcon, 
  MapPinIcon,
  FileTextIcon,
  Receipt,
  Plus,
  Music
} from 'lucide-react';
import { Gig, Expense } from '@shared/schema';
import { useLocation } from 'wouter';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { GigLocationSection } from '@/components/locations/gig-location-section';
import GigServicesSection from '@/components/services/gig-services-section';
import { useQuery } from '@tanstack/react-query';
import { MobileExpenseForm } from '@/components/expenses/mobile-expense-form';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import React, { useState } from 'react';

interface GigOverviewTabProps {
  gig: Gig;
  gigId: number;
}

export function GigOverviewTab({ gig, gigId }: GigOverviewTabProps) {
  const [isQuickAddExpenseOpen, setIsQuickAddExpenseOpen] = useState(false);
  const { toast } = useToast();

  // Fetch gig-related expenses
  const { data: gigExpenses, isLoading: gigExpensesLoading, refetch: refetchExpenses } = useQuery<Expense[]>({
    queryKey: [`/api/gigs/${gigId}/expenses`],
    queryFn: async () => {
      const response = await fetch(`/api/expenses?gigId=${gigId}`, {
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const allExpenses = await response.json();
      return allExpenses.filter((expense: Expense) => expense.gigId === gigId);
    },
  });

  // Helper functions for expense categories
  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      travel: "text-blue-600 bg-blue-100",
      lodging: "text-purple-600 bg-purple-100", 
      equipment: "text-amber-600 bg-amber-100",
      transportation: "text-green-600 bg-green-100",
      food: "text-orange-600 bg-orange-100",
      marketing: "text-pink-600 bg-pink-100",
      merchandise: "text-indigo-600 bg-indigo-100",
      other: "text-gray-600 bg-gray-100"
    };
    return colors[category] || colors.other;
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'travel':
        return <Receipt className="h-3 w-3" />;
      case 'equipment':
        return <Music className="h-3 w-3" />;
      case 'transportation':
        return <Receipt className="h-3 w-3" />;
      case 'food':
        return <Receipt className="h-3 w-3" />;
      default:
        return <Receipt className="h-3 w-3" />;
    }
  };

  const handleExpenseSuccess = () => {
    refetchExpenses();
    setIsQuickAddExpenseOpen(false);
    toast({
      title: "Expense added",
      description: "Your expense has been successfully added to this gig.",
    });
  };

  const handleExpenseSubmit = async (data: any) => {
    try {
      const expenseData = {
        ...data,
        gigId: gigId,
        receipt: data.receiptUrl || null,
      };
      delete expenseData.receiptUrl;

      const response = await apiRequest("POST", "/api/expenses", expenseData);

      if (response.ok) {
        await refetchExpenses();
        toast({
          title: "Success!",
          description: "Expense added successfully.",
        });
        setIsQuickAddExpenseOpen(false);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add expense. Please try again.",
        variant: "destructive",
      });
    }
  };

  const [__, navigate] = useLocation();

  const formattedAddress = [gig.venueAddress, gig.city, gig.country].filter(Boolean).join(', ');

  const formattedDate = new Date(gig.date).toLocaleDateString('en-GB', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Main Content */}
      <div className="lg:col-span-2 space-y-6">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle className="font-semibold tracking-tight flex items-center text-[20px]">
              <CalendarIcon className="h-5 w-5 mr-2" />
              Basic Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-start space-x-3">
                <CalendarIcon className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <p className="font-medium">Date</p>
                  <p className="text-sm text-muted-foreground">
                    {formattedDate}
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <ClockIcon className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <p className="font-medium">Time</p>
                  <p className="text-sm text-muted-foreground">
                    {gig.time || 'Not specified'}
                    {gig.endTime && ` - ${gig.endTime}`}
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <DollarSignIcon className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <p className="font-medium">Payment</p>
                  <p className="text-sm text-muted-foreground">
                    {gig.amount ? formatCurrency(Number(gig.amount)) : 'Not specified'}
                  </p>
                  <Badge 
                    variant="outline" 
                    className={gig.paymentStatus ? getPaymentStatusColor(gig.paymentStatus) : ''}
                  >
                    {gig.paymentStatus === 'not_paid' ? 'Not Paid' : 
                     gig.paymentStatus === 'deposit_paid' ? 'Deposit Paid' : 
                     gig.paymentStatus === 'fully_paid' ? 'Fully Paid' : 'Unknown'}
                  </Badge>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <MapPinIcon className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <p className="font-medium">Venue</p>
                  <p className="text-sm text-muted-foreground">
                    {gig.venueName || 'Not specified'}
                  </p>
                  {formattedAddress && (
                    <p className="text-xs text-muted-foreground">
                      {formattedAddress}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {gig.notes && (
              <>
                <Separator />
                <div>
                  <p className="font-medium mb-2">Notes</p>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                    {gig.notes}
                  </p>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Location Details */}
        <GigLocationSection gig={gig} />
      </div>

      {/* Sidebar - Quick Actions */}
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button 
              className="w-full justify-start" 
              variant="outline"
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

            <Button className="w-full justify-start" variant="outline">
              <CalendarIcon className="h-4 w-4 mr-2" />
              Export to Calendar
            </Button>
          </CardContent>
        </Card>

        {/* Gig Summary */}
        <Card>
          <CardHeader>
            <CardTitle>Gig Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status</span>
                <span className="capitalize">{gig.status || 'Unknown'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Payment</span>
                <span>{gig.amount ? formatCurrency(Number(gig.amount)) : 'TBC'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Venue</span>
                <span className="text-right text-xs">{gig.venueName || 'TBC'}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Expenses Section */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Receipt className="h-5 w-5" />
                Expenses
              </CardTitle>
              <CardDescription>
                Track expenses related to this gig.
              </CardDescription>
            </div>
            <Button 
              onClick={() => setIsQuickAddExpenseOpen(true)}
              className="bg-green-500 hover:bg-green-600 text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              Quick Add Expense
            </Button>
          </CardHeader>

          <CardContent>
            {gigExpensesLoading ? (
              <div className="space-y-4">
                <div className="animate-pulse bg-gray-200 h-16 rounded-lg"></div>
                <div className="animate-pulse bg-gray-200 h-16 rounded-lg"></div>
              </div>
            ) : !gigExpenses || gigExpenses.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Receipt className="h-8 w-8 text-muted-foreground mb-3" />
                <h4 className="text-sm font-medium mb-1">No expenses yet</h4>
                <p className="text-xs text-muted-foreground mb-4">
                  Add expenses to track costs for this gig.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {gigExpenses.slice(0, 3).map((expense) => (
                  <div
                    key={expense.id}
                    className="flex items-center justify-between p-3 border rounded-lg bg-card"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-1.5 rounded-lg ${getCategoryColor(expense.category || 'other')}`}>
                        {getCategoryIcon(expense.category || 'other')}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{expense.title}</p>
                        <p className="text-xs text-muted-foreground capitalize">
                          {expense.category || 'other'}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-destructive">
                      {formatCurrency(Number(expense.amount))}
                    </span>
                  </div>
                ))}

                {gigExpenses.length > 3 && (
                  <div className="text-center pt-2">
                    <p className="text-xs text-muted-foreground">
                      +{gigExpenses.length - 3} more expenses
                    </p>
                  </div>
                )}

                <div className="border-t pt-3 mt-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Total Expenses:</span>
                    <span className="text-sm font-bold text-destructive">
                      {formatCurrency(gigExpenses.reduce((sum, expense) => sum + Number(expense.amount), 0))}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Services Section */}
        <GigServicesSection gigId={gigId} />
      </div>
      <MobileExpenseForm 
        open={isQuickAddExpenseOpen} 
        onOpenChange={setIsQuickAddExpenseOpen}
        onSubmit={async (data) => {
          try {
            const response = await fetch('/api/expenses', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              credentials: 'include',
              body: JSON.stringify({
                title: data.title,
                amount: data.amount,
                category: data.category,
                date: format(data.date, 'yyyy-MM-dd'),
                gigId: gigId,
                notes: data.notes,
                receipt: data.receiptUrl,
              }),
            });
            
            if (response.ok) {
              handleExpenseSuccess();
            }
          } catch (error) {
            toast({
              title: "Error",
              description: "Failed to add expense. Please try again.",
              variant: "destructive",
            });
          }
        }}
        defaultValues={{
          gigId: gigId,
          date: new Date(),
        }}
      />
    </div>
  );
}