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
import { insertInvoiceSchema, type Gig, type User, type PaymentMethod, type Client, type Quote, type QuoteLineItem, type InsertQuote } from "@shared/schema";
import { apiRequest, getQueryFn } from "@/lib/queryClient";
import { FileText, Download, Eye, Edit, Trash, Plus, FileUp, ExternalLink, Info, PlusCircle, Filter, Zap, Receipt, CalendarDays, FileImage, FileCheck, Link as LinkIcon, Copy, CreditCard, Loader2, Merge, CheckSquare, Square, Share2, Mail, ClipboardList, Send, CheckCheck, X as XIcon, RefreshCw } from "lucide-react";
import { format } from "date-fns";
import type { Invoice } from "@shared/schema";
import type { z } from "zod";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { generateInvoicePDF } from "@/lib/generate-invoice-pdf";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useIsMobile } from "@/hooks/use-mobile";
import { InvoicePreview } from "@/components/invoice-preview";
import { InvoiceDetailModal } from "@/components/invoice-detail-modal";

type InvoiceFormData = z.infer<typeof insertInvoiceSchema>;
type QuotePayload = Omit<InsertQuote, 'userId' | 'quoteNumber' | 'publicToken' | 'sentDate' | 'respondedDate' | 'convertedInvoiceId' | 'status'> & {
  lineItems: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
};

