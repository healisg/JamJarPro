import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatCurrency, getPaymentStatusColor } from '@/lib/utils';
import { DollarSignIcon, FileTextIcon, CreditCardIcon, TrendingUpIcon, Receipt, Plus, CheckCircle, Clock, XCircle, Eye, Trash2 } from 'lucide-react';
import { Gig, Expense, Invoice } from '@shared/schema';
import { useLocation } from 'wouter';
import { queryClient } from '@/lib/queryClient';
import GigServicesSection from '@/components/services/gig-services-section';
import { useQuery } from '@tanstack/react-query';
import { MobileExpenseForm } from '@/components/expenses/mobile-expense-form';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import React, { useState } from 'react';

interface BudgetPaymentsTabProps {
  gig: Gig;
  gigId: number;
}

export function BudgetPaymentsTab({ gig, gigId }: BudgetPaymentsTabProps) {
  const [__, navigate] = useLocation();
  const [isQuickAddExpenseOpen, setIsQuickAddExpenseOpen] = useState(false);
  const { toast } = useToast();

  const gigFee = Number(gig.amount) || 0;

  // Fetch invoices for this gig to check real-time invoice status
  const { data: gigInvoices } = useQuery<Invoice[]>({
    queryKey: ['/api/invoices', 'gig', gigId],
    queryFn: async () => {
      const response = await fetch(`/api/invoices`, {
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const allInvoices = await response.json();
      return allInvoices.filter((invoice: Invoice) => invoice.gigId === gigId);
    },
  });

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

  const totalExpenses = gigExpenses?.reduce((sum, expense) => sum + Number(expense.amount || 0), 0) || 0;

  // Invoice status helper functions - uses real-time invoice data
  const getInvoiceStatus = () => {
    if (!gigInvoices || gigInvoices.length === 0) {
      return { status: 'not_created', label: 'Invoice Not Created', color: 'text-red-600 bg-red-100', icon: XCircle };
    }
    
    // Check if any invoice is paid
    const paidInvoice = gigInvoices.find(inv => inv.status === 'paid');
    if (paidInvoice) {
      return { status: 'paid', label: 'Invoice Paid', color: 'text-green-600 bg-green-100', icon: CheckCircle };
    }
    
    // Check if any invoice is sent
    const sentInvoice = gigInvoices.find(inv => inv.status === 'sent');
    if (sentInvoice) {
      return { status: 'sent', label: 'Invoice Sent', color: 'text-blue-600 bg-blue-100', icon: Clock };
    }
    
    // Invoice exists but is draft or other status
    return { status: 'created', label: 'Invoice Created', color: 'text-amber-600 bg-amber-100', icon: Clock };
  };

  const invoiceStatus = getInvoiceStatus();

  const handleExpenseSuccess = () => {
    refetchExpenses();
    setIsQuickAddExpenseOpen(false);
    toast({
      title: "Expense added",
      description: "Your expense has been successfully added to this gig.",
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Budget & Payments</h2>
          <p className="text-muted-foreground">
            Manage financial aspects of this gig
          </p>
        </div>
        <Button 
          onClick={() => {
            queryClient.invalidateQueries({ queryKey: ['/api/gigs'] });
            const url = `/documents?gig=${gigId}&tab=created-invoices`;
            navigate(url);
          }}
        >
          <FileTextIcon className="h-4 w-4 mr-2" />
          Create Invoice
        </Button>
      </div>

      {/* Compact Budget Overview */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-4 text-sm">
            <div className="flex items-center gap-2">
              <DollarSignIcon className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Fee:</span>
              <span className="font-semibold">
                {gigFee ? formatCurrency(gigFee) : 'Not set'}
              </span>
            </div>
            
            <div className="flex items-center gap-2">
              <CreditCardIcon className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Payment:</span>
              <Badge 
                variant="outline" 
                className={`text-xs ${gig.paymentStatus ? getPaymentStatusColor(gig.paymentStatus) : ''}`}
              >
                {gig.paymentStatus === 'not_paid' ? 'Not Paid' : 
                 gig.paymentStatus === 'deposit_paid' ? 'Deposit Paid' : 
                 gig.paymentStatus === 'fully_paid' ? 'Fully Paid' : 'Unknown'}
              </Badge>
            </div>
            
            <div className="flex items-center gap-2">
              <TrendingUpIcon className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Net:</span>
              <span className="font-semibold text-green-600">
                {gigFee ? formatCurrency(gigFee - totalExpenses) : '£0.00'}
              </span>
            </div>
            
            <div className="flex items-center gap-2">
              <invoiceStatus.icon className={`h-4 w-4 ${invoiceStatus.status === 'not_created' ? 'text-red-600' : invoiceStatus.status === 'created' ? 'text-amber-600' : 'text-green-600'}`} />
              <span className="text-muted-foreground">Invoice:</span>
              <Badge 
                variant="secondary" 
                className={`text-xs ${invoiceStatus.color}`}
              >
                {invoiceStatus.label}
              </Badge>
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
            <p className="text-sm text-muted-foreground">
              Track expenses related to this gig
            </p>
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
            <div className="animate-pulse space-y-4">
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </div>
          ) : !gigExpenses || gigExpenses.length === 0 ? (
            <div className="text-center py-8">
              <Receipt className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-1">No expenses yet</h3>
              <p className="text-muted-foreground mb-4">
                Start tracking expenses for this gig to get better financial insights
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                <div className="md:col-span-3">
                  <div className="text-sm text-muted-foreground">Total Expenses</div>
                  <div className="text-2xl font-bold text-red-600">
                    {formatCurrency(totalExpenses)}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Net Income</div>
                  <div className="text-2xl font-bold text-green-600">
                    {formatCurrency(gigFee - totalExpenses)}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                {gigExpenses.map((expense) => (
                  <div
                    key={expense.id}
                    className="flex items-center justify-between p-2 border rounded-lg hover:bg-muted/50"
                  >
                    <div className="flex items-center gap-3 flex-1">
                      <div className="flex items-center gap-2">
                        <Badge 
                          variant="secondary" 
                          className={`text-xs ${getCategoryColor(expense.category || 'other')}`}
                        >
                          {expense.category?.charAt(0).toUpperCase() + (expense.category?.slice(1) || '')}
                        </Badge>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 text-sm">
                          <span className="font-medium">{expense.title}</span>
                          <span className="text-muted-foreground">•</span>
                          <span className="text-muted-foreground">
                            {new Date(expense.date).toLocaleDateString('en-GB')}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-red-600 text-sm">
                        -{formatCurrency(Number(expense.amount || 0))}
                      </span>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 hover:bg-blue-100"
                          onClick={() => {
                            // Open expense edit form - you can implement this with your existing expense form
                            console.log('Edit expense:', expense.id);
                          }}
                        >
                          <Eye className="h-4 w-4 text-blue-600" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 hover:bg-red-100"
                          onClick={() => {
                            if (confirm(`Are you sure you want to delete "${expense.title}"?`)) {
                              // Implement delete functionality
                              console.log('Delete expense:', expense.id);
                            }
                          }}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Services/Offerings Section */}
      <GigServicesSection gigId={gigId} />

      {/* Payment Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Payment Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Base Gig Fee</span>
              <span className="text-sm">{gigFee ? formatCurrency(gigFee) : '£0.00'}</span>
            </div>
            
            {/* Add more breakdown items here as features expand */}
            <div className="flex justify-between items-center text-muted-foreground">
              <span className="text-sm">Additional Services</span>
              <span className="text-sm">See services section above</span>
            </div>
            
            <div className="border-t pt-4">
              <div className="flex justify-between items-center font-medium">
                <span>Total Expected</span>
                <span>{gigFee ? formatCurrency(gigFee) : '£0.00'}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payment Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Payment Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <Button 
              variant="outline" 
              className="justify-start"
              onClick={() => {
                queryClient.invalidateQueries({ queryKey: ['/api/gigs'] });
                const url = `/documents?gig=${gigId}&tab=created-invoices`;
                navigate(url);
              }}
            >
              <FileTextIcon className="h-4 w-4 mr-2" />
              Create Invoice
            </Button>
            
            <Button variant="outline" className="justify-start" disabled>
              <CreditCardIcon className="h-4 w-4 mr-2" />
              Record Payment
            </Button>
            
            <Button variant="outline" className="justify-start" disabled>
              <TrendingUpIcon className="h-4 w-4 mr-2" />
              View Reports
            </Button>
          </div>
          
          <p className="text-xs text-muted-foreground mt-3">
            Additional payment features coming soon
          </p>
        </CardContent>
      </Card>

      {/* Quick Add Expense Modal */}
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