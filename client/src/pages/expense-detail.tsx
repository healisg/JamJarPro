import { useState } from 'react';
import { useRoute } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Expense } from '@shared/schema';
import { getQueryFn } from '@/lib/queryClient';
import Layout from '@/components/layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Link } from 'wouter';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft as ArrowLeftIcon, Edit2 as Edit2Icon, DollarSign as DollarSignIcon, Calendar as CalendarIcon, Tag as TagIcon } from 'lucide-react';
import { formatCurrency, formatDateShort } from '@/lib/utils';
import ReceiptUploader from '@/components/expenses/receipt-uploader';
import ExpenseForm from '@/components/expense-form';

export default function ExpenseDetailPage() {
  const [_, params] = useRoute('/expenses/:id');
  const expenseId = params?.id ? parseInt(params.id) : undefined;
  const [isEditExpenseOpen, setIsEditExpenseOpen] = useState(false);

  // Fetch expense details
  const {
    data: expense,
    isLoading,
    error,
  } = useQuery<Expense>({
    queryKey: ['/api/expenses', expenseId],
    queryFn: getQueryFn({ on401: 'throw' }),
    enabled: !!expenseId,
  });

  if (isLoading) {
    return (
      <Layout pageTitle="Expense Details">
        <div className="flex items-center mb-4">
          <Button variant="ghost" className="mr-2" asChild>
            <Link to="/expenses">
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

  if (error || !expense) {
    return (
      <Layout pageTitle="Error">
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <h2 className="text-2xl font-bold mb-2">Expense Not Found</h2>
          <p className="text-gray-500 mb-4">The expense you're looking for doesn't exist or you don't have permission to view it.</p>
          <Button asChild>
            <Link to="/expenses">Back to Expenses</Link>
          </Button>
        </div>
      </Layout>
    );
  }

  const handleEditExpense = () => {
    setIsEditExpenseOpen(true);
  };

  // Safely format the date without time to avoid Invalid time value errors
  const formattedDate = expense.date ? new Date(expense.date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }) : 'Date not specified';

  return (
    <Layout pageTitle={expense.title}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <Button variant="ghost" className="mr-2" asChild>
            <Link to="/expenses">
              <ArrowLeftIcon className="h-4 w-4 mr-2" />
              Back
            </Link>
          </Button>
          <h1 className="text-2xl font-bold">{expense.title}</h1>
        </div>
        <Button onClick={handleEditExpense} className="flex items-center">
          <Edit2Icon className="h-4 w-4 mr-2" />
          Edit
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Expense Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-start">
                  <DollarSignIcon className="h-5 w-5 text-primary mr-2 mt-0.5" />
                  <div>
                    <p className="font-medium">{formatCurrency(Number(expense.amount))}</p>
                    <p className="text-sm text-gray-500">
                      {expense.gigId ? 'Associated with a gig' : 'General expense'}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start">
                  <CalendarIcon className="h-5 w-5 text-primary mr-2 mt-0.5" />
                  <div>
                    <p className="font-medium">{formattedDate}</p>
                  </div>
                </div>
              </div>
              
              <Separator />
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-start">
                  <TagIcon className="h-5 w-5 text-primary mr-2 mt-0.5" />
                  <div>
                    <p className="font-medium">Category</p>
                    <Badge variant="outline">
                      {expense.category
                        ? expense.category.charAt(0).toUpperCase() + expense.category.slice(1)
                        : 'Other'}
                    </Badge>
                  </div>
                </div>
              </div>
              
              {expense.notes && (
                <>
                  <Separator />
                  <div>
                    <p className="font-medium mb-2">Notes</p>
                    <p className="text-sm text-gray-600">{expense.notes}</p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
        
        <div className="space-y-6">
          <Tabs defaultValue="receipt" className="w-full">
            <TabsList className="grid w-full grid-cols-1">
              <TabsTrigger value="receipt">Receipt</TabsTrigger>
            </TabsList>
            <TabsContent value="receipt" className="mt-4">
              <ReceiptUploader
                expenseId={expenseId!}
                existingReceiptPath={expense.receipt || null}
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>
      
      {isEditExpenseOpen && (
        <ExpenseForm
          open={isEditExpenseOpen}
          onOpenChange={setIsEditExpenseOpen}
          expenseId={expenseId}
          defaultValues={{
            title: expense.title,
            date: expense.date ? new Date(expense.date) : new Date(),
            amount: Number(expense.amount) || 0,
            category: expense.category as any,
            gigId: expense.gigId || undefined,
            notes: expense.notes || '',
          }}
        />
      )}
    </Layout>
  );
}