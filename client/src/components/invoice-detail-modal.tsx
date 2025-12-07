import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Download, Eye, Edit, Trash2, CreditCard, Mail, Loader2, Building2 } from "lucide-react";
import type { Invoice, PaymentMethod, Gig, User } from "@shared/schema";
import { format } from "date-fns";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertInvoiceSchema } from "@shared/schema";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { generateInvoicePDF } from "@/lib/generate-invoice-pdf";
import type { z } from "zod";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type InvoiceFormData = z.infer<typeof insertInvoiceSchema>;

interface InvoiceDetailModalProps {
  invoice: Invoice | null;
  isOpen: boolean;
  onClose: () => void;
  gigs?: Gig[];
  user?: User;
}

function formatPaymentDetailsForDisplay(method: PaymentMethod): { label: string; details: string[] } {
  switch (method.type) {
    case 'uk_bank':
      return {
        label: 'UK Bank Transfer',
        details: [
          `Account Name: ${method.accountName || method.label}`,
          `Sort Code: ${method.sortCode || 'N/A'}`,
          `Account Number: ${method.accountNumber ? '****' + method.accountNumber.slice(-4) : 'N/A'}`
        ]
      };
    case 'iban':
      return {
        label: 'International Bank Transfer (IBAN)',
        details: [
          `Account Name: ${method.accountName || method.label}`,
          `IBAN: ${method.iban ? method.iban.slice(0, 4) + '****' + method.iban.slice(-4) : 'N/A'}`,
          method.bic ? `BIC/SWIFT: ${method.bic}` : ''
        ].filter(Boolean)
      };
    case 'paypal':
      return {
        label: 'PayPal',
        details: [
          `PayPal Email: ${method.paypalEmail || 'N/A'}`
        ]
      };
    default:
      return {
        label: method.label,
        details: []
      };
  }
}

