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
import { Gig, Expense, Invoice } from '@shared/schema';

export default function DocumentsPage() {
  const [activeTab, setActiveTab] = useState('created-invoices');
  
  // Fetch all created invoices
  const { data: invoices, isLoading: invoicesLoading } = useQuery<Invoice[]>({
    queryKey: ['/api/invoices'],
  });
  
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
        <Tabs defaultValue="created-invoices" onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="created-invoices" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Created Invoices
              {Array.isArray(invoices) && invoices.length > 0 && (
                <span className="ml-1 rounded-full bg-primary/20 px-2 py-0.5 text-xs text-primary">
                  {invoices.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="gig-invoices" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Gig Files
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
          
          {/* Created Invoices Tab */}
          <TabsContent value="created-invoices" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">Created Invoices</CardTitle>
                <CardDescription>
                  All invoices created through your invoice management system
                </CardDescription>
              </CardHeader>
              <CardContent>
                {invoicesLoading ? (
                  <div className="py-8 text-center">
                    <div className="animate-spin inline-block w-6 h-6 border-2 border-primary border-t-transparent rounded-full"></div>
                    <p className="mt-2 text-sm text-muted-foreground">Loading invoices...</p>
                  </div>
                ) : !Array.isArray(invoices) || invoices.length === 0 ? (
                  <div className="py-8 text-center">
                    <FileText className="mx-auto h-12 w-12 text-muted-foreground opacity-20" />
                    <h3 className="mt-4 text-lg font-medium">No invoices found</h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                      You haven't created any invoices yet.
                    </p>
                    <Link href="/invoices">
                      <Button variant="outline" className="mt-4">
                        Create Invoice
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <Table>
                    <TableCaption>A list of all your created invoices.</TableCaption>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Invoice #</TableHead>
                        <TableHead>Client</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Issue Date</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {invoices.map((invoice) => (
                        <TableRow key={invoice.id}>
                          <TableCell className="font-medium">{invoice.invoiceNumber}</TableCell>
                          <TableCell>{invoice.clientName}</TableCell>
                          <TableCell>${Number(invoice.totalAmount || invoice.amount + (invoice.taxAmount || 0)).toFixed(2)}</TableCell>
                          <TableCell>
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                              invoice.status === 'paid' ? 'bg-green-100 text-green-800' :
                              invoice.status === 'sent' ? 'bg-blue-100 text-blue-800' :
                              invoice.status === 'overdue' ? 'bg-red-100 text-red-800' :
                              invoice.status === 'cancelled' ? 'bg-gray-100 text-gray-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {invoice.status?.charAt(0).toUpperCase() + (invoice.status?.slice(1) || '')}
                            </span>
                          </TableCell>
                          <TableCell>{formatDate(invoice.issueDate)}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Link href="/invoices">
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                  <Eye className="h-4 w-4" />
                                  <span className="sr-only">View Invoice</span>
                                </Button>
                              </Link>
                              <Link href="/invoices">
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                  <ExternalLink className="h-4 w-4" />
                                  <span className="sr-only">Manage Invoice</span>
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

          {/* Gig Files Tab */}
          <TabsContent value="gig-invoices" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">Gig Invoice Files</CardTitle>
                <CardDescription>
                  Invoice files uploaded and attached to your gigs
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
                    <h3 className="mt-4 text-lg font-medium">No invoice files found</h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                      You haven't uploaded any invoice files to your gigs yet.
                    </p>
                    <Link href="/gigs">
                      <Button variant="outline" className="mt-4">
                        Go to Gigs
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <Table>
                    <TableCaption>A list of all invoice files uploaded to your gigs.</TableCaption>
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