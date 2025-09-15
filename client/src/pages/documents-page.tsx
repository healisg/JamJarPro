
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableCaption } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertInvoiceSchema, type Gig } from "@shared/schema";
import { apiRequest, getQueryFn } from "@/lib/queryClient";
import { FileText, Download, Eye, Edit, Trash, Plus, FileUp, ExternalLink, Info, PlusCircle, Filter, Zap, Receipt, CalendarDays, FileImage, FileCheck } from "lucide-react";
import { format } from "date-fns";
import type { Invoice } from "@shared/schema";
import type { z } from "zod";
import jsPDF from "jspdf";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useIsMobile } from "@/hooks/use-mobile";

type InvoiceFormData = z.infer<typeof insertInvoiceSchema>;

export default function DocumentsPage() {
  const isMobile = useIsMobile();
  const [isInvoiceDialogOpen, setIsInvoiceDialogOpen] = useState(false);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [activeTab, setActiveTab] = useState("created-invoices");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Check for gig parameter in URL
  const urlParams = new URLSearchParams(window.location.search);
  const gigIdFromUrl = urlParams.get('gig');
  const tabFromUrl = urlParams.get('tab');

  // Set active tab when coming from URL
  useEffect(() => {
    if (tabFromUrl) {
      setActiveTab(tabFromUrl);
    }
  }, [tabFromUrl]);

  const { data: invoices, isLoading: invoicesLoading, error: invoicesError, refetch: refetchInvoices } = useQuery({
    queryKey: ["/api/invoices"],
    queryFn: async () => {
      const response = await fetch("/api/invoices");
      if (!response.ok) throw new Error("Failed to fetch invoices");
      return response.json();
    },
    retry: false,
  });
  


  const { data: gigs, isLoading: gigsLoading, error: gigsError, refetch: refetchGigs } = useQuery({
    queryKey: ["/api/gigs"],
  });
  
  // Force refetch gigs when we have a gig parameter from URL
  useEffect(() => {
    if (gigIdFromUrl && !gigsLoading) {
      refetchGigs();
    }
  }, [gigIdFromUrl, gigsLoading, refetchGigs]);

  const { data: expenses, isLoading: expensesLoading } = useQuery({
    queryKey: ["/api/expenses"],
  });

  // Find the gig if we have a gigIdFromUrl
  const selectedGig = Array.isArray(gigs) ? gigs.find((gig: Gig) => gig.id.toString() === gigIdFromUrl) : undefined;
  


  const createMutation = useMutation({
    mutationFn: (data: InvoiceFormData) => {
      console.log("Creating invoice with data:", data);
      return apiRequest("POST", "/api/invoices", data);
    },
    onSuccess: (response) => {
      console.log("Invoice created successfully:", response);
      
      // Force refetch invoices to ensure UI updates
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.refetchQueries({ queryKey: ["/api/invoices"] });
      
      // Reset form and close dialogs
      resetForm();
      setIsInvoiceDialogOpen(false);
      setIsQuickAddOpen(false);
      
      // Clear URL parameters to prevent dialog from reopening
      const url = new URL(window.location.href);
      if (url.searchParams.has('gig')) {
        url.searchParams.delete('gig');
        window.history.replaceState({}, '', url.toString());
      }
      
      toast({
        title: "Success",
        description: "Invoice created successfully",
      });
    },
    onError: (error: any) => {
      console.error("Invoice creation error:", error);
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
      queryClient.refetchQueries({ queryKey: ["/api/invoices"] });
      
      // Reset form and close dialogs
      resetForm();
      setIsInvoiceDialogOpen(false);
      setIsQuickAddOpen(false);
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
      queryClient.refetchQueries({ queryKey: ["/api/invoices"] });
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
    console.log('Invoice form useEffect triggered:', {
      gigIdFromUrl,
      selectedGig: selectedGig?.id,
      gigs: Array.isArray(gigs) ? `Array with ${gigs.length} items` : gigs,
      gigsLoading,
      isInvoiceDialogOpen,
      isQuickAddOpen,
      isMobile
    });
    
    // Only proceed if we have a gig ID, gigs are loaded, we found the gig, and dialog isn't already open
    if (gigIdFromUrl && selectedGig && !gigsLoading && !isInvoiceDialogOpen && !isQuickAddOpen) {
      console.log('Opening invoice dialog for gig:', selectedGig.id);
      
      if (isMobile) {
        setIsQuickAddOpen(true);
      } else {
        setIsInvoiceDialogOpen(true);
      }
      
      // Use setTimeout to ensure form is reset after dialog opens
      setTimeout(() => {
        const formData = {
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
          status: "draft" as const,
        };
        
        console.log('Pre-filling invoice form with gig data:', formData);
        form.reset(formData);
      }, 200);

      // Don't clear URL parameters yet - wait until invoice is created
    }
  }, [gigIdFromUrl, selectedGig, gigs, gigsLoading, isInvoiceDialogOpen, isQuickAddOpen, isMobile, form]);

  // Quick invoice templates for mobile
  const quickInvoiceTemplates = [
    {
      id: "standard",
      name: "Standard Gig",
      icon: "🎵",
      amount: 500,
      terms: "Net 30"
    },
    {
      id: "wedding",
      name: "Wedding",
      icon: "💒",
      amount: 1000,
      terms: "Net 15"
    },
    {
      id: "corporate",
      name: "Corporate Event",
      icon: "🏢",
      amount: 750,
      terms: "Net 30"
    },
    {
      id: "lesson",
      name: "Music Lesson",
      icon: "🎼",
      amount: 100,
      terms: "Due on receipt"
    }
  ];

  const handleQuickInvoice = (template: typeof quickInvoiceTemplates[0]) => {
    form.reset({
      clientName: "",
      clientEmail: "",
      clientAddress: "",
      clientPhone: "",
      issueDate: format(new Date(), "yyyy-MM-dd"),
      dueDate: format(new Date(Date.now() + (template.terms === "Net 15" ? 15 : template.terms === "Net 30" ? 30 : 0) * 24 * 60 * 60 * 1000), "yyyy-MM-dd"),
      amount: template.amount,
      taxAmount: 0,
      paymentTerms: template.terms,
      notes: `Invoice for ${template.name.toLowerCase()}`,
      status: "draft",
      gigId: null,
    });
    setIsQuickAddOpen(true);
  };

  const onSubmit = (data: InvoiceFormData) => {
    console.log("Form submitted with data:", data);
    console.log("Form errors:", form.formState.errors);
    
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
    if (isMobile) {
      setIsQuickAddOpen(true);
    } else {
      setIsInvoiceDialogOpen(true);
    }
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
      gigId: null,
    });
  };

  // Function to generate professional PDF invoice
  const generatePDF = (invoice: Invoice) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    
    // Colors
    const primaryColor = { r: 64, g: 64, b: 64 }; // Dark gray
    const secondaryColor = { r: 128, g: 128, b: 128 }; // Medium gray
    const accentColor = { r: 34, g: 197, b: 94 }; // Green accent
    
    // Header Section
    doc.setFillColor(250, 250, 250);
    doc.rect(0, 0, pageWidth, 35, 'F');
    
    // Company branding
    doc.setFontSize(24);
    doc.setTextColor(primaryColor.r, primaryColor.g, primaryColor.b);
    doc.setFont('helvetica', 'bold');
    doc.text('JamJar Pro', 20, 25);
    
    // Invoice title
    doc.setFontSize(14);
    doc.setTextColor(secondaryColor.r, secondaryColor.g, secondaryColor.b);
    doc.setFont('helvetica', 'normal');
    doc.text('INVOICE', pageWidth - 20, 20, { align: 'right' });
    doc.text(`#${invoice.invoiceNumber}`, pageWidth - 20, 28, { align: 'right' });
    
    // Client Information Section
    let yPos = 55;
    doc.setFontSize(16);
    doc.setTextColor(primaryColor.r, primaryColor.g, primaryColor.b);
    doc.setFont('helvetica', 'bold');
    doc.text('Bill To:', 20, yPos);
    
    yPos += 10;
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text(invoice.clientName, 20, yPos);
    
    if (invoice.clientEmail) {
      yPos += 6;
      doc.setTextColor(secondaryColor.r, secondaryColor.g, secondaryColor.b);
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
    doc.setTextColor(primaryColor.r, primaryColor.g, primaryColor.b);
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
    doc.setTextColor(primaryColor.r, primaryColor.g, primaryColor.b);
    doc.setFont('helvetica', 'bold');
    doc.text('DESCRIPTION', 25, yPos + 3);
    doc.text('AMOUNT', pageWidth - 25, yPos + 3, { align: 'right' });
    
    // Service line
    yPos += 15;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    
    const description = invoice.notes || 'Professional Music Services';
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
    doc.setTextColor(secondaryColor.r, secondaryColor.g, secondaryColor.b);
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
    doc.setTextColor(primaryColor.r, primaryColor.g, primaryColor.b);
    doc.setFont('helvetica', 'bold');
    doc.text('Total:', pageWidth - 80, yPos);
    doc.text(`$${totalAmount.toFixed(2)}`, pageWidth - 25, yPos, { align: 'right' });
    
    // Payment Terms
    if (invoice.paymentTerms) {
      yPos += 25;
      doc.setFontSize(12);
      doc.setTextColor(primaryColor.r, primaryColor.g, primaryColor.b);
      doc.setFont('helvetica', 'bold');
      doc.text('Payment Terms:', 20, yPos);
      
      yPos += 8;
      doc.setFontSize(10);
      doc.setTextColor(secondaryColor.r, secondaryColor.g, secondaryColor.b);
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
      doc.setTextColor(primaryColor.r, primaryColor.g, primaryColor.b);
      doc.setFont('helvetica', 'bold');
      doc.text('Notes:', 20, yPos);
      
      yPos += 8;
      doc.setFontSize(10);
      doc.setTextColor(secondaryColor.r, secondaryColor.g, secondaryColor.b);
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
    doc.setTextColor(secondaryColor.r, secondaryColor.g, secondaryColor.b);
    doc.text('Thank you for your business!', 20, footerY);
    doc.text('JamJar Pro - Professional Music Services', pageWidth - 20, footerY, { align: 'right' });
    
    // Status badge
    if (invoice.status === 'paid') {
      doc.setFillColor(accentColor.r, accentColor.g, accentColor.b);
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
  const gigsWithInvoices = Array.isArray(gigs) ? gigs.filter((gig: any) => gig.invoice) : [];

  // Filter expenses with receipts
  const expensesWithReceipts = Array.isArray(expenses) ? expenses.filter((expense: any) => expense.receipt) : [];

  // Format date for display
  const formatDate = (dateString: string | Date) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  // Mobile Quick Add Sheet Component
  const QuickAddSheet = () => (
    <Sheet open={isQuickAddOpen} onOpenChange={(open) => { 
      setIsQuickAddOpen(open); 
      if (!open && !gigIdFromUrl) {
        resetForm();
      }
    }}>
      <SheetContent side="bottom" className="h-[90vh] overflow-y-auto">
        <SheetHeader className="pb-4">
          <SheetTitle>{editingInvoice ? "Edit Invoice" : "Create Invoice"}</SheetTitle>
          <SheetDescription>
            {editingInvoice ? "Update the invoice details below." : "Fill out the form to create a new invoice."}
          </SheetDescription>
        </SheetHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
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
                      <Input placeholder="Enter client email" type="email" {...field} value={field.value || ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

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
                      <Textarea placeholder="Additional notes..." {...field} value={field.value || ""} rows={3} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="flex gap-2 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => { 
                  setIsQuickAddOpen(false); 
                  if (!gigIdFromUrl) {
                    resetForm();
                  }
                }}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={createMutation.isPending || updateMutation.isPending}
                className="flex-1"
              >
                {editingInvoice ? "Update" : "Create"} Invoice
              </Button>
            </div>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );

  return (
    <DashboardLayout title="Documents">
      {/* Mobile-First Header */}
      <div className="mb-4 md:mb-6">
        <div className="flex flex-col space-y-3 md:flex-row md:justify-between md:items-center md:space-y-0">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Documents</h1>
            <p className="text-muted-foreground text-sm md:text-base">
              Manage invoices, receipts, and files
            </p>
          </div>
          {!isMobile && (
            <Button onClick={() => setIsInvoiceDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Create Invoice
            </Button>
          )}
        </div>
      </div>

      {/* Mobile-First Quick Actions */}
      {isMobile && (
        <div className="mb-6 space-y-4">
          {/* Quick Invoice Templates */}
          <div>
            <h3 className="text-sm font-medium text-muted-foreground mb-3">Quick Invoice Templates</h3>
            <div className="grid grid-cols-2 gap-3">
              {quickInvoiceTemplates.map((template) => (
                <Card 
                  key={template.id}
                  className="cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => handleQuickInvoice(template)}
                >
                  <CardContent className="p-3 text-center">
                    <div className="text-2xl mb-1">{template.icon}</div>
                    <p className="text-xs font-medium">{template.name}</p>
                    <p className="text-xs text-muted-foreground">${template.amount}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Mobile Action Buttons */}
          <div className="flex gap-2">
            <Button 
              onClick={() => setIsQuickAddOpen(true)} 
              className="flex-1"
            >
              <PlusCircle className="mr-2 h-4 w-4" />
              Create Invoice
            </Button>
            <Button 
              variant="outline"
              size="icon"
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Document Stats - Mobile Optimized */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-4 md:mb-6">
        <Card className="p-3 md:p-4">
          <div className="flex items-center space-x-2">
            <div className="bg-blue-100 p-2 rounded-full">
              <FileText className="h-3 w-3 md:h-4 md:w-4 text-blue-600" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">Invoices</p>
              <p className="text-sm md:text-base font-semibold">
                {Array.isArray(invoices) ? invoices.length : 0}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-3 md:p-4">
          <div className="flex items-center space-x-2">
            <div className="bg-green-100 p-2 rounded-full">
              <FileCheck className="h-3 w-3 md:h-4 md:w-4 text-green-600" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">Paid</p>
              <p className="text-sm md:text-base font-semibold">
                {Array.isArray(invoices) ? invoices.filter(inv => inv.status === 'paid').length : 0}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-3 md:p-4">
          <div className="flex items-center space-x-2">
            <div className="bg-purple-100 p-2 rounded-full">
              <FileImage className="h-3 w-3 md:h-4 md:w-4 text-purple-600" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">Receipts</p>
              <p className="text-sm md:text-base font-semibold">
                {expensesWithReceipts.length}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-3 md:p-4">
          <div className="flex items-center space-x-2">
            <div className="bg-orange-100 p-2 rounded-full">
              <CalendarDays className="h-3 w-3 md:h-4 md:w-4 text-orange-600" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">Gig Files</p>
              <p className="text-sm md:text-base font-semibold">
                {gigsWithInvoices.length}
              </p>
            </div>
          </div>
        </Card>
      </div>

      <div className="space-y-4">
        <Tabs 
          value={activeTab} 
          onValueChange={setActiveTab}
          defaultValue={tabFromUrl || "created-invoices"} 
          className="w-full"
        >
          <TabsList className={`grid w-full ${isMobile ? 'grid-cols-3' : 'grid-cols-3'}`}>
            <TabsTrigger value="created-invoices" className="flex items-center gap-1 text-xs md:text-sm">
              <FileText className="h-3 w-3 md:h-4 md:w-4" />
              {isMobile ? "Invoices" : "Created Invoices"}
              {Array.isArray(invoices) && invoices.length > 0 && (
                <span className="ml-1 rounded-full bg-primary/20 px-1.5 py-0.5 text-xs text-primary">
                  {invoices.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="gig-invoices" className="flex items-center gap-1 text-xs md:text-sm">
              <FileText className="h-3 w-3 md:h-4 md:w-4" />
              {isMobile ? "Gig Files" : "Gig Files"}
              {gigsWithInvoices.length > 0 && (
                <span className="ml-1 rounded-full bg-primary/20 px-1.5 py-0.5 text-xs text-primary">
                  {gigsWithInvoices.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="receipts" className="flex items-center gap-1 text-xs md:text-sm">
              <FileUp className="h-3 w-3 md:h-4 md:w-4" />
              {isMobile ? "Receipts" : "Receipts"}
              {expensesWithReceipts.length > 0 && (
                <span className="ml-1 rounded-full bg-primary/20 px-1.5 py-0.5 text-xs text-primary">
                  {expensesWithReceipts.length}
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          {/* Created Invoices Tab */}
          <TabsContent value="created-invoices" className="mt-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg md:text-xl">Your Invoices</CardTitle>
                <CardDescription className="text-sm">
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
                    <Button 
                      variant="outline" 
                      className="mt-4"
                      onClick={() => isMobile ? setIsQuickAddOpen(true) : setIsInvoiceDialogOpen(true)}
                    >
                      Create Invoice
                    </Button>
                  </div>
                ) : isMobile ? (
                  /* Mobile: Card Layout */
                  <div className="space-y-4">
                    {invoices.map((invoice) => (
                      <Card key={invoice.id} className="p-4">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <p className="font-medium">#{invoice.invoiceNumber}</p>
                            <p className="text-sm text-muted-foreground">{invoice.clientName}</p>
                          </div>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            invoice.status === 'paid' ? 'bg-green-100 text-green-800' :
                            invoice.status === 'sent' ? 'bg-blue-100 text-blue-800' :
                            invoice.status === 'overdue' ? 'bg-red-100 text-red-800' :
                            invoice.status === 'cancelled' ? 'bg-gray-100 text-gray-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {invoice.status?.charAt(0).toUpperCase() + (invoice.status?.slice(1) || '')}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="text-lg font-semibold">
                              ${Number(invoice.totalAmount || invoice.amount + (invoice.taxAmount || 0)).toFixed(2)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatDate(invoice.issueDate)}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => generatePDF(invoice)}
                              title="Download PDF"
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handleEdit(invoice)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                ) : (
                  /* Desktop: Table Layout */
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
              <CardHeader className="pb-3">
                <CardTitle className="text-lg md:text-xl">Gig Invoice Files</CardTitle>
                <CardDescription className="text-sm">
                  Invoice files uploaded and attached to your gigs
                </CardDescription>
              </CardHeader>
              <CardContent>
                {gigsLoading ? (
                  <div className="py-8 text-center">
                    <div className="animate-spin inline-block w-6 h-6 border-2 border-primary border-t-transparent rounded-full"></div>
                    <p className="mt-2 text-sm text-muted-foreground">Loading files...</p>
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
                ) : isMobile ? (
                  /* Mobile: Card Layout */
                  <div className="space-y-4">
                    {gigsWithInvoices.map((gig) => (
                      <Card key={gig.id} className="p-4">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <p className="font-medium">{gig.title}</p>
                            <p className="text-sm text-muted-foreground">{formatDate(gig.date)}</p>
                          </div>
                          <p className="text-sm font-medium">
                            {gig.amount ? `$${gig.amount}` : '-'}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <a 
                            href={gig.invoice || '#'} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex-1"
                          >
                            <Button variant="outline" size="sm" className="w-full">
                              <Eye className="mr-2 h-4 w-4" />
                              View
                            </Button>
                          </a>
                          <Link href={`/gigs/${gig.id}`} className="flex-1">
                            <Button variant="outline" size="sm" className="w-full">
                              <ExternalLink className="mr-2 h-4 w-4" />
                              Gig
                            </Button>
                          </Link>
                        </div>
                      </Card>
                    ))}
                  </div>
                ) : (
                  /* Desktop: Table Layout */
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
                          <TableCell>{gig.amount ? `£${gig.amount}` : '-'}</TableCell>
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
              <CardHeader className="pb-3">
                <CardTitle className="text-lg md:text-xl">Expense Receipts</CardTitle>
                <CardDescription className="text-sm">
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
                ) : isMobile ? (
                  /* Mobile: Card Layout */
                  <div className="space-y-4">
                    {expensesWithReceipts.map((expense) => {
                      const receipts = typeof expense.receipt === 'string' 
                        ? [expense.receipt] 
                        : Array.isArray(expense.receipt) ? expense.receipt : [];

                      return (
                        <Card key={expense.id} className="p-4">
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <p className="font-medium">{expense.title}</p>
                              <p className="text-sm text-muted-foreground">{formatDate(expense.date)}</p>
                            </div>
                            <p className="text-sm font-medium">
                              {expense.amount ? `$${expense.amount}` : '-'}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            {receipts.length > 0 && (
                              <a 
                                href={receipts[0]} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="flex-1"
                              >
                                <Button variant="outline" size="sm" className="w-full">
                                  <Eye className="mr-2 h-4 w-4" />
                                  View
                                </Button>
                              </a>
                            )}
                            <Link href={`/expenses/${expense.id}`} className="flex-1">
                              <Button variant="outline" size="sm" className="w-full">
                                <ExternalLink className="mr-2 h-4 w-4" />
                                Expense
                              </Button>
                            </Link>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                ) : (
                  /* Desktop: Table Layout */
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
          <AlertDescription className="text-sm">
            All documents are stored securely and are only accessible to you.
          </AlertDescription>
        </Alert>
      </div>

      {/* Mobile Quick Add Sheet */}
      {isMobile && <QuickAddSheet />}

      {/* Desktop Invoice Creation Dialog */}
      {!isMobile && (
        <Dialog open={isInvoiceDialogOpen} onOpenChange={(open) => { 
          setIsInvoiceDialogOpen(open); 
          if (!open) {
            resetForm();
          }
        }}>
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
                          <Input placeholder="Enter client email" type="email" {...field} value={field.value || ""} />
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
                        <Textarea placeholder="Enter client address" {...field} value={field.value || ""} />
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
                        <Input placeholder="Enter client phone" {...field} value={field.value || ""} />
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
                        <Textarea placeholder="Additional notes..." {...field} value={field.value || ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end space-x-2">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => { 
                      setIsInvoiceDialogOpen(false); 
                      resetForm();
                    }}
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
      )}
    </DashboardLayout>
  );
}
