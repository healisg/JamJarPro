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
import { insertInvoiceSchema, type Gig, type User } from "@shared/schema";
import { apiRequest, getQueryFn } from "@/lib/queryClient";
import { FileText, Download, Eye, Edit, Trash, Plus, FileUp, ExternalLink, Info, PlusCircle, Filter, Zap, Receipt, CalendarDays, FileImage, FileCheck } from "lucide-react";
import { format } from "date-fns";
import type { Invoice, PaymentMethod } from "@shared/schema";
import type { z } from "zod";
import jsPDF from "jspdf";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useIsMobile } from "@/hooks/use-mobile";
import { InvoicePreview } from "@/components/invoice-preview";

type InvoiceFormData = z.infer<typeof insertInvoiceSchema>;

export default function DocumentsPage() {
  const isMobile = useIsMobile();
  const [isInvoiceDialogOpen, setIsInvoiceDialogOpen] = useState(false);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [activeTab, setActiveTab] = useState("created-invoices");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const urlParams = new URLSearchParams(window.location.search);
  const gigIdFromUrl = urlParams.get('gig');
  const tabFromUrl = urlParams.get('tab');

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

  useEffect(() => {
    if (gigIdFromUrl && !gigsLoading) {
      refetchGigs();
    }
  }, [gigIdFromUrl, gigsLoading, refetchGigs]);

  const { data: expenses, isLoading: expensesLoading } = useQuery({
    queryKey: ["/api/expenses"],
  });

  const { data: user } = useQuery<User>({
    queryKey: ["/api/user"],
  });

  const { data: paymentMethods } = useQuery<PaymentMethod[]>({
    queryKey: ["/api/payment-methods"],
    queryFn: async () => {
      const res = await fetch("/api/payment-methods", { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const selectedGig = Array.isArray(gigs) ? gigs.find((gig: Gig) => gig.id.toString() === gigIdFromUrl) : undefined;

  const handlePreviewInvoice = (invoice: Invoice) => {
    setPreviewInvoice(invoice);
    setIsPreviewOpen(true);
  };

  const handleClosePreview = () => {
    setIsPreviewOpen(false);
    setPreviewInvoice(null);
  };

  const createMutation = useMutation({
    mutationFn: (data: InvoiceFormData) => {
      console.log("Creating invoice with data:", data);
      return apiRequest("POST", "/api/invoices", data);
    },
    onSuccess: (response) => {
      console.log("Invoice created successfully:", response);

      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.refetchQueries({ queryKey: ["/api/invoices"] });

      resetForm();
      setIsInvoiceDialogOpen(false);
      setIsQuickAddOpen(false);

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

    if (gigIdFromUrl && selectedGig && !gigsLoading && !isInvoiceDialogOpen && !isQuickAddOpen) {
      console.log('Opening invoice dialog for gig:', selectedGig.id);

      if (isMobile) {
        setIsQuickAddOpen(true);
      } else {
        setIsInvoiceDialogOpen(true);
      }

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
      }, 100);
    }
  }, [gigIdFromUrl, selectedGig, gigs, gigsLoading]);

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
      paymentMethodId: invoice.paymentMethodId ?? null,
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
      paymentMethodId: null,
    });
  };

  const generatePDF = (invoice: Invoice) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    const margin = 20;
    const rightMargin = pageWidth - margin;
    const dark: [number, number, number] = [40, 40, 40];
    const mid: [number, number, number] = [110, 110, 110];

    let currentPage = 1;

    const addPageHeader = (isFirst: boolean) => {
      if (!isFirst) {
        doc.addPage();
        currentPage++;
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...dark);
        doc.text(`INVOICE ${invoice.invoiceNumber} (continued)`, margin, 14);
        doc.setTextColor(...mid);
        doc.setFont('helvetica', 'normal');
        doc.text(`Page ${currentPage}`, rightMargin, 14, { align: 'right' });
        doc.setDrawColor(200, 200, 200);
        doc.line(margin, 18, rightMargin, 18);
      }
    };

    const checkOverflow = (yPos: number, needed = 18): number => {
      if (yPos + needed > pageHeight - 35) {
        addPageHeader(false);
        return 28;
      }
      return yPos;
    };

    // ── PAGE 1 HEADER ──────────────────────────────────────────────────
    // Left: INVOICE + number
    doc.setFontSize(26);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...dark);
    doc.text('INVOICE', margin, 22);

    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...mid);
    doc.text(`# ${invoice.invoiceNumber}`, margin, 30);

    // Right: JamJar Pro branding
    doc.setFontSize(17);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...dark);
    doc.text('JamJar Pro', rightMargin, 18, { align: 'right' });

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...mid);
    doc.text('Professional Music Services', rightMargin, 25, { align: 'right' });
    doc.text('www.jamjarpro.com', rightMargin, 31, { align: 'right' });

    // Divider
    doc.setDrawColor(200, 200, 200);
    doc.line(margin, 37, rightMargin, 37);

    // ── CLIENT / INVOICE DETAILS (two columns) ─────────────────────────
    let leftY = 46;
    const rightColX = pageWidth / 2 + 5;

    // Left: Invoice To
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...mid);
    doc.text('Invoice To', margin, leftY);
    leftY += 6;

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...dark);
    doc.text(invoice.clientName, margin, leftY);
    leftY += 6;

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...mid);

    if (invoice.clientPhone) {
      doc.text(`T: ${invoice.clientPhone}`, margin, leftY);
      leftY += 5;
    }
    if (invoice.clientEmail) {
      doc.text(`M: ${invoice.clientEmail}`, margin, leftY);
      leftY += 5;
    }
    if (invoice.clientAddress) {
      const addrLines = doc.splitTextToSize(invoice.clientAddress, rightColX - margin - 10);
      doc.text(addrLines, margin, leftY);
      leftY += addrLines.length * 4 + 2;
    }

    // Right: Invoice details table
    let rightY = 46;
    const addDetailRow = (label: string, value: string) => {
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...mid);
      doc.text(label, rightColX, rightY);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...dark);
      doc.text(value, rightMargin, rightY, { align: 'right' });
      rightY += 8;
    };

    addDetailRow('Invoice Number :', invoice.invoiceNumber);
    addDetailRow('Invoice Date :', format(new Date(invoice.issueDate), 'dd/MMM/yyyy'));
    addDetailRow('Due Date :', format(new Date(invoice.dueDate), 'dd/MMM/yyyy'));

    let yPos = Math.max(leftY, rightY) + 10;

    // ── ITEMS TABLE ────────────────────────────────────────────────────
    const colDesc = margin;
    const colPrice = 120;
    const colQty = 153;
    const colTotal = rightMargin;

    // Table header row
    doc.setFillColor(245, 245, 245);
    doc.rect(margin, yPos - 4, pageWidth - 2 * margin, 11, 'F');
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...mid);
    doc.text('ITEM DESCRIPTION', colDesc + 2, yPos + 3);
    doc.text('PRICE', colPrice, yPos + 3);
    doc.text('QTY', colQty, yPos + 3);
    doc.text('TOTAL', colTotal, yPos + 3, { align: 'right' });
    yPos += 13;

    // Build line items
    type LineItem = { description: string; reference?: string; price: number; qty: number; total: number };
    let lineItems: LineItem[] = [];

    if (invoice.mergedFromInvoiceIds && Array.isArray(invoices)) {
      const mergedIds = invoice.mergedFromInvoiceIds.split(',').map((id: string) => id.trim());
      const subInvoices = (invoices as Invoice[]).filter((inv: Invoice) => mergedIds.includes(String(inv.id)));
      if (subInvoices.length > 0) {
        lineItems = subInvoices.map((sub: Invoice) => ({
          description: sub.notes ? `Invoice for performance: ${sub.notes}` : `Invoice for performance: ${sub.clientName}`,
          reference: sub.invoiceNumber,
          price: Number(sub.amount || 0),
          qty: 1,
          total: Number(sub.totalAmount || sub.amount || 0),
        }));
      }
    }

    if (lineItems.length === 0) {
      lineItems = [{
        description: invoice.notes || 'Professional Music Services',
        price: Number(invoice.amount || 0),
        qty: 1,
        total: Number(invoice.totalAmount || invoice.amount || 0),
      }];
    }

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...dark);

    for (const item of lineItems) {
      yPos = checkOverflow(yPos, 20);

      const maxDescWidth = colPrice - colDesc - 8;
      const descLines = doc.splitTextToSize(item.description, maxDescWidth);

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...dark);
      doc.text(descLines, colDesc + 2, yPos);

      // Price / Qty / Total aligned to first line
      doc.text(`£${item.price.toFixed(2)}`, colPrice, yPos);
      doc.text(String(item.qty), colQty, yPos);
      doc.text(`£${item.total.toFixed(2)}`, colTotal, yPos, { align: 'right' });

      yPos += descLines.length * 5 + 2;

      if (item.reference) {
        doc.setFontSize(8);
        doc.setTextColor(...mid);
        doc.text(`Reference: ${item.reference}`, colDesc + 2, yPos);
        yPos += 5;
      }

      yPos += 5;
    }

    // ── TOTALS ─────────────────────────────────────────────────────────
    yPos = checkOverflow(yPos, 40);

    doc.setDrawColor(210, 210, 210);
    doc.line(margin, yPos, rightMargin, yPos);
    yPos += 9;

    const subtotal = lineItems.reduce((s, i) => s + i.total, 0);
    const taxAmt = Number(invoice.taxAmount || 0);
    const grandTotal = subtotal + taxAmt;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...mid);
    doc.text('Sub Total', pageWidth - 65, yPos);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...dark);
    doc.text(`£${subtotal.toFixed(2)}`, rightMargin, yPos, { align: 'right' });
    yPos += 8;

    if (taxAmt > 0) {
      doc.setTextColor(...mid);
      doc.text('Tax', pageWidth - 65, yPos);
      doc.setTextColor(...dark);
      doc.text(`£${taxAmt.toFixed(2)}`, rightMargin, yPos, { align: 'right' });
      yPos += 8;
    }

    doc.setDrawColor(210, 210, 210);
    doc.line(pageWidth - 80, yPos - 2, rightMargin, yPos - 2);

    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...dark);
    doc.text('GRAND TOTAL', pageWidth - 65, yPos + 6);
    doc.text(`£${grandTotal.toFixed(2)}`, rightMargin, yPos + 6, { align: 'right' });
    yPos += 20;

    // ── PAYMENT METHODS ────────────────────────────────────────────────
    const methods = Array.isArray(paymentMethods) ? paymentMethods : [];
    if (methods.length > 0) {
      yPos = checkOverflow(yPos, 50);

      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...dark);
      doc.text('Payment Methods', margin, yPos);
      yPos += 7;

      const pm = methods.find(m => m.isDefault) || methods[0];

      if (pm.type === 'uk_bank') {
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...dark);
        doc.text('Bank Transfer', margin, yPos);
        yPos += 5;
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...mid);
        if (pm.accountName) { doc.text(`Account Name: ${pm.accountName}`, margin, yPos); yPos += 5; }
        if (pm.sortCode) { doc.text(`Sort Code: ${pm.sortCode}`, margin, yPos); yPos += 5; }
        if (pm.accountNumber) { doc.text(`Account Number: ${pm.accountNumber}`, margin, yPos); yPos += 5; }
      } else if (pm.type === 'iban') {
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...dark);
        doc.text('Bank Transfer (IBAN)', margin, yPos);
        yPos += 5;
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...mid);
        if (pm.iban) { doc.text(`IBAN: ${pm.iban}`, margin, yPos); yPos += 5; }
        if (pm.bic) { doc.text(`BIC: ${pm.bic}`, margin, yPos); yPos += 5; }
      } else if (pm.type === 'paypal') {
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...dark);
        doc.text('PayPal', margin, yPos);
        yPos += 5;
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...mid);
        if (pm.paypalEmail) { doc.text(`Pay via PayPal to ${pm.paypalEmail}`, margin, yPos); yPos += 5; }
      }
      yPos += 8;
    }

    // ── THANK YOU ──────────────────────────────────────────────────────
    yPos = checkOverflow(yPos, 20);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...dark);
    doc.text('Thank you for your business!', margin, yPos);

    // ── FOOTER (all pages) ─────────────────────────────────────────────
    const totalPages = doc.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      const fy = pageHeight - 18;
      doc.setDrawColor(210, 210, 210);
      doc.line(margin, fy - 5, rightMargin, fy - 5);

      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...dark);
      doc.text('Terms & Condition:', margin, fy);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...mid);
      doc.text(invoice.paymentTerms || 'Net 30', margin, fy + 5);

      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...dark);
      doc.text('JamJar Pro', rightMargin, fy, { align: 'right' });
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...mid);
      doc.text('Professional Music Services', rightMargin, fy + 5, { align: 'right' });
    }

    doc.save(`invoice-${invoice.invoiceNumber}.pdf`);
  };

  const gigsWithInvoices = Array.isArray(gigs) ? gigs.filter((gig: any) => gig.invoice) : [];
  const expensesWithReceipts = Array.isArray(expenses) ? expenses.filter((expense: any) => expense.receipt) : [];

  const formatDate = (dateString: string | Date) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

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
                name="paymentMethodId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Method</FormLabel>
                    {!paymentMethods || paymentMethods.length === 0 ? (
                      <div className="text-sm text-muted-foreground border rounded-md px-3 py-2 bg-muted/30">
                        No payment methods saved.{" "}
                        <a href="/profile?tab=payments" className="underline text-primary">
                          Add one in Settings
                        </a>
                        .
                      </div>
                    ) : (
                      <Select
                        onValueChange={(value) => field.onChange(value === "none" ? null : Number(value))}
                        value={field.value?.toString() || "none"}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select payment method" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="none">No payment method</SelectItem>
                          {paymentMethods.map((pm) => (
                            <SelectItem key={pm.id} value={pm.id.toString()}>
                              {pm.label}
                              {pm.isDefault ? " (Default)" : ""}
                              {" — "}
                              {pm.type === "uk_bank" ? "UK Bank" : pm.type === "iban" ? "IBAN" : "PayPal"}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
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
                      <Textarea placeholder="Add notes" {...field} value={field.value || ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button 
                type="submit" 
                className="w-full bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white"
                disabled={createMutation.isPending || updateMutation.isPending}
                data-testid="button-submit-invoice"
              >
                {editingInvoice ? "Update Invoice" : "Create Invoice"}
              </Button>
            </div>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );

  return (
    <DashboardLayout title="Documents & Invoices">
      <div className="min-h-screen bg-gray-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Page Header */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-[28px] font-semibold text-gray-900 tracking-tight">Documents</h1>
              <p className="text-sm text-gray-600">
                Manage invoices, receipts, and files
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button 
                onClick={() => {
                  resetForm();
                  if (isMobile) {
                    setIsQuickAddOpen(true);
                  } else {
                    setIsInvoiceDialogOpen(true);
                  }
                }}
                className="flex items-center gap-2 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white shadow-lg"
                data-testid="button-create-invoice"
              >
                <Plus className="h-4 w-4" />
                Create Invoice
              </Button>
            </div>
          </div>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="bg-white border border-gray-200 p-1 rounded-lg">
              <TabsTrigger value="created-invoices" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-fuchsia-600 data-[state=active]:text-white">
                <FileCheck className="h-4 w-4 mr-2" />
                My Invoices
              </TabsTrigger>
              <TabsTrigger value="gig-invoices" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-fuchsia-600 data-[state=active]:text-white">
                <CalendarDays className="h-4 w-4 mr-2" />
                Gig Files
              </TabsTrigger>
              <TabsTrigger value="receipts" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-fuchsia-600 data-[state=active]:text-white">
                <Receipt className="h-4 w-4 mr-2" />
                Receipts
              </TabsTrigger>
            </TabsList>

            {/* Created Invoices Tab */}
            <TabsContent value="created-invoices" className="mt-6">
              <Card className="bg-white border border-gray-100 rounded-2xl shadow-lg shadow-gray-200/50">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-[18px] tracking-tight font-semibold text-gray-900">
                        Created Invoices
                      </CardTitle>
                      <CardDescription className="text-xs text-gray-500 mt-1">
                        Invoices you've created in JamJar Pro
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-4">
                  {invoicesLoading ? (
                    <div className="py-8 text-center">
                      <div className="animate-spin inline-block w-6 h-6 border-2 border-violet-600 border-t-transparent rounded-full"></div>
                      <p className="mt-2 text-sm text-gray-600">Loading invoices...</p>
                    </div>
                  ) : !invoices || invoices.length === 0 ? (
                    <div className="py-8 text-center">
                      <FileText className="mx-auto h-12 w-12 text-gray-300" />
                      <h3 className="mt-4 text-lg font-medium text-gray-900">No invoices yet</h3>
                      <p className="mt-2 text-sm text-gray-600">
                        Create your first invoice to get started
                      </p>
                      <Button 
                        onClick={() => {
                          resetForm();
                          if (isMobile) {
                            setIsQuickAddOpen(true);
                          } else {
                            setIsInvoiceDialogOpen(true);
                          }
                        }}
                        className="mt-4 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white"
                        data-testid="button-create-first-invoice"
                      >
                        <Plus className="mr-2 h-4 w-4" />
                        Create Invoice
                      </Button>
                    </div>
                  ) : isMobile ? (
                    <div className="space-y-4">
                      {invoices.map((invoice: Invoice) => (
                        <Card key={invoice.id} className="p-4 border-gray-200">
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <p className="font-medium text-gray-900">#{invoice.invoiceNumber}</p>
                              <p
                                className="text-sm text-teal-600 hover:text-teal-800 hover:underline cursor-pointer"
                                onClick={() => handlePreviewInvoice(invoice)}
                              >
                                {invoice.clientName}
                              </p>
                              <p className="text-xs text-gray-500 mt-1">{formatDate(invoice.issueDate)}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-semibold text-gray-900">
                                ${Number(invoice.totalAmount || invoice.amount + (invoice.taxAmount || 0)).toFixed(2)}
                              </p>
                              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium mt-1 ${
                                invoice.status === 'paid' ? 'bg-emerald-100 text-emerald-800' :
                                invoice.status === 'sent' ? 'bg-blue-100 text-blue-800' :
                                invoice.status === 'overdue' ? 'bg-red-100 text-red-800' :
                                invoice.status === 'cancelled' ? 'bg-gray-100 text-gray-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {invoice.status?.charAt(0).toUpperCase() + (invoice.status?.slice(1) || '')}
                              </span>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => handlePreviewInvoice(invoice)}
                              className="flex-1"
                              data-testid={`button-preview-${invoice.id}`}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => generatePDF(invoice)}
                              className="flex-1"
                              data-testid={`button-download-${invoice.id}`}
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => handleEdit(invoice)}
                              className="flex-1"
                              data-testid={`button-edit-${invoice.id}`}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        </Card>
                      ))}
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
                        {invoices.map((invoice: Invoice) => (
                          <TableRow key={invoice.id}>
                            <TableCell className="font-medium">{invoice.invoiceNumber}</TableCell>
                            <TableCell>
                              <span
                                className="text-teal-600 hover:text-teal-800 hover:underline cursor-pointer"
                                onClick={() => handlePreviewInvoice(invoice)}
                              >
                                {invoice.clientName}
                              </span>
                            </TableCell>
                            <TableCell>${Number(invoice.totalAmount || invoice.amount + (invoice.taxAmount || 0)).toFixed(2)}</TableCell>
                            <TableCell>
                              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                invoice.status === 'paid' ? 'bg-emerald-100 text-emerald-800' :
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
                                  onClick={() => handlePreviewInvoice(invoice)}
                                  title="Preview Invoice"
                                  data-testid={`button-preview-${invoice.id}`}
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  onClick={() => generatePDF(invoice)}
                                  title="Download PDF"
                                  data-testid={`button-download-${invoice.id}`}
                                >
                                  <Download className="h-4 w-4" />
                                </Button>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  onClick={() => handleEdit(invoice)}
                                  data-testid={`button-edit-${invoice.id}`}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  onClick={() => handleDelete(invoice.id)}
                                  className="text-red-600 hover:text-red-800"
                                  data-testid={`button-delete-${invoice.id}`}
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
              <Card className="bg-white border border-gray-100 rounded-2xl shadow-lg shadow-gray-200/50">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-[18px] tracking-tight font-semibold text-gray-900">
                        Gig Invoice Files
                      </CardTitle>
                      <CardDescription className="text-xs text-gray-500 mt-1">
                        Invoice files uploaded and attached to your gigs
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-4">
                  {gigsLoading ? (
                    <div className="py-8 text-center">
                      <div className="animate-spin inline-block w-6 h-6 border-2 border-violet-600 border-t-transparent rounded-full"></div>
                      <p className="mt-2 text-sm text-gray-600">Loading files...</p>
                    </div>
                  ) : gigsWithInvoices.length === 0 ? (
                    <div className="py-8 text-center">
                      <FileText className="mx-auto h-12 w-12 text-gray-300" />
                      <h3 className="mt-4 text-lg font-medium text-gray-900">No invoice files found</h3>
                      <p className="mt-2 text-sm text-gray-600">
                        You haven't uploaded any invoice files to your gigs yet.
                      </p>
                      <Link href="/gigs">
                        <Button variant="outline" className="mt-4" data-testid="button-go-to-gigs">
                          Go to Gigs
                        </Button>
                      </Link>
                    </div>
                  ) : isMobile ? (
                    <div className="space-y-4">
                      {gigsWithInvoices.map((gig) => (
                        <Card key={gig.id} className="p-4 border-gray-200">
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <p className="font-medium text-gray-900">{gig.title}</p>
                              <p className="text-sm text-gray-600">{formatDate(gig.date)}</p>
                            </div>
                            <p className="text-sm font-medium text-gray-900">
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
                              <Button variant="outline" size="sm" className="w-full" data-testid={`button-view-gig-${gig.id}`}>
                                <Eye className="mr-2 h-4 w-4" />
                                View
                              </Button>
                            </a>
                            <Link href={`/gigs/${gig.id}`} className="flex-1">
                              <Button variant="outline" size="sm" className="w-full" data-testid={`button-goto-gig-${gig.id}`}>
                                <ExternalLink className="mr-2 h-4 w-4" />
                                Gig
                              </Button>
                            </Link>
                          </div>
                        </Card>
                      ))}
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
                            <TableCell>{gig.amount ? `£${gig.amount}` : '-'}</TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-2">
                                <a 
                                  href={gig.invoice || '#'} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center justify-center h-8 w-8 rounded-md border border-input bg-background text-sm font-medium shadow-sm hover:bg-accent hover:text-accent-foreground"
                                  data-testid={`button-view-gig-${gig.id}`}
                                >
                                  <Eye className="h-4 w-4" />
                                  <span className="sr-only">View</span>
                                </a>
                                <a 
                                  href={gig.invoice || '#'} 
                                  download
                                  className="inline-flex items-center justify-center h-8 w-8 rounded-md border border-input bg-background text-sm font-medium shadow-sm hover:bg-accent hover:text-accent-foreground"
                                  data-testid={`button-download-gig-${gig.id}`}
                                >
                                  <Download className="h-4 w-4" />
                                  <span className="sr-only">Download</span>
                                </a>
                                <Link href={`/gigs/${gig.id}`}>
                                  <Button variant="ghost" size="icon" className="h-8 w-8" data-testid={`button-goto-gig-${gig.id}`}>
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
              <Card className="bg-white border border-gray-100 rounded-2xl shadow-lg shadow-gray-200/50">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-[18px] tracking-tight font-semibold text-gray-900">
                        Expense Receipts
                      </CardTitle>
                      <CardDescription className="text-xs text-gray-500 mt-1">
                        All receipts attached to your expenses
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-4">
                  {expensesLoading ? (
                    <div className="py-8 text-center">
                      <div className="animate-spin inline-block w-6 h-6 border-2 border-violet-600 border-t-transparent rounded-full"></div>
                      <p className="mt-2 text-sm text-gray-600">Loading receipts...</p>
                    </div>
                  ) : expensesWithReceipts.length === 0 ? (
                    <div className="py-8 text-center">
                      <FileUp className="mx-auto h-12 w-12 text-gray-300" />
                      <h3 className="mt-4 text-lg font-medium text-gray-900">No receipts found</h3>
                      <p className="mt-2 text-sm text-gray-600">
                        You haven't attached any receipts to your expenses yet.
                      </p>
                      <Link href="/expenses">
                        <Button variant="outline" className="mt-4" data-testid="button-go-to-expenses">
                          Go to Expenses
                        </Button>
                      </Link>
                    </div>
                  ) : isMobile ? (
                    <div className="space-y-4">
                      {expensesWithReceipts.map((expense) => {
                        const receipts = typeof expense.receipt === 'string' 
                          ? [expense.receipt] 
                          : Array.isArray(expense.receipt) ? expense.receipt : [];

                        return (
                          <Card key={expense.id} className="p-4 border-gray-200">
                            <div className="flex justify-between items-start mb-3">
                              <div>
                                <p className="font-medium text-gray-900">{expense.title}</p>
                                <p className="text-sm text-gray-600">{formatDate(expense.date)}</p>
                              </div>
                              <p className="text-sm font-medium text-gray-900">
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
                                  <Button variant="outline" size="sm" className="w-full" data-testid={`button-view-expense-${expense.id}`}>
                                    <Eye className="mr-2 h-4 w-4" />
                                    View
                                  </Button>
                                </a>
                              )}
                              <Link href={`/expenses/${expense.id}`} className="flex-1">
                                <Button variant="outline" size="sm" className="w-full" data-testid={`button-goto-expense-${expense.id}`}>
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
                                        data-testid={`button-view-expense-${expense.id}`}
                                      >
                                        <Eye className="h-4 w-4" />
                                        <span className="sr-only">View</span>
                                      </a>
                                      <a 
                                        href={receipts[0]} 
                                        download
                                        className="inline-flex items-center justify-center h-8 w-8 rounded-md border border-input bg-background text-sm font-medium shadow-sm hover:bg-accent hover:text-accent-foreground"
                                        data-testid={`button-download-expense-${expense.id}`}
                                      >
                                        <Download className="h-4 w-4" />
                                        <span className="sr-only">Download</span>
                                      </a>
                                    </>
                                  ) : null}

                                  <Link href={`/expenses/${expense.id}`}>
                                    <Button variant="ghost" size="icon" className="h-8 w-8" data-testid={`button-goto-expense-${expense.id}`}>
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

          <Alert className="bg-blue-50 border-blue-200">
            <Info className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-sm text-blue-700">
              All documents are stored securely and are only accessible to you.
            </AlertDescription>
          </Alert>
        </div>
      </div>

      {isMobile && <QuickAddSheet />}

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

                <FormField
                  control={form.control}
                  name="paymentMethodId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Payment Method</FormLabel>
                      {!paymentMethods || paymentMethods.length === 0 ? (
                        <div className="text-sm text-muted-foreground border rounded-md px-3 py-2 bg-muted/30">
                          No payment methods saved.{" "}
                          <a href="/profile?tab=payments" className="underline text-primary">
                            Add one in Settings
                          </a>
                          .
                        </div>
                      ) : (
                        <Select
                          onValueChange={(value) => field.onChange(value === "none" ? null : Number(value))}
                          value={field.value?.toString() || "none"}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select payment method" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="none">No payment method</SelectItem>
                            {paymentMethods.map((pm) => (
                              <SelectItem key={pm.id} value={pm.id.toString()}>
                                {pm.label}
                                {pm.isDefault ? " (Default)" : ""}
                                {" — "}
                                {pm.type === "uk_bank" ? "UK Bank" : pm.type === "iban" ? "IBAN" : "PayPal"}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />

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
                      <FormControl>
                        <Textarea placeholder="e.g., Net 30" {...field} value={field.value || ""} />
                      </FormControl>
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
                        <Textarea placeholder="Add notes or description" {...field} value={field.value || ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button 
                  type="submit" 
                  className="w-full bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-submit-invoice-desktop"
                >
                  {editingInvoice ? "Update Invoice" : "Create Invoice"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      )}

      <InvoicePreview 
        invoice={previewInvoice}
        isOpen={isPreviewOpen}
        onClose={handleClosePreview}
        onDownload={generatePDF}
        userInfo={user}
        paymentMethods={paymentMethods}
        allInvoices={Array.isArray(invoices) ? (invoices as Invoice[]) : []}
      />
    </DashboardLayout>
  );
}