export function InvoiceDetailModal({ invoice, isOpen, onClose, gigs = [], user }: InvoiceDetailModalProps) {
  const [activeTab, setActiveTab] = useState<"preview" | "edit">("preview");
  const [isDownloading, setIsDownloading] = useState(false);
  const [generatingPaymentLink, setGeneratingPaymentLink] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const { toast } = useToast();

  const { data: paymentMethods = [] } = useQuery<PaymentMethod[]>({
    queryKey: ['/api/payment-methods'],
    enabled: isOpen,
  });

  const linkedPaymentMethod = paymentMethods.find(pm => pm.id === invoice?.paymentMethodId);

  const form = useForm<InvoiceFormData>({
    resolver: zodResolver(insertInvoiceSchema),
    defaultValues: {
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
    },
  });

  // Reset form when invoice changes or modal opens
  useEffect(() => {
    if (invoice && isOpen) {
      form.reset({
        clientName: invoice.clientName || "",
        clientEmail: invoice.clientEmail || "",
        clientAddress: invoice.clientAddress || "",
        clientPhone: invoice.clientPhone || "",
        issueDate: invoice.issueDate || format(new Date(), "yyyy-MM-dd"),
        dueDate: invoice.dueDate || format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), "yyyy-MM-dd"),
        amount: Number(invoice.amount) || 0,
        taxAmount: Number(invoice.taxAmount) || 0,
        paymentTerms: invoice.paymentTerms || "Net 30",
        notes: invoice.notes || "",
        status: invoice.status || "draft",
        gigId: invoice.gigId || null,
        paymentMethodId: invoice.paymentMethodId || null,
      });
      setActiveTab("preview");
    }
  }, [invoice?.id, isOpen, form]);

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<InvoiceFormData> }) =>
      apiRequest("PATCH", `/api/invoices/${id}`, data),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      await queryClient.refetchQueries({ queryKey: ["/api/invoices"] });
      toast({
        title: "Success",
        description: "Invoice updated successfully",
      });
      setActiveTab("preview");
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
    onSuccess: async () => {
      onClose();
      await queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      await queryClient.refetchQueries({ queryKey: ["/api/invoices"] });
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

  if (!invoice) return null;

  const handleDownload = async () => {
    try {
      setIsDownloading(true);
      generateInvoicePDF(invoice, paymentMethods);
    } catch (error) {
      console.error('Error generating PDF:', error);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleSubmit = (values: InvoiceFormData) => {
    updateMutation.mutate({ id: invoice.id, data: values });
  };

  const generatePaymentLink = async () => {
    setGeneratingPaymentLink(true);
    try {
      const response = await apiRequest("POST", `/api/invoices/${invoice.id}/generate-payment-link`);
      const data = await response.json();
      
      await navigator.clipboard.writeText(data.paymentLink);
      
      toast({
        title: "Payment link copied!",
        description: "The payment link has been copied to your clipboard.",
      });
      
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to generate payment link",
      });
    } finally {
      setGeneratingPaymentLink(false);
    }
  };

  const shareInvoiceViaEmail = async () => {
    const totalAmount = Number(invoice.totalAmount || invoice.amount || 0);
    let paymentLink = '';
    
    if (invoice.paymentToken) {
      paymentLink = `${window.location.origin}/pay/${invoice.paymentToken}`;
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

  const getPaymentDetails = (method: PaymentMethod) => {
    return formatPaymentDetailsForDisplay(method);
  };

  const totalAmount = Number(invoice.totalAmount || (Number(invoice.amount) + Number(invoice.taxAmount || 0)));

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader className="pb-4 border-b">
            <div className="flex items-center justify-between">
              <DialogTitle className="text-xl font-semibold">
                Invoice #{invoice.invoiceNumber}
              </DialogTitle>
              <div className="flex items-center gap-2">
                <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                  invoice.status === 'paid' ? 'bg-emerald-100 text-emerald-800' :
                  invoice.status === 'sent' ? 'bg-blue-100 text-blue-800' :
                  invoice.status === 'overdue' ? 'bg-red-100 text-red-800' :
                  invoice.status === 'merged' ? 'bg-purple-100 text-purple-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {invoice.status?.charAt(0).toUpperCase() + (invoice.status?.slice(1) || '')}
                </span>
              </div>
            </div>
          </DialogHeader>

          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "preview" | "edit")} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-4">
              <TabsTrigger value="preview" className="flex items-center gap-2">
                <Eye className="h-4 w-4" />
                Preview
              </TabsTrigger>
              <TabsTrigger value="edit" className="flex items-center gap-2">
                <Edit className="h-4 w-4" />
                Edit
              </TabsTrigger>
            </TabsList>

            <TabsContent value="preview" className="space-y-6">
              {/* Invoice Preview Content */}
              <div className="bg-white rounded-lg border p-6 space-y-6">
                {/* Header with Amount */}
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{invoice.clientName}</h3>
                    {invoice.clientEmail && (
                      <p className="text-sm text-gray-500">{invoice.clientEmail}</p>
                    )}
                    {invoice.clientAddress && (
                      <p className="text-sm text-gray-500 mt-1">{invoice.clientAddress}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-gray-900">£{totalAmount.toFixed(2)}</p>
                    <p className="text-sm text-gray-500">
                      Due: {invoice.dueDate ? format(new Date(invoice.dueDate), 'dd MMM yyyy') : 'Upon receipt'}
                    </p>
                  </div>
                </div>

                {/* Invoice Details Grid */}
                <div className="grid grid-cols-2 gap-4 py-4 border-t border-b">
                  <div>
                    <p className="text-xs text-gray-500 uppercase tracking-wide">Issue Date</p>
                    <p className="text-sm font-medium">{format(new Date(invoice.issueDate), 'dd MMM yyyy')}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 uppercase tracking-wide">Due Date</p>
                    <p className="text-sm font-medium">
                      {invoice.dueDate ? format(new Date(invoice.dueDate), 'dd MMM yyyy') : 'Upon receipt'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 uppercase tracking-wide">Subtotal</p>
                    <p className="text-sm font-medium">£{Number(invoice.amount).toFixed(2)}</p>
                  </div>
                  {invoice.taxAmount && Number(invoice.taxAmount) > 0 && (
                    <div>
                      <p className="text-xs text-gray-500 uppercase tracking-wide">Tax</p>
                      <p className="text-sm font-medium">£{Number(invoice.taxAmount).toFixed(2)}</p>
                    </div>
                  )}
                </div>

                {/* Notes */}
                {invoice.notes && (
                  <div>
                    <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Notes</p>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{invoice.notes}</p>
                  </div>
                )}

                {/* Payment Method */}
                {linkedPaymentMethod && (
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Building2 className="h-4 w-4 text-gray-500" />
                      <p className="text-xs text-gray-500 uppercase tracking-wide">Payment Details</p>
                    </div>
                    <p className="text-sm font-medium">{getPaymentDetails(linkedPaymentMethod).label}</p>
                    {getPaymentDetails(linkedPaymentMethod).details.map((detail, idx) => (
                      <p key={idx} className="text-sm text-gray-600">{detail}</p>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2 pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={handleDownload}
                  disabled={isDownloading}
                  data-testid="button-download-invoice"
                >
                  {isDownloading ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4 mr-2" />
                  )}
                  Download PDF
                </Button>
                
                {invoice.status !== 'paid' && invoice.status !== 'merged' && (
                  <>
                    <Button
                      variant="outline"
                      onClick={generatePaymentLink}
                      disabled={generatingPaymentLink}
                      className="text-violet-600 border-violet-200 hover:bg-violet-50"
                      data-testid="button-generate-payment-link"
                    >
                      {generatingPaymentLink ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <CreditCard className="h-4 w-4 mr-2" />
                      )}
                      Copy Payment Link
                    </Button>
                    <Button
                      variant="outline"
                      onClick={shareInvoiceViaEmail}
                      className="text-emerald-600 border-emerald-200 hover:bg-emerald-50"
                      data-testid="button-email-invoice"
                    >
                      <Mail className="h-4 w-4 mr-2" />
                      Email Invoice
                    </Button>
                  </>
                )}
                
                <Button
                  variant="outline"
                  onClick={() => setShowDeleteDialog(true)}
                  className="text-red-600 border-red-200 hover:bg-red-50 ml-auto"
                  data-testid="button-delete-invoice"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="edit" className="space-y-4">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="clientName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Client Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Client name" {...field} />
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
                            <Input type="email" placeholder="client@example.com" {...field} value={field.value || ""} />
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
                            <Input placeholder="Phone number" {...field} value={field.value || ""} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="clientAddress"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Client Address</FormLabel>
                          <FormControl>
                            <Input placeholder="Address" {...field} value={field.value || ""} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                            <Input type="date" {...field} value={field.value || ""} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FormField
                      control={form.control}
                      name="amount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Amount (£)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01" 
                              placeholder="0.00" 
                              {...field}
                              onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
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
                          <FormLabel>Tax Amount (£)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01" 
                              placeholder="0.00" 
                              {...field}
                              value={field.value || 0}
                              onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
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
                          <Select value={field.value || 'draft'} onValueChange={field.onChange}>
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
                    name="gigId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Link to Gig (Optional)</FormLabel>
                        <Select 
                          value={field.value?.toString() || "none"} 
                          onValueChange={(v) => field.onChange(v === "none" ? null : parseInt(v))}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a gig" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="none">No gig linked</SelectItem>
                            {gigs?.map((gig) => (
                              <SelectItem key={gig.id} value={gig.id.toString()}>
                                {gig.title} - {format(new Date(gig.date), 'dd MMM yyyy')}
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
                    name="paymentMethodId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Payment Method</FormLabel>
                        <Select 
                          value={field.value?.toString() || "none"} 
                          onValueChange={(v) => field.onChange(v === "none" ? null : parseInt(v))}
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
                                {pm.label} {pm.isDefault && "(Default)"}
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
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Notes</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Add notes or description" 
                            className="min-h-[100px]"
                            {...field} 
                            value={field.value || ""} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex gap-2 pt-4 border-t">
                    <Button
                      type="submit"
                      className="bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white"
                      disabled={updateMutation.isPending}
                    >
                      {updateMutation.isPending ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : null}
                      Save Changes
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setActiveTab("preview")}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </Form>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Invoice</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete invoice #{invoice.invoiceNumber}? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMutation.mutate(invoice.id)}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
