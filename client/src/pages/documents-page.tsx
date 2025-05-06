import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { FileText, FileUp, Download, Eye, ExternalLink, Info } from 'lucide-react';
import { Link } from 'wouter';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Table, 
  TableBody, 
  TableCaption, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Gig, Expense } from '@shared/schema';

export default function DocumentsPage() {
  const [activeTab, setActiveTab] = useState('invoices');
  
  // Fetch all gigs with invoices
  const { data: gigs, isLoading: gigsLoading } = useQuery<Gig[]>({
    queryKey: ['/api/gigs'],
  });
  
  // Fetch all expenses with receipts
  const { data: expenses, isLoading: expensesLoading } = useQuery<Expense[]>({
    queryKey: ['/api/expenses'],
  });
  
  // Filter gigs with invoices
  const gigsWithInvoices = gigs?.filter(gig => gig.invoice) || [];
  
  // Filter expenses with receipts
  const expensesWithReceipts = expenses?.filter(expense => expense.receipt) || [];
  
  // Format date for display
  const formatDate = (dateString: string | Date) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  return (
    <DashboardLayout title="Documents">
      <div className="space-y-4">
        <Tabs defaultValue="invoices" onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="invoices" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Invoices
              {gigsWithInvoices.length > 0 && (
                <span className="ml-1 rounded-full bg-primary/20 px-2 py-0.5 text-xs text-primary">
                  {gigsWithInvoices.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="receipts" className="flex items-center gap-2">
              <FileUp className="h-4 w-4" />
              Receipts
              {expensesWithReceipts.length > 0 && (
                <span className="ml-1 rounded-full bg-primary/20 px-2 py-0.5 text-xs text-primary">
                  {expensesWithReceipts.length}
                </span>
              )}
            </TabsTrigger>
          </TabsList>
          
          {/* Invoices Tab */}
          <TabsContent value="invoices" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">Gig Invoices</CardTitle>
                <CardDescription>
                  All invoices attached to your gigs
                </CardDescription>
              </CardHeader>
              <CardContent>
                {gigsLoading ? (
                  <div className="py-8 text-center">
                    <div className="animate-spin inline-block w-6 h-6 border-2 border-primary border-t-transparent rounded-full"></div>
                    <p className="mt-2 text-sm text-muted-foreground">Loading invoices...</p>
                  </div>
                ) : gigsWithInvoices.length === 0 ? (
                  <div className="py-8 text-center">
                    <FileText className="mx-auto h-12 w-12 text-muted-foreground opacity-20" />
                    <h3 className="mt-4 text-lg font-medium">No invoices found</h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                      You haven't attached any invoices to your gigs yet.
                    </p>
                    <Link href="/gigs">
                      <Button variant="outline" className="mt-4">
                        Go to Gigs
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <Table>
                    <TableCaption>A list of all invoices for your gigs.</TableCaption>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Gig</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {gigsWithInvoices.map((gig) => (
                        <TableRow key={gig.id}>
                          <TableCell className="font-medium">{gig.title}</TableCell>
                          <TableCell>{formatDate(gig.date)}</TableCell>
                          <TableCell>{gig.amount ? `$${gig.amount}` : '-'}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <a 
                                href={gig.invoice || '#'} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-center h-8 w-8 rounded-md border border-input bg-background text-sm font-medium shadow-sm hover:bg-accent hover:text-accent-foreground"
                              >
                                <Eye className="h-4 w-4" />
                                <span className="sr-only">View</span>
                              </a>
                              <a 
                                href={gig.invoice || '#'} 
                                download
                                className="inline-flex items-center justify-center h-8 w-8 rounded-md border border-input bg-background text-sm font-medium shadow-sm hover:bg-accent hover:text-accent-foreground"
                              >
                                <Download className="h-4 w-4" />
                                <span className="sr-only">Download</span>
                              </a>
                              <Link href={`/gigs/${gig.id}`}>
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                  <ExternalLink className="h-4 w-4" />
                                  <span className="sr-only">Go to Gig</span>
                                </Button>
                              </Link>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Receipts Tab */}
          <TabsContent value="receipts" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">Expense Receipts</CardTitle>
                <CardDescription>
                  All receipts attached to your expenses
                </CardDescription>
              </CardHeader>
              <CardContent>
                {expensesLoading ? (
                  <div className="py-8 text-center">
                    <div className="animate-spin inline-block w-6 h-6 border-2 border-primary border-t-transparent rounded-full"></div>
                    <p className="mt-2 text-sm text-muted-foreground">Loading receipts...</p>
                  </div>
                ) : expensesWithReceipts.length === 0 ? (
                  <div className="py-8 text-center">
                    <FileUp className="mx-auto h-12 w-12 text-muted-foreground opacity-20" />
                    <h3 className="mt-4 text-lg font-medium">No receipts found</h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                      You haven't attached any receipts to your expenses yet.
                    </p>
                    <Link href="/expenses">
                      <Button variant="outline" className="mt-4">
                        Go to Expenses
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <Table>
                    <TableCaption>A list of all receipts for your expenses.</TableCaption>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Expense</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {expensesWithReceipts.map((expense) => {
                        // Handle multiple receipts if they exist
                        const receipts = typeof expense.receipt === 'string' 
                          ? [expense.receipt] 
                          : Array.isArray(expense.receipt) ? expense.receipt : [];
                        
                        return (
                          <TableRow key={expense.id}>
                            <TableCell className="font-medium">{expense.title}</TableCell>
                            <TableCell>{formatDate(expense.date)}</TableCell>
                            <TableCell>{expense.amount ? `$${expense.amount}` : '-'}</TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-2">
                                {receipts.length > 0 ? (
                                  <>
                                    <a 
                                      href={receipts[0]} 
                                      target="_blank" 
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center justify-center h-8 w-8 rounded-md border border-input bg-background text-sm font-medium shadow-sm hover:bg-accent hover:text-accent-foreground"
                                    >
                                      <Eye className="h-4 w-4" />
                                      <span className="sr-only">View</span>
                                    </a>
                                    <a 
                                      href={receipts[0]} 
                                      download
                                      className="inline-flex items-center justify-center h-8 w-8 rounded-md border border-input bg-background text-sm font-medium shadow-sm hover:bg-accent hover:text-accent-foreground"
                                    >
                                      <Download className="h-4 w-4" />
                                      <span className="sr-only">Download</span>
                                    </a>
                                  </>
                                ) : null}
                                
                                <Link href={`/expenses/${expense.id}`}>
                                  <Button variant="ghost" size="icon" className="h-8 w-8">
                                    <ExternalLink className="h-4 w-4" />
                                    <span className="sr-only">Go to Expense</span>
                                  </Button>
                                </Link>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
        
        <Alert className="mt-4 bg-muted">
          <Info className="h-4 w-4" />
          <AlertDescription>
            All documents are stored securely and are only accessible to you.
          </AlertDescription>
        </Alert>
      </div>
    </DashboardLayout>
  );
}