export default function DocumentsPage() {
  const isMobile = useIsMobile();
  const [isInvoiceDialogOpen, setIsInvoiceDialogOpen] = useState(false);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [detailInvoice, setDetailInvoice] = useState<Invoice | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [activeTab, setActiveTab] = useState("created-invoices");
  const [selectedInvoiceIds, setSelectedInvoiceIds] = useState<number[]>([]);
  const [isMergeDialogOpen, setIsMergeDialogOpen] = useState(false);

  // Quote state
  const [isQuoteFormOpen, setIsQuoteFormOpen] = useState(false);
  const [editingQuote, setEditingQuote] = useState<Quote | null>(null);
  const [quoteContactSearch, setQuoteContactSearch] = useState("");
  const [quoteLineItems, setQuoteLineItems] = useState<QuoteLineItem[]>([{ description: "", quantity: 1, unitPrice: 0, total: 0 }]);
  const [quoteFormData, setQuoteFormData] = useState({
    title: "",
    clientName: "",
    clientEmail: "",
    clientPhone: "",
    clientAddress: "",
    clientId: null as number | null,
    gigId: null as number | null,
    notes: "",
    validUntil: "",
    taxAmount: 0,
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [contactSearch, setContactSearch] = useState("");

  const urlParams = new URLSearchParams(window.location.search);
  const gigIdFromUrl = urlParams.get('gig');
  const tabFromUrl = urlParams.get('tab');
  const gigIdForQuote = urlParams.get('gigId');
  const gigTitleForQuote = urlParams.get('gigTitle');
  const clientNameForQuote = urlParams.get('clientName');

  useEffect(() => {
    if (tabFromUrl) {
      setActiveTab(tabFromUrl);
    }
  }, [tabFromUrl]);

  useEffect(() => {
    if (tabFromUrl === 'quotes' && gigIdForQuote) {
      setQuoteFormData({
        title: gigTitleForQuote ? `Quote for ${gigTitleForQuote}` : "",
        clientName: clientNameForQuote || "",
        clientEmail: "",
        clientPhone: "",
        clientAddress: "",
        clientId: null,
        gigId: parseInt(gigIdForQuote),
        notes: "",
        validUntil: "",
        taxAmount: 0,
      });
      setQuoteLineItems([{ description: "", quantity: 1, unitPrice: 0, total: 0 }]);
      setIsQuoteFormOpen(true);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  const { data: contacts = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  const { data: quotes = [], isLoading: quotesLoading, refetch: refetchQuotes } = useQuery<Quote[]>({
    queryKey: ["/api/quotes"],
    queryFn: async () => {
      const res = await fetch("/api/quotes", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch quotes");
      return res.json();
    },
    retry: false,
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

  const handleOpenInvoiceDetail = (invoice: Invoice) => {
    setDetailInvoice(invoice);
    setIsDetailModalOpen(true);
  };

  const handleCloseInvoiceDetail = () => {
    setIsDetailModalOpen(false);
    setDetailInvoice(null);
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

  const bulkUpdateStatusMutation = useMutation({
    mutationFn: async ({ ids, status }: { ids: number[]; status: string }) => {
      await Promise.all(ids.map(id => apiRequest("PATCH", `/api/invoices/${id}`, { status })));
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/gigs"] });
      setSelectedInvoiceIds([]);
      toast({
        title: "Success",
        description: `${variables.ids.length} invoice(s) marked as ${variables.status}`,
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to update invoices",
      });
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids: number[]) => {
      await Promise.all(ids.map(id => apiRequest("DELETE", `/api/invoices/${id}`)));
    },
    onSuccess: (_, ids) => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      setSelectedInvoiceIds([]);
      toast({
        title: "Success",
        description: `${ids.length} invoice(s) deleted`,
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to delete invoices",
      });
    },
  });

  // ─── Quote helpers ──────────────────────────────────────────────────────────

  const computeQuoteTotals = (items: QuoteLineItem[], taxAmt: number) => {
    const subtotal = items.reduce((s, li) => s + (li.total || 0), 0);
    return { subtotal, taxAmount: taxAmt, totalAmount: subtotal + taxAmt };
  };

  const updateLineItem = (index: number, field: keyof QuoteLineItem, value: string | number) => {
    setQuoteLineItems(prev => {
      const updated = [...prev];
      const item = { ...updated[index], [field]: value };
      if (field === "quantity" || field === "unitPrice") {
        item.total = Number(item.quantity) * Number(item.unitPrice);
      }
      updated[index] = item;
      return updated;
    });
  };

  const addLineItem = () => setQuoteLineItems(prev => [...prev, { description: "", quantity: 1, unitPrice: 0, total: 0 }]);
  const removeLineItem = (index: number) => setQuoteLineItems(prev => prev.filter((_, i) => i !== index));

  const openNewQuoteForm = () => {
    setEditingQuote(null);
    setQuoteLineItems([{ description: "", quantity: 1, unitPrice: 0, total: 0 }]);
    setQuoteFormData({ title: "", clientName: "", clientEmail: "", clientPhone: "", clientAddress: "", clientId: null, gigId: null, notes: "", validUntil: "", taxAmount: 0 });
    setQuoteContactSearch("");
    setIsQuoteFormOpen(true);
  };

  const openEditQuoteForm = (quote: Quote) => {
    setEditingQuote(quote);
    const items: QuoteLineItem[] = (() => { try { return JSON.parse(quote.lineItems || '[]'); } catch { return [{ description: "", quantity: 1, unitPrice: 0, total: 0 }]; } })();
    setQuoteLineItems(items.length ? items : [{ description: "", quantity: 1, unitPrice: 0, total: 0 }]);
    setQuoteFormData({
      title: quote.title,
      clientName: quote.clientName,
      clientEmail: quote.clientEmail || "",
      clientPhone: quote.clientPhone || "",
      clientAddress: quote.clientAddress || "",
      clientId: quote.clientId ?? null,
      gigId: quote.gigId ?? null,
      notes: quote.notes || "",
      validUntil: quote.validUntil || "",
      taxAmount: Number(quote.taxAmount),
    });
    setQuoteContactSearch("");
    setIsQuoteFormOpen(true);
  };

  const handleQuoteContactSelect = (client: Client) => {
    setQuoteFormData(prev => ({ ...prev, clientName: client.name, clientEmail: client.email ?? "", clientPhone: client.phone ?? "", clientAddress: client.address ?? "", clientId: client.id }));
    setQuoteContactSearch("");
  };

  const createQuoteMutation = useMutation({
    mutationFn: async (data: QuotePayload) => {
      const res = await apiRequest("POST", "/api/quotes", data);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to create quote");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quotes"] });
      refetchQuotes();
      setIsQuoteFormOpen(false);
      toast({ title: "Quote created" });
    },
    onError: (e: any) => toast({ variant: "destructive", title: "Error", description: e.message }),
  });

  const updateQuoteMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: QuotePayload }) => {
      const res = await apiRequest("PATCH", `/api/quotes/${id}`, data);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to update quote");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quotes"] });
      refetchQuotes();
      setIsQuoteFormOpen(false);
      setEditingQuote(null);
      toast({ title: "Quote updated" });
    },
    onError: (e: any) => toast({ variant: "destructive", title: "Error", description: e.message }),
  });

  const deleteQuoteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("DELETE", `/api/quotes/${id}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to delete quote");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quotes"] });
      refetchQuotes();
      toast({ title: "Quote deleted" });
    },
    onError: (e: any) => toast({ variant: "destructive", title: "Error", description: e.message }),
  });

  const sendQuoteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("POST", `/api/quotes/${id}/send`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to send quote");
      }
      return res.json() as Promise<{ emailSent: boolean; emailFailed: boolean; noEmail: boolean; publicLink: string }>;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/quotes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/gigs"] });
      refetchQuotes();
      if (data.emailSent) {
        toast({ title: "Quote sent!", description: "The client has been notified by email." });
      } else if (data.emailFailed) {
        toast({ title: "Quote marked as sent", description: "Email delivery failed — share the link with your client manually.", variant: "destructive" });
      } else {
        toast({ title: "Quote marked as sent", description: "No client email on file. Share the link with your client manually." });
      }
    },
    onError: (e: any) => toast({ variant: "destructive", title: "Error", description: e.message }),
  });

  const convertQuoteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("POST", `/api/quotes/${id}/convert`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to convert quote");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quotes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      refetchQuotes();
      toast({ title: "Quote converted to invoice!", description: "Find it in My Invoices." });
    },
    onError: (e: any) => toast({ variant: "destructive", title: "Error", description: e.message }),
  });

  const handleSubmitQuote = () => {
    if (!quoteFormData.title.trim()) {
      toast({ variant: "destructive", title: "Title required" }); return;
    }
    if (!quoteFormData.clientName.trim()) {
      toast({ variant: "destructive", title: "Client name required" }); return;
    }
    const { subtotal, taxAmount, totalAmount } = computeQuoteTotals(quoteLineItems, quoteFormData.taxAmount);
    const payload: QuotePayload = {
      ...quoteFormData,
      validUntil: quoteFormData.validUntil || null,
      lineItems: JSON.stringify(quoteLineItems),
      subtotal,
      taxAmount,
      totalAmount,
    };
    if (editingQuote) {
      updateQuoteMutation.mutate({ id: editingQuote.id, data: payload });
    } else {
      createQuoteMutation.mutate(payload);
    }
  };

  const getQuoteStatusBadge = (status: string) => {
    const map: Record<string, string> = {
      draft: "bg-muted text-muted-foreground",
      sent: "bg-blue-100 text-blue-700",
      accepted: "bg-green-100 text-green-700",
      declined: "bg-red-100 text-red-700",
      expired: "bg-orange-100 text-orange-700",
      converted: "bg-violet-100 text-violet-700",
    };
    return map[status] || "bg-muted text-muted-foreground";
  };

  const copyQuoteLink = async (quote: Quote) => {
    if (!quote.publicToken) {
      toast({ variant: "destructive", title: "Send the quote first to generate a shareable link." }); return;
    }
    const link = `${window.location.origin}/quote/${quote.publicToken}`;
    await navigator.clipboard.writeText(link);
    toast({ title: "Link copied!", description: "Share this with your client." });
  };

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
      clientId: null,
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
          clientId: selectedGig.clientId ?? null,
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
      clientId: null,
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

  const handleSelectContact = (client: Client) => {
    form.setValue("clientName", client.name);
    form.setValue("clientEmail", client.email ?? "");
    form.setValue("clientAddress", client.address ?? "");
    form.setValue("clientPhone", client.phone ?? "");
    form.setValue("clientId", client.id);
    setContactSearch("");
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
    setContactSearch("");
    refetchPaymentMethods();
    form.reset({
      gigId: invoice.gigId,
      clientId: invoice.clientId ?? null,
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
    setContactSearch("");
    const defaultPm = paymentMethods.find(pm => pm.isDefault);
    form.reset({
      clientId: null,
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
    generateInvoicePDF(invoice, paymentMethods);
  };

  const openInvoiceFile = async (gigId: number) => {
    try {
      const res = await fetch(`/api/gigs/${gigId}/invoice/download`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to get invoice URL');
      const { url } = await res.json();
      window.open(url, '_blank');
    } catch {
      toast({ title: 'Could not open invoice', variant: 'destructive' });
    }
  };

  const openReceiptFile = async (expenseId: number) => {
    try {
      const res = await fetch(`/api/expenses/${expenseId}/receipt/url`, { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to get receipt URL');
      const { url } = await res.json();
      window.open(url, '_blank');
    } catch {
      toast({ title: 'Could not open receipt', variant: 'destructive' });
    }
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
              {contacts.length > 0 && (
                <div>
                  <label className="text-sm font-medium text-foreground block mb-1">Select from contacts</label>
                  <div className="relative">
                    <Input
                      placeholder="Search contacts to auto-fill…"
                      value={contactSearch}
                      onChange={e => setContactSearch(e.target.value)}
                    />
                    {contactSearch.trim() && (
                      <div className="absolute z-50 w-full mt-1 bg-card border border-border rounded-lg shadow-lg max-h-40 overflow-y-auto">
                        {contacts
                          .filter(c =>
                            c.name.toLowerCase().includes(contactSearch.toLowerCase()) ||
                            (c.email ?? "").toLowerCase().includes(contactSearch.toLowerCase())
                          )
                          .map(c => (
                            <button
                              key={c.id}
                              type="button"
                              className="w-full text-left px-3 py-2 text-sm hover:bg-muted border-b border-border last:border-0"
                              onClick={() => handleSelectContact(c)}
                            >
                              <span className="font-medium">{c.name}</span>
                              {c.email && <span className="text-muted-foreground ml-2">{c.email}</span>}
                            </button>
                          ))}
                        {contacts.filter(c =>
                          c.name.toLowerCase().includes(contactSearch.toLowerCase()) ||
                          (c.email ?? "").toLowerCase().includes(contactSearch.toLowerCase())
                        ).length === 0 && (
                          <div className="px-3 py-2 text-sm text-muted-foreground">No contacts found</div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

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
      <div className="min-h-screen bg-muted p-4 md:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Page Header */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-[28px] font-semibold text-foreground tracking-tight">Documents</h1>
              <p className="text-sm text-muted-foreground">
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
            <TabsList className="bg-card border border-border p-1 rounded-lg">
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
              <TabsTrigger value="quotes" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-600 data-[state=active]:to-fuchsia-600 data-[state=active]:text-white">
                <ClipboardList className="h-4 w-4 mr-2" />
                Quotes
              </TabsTrigger>
            </TabsList>

            {/* Created Invoices Tab */}
            <TabsContent value="created-invoices" className="mt-6">
              <Card className="bg-card border border-border rounded-2xl shadow-lg">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-[18px] tracking-tight font-semibold text-foreground">
                        Created Invoices
                      </CardTitle>
                      <CardDescription className="text-xs text-muted-foreground mt-1">
                        Invoices you've created in JamJar Pro
                      </CardDescription>
                    </div>
                    {selectedInvoiceIds.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm text-muted-foreground">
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
                          variant="outline"
                          onClick={() => bulkUpdateStatusMutation.mutate({ ids: selectedInvoiceIds, status: 'paid' })}
                          disabled={bulkUpdateStatusMutation.isPending}
                          className="border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                          data-testid="button-bulk-paid"
                        >
                          Mark Paid
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => bulkUpdateStatusMutation.mutate({ ids: selectedInvoiceIds, status: 'sent' })}
                          disabled={bulkUpdateStatusMutation.isPending}
                          className="border-blue-300 text-blue-700 hover:bg-blue-50"
                          data-testid="button-bulk-sent"
                        >
                          Mark Sent
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => bulkUpdateStatusMutation.mutate({ ids: selectedInvoiceIds, status: 'overdue' })}
                          disabled={bulkUpdateStatusMutation.isPending}
                          className="border-amber-300 text-amber-700 hover:bg-amber-50"
                          data-testid="button-bulk-overdue"
                        >
                          Mark Overdue
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => setIsMergeDialogOpen(true)}
                          disabled={!canMergeInvoices}
                          className="bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white"
                          data-testid="button-combine-invoices"
                        >
                          <Merge className="h-4 w-4 mr-2" />
                          Combine
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            if (confirm(`Delete ${selectedInvoiceIds.length} invoice(s)? This cannot be undone.`)) {
                              bulkDeleteMutation.mutate(selectedInvoiceIds);
                            }
                          }}
                          disabled={bulkDeleteMutation.isPending}
                          className="border-red-300 text-red-700 hover:bg-red-50"
                          data-testid="button-bulk-delete"
                        >
                          <Trash className="h-4 w-4 mr-1" />
                          Delete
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
                      <p className="mt-2 text-sm text-muted-foreground">Loading invoices...</p>
                    </div>
                  ) : !invoices || invoices.length === 0 ? (
                    <div className="py-8 text-center">
                      <FileText className="mx-auto h-12 w-12 text-muted-foreground/60" />
                      <h3 className="mt-4 text-lg font-medium text-foreground">No invoices yet</h3>
                      <p className="mt-2 text-sm text-muted-foreground">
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
                    <div className="space-y-3">
                      {invoices.map((invoice: Invoice) => (
                        <Card 
                          key={invoice.id} 
                          className={`p-4 border-border cursor-pointer hover:border-violet-300 hover:shadow-md transition-all ${invoice.status === 'merged' ? 'opacity-50' : ''}`}
                          onClick={() => handleOpenInvoiceDetail(invoice)}
                          data-testid={`card-invoice-${invoice.id}`}
                        >
                          <div className="flex justify-between items-start">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="font-semibold text-foreground truncate">{invoice.clientName}</p>
                                {invoice.mergedFromInvoiceIds && (
                                  <Badge variant="secondary" className="text-xs shrink-0">Combined</Badge>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground">#{invoice.invoiceNumber} • {formatDate(invoice.issueDate)}</p>
                            </div>
                            <div className="text-right ml-3">
                              <p className="text-sm font-bold text-foreground">
                                £{Number(invoice.totalAmount || invoice.amount + (invoice.taxAmount || 0)).toFixed(2)}
                              </p>
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium mt-1 ${
                                invoice.status === 'paid' ? 'bg-emerald-100 text-emerald-800' :
                                invoice.status === 'sent' ? 'bg-blue-100 text-blue-800' :
                                invoice.status === 'overdue' ? 'bg-red-100 text-red-800' :
                                invoice.status === 'merged' ? 'bg-purple-100 text-purple-800' :
                                invoice.status === 'cancelled' ? 'bg-muted text-foreground' :
                                'bg-muted text-foreground'
                              }`}>
                                {invoice.status?.charAt(0).toUpperCase() + (invoice.status?.slice(1) || '')}
                              </span>
                            </div>
                          </div>
                          {/* Quick action buttons - stop propagation to prevent card click */}
                          <div className="flex gap-2 mt-3 pt-3 border-t">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={(e) => {
                                e.stopPropagation();
                                generatePDF(invoice);
                              }}
                              className="flex-1"
                              data-testid={`button-download-${invoice.id}`}
                            >
                              <Download className="h-4 w-4 mr-1" />
                              PDF
                            </Button>
                            {invoice.status !== 'paid' && invoice.status !== 'merged' && (
                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  generatePaymentLink(invoice.id);
                                }}
                                className="flex-1 text-violet-600 border-violet-200 hover:bg-violet-50"
                                disabled={generatingPaymentLink === invoice.id}
                                data-testid={`button-payment-link-${invoice.id}`}
                              >
                                {generatingPaymentLink === invoice.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <>
                                    <CreditCard className="h-4 w-4 mr-1" />
                                    Pay Link
                                  </>
                                )}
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
                              className="p-1 hover:bg-muted rounded"
                              data-testid="checkbox-select-all"
                            >
                              {selectedInvoiceIds.length > 0 && selectedInvoiceIds.length === invoices.filter((inv: Invoice) => inv.status !== 'merged' && inv.status !== 'paid').length ? (
                                <CheckSquare className="h-4 w-4 text-violet-600" />
                              ) : (
                                <Square className="h-4 w-4 text-muted-foreground" />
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
                                  className="p-1 hover:bg-muted rounded"
                                  data-testid={`checkbox-invoice-${invoice.id}`}
                                >
                                  {selectedInvoiceIds.includes(invoice.id) ? (
                                    <CheckSquare className="h-4 w-4 text-violet-600" />
                                  ) : (
                                    <Square className="h-4 w-4 text-muted-foreground" />
                                  )}
                                </button>
                              ) : (
                                <span className="p-1 block">
                                  <Square className="h-4 w-4 text-muted-foreground/40" />
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="font-medium">
                              {invoice.invoiceNumber}
                              {invoice.mergedFromInvoiceIds && (
                                <Badge variant="secondary" className="ml-2 text-xs">Combined</Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              <button
                                onClick={() => handleOpenInvoiceDetail(invoice)}
                                className="text-left hover:text-violet-600 transition-colors font-medium cursor-pointer"
                                data-testid={`link-invoice-${invoice.id}`}
                              >
                                {invoice.clientName}
                              </button>
                            </TableCell>
                            <TableCell>£{Number(invoice.totalAmount || invoice.amount + (invoice.taxAmount || 0)).toFixed(2)}</TableCell>
                            <TableCell>
                              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                invoice.status === 'paid' ? 'bg-emerald-100 text-emerald-800' :
                                invoice.status === 'sent' ? 'bg-blue-100 text-blue-800' :
                                invoice.status === 'overdue' ? 'bg-red-100 text-red-800' :
                                invoice.status === 'merged' ? 'bg-purple-100 text-purple-800' :
                                invoice.status === 'cancelled' ? 'bg-muted text-foreground' :
                                'bg-muted text-foreground'
                              }`}>
                                {invoice.status?.charAt(0).toUpperCase() + (invoice.status?.slice(1) || '')}
                              </span>
                            </TableCell>
                            <TableCell>{formatDate(invoice.issueDate)}</TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end space-x-1">
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  onClick={() => generatePDF(invoice)}
                                  title="Download PDF"
                                  data-testid={`button-download-${invoice.id}`}
                                >
                                  <Download className="h-4 w-4" />
                                </Button>
                                {invoice.status !== 'paid' && invoice.status !== 'merged' && (
                                  <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    onClick={() => generatePaymentLink(invoice.id)}
                                    title="Copy Payment Link"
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
              <Card className="bg-card border border-border rounded-2xl shadow-lg">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-[18px] tracking-tight font-semibold text-foreground">
                        Gig Invoice Files
                      </CardTitle>
                      <CardDescription className="text-xs text-muted-foreground mt-1">
                        Invoice files uploaded and attached to your gigs
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-4">
                  {gigsLoading ? (
                    <div className="py-8 text-center">
                      <div className="animate-spin inline-block w-6 h-6 border-2 border-violet-600 border-t-transparent rounded-full"></div>
                      <p className="mt-2 text-sm text-muted-foreground">Loading files...</p>
                    </div>
                  ) : gigsWithInvoices.length === 0 ? (
                    <div className="py-8 text-center">
                      <FileText className="mx-auto h-12 w-12 text-muted-foreground/60" />
                      <h3 className="mt-4 text-lg font-medium text-foreground">No invoice files found</h3>
                      <p className="mt-2 text-sm text-muted-foreground">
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
                        <Card key={gig.id} className="p-4 border-border">
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <p className="font-medium text-foreground">{gig.title}</p>
                              <p className="text-sm text-muted-foreground">{formatDate(gig.date)}</p>
                            </div>
                            <p className="text-sm font-medium text-foreground">
                              {gig.amount ? `$${gig.amount}` : '-'}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <Button variant="outline" size="sm" className="flex-1" onClick={() => openInvoiceFile(gig.id)} data-testid={`button-view-gig-${gig.id}`}>
                              <Eye className="mr-2 h-4 w-4" />
                              View
                            </Button>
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
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={() => openInvoiceFile(gig.id)}
                                  data-testid={`button-view-gig-${gig.id}`}
                                >
                                  <Eye className="h-4 w-4" />
                                  <span className="sr-only">View</span>
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={() => openInvoiceFile(gig.id)}
                                  data-testid={`button-download-gig-${gig.id}`}
                                >
                                  <Download className="h-4 w-4" />
                                  <span className="sr-only">Download</span>
                                </Button>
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
              <Card className="bg-card border border-border rounded-2xl shadow-lg">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-[18px] tracking-tight font-semibold text-foreground">
                        Expense Receipts
                      </CardTitle>
                      <CardDescription className="text-xs text-muted-foreground mt-1">
                        All receipts attached to your expenses
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-4">
                  {expensesLoading ? (
                    <div className="py-8 text-center">
                      <div className="animate-spin inline-block w-6 h-6 border-2 border-violet-600 border-t-transparent rounded-full"></div>
                      <p className="mt-2 text-sm text-muted-foreground">Loading receipts...</p>
                    </div>
                  ) : expensesWithReceipts.length === 0 ? (
                    <div className="py-8 text-center">
                      <FileUp className="mx-auto h-12 w-12 text-muted-foreground/60" />
                      <h3 className="mt-4 text-lg font-medium text-foreground">No receipts found</h3>
                      <p className="mt-2 text-sm text-muted-foreground">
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
                          <Card key={expense.id} className="p-4 border-border">
                            <div className="flex justify-between items-start mb-3">
                              <div>
                                <p className="font-medium text-foreground">{expense.title}</p>
                                <p className="text-sm text-muted-foreground">{formatDate(expense.date)}</p>
                              </div>
                              <p className="text-sm font-medium text-foreground">
                                {expense.amount ? `$${expense.amount}` : '-'}
                              </p>
                            </div>
                            <div className="flex gap-2">
                              {receipts.length > 0 && (
                                <Button variant="outline" size="sm" className="flex-1" onClick={() => openReceiptFile(expense.id)} data-testid={`button-view-expense-${expense.id}`}>
                                  <Eye className="mr-2 h-4 w-4" />
                                  View
                                </Button>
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
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                        onClick={() => openReceiptFile(expense.id)}
                                        data-testid={`button-view-expense-${expense.id}`}
                                      >
                                        <Eye className="h-4 w-4" />
                                        <span className="sr-only">View</span>
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                        onClick={() => openReceiptFile(expense.id)}
                                        data-testid={`button-download-expense-${expense.id}`}
                                      >
                                        <Download className="h-4 w-4" />
                                        <span className="sr-only">Download</span>
                                      </Button>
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

            {/* Quotes Tab */}
            <TabsContent value="quotes" className="mt-6">
              <Card className="bg-card border border-border rounded-2xl shadow-lg">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-[18px] tracking-tight font-semibold text-foreground">Quotes & Proposals</CardTitle>
                      <CardDescription className="text-xs text-muted-foreground mt-1">
                        Send price quotes to clients before confirming a booking
                      </CardDescription>
                    </div>
                    <Button
                      onClick={openNewQuoteForm}
                      className="bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white"
                      size="sm"
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      New Quote
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="pt-4">
                  {quotesLoading ? (
                    <div className="py-8 text-center">
                      <div className="animate-spin inline-block w-6 h-6 border-2 border-violet-600 border-t-transparent rounded-full"></div>
                      <p className="mt-2 text-sm text-muted-foreground">Loading quotes...</p>
                    </div>
                  ) : quotes.length === 0 ? (
                    <div className="py-12 text-center">
                      <ClipboardList className="mx-auto h-12 w-12 text-muted-foreground/60" />
                      <h3 className="mt-4 text-lg font-medium text-foreground">No quotes yet</h3>
                      <p className="mt-2 text-sm text-muted-foreground max-w-sm mx-auto">
                        Create a quote to send a professional price proposal to a client before confirming a booking.
                      </p>
                      <Button onClick={openNewQuoteForm} className="mt-4 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white">
                        <Plus className="h-4 w-4 mr-1" />
                        Create your first quote
                      </Button>
                    </div>
                  ) : isMobile ? (
                    <div className="space-y-3">
                      {quotes.map((quote) => (
                        <Card key={quote.id} className="p-4 border-border">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <p className="font-medium text-foreground text-sm">{quote.title}</p>
                              <p className="text-xs text-muted-foreground">{quote.quoteNumber} · {quote.clientName}</p>
                            </div>
                            <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${getQuoteStatusBadge(quote.status || 'draft')}`}>
                              {quote.status || 'draft'}
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-foreground mb-3">£{Number(quote.totalAmount).toFixed(2)}</p>
                          <div className="flex gap-2 flex-wrap">
                            <Button size="sm" variant="outline" onClick={() => openEditQuoteForm(quote)} className="flex-1">
                              <Edit className="h-3 w-3 mr-1" />Edit
                            </Button>
                            {(quote.status === 'draft' || quote.status === 'sent') && (
                              <Button size="sm" variant="outline" onClick={() => sendQuoteMutation.mutate(quote.id)} disabled={sendQuoteMutation.isPending} className="flex-1 border-blue-200 text-blue-700 hover:bg-blue-50">
                                <Send className="h-3 w-3 mr-1" />Send
                              </Button>
                            )}
                            {quote.publicToken && (
                              <Button size="sm" variant="outline" onClick={() => copyQuoteLink(quote)} className="flex-1">
                                <Copy className="h-3 w-3 mr-1" />Link
                              </Button>
                            )}
                            {(quote.status === 'accepted' && !quote.convertedInvoiceId) && (
                              <Button size="sm" variant="outline" onClick={() => convertQuoteMutation.mutate(quote.id)} disabled={convertQuoteMutation.isPending} className="flex-1 border-violet-200 text-violet-700 hover:bg-violet-50">
                                <RefreshCw className="h-3 w-3 mr-1" />To Invoice
                              </Button>
                            )}
                          </div>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Quote</TableHead>
                          <TableHead>Client</TableHead>
                          <TableHead>Total</TableHead>
                          <TableHead>Valid Until</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {quotes.map((quote) => (
                          <TableRow key={quote.id}>
                            <TableCell>
                              <div>
                                <p className="font-medium text-sm">{quote.title}</p>
                                <p className="text-xs text-muted-foreground">{quote.quoteNumber}</p>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div>
                                <p className="text-sm">{quote.clientName}</p>
                                {quote.clientEmail && <p className="text-xs text-muted-foreground">{quote.clientEmail}</p>}
                              </div>
                            </TableCell>
                            <TableCell className="font-semibold">£{Number(quote.totalAmount).toFixed(2)}</TableCell>
                            <TableCell className="text-sm text-muted-foreground">{quote.validUntil || '—'}</TableCell>
                            <TableCell>
                              <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${getQuoteStatusBadge(quote.status || 'draft')}`}>
                                {quote.status || 'draft'}
                              </span>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1">
                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditQuoteForm(quote)} title="Edit">
                                  <Edit className="h-4 w-4" />
                                </Button>
                                {(quote.status === 'draft' || quote.status === 'sent') && (
                                  <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:text-blue-700" onClick={() => sendQuoteMutation.mutate(quote.id)} disabled={sendQuoteMutation.isPending} title="Send to client">
                                    <Send className="h-4 w-4" />
                                  </Button>
                                )}
                                {quote.publicToken && (
                                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => copyQuoteLink(quote)} title="Copy link">
                                    <Copy className="h-4 w-4" />
                                  </Button>
                                )}
                                {(quote.status === 'accepted' && !quote.convertedInvoiceId) && (
                                  <Button variant="ghost" size="icon" className="h-8 w-8 text-violet-600 hover:text-violet-700" onClick={() => convertQuoteMutation.mutate(quote.id)} disabled={convertQuoteMutation.isPending} title="Convert to invoice">
                                    <RefreshCw className="h-4 w-4" />
                                  </Button>
                                )}
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:text-red-600" onClick={() => { if (confirm("Delete this quote?")) deleteQuoteMutation.mutate(quote.id); }} title="Delete">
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
          </Tabs>

          {/* Quote Form Dialog */}
          <Dialog open={isQuoteFormOpen} onOpenChange={(open) => { if (!open) { setIsQuoteFormOpen(false); setEditingQuote(null); } }}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingQuote ? "Edit Quote" : "New Quote"}</DialogTitle>
                <DialogDescription>
                  {editingQuote ? "Update the quote details below." : "Create a professional price proposal to send to your client."}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-5 py-2">
                {/* Contact selector */}
                {contacts.length > 0 && (
                  <div>
                    <label className="text-sm font-medium text-foreground block mb-1">Select from contacts</label>
                    <div className="relative">
                      <Input
                        placeholder="Search contacts…"
                        value={quoteContactSearch}
                        onChange={e => setQuoteContactSearch(e.target.value)}
                      />
                      {quoteContactSearch.trim() && (
                        <div className="absolute z-50 w-full mt-1 bg-card border border-border rounded-lg shadow-lg max-h-40 overflow-y-auto">
                          {contacts.filter(c =>
                            c.name.toLowerCase().includes(quoteContactSearch.toLowerCase()) ||
                            (c.email ?? "").toLowerCase().includes(quoteContactSearch.toLowerCase())
                          ).map(c => (
                            <button key={c.id} type="button" className="w-full text-left px-3 py-2 text-sm hover:bg-muted border-b border-border last:border-0" onClick={() => handleQuoteContactSelect(c)}>
                              <span className="font-medium">{c.name}</span>
                              {c.email && <span className="text-muted-foreground ml-2">{c.email}</span>}
                            </button>
                          ))}
                          {contacts.filter(c =>
                            c.name.toLowerCase().includes(quoteContactSearch.toLowerCase()) ||
                            (c.email ?? "").toLowerCase().includes(quoteContactSearch.toLowerCase())
                          ).length === 0 && <div className="px-3 py-2 text-sm text-muted-foreground">No contacts found</div>}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-foreground block mb-1">Quote Title *</label>
                    <Input placeholder="e.g. Wedding Performance Quote" value={quoteFormData.title} onChange={e => setQuoteFormData(p => ({ ...p, title: e.target.value }))} />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground block mb-1">Client Name *</label>
                    <Input placeholder="Client or venue name" value={quoteFormData.clientName} onChange={e => setQuoteFormData(p => ({ ...p, clientName: e.target.value }))} />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground block mb-1">Client Email</label>
                    <Input type="email" placeholder="client@example.com" value={quoteFormData.clientEmail} onChange={e => setQuoteFormData(p => ({ ...p, clientEmail: e.target.value }))} />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground block mb-1">Valid Until</label>
                    <Input type="date" value={quoteFormData.validUntil} onChange={e => setQuoteFormData(p => ({ ...p, validUntil: e.target.value }))} />
                  </div>
                </div>

                {/* Line items */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-foreground">Line Items</label>
                    <Button type="button" variant="outline" size="sm" onClick={addLineItem}>
                      <Plus className="h-3 w-3 mr-1" />Add item
                    </Button>
                  </div>
                  <div className="space-y-2">
                    <div className="grid grid-cols-12 gap-2 text-xs font-medium text-muted-foreground px-1">
                      <span className="col-span-5">Description</span>
                      <span className="col-span-2 text-center">Qty</span>
                      <span className="col-span-2 text-center">Price</span>
                      <span className="col-span-2 text-right">Total</span>
                      <span className="col-span-1"></span>
                    </div>
                    {quoteLineItems.map((item, i) => (
                      <div key={i} className="grid grid-cols-12 gap-2 items-center">
                        <Input className="col-span-5 h-8 text-sm" placeholder="Description" value={item.description} onChange={e => updateLineItem(i, "description", e.target.value)} />
                        <Input className="col-span-2 h-8 text-sm text-center" type="number" min="1" value={item.quantity} onChange={e => updateLineItem(i, "quantity", parseFloat(e.target.value) || 1)} />
                        <Input className="col-span-2 h-8 text-sm text-center" type="number" min="0" step="0.01" placeholder="0.00" value={item.unitPrice} onChange={e => updateLineItem(i, "unitPrice", parseFloat(e.target.value) || 0)} />
                        <span className="col-span-2 text-right text-sm font-medium">£{(item.total || 0).toFixed(2)}</span>
                        <Button type="button" variant="ghost" size="icon" className="col-span-1 h-7 w-7 text-muted-foreground hover:text-red-500" onClick={() => removeLineItem(i)} disabled={quoteLineItems.length === 1}>
                          <XIcon className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Totals */}
                <div className="bg-muted rounded-lg p-4 space-y-2">
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>Subtotal</span>
                    <span>£{quoteLineItems.reduce((s, li) => s + (li.total || 0), 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <label className="text-sm text-muted-foreground">VAT / Tax (£)</label>
                    <Input className="w-28 h-8 text-sm text-right" type="number" min="0" step="0.01" value={quoteFormData.taxAmount} onChange={e => setQuoteFormData(p => ({ ...p, taxAmount: parseFloat(e.target.value) || 0 }))} />
                  </div>
                  <div className="flex justify-between font-semibold text-base border-t pt-2">
                    <span>Total</span>
                    <span>£{(quoteLineItems.reduce((s, li) => s + (li.total || 0), 0) + quoteFormData.taxAmount).toFixed(2)}</span>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-foreground block mb-1">Notes</label>
                  <Textarea placeholder="Additional notes or terms…" value={quoteFormData.notes} onChange={e => setQuoteFormData(p => ({ ...p, notes: e.target.value }))} rows={3} />
                </div>

                <Button
                  className="w-full bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white"
                  onClick={handleSubmitQuote}
                  disabled={createQuoteMutation.isPending || updateQuoteMutation.isPending}
                >
                  {(createQuoteMutation.isPending || updateQuoteMutation.isPending) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {editingQuote ? "Save Changes" : "Create Quote"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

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

                {contacts.length > 0 && (
                  <div>
                    <label className="text-sm font-medium text-foreground block mb-1">
                      Select from contacts
                    </label>
                    <div className="relative">
                      <Input
                        placeholder="Search contacts to auto-fill…"
                        value={contactSearch}
                        onChange={e => setContactSearch(e.target.value)}
                      />
                      {contactSearch.trim() && (
                        <div className="absolute z-50 w-full mt-1 bg-card border border-border rounded-lg shadow-lg max-h-40 overflow-y-auto">
                          {contacts
                            .filter(c =>
                              c.name.toLowerCase().includes(contactSearch.toLowerCase()) ||
                              (c.email ?? "").toLowerCase().includes(contactSearch.toLowerCase())
                            )
                            .map(c => (
                              <button
                                key={c.id}
                                type="button"
                                className="w-full text-left px-3 py-2 text-sm hover:bg-muted border-b border-border last:border-0"
                                onClick={() => handleSelectContact(c)}
                              >
                                <span className="font-medium">{c.name}</span>
                                {c.email && <span className="text-muted-foreground ml-2">{c.email}</span>}
                              </button>
                            ))}
                          {contacts.filter(c =>
                            c.name.toLowerCase().includes(contactSearch.toLowerCase()) ||
                            (c.email ?? "").toLowerCase().includes(contactSearch.toLowerCase())
                          ).length === 0 && (
                            <div className="px-3 py-2 text-sm text-muted-foreground">No contacts found</div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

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
            <div className="bg-muted p-4 rounded-lg space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Client:</span>
                <span className="font-medium">{selectedClientName}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Invoices to combine:</span>
                <span className="font-medium">{selectedInvoiceIds.length}</span>
              </div>
              <div className="border-t pt-3">
                <div className="space-y-2">
                  {selectedInvoices.map((inv: Invoice) => (
                    <div key={inv.id} className="flex justify-between text-sm">
                      <span className="text-muted-foreground">#{inv.invoiceNumber}</span>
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

      {/* Invoice Detail Modal */}
      <InvoiceDetailModal
        invoice={detailInvoice}
        isOpen={isDetailModalOpen}
        onClose={handleCloseInvoiceDetail}
        onInvoiceUpdated={() => refetchInvoices()}
        gigs={Array.isArray(gigs) ? gigs : []}
        user={user}
      />
    </DashboardLayout>
  );
}
