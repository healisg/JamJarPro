import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableCaption } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertInvoiceSchema, type Gig } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { FileText, Download, Eye, Edit, Trash, Plus, FileUp, ExternalLink, Info } from "lucide-react";
import { format } from "date-fns";
import type { Invoice } from "@shared/schema";
import type { z } from "zod";
import jsPDF from "jspdf";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Alert, AlertDescription } from "@/components/ui/alert";

type InvoiceFormData = z.infer<typeof insertInvoiceSchema>;

export default function DocumentsPage() {
  const [isInvoiceDialogOpen, setIsInvoiceDialogOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Check for gig parameter in URL
  const urlParams = new URLSearchParams(window.location.search);
  const gigIdFromUrl = urlParams.get('gig');
  const tabFromUrl = urlParams.get('tab');

  const { data: invoices, isLoading: invoicesLoading } = useQuery({
    queryKey: ["/api/invoices"],
  });

  const { data: gigs, isLoading: gigsLoading } = useQuery({
    queryKey: ["/api/gigs"],
  });

  const { data: expenses, isLoading: expensesLoading } = useQuery({
    queryKey: ["/api/expenses"],
  });

  // Find the gig if we have a gigIdFromUrl
  const selectedGig = Array.isArray(gigs) ? gigs.find((gig: Gig) => gig.id.toString() === gigIdFromUrl) : undefined;

  const createMutation = useMutation({
    mutationFn: (data: InvoiceFormData) => apiRequest("POST", "/api/invoices", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      setIsInvoiceDialogOpen(false);
      toast({
        title: "Success",
        description: "Invoice created successfully",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to create invoice",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<InvoiceFormData> }) =>
      apiRequest("PATCH", `/api/invoices/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      setIsInvoiceDialogOpen(false);
      setEditingInvoice(null);
      toast({
        title: "Success",
        description: "Invoice updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to update invoice",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/invoices/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      toast({
        title: "Success",
        description: "Invoice deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to delete invoice",
      });
    },
  });

  const form = useForm<InvoiceFormData>({
    resolver: zodResolver(insertInvoiceSchema),
    defaultValues: {
      clientName: selectedGig?.venueName || "",
      clientEmail: "",
      clientAddress: selectedGig?.venueAddress || "",
      clientPhone: "",
      issueDate: format(new Date(), "yyyy-MM-dd"),
      dueDate: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), "yyyy-MM-dd"),
      amount: selectedGig?.amount ? Number(selectedGig.amount) : 0,
      taxAmount: 0,
      paymentTerms: "Net 30",
      notes: selectedGig ? `Invoice for performance: ${selectedGig.title}` : "",
      status: "draft",
      gigId: selectedGig?.id || null,
    },
  });

  // Auto-open dialog and populate form when coming from a gig
  useEffect(() => {
    if (gigIdFromUrl && selectedGig && gigs) {
      setIsInvoiceDialogOpen(true);
      form.reset({
        gigId: selectedGig.id,
        clientName: selectedGig.venueName || "",
        clientEmail: "",
        clientAddress: selectedGig.venueAddress || "",
        clientPhone: "",
        issueDate: format(new Date(), "yyyy-MM-dd"),
        dueDate: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), "yyyy-MM-dd"),
        amount: selectedGig.amount ? Number(selectedGig.amount) : 0,
        taxAmount: 0,
        paymentTerms: "Net 30",
        notes: `Invoice for performance: ${selectedGig.title}`,
        status: "draft",
      });
    }
  }, [gigIdFromUrl, selectedGig, gigs, form]);

  const onSubmit = (data: InvoiceFormData) => {
    if (editingInvoice) {
      updateMutation.mutate({ id: editingInvoice.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (invoice: Invoice) => {
    setEditingInvoice(invoice);
    form.reset({
      gigId: invoice.gigId,
      clientName: invoice.clientName,
      clientEmail: invoice.clientEmail || "",
      clientAddress: invoice.clientAddress || "",
      clientPhone: invoice.clientPhone || "",
      issueDate: invoice.issueDate,
      dueDate: invoice.dueDate,
      amount: Number(invoice.amount),
      taxAmount: Number(invoice.taxAmount),
      paymentTerms: invoice.paymentTerms,
      notes: invoice.notes || "",
      status: invoice.status,
    });
    setIsInvoiceDialogOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this invoice?")) {
      deleteMutation.mutate(id);
    }
  };

  const resetForm = () => {
    setEditingInvoice(null);
    form.reset({
      clientName: "",
      clientEmail: "",
      clientAddress: "",
      clientPhone: "",
      issueDate: format(new Date(), "yyyy-MM-dd"),
      dueDate: format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), "yyyy-MM-dd"),
      amount: 0,
      taxAmount: 0,
      paymentTerms: "Net 30",
      notes: "",
      status: "draft",
    });
  };

  // Function to generate professional PDF invoice
  const generatePDF = (invoice: Invoice) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    
    // Colors
    const primaryColor = [64, 64, 64]; // Dark gray
    const secondaryColor = [128, 128, 128]; // Medium gray
    const accentColor = [34, 197, 94]; // Green accent
    
    // Header Section
    doc.setFillColor(250, 250, 250);
    doc.rect(0, 0, pageWidth, 35, 'F');
    
    // Company branding
    doc.setFontSize(24);
    doc.setTextColor(...primaryColor);
    doc.setFont('helvetica', 'bold');
    doc.text('JamJar Pro', 20, 25);
    
    // Invoice title
    doc.setFontSize(14);
    doc.setTextColor(...secondaryColor);
    doc.setFont('helvetica', 'normal');
    doc.text('INVOICE', pageWidth - 20, 20, { align: 'right' });
    doc.text(`#${invoice.invoiceNumber}`, pageWidth - 20, 28, { align: 'right' });
    
    // Client Information Section
    let yPos = 55;
    doc.setFontSize(16);
    doc.setTextColor(...primaryColor);
    doc.setFont('helvetica', 'bold');
    doc.text('Bill To:', 20, yPos);
    
    yPos += 10;
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text(invoice.clientName, 20, yPos);
    
    if (invoice.clientEmail) {
      yPos += 6;
      doc.setTextColor(...secondaryColor);
      doc.text(invoice.clientEmail, 20, yPos);
    }
    
    if (invoice.clientAddress) {
      yPos += 6;
      const addressLines = invoice.clientAddress.split('\n');
      addressLines.forEach(line => {
        doc.text(line, 20, yPos);
        yPos += 6;
      });
    }
    
    if (invoice.clientPhone) {
      yPos += 6;
      doc.text(invoice.clientPhone, 20, yPos);
    }
    
    // Invoice Details (Right side)
    let rightYPos = 55;
    doc.setFontSize(12);
    doc.setTextColor(...primaryColor);
    doc.setFont('helvetica', 'bold');
    doc.text('Invoice Date:', pageWidth - 80, rightYPos);
    doc.setFont('helvetica', 'normal');
    doc.text(format(new Date(invoice.issueDate), 'MMM dd, yyyy'), pageWidth - 20, rightYPos, { align: 'right' });
    
    rightYPos += 8;
    doc.setFont('helvetica', 'bold');
    doc.text('Due Date:', pageWidth - 80, rightYPos);
    doc.setFont('helvetica', 'normal');
    doc.text(format(new Date(invoice.dueDate), 'MMM dd, yyyy'), pageWidth - 20, rightYPos, { align: 'right' });
    
    if (invoice.gigId) {
      rightYPos += 8;
      doc.setFont('helvetica', 'bold');
      doc.text('Gig Reference:', pageWidth - 80, rightYPos);
      doc.setFont('helvetica', 'normal');
      doc.text(`#${invoice.gigId}`, pageWidth - 20, rightYPos, { align: 'right' });
    }
    
    // Service Details Section
    yPos = Math.max(yPos, rightYPos) + 25;
    
    // Table header
    doc.setFillColor(248, 248, 248);
    doc.rect(20, yPos - 5, pageWidth - 40, 12, 'F');
    
    doc.setFontSize(10);
    doc.setTextColor(...primaryColor);
    doc.setFont('helvetica', 'bold');
    doc.text('DESCRIPTION', 25, yPos + 3);
    doc.text('AMOUNT', pageWidth - 25, yPos + 3, { align: 'right' });
    
    // Service line
    yPos += 15;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    
    const description = invoice.description || 'Professional Music Services';
    const serviceAmount = Number(invoice.amount || 0);
    
    doc.text(description, 25, yPos);
    doc.text(`$${serviceAmount.toFixed(2)}`, pageWidth - 25, yPos, { align: 'right' });
    
    // Subtotal section
    yPos += 20;
    const subtotal = serviceAmount;
    const taxAmount = Number(invoice.taxAmount || 0);
    const totalAmount = subtotal + taxAmount;
    
    // Draw separator line
    doc.setDrawColor(220, 220, 220);
    doc.line(20, yPos, pageWidth - 20, yPos);
    yPos += 15;
    
    // Subtotal
    doc.setFontSize(11);
    doc.setTextColor(...secondaryColor);
    doc.text('Subtotal:', pageWidth - 80, yPos);
    doc.text(`$${subtotal.toFixed(2)}`, pageWidth - 25, yPos, { align: 'right' });
    
    // Tax (if applicable)
    if (taxAmount > 0) {
      yPos += 8;
      doc.text('Tax:', pageWidth - 80, yPos);
      doc.text(`$${taxAmount.toFixed(2)}`, pageWidth - 25, yPos, { align: 'right' });
    }
    
    // Total
    yPos += 12;
    doc.setFontSize(14);
    doc.setTextColor(...primaryColor);
    doc.setFont('helvetica', 'bold');
    doc.text('Total:', pageWidth - 80, yPos);
    doc.text(`$${totalAmount.toFixed(2)}`, pageWidth - 25, yPos, { align: 'right' });
    
    // Payment Terms
    if (invoice.paymentTerms) {
      yPos += 25;
      doc.setFontSize(12);
      doc.setTextColor(...primaryColor);
      doc.setFont('helvetica', 'bold');
      doc.text('Payment Terms:', 20, yPos);
      
      yPos += 8;
      doc.setFontSize(10);
      doc.setTextColor(...secondaryColor);
      doc.setFont('helvetica', 'normal');
      
      const terms = invoice.paymentTerms.split('\n');
      terms.forEach(term => {
        doc.text(term, 20, yPos);
        yPos += 6;
      });
    }
    
    // Notes
    if (invoice.notes) {
      yPos += 15;
      doc.setFontSize(12);
      doc.setTextColor(...primaryColor);
      doc.setFont('helvetica', 'bold');
      doc.text('Notes:', 20, yPos);
      
      yPos += 8;
      doc.setFontSize(10);
      doc.setTextColor(...secondaryColor);
      doc.setFont('helvetica', 'normal');
      
      const notes = invoice.notes.split('\n');
      notes.forEach(note => {
        doc.text(note, 20, yPos);
        yPos += 6;
      });
    }
    
    // Footer
    const footerY = pageHeight - 30;
    doc.setFontSize(8);
    doc.setTextColor(...secondaryColor);
    doc.text('Thank you for your business!', 20, footerY);
    doc.text('JamJar Pro - Professional Music Services', pageWidth - 20, footerY, { align: 'right' });
    
    // Status badge
    if (invoice.status === 'paid') {
      doc.setFillColor(...accentColor);
      doc.roundedRect(pageWidth - 60, 40, 35, 10, 2, 2, 'F');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.text('PAID', pageWidth - 42.5, 46.5, { align: 'center' });
    }
    
    // Save the PDF
    doc.save(`invoice-${invoice.invoiceNumber}.pdf`);
  };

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
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Documents</h1>
          <p className="text-muted-foreground">
            Manage all your documents, receipts, and invoices in one place
          </p>
        </div>
        <Button onClick={() => setIsInvoiceDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Create Invoice
        </Button>
      </div>

      <div className="space-y-4">
        <Tabs defaultValue={tabFromUrl || "created-invoices"} className="w-full">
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
                          <div className="flex justify-end space-x-2">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => generatePDF(invoice)}
                              title="Download PDF"
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => handleEdit(invoice)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handleDelete(invoice.id)}
                              className="text-red-600 hover:text-red-800"
                            >
                              <Trash className="h-4 w-4" />
                            </Button>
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

      {/* Invoice Creation Dialog */}
      <Dialog open={isInvoiceDialogOpen} onOpenChange={(open) => { setIsInvoiceDialogOpen(open); if (!open) resetForm(); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingInvoice ? "Edit Invoice" : "Create New Invoice"}</DialogTitle>
            <DialogDescription>
              {editingInvoice ? "Update the invoice details below." : "Fill out the form below to create a new invoice."}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="gigId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Associated Gig (Optional)</FormLabel>
                      <Select onValueChange={(value) => field.onChange(value === "none" ? null : Number(value))} value={field.value?.toString() || "none"}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a gig" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="none">No gig association</SelectItem>
                          {Array.isArray(gigs) && gigs.map((gig: Gig) => (
                            <SelectItem key={gig.id} value={gig.id.toString()}>
                              {gig.title} - {gig.venueName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || ""}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="draft">Draft</SelectItem>
                          <SelectItem value="sent">Sent</SelectItem>
                          <SelectItem value="paid">Paid</SelectItem>
                          <SelectItem value="overdue">Overdue</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="clientName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Client Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter client name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="clientEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Client Email</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter client email" type="email" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="clientAddress"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client Address</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Enter client address" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="clientPhone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client Phone</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter client phone" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="issueDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Issue Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="dueDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Due Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01" 
                          placeholder="0.00" 
                          {...field}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="taxAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tax Amount</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01" 
                          placeholder="0.00" 
                          {...field}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="paymentTerms"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Terms</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ""}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select payment terms" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Net 15">Net 15</SelectItem>
                        <SelectItem value="Net 30">Net 30</SelectItem>
                        <SelectItem value="Net 60">Net 60</SelectItem>
                        <SelectItem value="Due on receipt">Due on receipt</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Additional notes..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end space-x-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => { setIsInvoiceDialogOpen(false); resetForm(); }}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createMutation.isPending || updateMutation.isPending}
                >
                  {editingInvoice ? "Update Invoice" : "Create Invoice"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}