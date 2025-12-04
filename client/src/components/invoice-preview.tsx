import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, X, Building2, CreditCard, Mail } from "lucide-react";
import type { Invoice, PaymentMethod } from "@shared/schema";
import { format } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

interface InvoicePreviewProps {
  invoice: Invoice | null;
  isOpen: boolean;
  onClose: () => void;
  userInfo?: {
    username: string;
    email: string;
    phone?: string | null;
    address?: string | null;
    city?: string | null;
    state?: string | null;
    zip?: string | null;
  };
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

function formatPaymentDetailsForPDF(method: PaymentMethod): { label: string; details: string[] } {
  switch (method.type) {
    case 'uk_bank':
      return {
        label: 'UK Bank Transfer',
        details: [
          `Account Name: ${method.accountName || method.label}`,
          `Sort Code: ${method.sortCode || 'N/A'}`,
          `Account Number: ${method.accountNumber || 'N/A'}`
        ]
      };
    case 'iban':
      return {
        label: 'International Bank Transfer (IBAN)',
        details: [
          `Account Name: ${method.accountName || method.label}`,
          `IBAN: ${method.iban || 'N/A'}`,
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

export function InvoicePreview({ invoice, isOpen, onClose, userInfo }: InvoicePreviewProps) {
  const previewRef = useRef<HTMLDivElement>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [showFullDetails, setShowFullDetails] = useState(false);
  
  const { data: paymentMethods = [] } = useQuery<PaymentMethod[]>({
    queryKey: ['/api/payment-methods'],
    enabled: isOpen && !!invoice?.paymentMethodId,
  });

  const linkedPaymentMethod = paymentMethods.find(pm => pm.id === invoice?.paymentMethodId);
  
  const getPaymentDetails = (method: PaymentMethod) => {
    return showFullDetails 
      ? formatPaymentDetailsForPDF(method) 
      : formatPaymentDetailsForDisplay(method);
  };

  if (!invoice) return null;

  const handleDownload = async () => {
    if (!previewRef.current) return;
    
    try {
      setIsDownloading(true);
      
      setShowFullDetails(true);
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const canvas = await html2canvas(previewRef.current, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff'
      });
      
      const imgData = canvas.toDataURL('image/png');
      
      const pageWidth = 210;
      const pageHeight = 297;
      
      const imgWidth = pageWidth;
      const imgHeight = (canvas.height * pageWidth) / canvas.width;
      
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      
      let heightLeft = imgHeight;
      let position = 0;
      
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
      
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }
      
      const filename = `invoice-${invoice.invoiceNumber}.pdf`;
      pdf.save(filename);
    } catch (error) {
      console.error('Error generating PDF:', error);
    } finally {
      setShowFullDetails(false);
      setIsDownloading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-0">
        <DialogHeader className="p-6 pb-4 border-b sticky top-0 bg-white z-10">
          <div className="flex items-center justify-between">
            <DialogTitle>Invoice Preview - {invoice.invoiceNumber}</DialogTitle>
            <div className="flex gap-2">
              <Button 
                onClick={handleDownload} 
                variant="outline" 
                size="sm"
                data-testid="button-download-invoice-preview"
                disabled={isDownloading}
              >
                <Download className="h-4 w-4 mr-2" />
                {isDownloading ? 'Generating...' : 'Download PDF'}
              </Button>
              <Button 
                onClick={onClose} 
                variant="ghost" 
                size="sm"
                data-testid="button-close-preview"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="p-8 bg-white" data-testid="invoice-preview-content" ref={previewRef}>
          <div className="max-w-3xl mx-auto bg-white border border-gray-200 shadow-sm">
            <div className="p-12">
              <div className="flex justify-between items-start mb-12">
                <div>
                  <h1 className="text-4xl font-bold text-gray-900 mb-2">INVOICE</h1>
                  <div className="text-sm text-gray-600">
                    <p className="font-semibold text-gray-900">{invoice.invoiceNumber}</p>
                  </div>
                </div>
                
                <div className="text-right">
                  <div className="text-2xl font-bold text-gray-900 mb-2">JamJar Pro</div>
                  {userInfo && (
                    <div className="text-sm text-gray-600 space-y-1">
                      <p className="font-medium text-gray-900">{userInfo.username}</p>
                      <p>{userInfo.email}</p>
                      {userInfo.phone && <p>{userInfo.phone}</p>}
                      {userInfo.address && (
                        <>
                          <p>{userInfo.address}</p>
                          <p>
                            {[userInfo.city, userInfo.state, userInfo.zip]
                              .filter(Boolean)
                              .join(', ')}
                          </p>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-8 mb-12">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide mb-3">
                    Bill To
                  </h3>
                  <div className="text-sm text-gray-600 space-y-1">
                    <p className="font-semibold text-gray-900 text-base">{invoice.clientName}</p>
                    {invoice.clientEmail && <p>{invoice.clientEmail}</p>}
                    {invoice.clientPhone && <p>{invoice.clientPhone}</p>}
                    {invoice.clientAddress && <p className="mt-2">{invoice.clientAddress}</p>}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide mb-3">
                    Invoice Details
                  </h3>
                  <div className="text-sm space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Issue Date:</span>
                      <span className="font-medium text-gray-900">
                        {invoice.issueDate ? format(new Date(invoice.issueDate), 'MMM dd, yyyy') : 'N/A'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Due Date:</span>
                      <span className="font-medium text-gray-900">
                        {invoice.dueDate ? format(new Date(invoice.dueDate), 'MMM dd, yyyy') : 'N/A'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Payment Terms:</span>
                      <span className="font-medium text-gray-900">{invoice.paymentTerms || 'Net 30'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Status:</span>
                      <span className={`font-semibold ${
                        invoice.status === 'paid' ? 'text-green-600' :
                        invoice.status === 'sent' ? 'text-blue-600' :
                        invoice.status === 'overdue' ? 'text-red-600' :
                        'text-gray-600'
                      }`}>
                        {invoice.status ? invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1) : 'Draft'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mb-12">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b-2 border-gray-900">
                      <th className="text-left py-4 text-sm font-semibold text-gray-900 uppercase tracking-wide">
                        Description
                      </th>
                      <th className="text-right py-4 text-sm font-semibold text-gray-900 uppercase tracking-wide">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-gray-200">
                      <td className="py-4 text-gray-900">
                        Professional Services
                      </td>
                      <td className="text-right py-4 text-gray-900 font-medium">
                        £{parseFloat(invoice.amount).toFixed(2)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end mb-12">
                <div className="w-64 space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Subtotal:</span>
                    <span className="font-medium text-gray-900">
                      £{parseFloat(invoice.amount).toFixed(2)}
                    </span>
                  </div>
                  {parseFloat(invoice.taxAmount || '0') > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Tax:</span>
                      <span className="font-medium text-gray-900">
                        £{parseFloat(invoice.taxAmount || '0').toFixed(2)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between pt-3 border-t-2 border-gray-900">
                    <span className="text-lg font-bold text-gray-900">Total:</span>
                    <span className="text-lg font-bold text-gray-900">
                      £{parseFloat(invoice.totalAmount).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {invoice.notes && (
                <div className="border-t border-gray-200 pt-8">
                  <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide mb-3">
                    Notes
                  </h3>
                  <p className="text-sm text-gray-600 whitespace-pre-wrap">{invoice.notes}</p>
                </div>
              )}

              {linkedPaymentMethod && (
                <div className="border-t border-gray-200 pt-8 mt-8" data-testid="payment-details-section">
                  <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide mb-3 flex items-center gap-2">
                    {linkedPaymentMethod.type === 'uk_bank' && <Building2 className="h-4 w-4" />}
                    {linkedPaymentMethod.type === 'iban' && <CreditCard className="h-4 w-4" />}
                    {linkedPaymentMethod.type === 'paypal' && <Mail className="h-4 w-4" />}
                    Payment Details
                  </h3>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="text-sm font-medium text-gray-900 mb-2">
                      {getPaymentDetails(linkedPaymentMethod).label}
                    </p>
                    <div className="text-sm text-gray-600 space-y-1">
                      {getPaymentDetails(linkedPaymentMethod).details.map((detail, index) => (
                        <p key={index}>{detail}</p>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-12 pt-8 border-t border-gray-200">
                <p className="text-xs text-gray-500 text-center">
                  Thank you for your business! Payment is due by {invoice.dueDate ? format(new Date(invoice.dueDate), 'MMMM dd, yyyy') : 'the due date'}.
                </p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
