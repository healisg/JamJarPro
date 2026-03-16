import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, X } from "lucide-react";
import type { Invoice, PaymentMethod } from "@shared/schema";
import { format } from "date-fns";

interface InvoicePreviewProps {
  invoice: Invoice | null;
  isOpen: boolean;
  onClose: () => void;
  onDownload?: (invoice: Invoice) => void;
  userInfo?: {
    username: string;
    email: string;
    phone?: string | null;
    address?: string | null;
    city?: string | null;
    state?: string | null;
    zip?: string | null;
    country?: string | null;
    taxId?: string | null;
    paymentEmail?: string | null;
  };
  paymentMethods?: PaymentMethod[];
  allInvoices?: Invoice[];
}

export function InvoicePreview({
  invoice,
  isOpen,
  onClose,
  onDownload,
  userInfo,
  paymentMethods,
  allInvoices,
}: InvoicePreviewProps) {
  if (!invoice) return null;

  const fmt = (d: string | Date) => {
    try { return format(new Date(d), 'dd/MMM/yyyy'); } catch { return String(d); }
  };

  const fmtCurrency = (v: string | number | null | undefined) =>
    `£${Number(v || 0).toFixed(2)}`;

  // Build line items — merged or single
  type LineItem = { description: string; reference?: string; price: number; qty: number; total: number };
  let lineItems: LineItem[] = [];

  if (invoice.mergedFromInvoiceIds && Array.isArray(allInvoices)) {
    const ids = invoice.mergedFromInvoiceIds.split(',').map((s: string) => s.trim());
    const subs = allInvoices.filter((inv: Invoice) => ids.includes(String(inv.id)));
    if (subs.length > 0) {
      lineItems = subs.map((sub: Invoice) => ({
        description: sub.notes
          ? `Invoice for performance: ${sub.notes}`
          : `Invoice for performance: ${sub.clientName}`,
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

  const subtotal = lineItems.reduce((s, i) => s + i.total, 0);
  const taxAmt = Number(invoice.taxAmount || 0);
  const grandTotal = subtotal + taxAmt;

  const methods = Array.isArray(paymentMethods) ? paymentMethods : [];
  const pm = methods.find(m => m.isDefault) || methods[0];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-0">
        <DialogHeader className="p-5 pb-4 border-b sticky top-0 bg-white z-10">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-base">Invoice Preview — {invoice.invoiceNumber}</DialogTitle>
            <div className="flex gap-2">
              {onDownload && (
                <Button onClick={() => onDownload(invoice)} variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  Download PDF
                </Button>
              )}
              <Button onClick={onClose} variant="ghost" size="sm">
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </DialogHeader>

        {/* Invoice body — mirrors PDF layout */}
        <div className="p-8 bg-gray-50">
          <div className="max-w-2xl mx-auto bg-white border border-gray-200 shadow-sm font-sans text-sm">
            <div className="p-10">

              {/* ── HEADER ── */}
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 leading-tight">INVOICE</h1>
                  <p className="text-gray-500 text-xs mt-1"># {invoice.invoiceNumber}</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-gray-900">JamJar Pro</p>
                  <p className="text-xs text-gray-500">Professional Music Services</p>
                  <p className="text-xs text-gray-400">www.jamjarpro.com</p>
                </div>
              </div>

              <hr className="border-gray-200 mb-6" />

              {/* ── CLIENT / INVOICE DETAILS ── */}
              <div className="grid grid-cols-2 gap-6 mb-8">
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-gray-400 mb-2">Invoice To</p>
                  <p className="font-bold text-gray-900 text-base">{invoice.clientName}</p>
                  {invoice.clientPhone && (
                    <p className="text-gray-500 text-xs mt-1">T: {invoice.clientPhone}</p>
                  )}
                  {invoice.clientEmail && (
                    <p className="text-gray-500 text-xs">M: {invoice.clientEmail}</p>
                  )}
                  {invoice.clientAddress && (
                    <p className="text-gray-500 text-xs mt-1 whitespace-pre-line">{invoice.clientAddress}</p>
                  )}
                </div>

                <div className="space-y-2">
                  {[
                    ['Invoice Number :', invoice.invoiceNumber],
                    ['Invoice Date :', fmt(invoice.issueDate)],
                    ['Due Date :', fmt(invoice.dueDate)],
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between text-xs">
                      <span className="text-gray-500">{label}</span>
                      <span className="font-semibold text-gray-900">{value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* ── ITEMS TABLE ── */}
              <table className="w-full text-xs mb-6 border-collapse">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="text-left py-2 px-2 text-gray-500 font-semibold uppercase tracking-wide w-[55%]">
                      Item Description
                    </th>
                    <th className="text-left py-2 px-1 text-gray-500 font-semibold uppercase tracking-wide">
                      Price
                    </th>
                    <th className="text-left py-2 px-1 text-gray-500 font-semibold uppercase tracking-wide">
                      Qty
                    </th>
                    <th className="text-right py-2 px-2 text-gray-500 font-semibold uppercase tracking-wide">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {lineItems.map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-3 px-2 text-gray-800 align-top">
                        <p>{item.description}</p>
                        {item.reference && (
                          <p className="text-gray-400 text-[11px] mt-0.5">Reference: {item.reference}</p>
                        )}
                      </td>
                      <td className="py-3 px-1 text-gray-700 align-top">{fmtCurrency(item.price)}</td>
                      <td className="py-3 px-1 text-gray-700 align-top">{item.qty}</td>
                      <td className="py-3 px-2 text-gray-800 font-medium text-right align-top">
                        {fmtCurrency(item.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* ── TOTALS ── */}
              <div className="flex justify-end mb-8">
                <div className="w-56 space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Sub Total</span>
                    <span className="text-gray-800">{fmtCurrency(subtotal)}</span>
                  </div>
                  {taxAmt > 0 && (
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Tax</span>
                      <span className="text-gray-800">{fmtCurrency(taxAmt)}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-gray-300">
                    <span className="font-bold text-gray-900 text-sm">GRAND TOTAL</span>
                    <span className="font-bold text-gray-900 text-sm">{fmtCurrency(grandTotal)}</span>
                  </div>
                </div>
              </div>

              {/* ── PAYMENT METHODS ── */}
              {pm && (
                <div className="mb-6">
                  <p className="font-semibold text-gray-900 mb-2 text-sm">Payment Methods</p>
                  {pm.type === 'uk_bank' && (
                    <div className="text-xs text-gray-600 space-y-0.5">
                      <p className="font-medium text-gray-800">Bank Transfer</p>
                      {pm.accountName && <p>Account Name: {pm.accountName}</p>}
                      {pm.sortCode && <p>Sort Code: {pm.sortCode}</p>}
                      {pm.accountNumber && <p>Account Number: {pm.accountNumber}</p>}
                    </div>
                  )}
                  {pm.type === 'iban' && (
                    <div className="text-xs text-gray-600 space-y-0.5">
                      <p className="font-medium text-gray-800">Bank Transfer (IBAN)</p>
                      {pm.iban && <p>IBAN: {pm.iban}</p>}
                      {pm.bic && <p>BIC: {pm.bic}</p>}
                    </div>
                  )}
                  {pm.type === 'paypal' && (
                    <div className="text-xs text-gray-600">
                      <p className="font-medium text-gray-800">PayPal</p>
                      {pm.paypalEmail && <p>Pay via PayPal to {pm.paypalEmail}</p>}
                    </div>
                  )}
                </div>
              )}

              {/* ── THANK YOU ── */}
              <p className="text-xs text-gray-700 mb-8">Thank you for your business!</p>

              {/* ── FOOTER ── */}
              <hr className="border-gray-200 mb-3" />
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[11px] font-semibold text-gray-800">Terms & Condition:</p>
                  <p className="text-[10px] text-gray-500">{invoice.paymentTerms || 'Net 30'}</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-bold text-gray-800">JamJar Pro</p>
                  <p className="text-[10px] text-gray-500">Professional Music Services</p>
                </div>
              </div>

            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
