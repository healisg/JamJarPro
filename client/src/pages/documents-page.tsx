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
import { insertInvoiceSchema, type Gig, type User, type PaymentMethod } from "@shared/schema";
import { apiRequest, getQueryFn } from "@/lib/queryClient";
import { FileText, Download, Eye, Edit, Trash, Plus, FileUp, ExternalLink, Info, PlusCircle, Filter, Zap, Receipt, CalendarDays, FileImage, FileCheck, Link as LinkIcon, Copy, CreditCard, Loader2, Merge, CheckSquare, Square, Share2, Mail } from "lucide-react";
import { format } from "date-fns";
import type { Invoice } from "@shared/schema";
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
  const [selectedInvoiceIds, setSelectedInvoiceIds] = useState<number[]>([]);
  const [isMergeDialogOpen, setIsMergeDialogOpen] = useState(false);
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

  useEffect(() => {
    queryClient.invalidateQueries({ queryKey: ["/api/payment-methods"] });
  }, [queryClient]);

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

  const { data: paymentMethods = [], refetch: refetchPaymentMethods, isLoading: pmLoading, error: pmError, isSuccess: pmSuccess } = useQuery<PaymentMethod[]>({
    queryKey: ["/api/payment-methods"],
    queryFn: async () => {
      console.log('[Payment Methods Query] Fetching payment methods...');
      const response = await fetch("/api/payment-methods", { credentials: "include" });
      console.log('[Payment Methods Query] Response status:', response.status);
      if (!response.ok) {
        const errorText = await response.text();
        console.error('[Payment Methods Query] Error:', response.status, errorText);
        throw new Error(`Failed to fetch payment methods: ${response.status}`);
      }
      const data = await response.json();
      console.log('[Payment Methods Query] Success, got', data.length, 'methods:', data);
      return data;
    },
    staleTime: 0,
    refetchOnMount: "always",
    gcTime: 0,
    enabled: !!user,
    retry: false,
  });

  useEffect(() => {
    console.log('[Payment Methods Debug]', { 
      user: !!user, 
      paymentMethods, 
      pmLoading, 
      pmError, 
      pmSuccess,
      count: paymentMethods.length 
    });
  }, [user, paymentMethods, pmLoading, pmError, pmSuccess]);

  useEffect(() => {
    if (user && refetchPaymentMethods) {
      console.log('[Payment Methods] User loaded, triggering refetch...');
      refetchPaymentMethods();
    }
  }, [user, refetchPaymentMethods]);

  const defaultPaymentMethod = paymentMethods.find(pm => pm.isDefault);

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

  const [generatingPaymentLink, setGeneratingPaymentLink] = useState<number | null>(null);
  
  const generatePaymentLink = async (invoiceId: number) => {
    setGeneratingPaymentLink(invoiceId);
    try {
      const response = await apiRequest("POST", `/api/invoices/${invoiceId}/generate-payment-link`);
      const data = await response.json();
      
      await navigator.clipboard.writeText(data.paymentLink);
      
      toast({
        title: "Payment link copied!",
        description: "The payment link has been copied to your clipboard. Share it with your client.",
      });
      
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to generate payment link",
      });
    } finally {
      setGeneratingPaymentLink(null);
    }
  };

  const shareInvoiceViaEmail = async (invoice: Invoice) => {
    const totalAmount = Number(invoice.totalAmount || invoice.amount || 0);
    const paymentToken = invoice.paymentToken;
    
    let paymentLink = '';
    if (paymentToken) {
      paymentLink = `${window.location.origin}/pay/${paymentToken}`;
    } else {
      try {
        const response = await apiRequest("POST", `/api/invoices/${invoice.id}/generate-payment-link`);
        const data = await response.json();
        paymentLink = data.paymentLink;
        queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      } catch (error) {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to generate payment link. Please try again.",
        });
        return;
      }
    }

    const subject = encodeURIComponent(`Invoice ${invoice.invoiceNumber} from ${user?.fullName || user?.username || 'JamJar Pro'}`);
    
    const body = encodeURIComponent(
`Hi ${invoice.clientName},

Please find attached your invoice for services rendered.

Invoice Details:
- Invoice Number: ${invoice.invoiceNumber}
- Amount Due: £${totalAmount.toFixed(2)}
- Due Date: ${invoice.dueDate ? format(new Date(invoice.dueDate), 'dd MMMM yyyy') : 'Upon receipt'}

You can view and pay this invoice securely online using the link below:
${paymentLink}

If you have any questions about this invoice, please don't hesitate to get in touch.

Thank you for your business!

Best regards,
${user?.fullName || user?.username || ''}
`
    );

    const clientEmail = invoice.clientEmail || '';
    const mailtoLink = `mailto:${clientEmail}?subject=${subject}&body=${body}`;
    
    window.location.href = mailtoLink;
    
    toast({
      title: "Opening email client",
      description: "Your email app should open with the invoice details pre-filled.",
    });
  };

  const mergeMutation = useMutation({
    mutationFn: (invoiceIds: number[]) => apiRequest("POST", "/api/invoices/merge", { invoiceIds }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.refetchQueries({ queryKey: ["/api/invoices"] });
      setSelectedInvoiceIds([]);
      setIsMergeDialogOpen(false);
      toast({
        title: "Success",
        description: "Invoices combined successfully",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to combine invoices",
      });
    },
  });

  const handleToggleSelectInvoice = (invoiceId: number) => {
    setSelectedInvoiceIds(prev => 
      prev.includes(invoiceId) 
        ? prev.filter(id => id !== invoiceId)
        : [...prev, invoiceId]
    );
  };

  const handleSelectAllInvoices = (invoiceList: Invoice[]) => {
    const selectableInvoices = invoiceList.filter(inv => inv.status !== 'merged' && inv.status !== 'paid');
    if (selectedInvoiceIds.length === selectableInvoices.length) {
      setSelectedInvoiceIds([]);
    } else {
      setSelectedInvoiceIds(selectableInvoices.map(inv => inv.id));
    }
  };

  const selectedInvoices = Array.isArray(invoices) 
    ? invoices.filter((inv: Invoice) => selectedInvoiceIds.includes(inv.id))
    : [];

  const canMergeInvoices = selectedInvoices.length >= 2 && 
    new Set(selectedInvoices.map((inv: Invoice) => inv.clientName)).size === 1;

  const selectedClientName = selectedInvoices.length > 0 ? selectedInvoices[0].clientName : '';
  const selectedTotalAmount = selectedInvoices.reduce((sum: number, inv: Invoice) => sum + Number(inv.totalAmount || inv.amount), 0);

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
      paymentMethodId: defaultPaymentMethod?.id || null,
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
        const defaultPm = paymentMethods.find(pm => pm.isDefault);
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
          paymentMethodId: defaultPm?.id || null,
        };

        console.log('Pre-filling invoice form with gig data:', formData);
        form.reset(formData);
      }, 100);
    }
  }, [gigIdFromUrl, selectedGig, gigs, gigsLoading, paymentMethods]);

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
    refetchPaymentMethods();
    const defaultPm = paymentMethods.find(pm => pm.isDefault);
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
      paymentMethodId: defaultPm?.id || null,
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
    refetchPaymentMethods();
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
      paymentMethodId: invoice.paymentMethodId || null,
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
    const defaultPm = paymentMethods.find(pm => pm.isDefault);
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
      paymentMethodId: defaultPm?.id || null,
    });
  };

  const generatePDF = (invoice: Invoice) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    const margin = 20;

    const darkColor = { r: 40, g: 40, b: 40 };
    const grayColor = { r: 100, g: 100, b: 100 };
    const lightGray = { r: 245, g: 245, b: 245 };

    // Gradient-like header background (light gray to white)
    doc.setFillColor(240, 240, 242);
    doc.rect(0, 0, pageWidth, 55, 'F');

    // "INVOICE" with letter spacing
    doc.setFontSize(28);
    doc.setTextColor(darkColor.r, darkColor.g, darkColor.b);
    doc.setFont('helvetica', 'bold');
    const invoiceText = 'I N V O I C E';
    doc.text(invoiceText, margin, 25);

    // Invoice number with line
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(grayColor.r, grayColor.g, grayColor.b);
    doc.text(`# ${invoice.invoiceNumber}`, margin, 35);
    doc.setDrawColor(grayColor.r, grayColor.g, grayColor.b);
    doc.line(margin + 35, 33, margin + 80, 33);

    // JamJar Pro branding on the right
    doc.setFontSize(18);
    doc.setTextColor(darkColor.r, darkColor.g, darkColor.b);
    doc.setFont('helvetica', 'bold');
    doc.text('JamJar Pro', pageWidth - margin, 22, { align: 'right' });
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(grayColor.r, grayColor.g, grayColor.b);
    doc.text('Professional Music Services', pageWidth - margin, 30, { align: 'right' });
    doc.text('www.jamjarpro.com', pageWidth - margin, 36, { align: 'right' });

    // PAID badge if applicable
    if (invoice.status === 'paid') {
      doc.setFillColor(34, 197, 94);
      doc.roundedRect(pageWidth - margin - 30, 42, 30, 10, 2, 2, 'F');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.text('PAID', pageWidth - margin - 15, 48.5, { align: 'center' });
    }

    // Invoice To section (left)
    let yPos = 70;
    doc.setFontSize(9);
    doc.setTextColor(grayColor.r, grayColor.g, grayColor.b);
    doc.setFont('helvetica', 'normal');
    doc.text('Invoice To', margin, yPos);

    yPos += 6;
    doc.setFontSize(14);
    doc.setTextColor(darkColor.r, darkColor.g, darkColor.b);
    doc.setFont('helvetica', 'bold');
    doc.text(invoice.clientName, margin, yPos);

    yPos += 6;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(grayColor.r, grayColor.g, grayColor.b);

    if (invoice.clientAddress) {
      const addressLines = invoice.clientAddress.split('\n');
      addressLines.forEach(line => {
        if (line.trim()) {
          doc.text(line.trim(), margin, yPos);
          yPos += 5;
        }
      });
    }
    if (invoice.clientPhone) {
      doc.text(`P: ${invoice.clientPhone}`, margin, yPos);
      yPos += 5;
    }
    if (invoice.clientEmail) {
      doc.text(`M: ${invoice.clientEmail}`, margin, yPos);
      yPos += 5;
    }

    // Invoice details on right
    let rightY = 70;
    const labelX = pageWidth - 85;
    const valueX = pageWidth - margin;

    doc.setFontSize(10);
    doc.setTextColor(darkColor.r, darkColor.g, darkColor.b);
    doc.setFont('helvetica', 'bold');
    doc.text('Invoice Number :', labelX, rightY);
    doc.setFont('helvetica', 'normal');
    doc.text(invoice.invoiceNumber, valueX, rightY, { align: 'right' });

    rightY += 8;
    doc.setFont('helvetica', 'bold');
    doc.text('Invoice Date :', labelX, rightY);
    doc.setFont('helvetica', 'normal');
    doc.text(format(new Date(invoice.issueDate), 'dd/MMM/yyyy'), valueX, rightY, { align: 'right' });

    rightY += 8;
    doc.setFont('helvetica', 'bold');
    doc.text('Due Date :', labelX, rightY);
    doc.setFont('helvetica', 'normal');
    doc.text(format(new Date(invoice.dueDate), 'dd/MMM/yyyy'), valueX, rightY, { align: 'right' });

    // Table header
    yPos = Math.max(yPos, rightY) + 20;
    const tableTop = yPos;
    const colDesc = margin;
    const colPrice = pageWidth - 100;
    const colQty = pageWidth - 60;
    const colTotal = pageWidth - margin;

    // Header row
    doc.setFillColor(lightGray.r, lightGray.g, lightGray.b);
    doc.rect(margin, yPos - 5, pageWidth - (margin * 2), 12, 'F');

    doc.setFontSize(9);
    doc.setTextColor(darkColor.r, darkColor.g, darkColor.b);
    doc.setFont('helvetica', 'bold');
    doc.text('ITEM DESCRIPTION', colDesc + 5, yPos + 3);
    doc.text('PRICE', colPrice, yPos + 3, { align: 'right' });
    doc.text('QTY', colQty, yPos + 3, { align: 'right' });
    doc.text('TOTAL', colTotal, yPos + 3, { align: 'right' });

    yPos += 15;

    // Parse invoice items from notes
    const serviceAmount = Number(invoice.totalAmount || invoice.amount || 0);
    const taxAmount = Number(invoice.taxAmount || 0);
    const subtotal = serviceAmount - taxAmount;

    interface InvoiceItem {
      title: string;
      description: string;
      price: number;
      qty: number;
      total: number;
    }

    const items: InvoiceItem[] = [];

    if (invoice.notes) {
      if (invoice.notes.includes('Combined invoice')) {
        // Parse combined invoice items
        const lines = invoice.notes.split('\n');
        lines.forEach(line => {
          const match = line.match(/^(INV-[\d-]+): £([\d.]+) - (.+)$/);
          if (match) {
            items.push({
              title: match[3].split('\n')[0],
              description: `Reference: ${match[1]}`,
              price: parseFloat(match[2]),
              qty: 1,
              total: parseFloat(match[2])
            });
          }
        });
      } else if (invoice.notes.includes('Service breakdown:')) {
        // Parse service breakdown
        const breakdownMatch = invoice.notes.match(/Service breakdown:\n([\s\S]*?)$/);
        if (breakdownMatch) {
          const services = breakdownMatch[1].split('\n').filter(s => s.trim());
          services.forEach(service => {
            const serviceMatch = service.match(/^(.+): £([\d.]+)$/);
            if (serviceMatch) {
              items.push({
                title: serviceMatch[1],
                description: 'Professional music service',
                price: parseFloat(serviceMatch[2]),
                qty: 1,
                total: parseFloat(serviceMatch[2])
              });
            }
          });
        }
      }
    }

    // If no items parsed, create a single line item
    if (items.length === 0) {
      let title = 'Professional Music Services';
      let desc = invoice.paymentTerms || '';
      
      if (invoice.notes && invoice.notes.startsWith('Invoice for')) {
        title = invoice.notes.split('\n')[0].replace('Invoice for ', '').replace('performance: ', '');
      }
      
      items.push({
        title: title,
        description: desc,
        price: serviceAmount,
        qty: 1,
        total: serviceAmount
      });
    }

    // Helper function to wrap text into multiple lines that fit within max width
    const wrapText = (text: string, maxWidth: number): string[] => {
      const words = text.split(' ');
      const lines: string[] = [];
      let currentLine = '';
      
      words.forEach(word => {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        if (doc.getTextWidth(testLine) > maxWidth && currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      });
      if (currentLine) lines.push(currentLine);
      return lines;
    };

    // Calculate max width for description column (leave gap before PRICE)
    const descMaxWidth = colPrice - colDesc - 30;

    // Draw items with alternating backgrounds
    items.forEach((item, index) => {
      // Wrap the title text
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      const titleLines = wrapText(item.title, descMaxWidth);
      
      // Wrap the description text
      doc.setFontSize(7);
      doc.setFont('helvetica', 'italic');
      const descLines = wrapText(item.description, descMaxWidth);
      
      // Calculate row height based on content
      const lineHeight = 4;
      const titleHeight = titleLines.length * lineHeight;
      const descHeight = descLines.length * (lineHeight - 0.5);
      const rowHeight = Math.max(18, titleHeight + descHeight + 8);

      // Alternating row background
      if (index % 2 === 1) {
        doc.setFillColor(250, 250, 250);
        doc.rect(margin, yPos - 5, pageWidth - (margin * 2), rowHeight, 'F');
      }

      // Item title (bold) - wrapped
      doc.setFontSize(9);
      doc.setTextColor(darkColor.r, darkColor.g, darkColor.b);
      doc.setFont('helvetica', 'bold');
      let titleY = yPos;
      titleLines.forEach((line) => {
        doc.text(line, colDesc + 5, titleY);
        titleY += lineHeight;
      });

      // Item description (italic, smaller) - wrapped
      doc.setFontSize(7);
      doc.setFont('helvetica', 'italic');
      doc.setTextColor(grayColor.r, grayColor.g, grayColor.b);
      let descY = titleY + 1;
      descLines.forEach((line) => {
        doc.text(line, colDesc + 5, descY);
        descY += lineHeight - 0.5;
      });

      // Values - positioned at the vertical center of the row
      const valuesY = yPos + (rowHeight / 2) - 5;
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(darkColor.r, darkColor.g, darkColor.b);
      doc.text(`£${item.price.toFixed(2)}`, colPrice, valuesY, { align: 'right' });
      doc.text(item.qty.toString(), colQty, valuesY, { align: 'right' });
      doc.text(`£${item.total.toFixed(2)}`, colTotal, valuesY, { align: 'right' });

      yPos += rowHeight;
    });

    // Totals section (right aligned)
    yPos += 10;
    const totalsLabelX = pageWidth - 80;
    const totalsValueX = pageWidth - margin;

    doc.setFontSize(10);
    doc.setTextColor(grayColor.r, grayColor.g, grayColor.b);
    doc.setFont('helvetica', 'normal');
    doc.text('Sub Total', totalsLabelX, yPos);
    doc.setTextColor(darkColor.r, darkColor.g, darkColor.b);
    doc.text(`£${subtotal.toFixed(2)}`, totalsValueX, yPos, { align: 'right' });

    if (taxAmount > 0) {
      yPos += 8;
      doc.setTextColor(grayColor.r, grayColor.g, grayColor.b);
      doc.text('Tax', totalsLabelX, yPos);
      doc.setTextColor(darkColor.r, darkColor.g, darkColor.b);
      doc.text(`£${taxAmount.toFixed(2)}`, totalsValueX, yPos, { align: 'right' });
    }

    // Grand Total banner (black background)
    yPos += 12;
    doc.setFillColor(darkColor.r, darkColor.g, darkColor.b);
    doc.rect(totalsLabelX - 15, yPos - 6, pageWidth - totalsLabelX + 15 - margin + 5, 14, 'F');

    doc.setFontSize(11);
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.text('GRAND TOTAL', totalsLabelX - 5, yPos + 3);
    doc.text(`£${serviceAmount.toFixed(2)}`, totalsValueX, yPos + 3, { align: 'right' });

    // Payment Methods section (left side)
    yPos += 25;
    const linkedPaymentMethod = paymentMethods.find(pm => pm.id === invoice.paymentMethodId);

    doc.setFontSize(12);
    doc.setTextColor(darkColor.r, darkColor.g, darkColor.b);
    doc.setFont('helvetica', 'bold');
    doc.text('Payment Methods', margin, yPos);

    yPos += 8;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(grayColor.r, grayColor.g, grayColor.b);

    if (linkedPaymentMethod) {
      if (linkedPaymentMethod.type === 'uk_bank') {
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(darkColor.r, darkColor.g, darkColor.b);
        doc.text('Bank Transfer', margin, yPos);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(grayColor.r, grayColor.g, grayColor.b);
        yPos += 5;
        doc.text(`Account Name: ${linkedPaymentMethod.accountName || linkedPaymentMethod.label}`, margin, yPos);
        yPos += 5;
        if (linkedPaymentMethod.sortCode) {
          doc.text(`Sort Code: ${linkedPaymentMethod.sortCode}`, margin, yPos);
          yPos += 5;
        }
        if (linkedPaymentMethod.accountNumber) {
          doc.text(`Account Number: ${linkedPaymentMethod.accountNumber}`, margin, yPos);
        }
      } else if (linkedPaymentMethod.type === 'iban') {
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(darkColor.r, darkColor.g, darkColor.b);
        doc.text('International Transfer (IBAN)', margin, yPos);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(grayColor.r, grayColor.g, grayColor.b);
        yPos += 5;
        doc.text(`Account Name: ${linkedPaymentMethod.accountName || linkedPaymentMethod.label}`, margin, yPos);
        yPos += 5;
        if (linkedPaymentMethod.iban) {
          doc.text(`IBAN: ${linkedPaymentMethod.iban}`, margin, yPos);
          yPos += 5;
        }
        if (linkedPaymentMethod.bic) {
          doc.text(`BIC/SWIFT: ${linkedPaymentMethod.bic}`, margin, yPos);
        }
      } else if (linkedPaymentMethod.type === 'paypal') {
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(darkColor.r, darkColor.g, darkColor.b);
        doc.text('PayPal', margin, yPos);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(grayColor.r, grayColor.g, grayColor.b);
        yPos += 5;
        if (linkedPaymentMethod.paypalEmail) {
          doc.text(`Email: ${linkedPaymentMethod.paypalEmail}`, margin, yPos);
        }
      }
    } else {
      doc.text('Please contact for payment details', margin, yPos);
    }

    // Footer section
    const footerY = pageHeight - 35;
    
    // Thank you message
    doc.setFontSize(11);
    doc.setTextColor(darkColor.r, darkColor.g, darkColor.b);
    doc.setFont('helvetica', 'bold');
    doc.text('Thank you for your business!', margin, footerY);

    // Terms & Condition
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text('Terms & Condition:', margin, footerY + 8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(grayColor.r, grayColor.g, grayColor.b);
    const terms = invoice.paymentTerms ? `Payment due ${invoice.paymentTerms.toLowerCase()}.` : 'Payment due upon receipt.';
    doc.text(terms, margin, footerY + 13);

    // JamJar Pro signature area (right side)
    doc.setFontSize(10);
    doc.setTextColor(darkColor.r, darkColor.g, darkColor.b);
    doc.setFont('helvetica', 'bold');
    doc.text('JamJar Pro', pageWidth - margin, footerY + 5, { align: 'right' });
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(grayColor.r, grayColor.g, grayColor.b);
    doc.text('Professional Music Services', pageWidth - margin, footerY + 10, { align: 'right' });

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
                  refetchPaymentMethods();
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
                    {selectedInvoiceIds.length > 0 && (
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-600">
                          {selectedInvoiceIds.length} selected
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedInvoiceIds([])}
                          data-testid="button-clear-selection"
                        >
                          Clear
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => setIsMergeDialogOpen(true)}
                          disabled={!canMergeInvoices}
                          className="bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white"
                          data-testid="button-combine-invoices"
                        >
                          <Merge className="h-4 w-4 mr-2" />
                          Combine Invoices
                        </Button>
                      </div>
                    )}
                  </div>
                  {selectedInvoiceIds.length >= 2 && !canMergeInvoices && (
                    <Alert className="mt-2 bg-amber-50 border-amber-200">
                      <AlertDescription className="text-amber-800 text-sm">
                        Selected invoices must be for the same client to combine them.
                      </AlertDescription>
                    </Alert>
                  )}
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
                          refetchPaymentMethods();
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
                              <p className="text-sm text-gray-600">{invoice.clientName}</p>
                              <p className="text-xs text-gray-500 mt-1">{formatDate(invoice.issueDate)}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-semibold text-gray-900">
                                £{Number(invoice.totalAmount || invoice.amount + (invoice.taxAmount || 0)).toFixed(2)}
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
                            {invoice.status !== 'paid' && (
                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => generatePaymentLink(invoice.id)}
                                className="flex-1 text-violet-600 border-violet-200 hover:bg-violet-50"
                                disabled={generatingPaymentLink === invoice.id}
                                data-testid={`button-payment-link-${invoice.id}`}
                              >
                                {generatingPaymentLink === invoice.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <CreditCard className="h-4 w-4" />
                                )}
                              </Button>
                            )}
                            {invoice.status !== 'paid' && invoice.status !== 'merged' && (
                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => shareInvoiceViaEmail(invoice)}
                                className="flex-1 text-emerald-600 border-emerald-200 hover:bg-emerald-50"
                                data-testid={`button-share-${invoice.id}`}
                              >
                                <Mail className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <Table>
                      <TableCaption>A list of all your created invoices. Select multiple invoices for the same client to combine them.</TableCaption>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-12">
                            <button
                              onClick={() => handleSelectAllInvoices(invoices)}
                              className="p-1 hover:bg-gray-100 rounded"
                              data-testid="checkbox-select-all"
                            >
                              {selectedInvoiceIds.length > 0 && selectedInvoiceIds.length === invoices.filter((inv: Invoice) => inv.status !== 'merged' && inv.status !== 'paid').length ? (
                                <CheckSquare className="h-4 w-4 text-violet-600" />
                              ) : (
                                <Square className="h-4 w-4 text-gray-400" />
                              )}
                            </button>
                          </TableHead>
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
                          <TableRow key={invoice.id} className={invoice.status === 'merged' ? 'opacity-50' : ''}>
                            <TableCell>
                              {invoice.status !== 'merged' && invoice.status !== 'paid' ? (
                                <button
                                  onClick={() => handleToggleSelectInvoice(invoice.id)}
                                  className="p-1 hover:bg-gray-100 rounded"
                                  data-testid={`checkbox-invoice-${invoice.id}`}
                                >
                                  {selectedInvoiceIds.includes(invoice.id) ? (
                                    <CheckSquare className="h-4 w-4 text-violet-600" />
                                  ) : (
                                    <Square className="h-4 w-4 text-gray-400" />
                                  )}
                                </button>
                              ) : (
                                <span className="p-1 block">
                                  <Square className="h-4 w-4 text-gray-200" />
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="font-medium">
                              {invoice.invoiceNumber}
                              {invoice.mergedFromInvoiceIds && (
                                <Badge variant="secondary" className="ml-2 text-xs">Combined</Badge>
                              )}
                            </TableCell>
                            <TableCell>{invoice.clientName}</TableCell>
                            <TableCell>£{Number(invoice.totalAmount || invoice.amount + (invoice.taxAmount || 0)).toFixed(2)}</TableCell>
                            <TableCell>
                              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                invoice.status === 'paid' ? 'bg-emerald-100 text-emerald-800' :
                                invoice.status === 'sent' ? 'bg-blue-100 text-blue-800' :
                                invoice.status === 'overdue' ? 'bg-red-100 text-red-800' :
                                invoice.status === 'merged' ? 'bg-purple-100 text-purple-800' :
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
                                {invoice.status !== 'paid' && (
                                  <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    onClick={() => generatePaymentLink(invoice.id)}
                                    title="Generate Payment Link"
                                    className="text-violet-600 hover:text-violet-800 hover:bg-violet-50"
                                    disabled={generatingPaymentLink === invoice.id}
                                    data-testid={`button-payment-link-${invoice.id}`}
                                  >
                                    {generatingPaymentLink === invoice.id ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <CreditCard className="h-4 w-4" />
                                    )}
                                  </Button>
                                )}
                                {invoice.status !== 'paid' && invoice.status !== 'merged' && (
                                  <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    onClick={() => shareInvoiceViaEmail(invoice)}
                                    title="Share via Email"
                                    className="text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50"
                                    data-testid={`button-share-${invoice.id}`}
                                  >
                                    <Mail className="h-4 w-4" />
                                  </Button>
                                )}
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
                  name="paymentMethodId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Payment Method</FormLabel>
                      <Select 
                        onValueChange={(value) => field.onChange(value ? parseInt(value) : null)} 
                        value={field.value?.toString() || ""}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-payment-method">
                            <SelectValue placeholder="Select payment method (optional)" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {paymentMethods.length === 0 ? (
                            <SelectItem value="none" disabled>No payment methods added yet</SelectItem>
                          ) : (
                            paymentMethods.map((pm) => (
                              <SelectItem key={pm.id} value={pm.id.toString()}>
                                {pm.label} {pm.isDefault && "(Default)"}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                      {paymentMethods.length === 0 && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Add payment methods in Profile Settings to display on invoices.
                        </p>
                      )}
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
        userInfo={user}
      />

      {/* Merge Invoices Dialog */}
      <Dialog open={isMergeDialogOpen} onOpenChange={setIsMergeDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Merge className="h-5 w-5 text-violet-600" />
              Combine Invoices
            </DialogTitle>
            <DialogDescription>
              Create a new combined invoice from the selected invoices. The original invoices will be marked as merged.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="bg-gray-50 p-4 rounded-lg space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Client:</span>
                <span className="font-medium">{selectedClientName}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Invoices to combine:</span>
                <span className="font-medium">{selectedInvoiceIds.length}</span>
              </div>
              <div className="border-t pt-3">
                <div className="space-y-2">
                  {selectedInvoices.map((inv: Invoice) => (
                    <div key={inv.id} className="flex justify-between text-sm">
                      <span className="text-gray-600">#{inv.invoiceNumber}</span>
                      <span>£{Number(inv.totalAmount || inv.amount).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="border-t pt-3 flex justify-between">
                <span className="font-semibold">Combined Total:</span>
                <span className="font-bold text-lg text-violet-600">£{selectedTotalAmount.toFixed(2)}</span>
              </div>
            </div>

            <Alert className="bg-blue-50 border-blue-200">
              <Info className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-800 text-sm ml-2">
                A new invoice will be created with the combined total. Original invoices will be marked as "Merged" and can no longer be sent for payment.
              </AlertDescription>
            </Alert>
          </div>

          <div className="flex gap-3 justify-end">
            <Button
              variant="outline"
              onClick={() => setIsMergeDialogOpen(false)}
              data-testid="button-cancel-merge"
            >
              Cancel
            </Button>
            <Button
              onClick={() => mergeMutation.mutate(selectedInvoiceIds)}
              disabled={mergeMutation.isPending}
              className="bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white"
              data-testid="button-confirm-merge"
            >
              {mergeMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Combining...
                </>
              ) : (
                <>
                  <Merge className="h-4 w-4 mr-2" />
                  Combine Invoices
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
