import jsPDF from "jspdf";
import { format } from "date-fns";
import type { Invoice, PaymentMethod } from "@shared/schema";

export function generateInvoicePDF(invoice: Invoice, paymentMethods: PaymentMethod[] = []) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;
  const pageHeight = doc.internal.pageSize.height;
  const margin = 20;
  const pageBottomMargin = pageHeight - 45;

  const darkColor = { r: 40, g: 40, b: 40 };
  const grayColor = { r: 100, g: 100, b: 100 };
  const lightGray = { r: 245, g: 245, b: 245 };

  const colDesc = margin;
  const colPrice = pageWidth - 100;
  const colQty = pageWidth - 60;
  const colTotal = pageWidth - margin;

  let currentPage = 1;

  const drawHeader = () => {
    doc.setFillColor(240, 240, 242);
    doc.rect(0, 0, pageWidth, 55, 'F');

    doc.setFontSize(28);
    doc.setTextColor(darkColor.r, darkColor.g, darkColor.b);
    doc.setFont('helvetica', 'bold');
    const invoiceText = 'I N V O I C E';
    doc.text(invoiceText, margin, 25);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(grayColor.r, grayColor.g, grayColor.b);
    doc.text(`# ${invoice.invoiceNumber}`, margin, 35);
    doc.setDrawColor(grayColor.r, grayColor.g, grayColor.b);
    doc.line(margin + 35, 33, margin + 80, 33);

    doc.setFontSize(18);
    doc.setTextColor(darkColor.r, darkColor.g, darkColor.b);
    doc.setFont('helvetica', 'bold');
    doc.text('JamJar Pro', pageWidth - margin, 22, { align: 'right' });
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(grayColor.r, grayColor.g, grayColor.b);
    doc.text('Professional Music Services', pageWidth - margin, 30, { align: 'right' });
    doc.text('www.jamjarpro.com', pageWidth - margin, 36, { align: 'right' });

    if (invoice.status === 'paid') {
      doc.setFillColor(34, 197, 94);
      doc.roundedRect(pageWidth - margin - 30, 42, 30, 10, 2, 2, 'F');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.text('PAID', pageWidth - margin - 15, 48.5, { align: 'center' });
    }
  };

  const drawTableHeader = (y: number): number => {
    doc.setFillColor(lightGray.r, lightGray.g, lightGray.b);
    doc.rect(margin, y - 5, pageWidth - (margin * 2), 12, 'F');

    doc.setFontSize(9);
    doc.setTextColor(darkColor.r, darkColor.g, darkColor.b);
    doc.setFont('helvetica', 'bold');
    doc.text('ITEM DESCRIPTION', colDesc + 5, y + 3);
    doc.text('PRICE', colPrice, y + 3, { align: 'right' });
    doc.text('QTY', colQty, y + 3, { align: 'right' });
    doc.text('TOTAL', colTotal, y + 3, { align: 'right' });

    return y + 15;
  };

  const drawContinuationHeader = (): number => {
    doc.setFillColor(240, 240, 242);
    doc.rect(0, 0, pageWidth, 30, 'F');

    doc.setFontSize(12);
    doc.setTextColor(darkColor.r, darkColor.g, darkColor.b);
    doc.setFont('helvetica', 'bold');
    doc.text(`INVOICE ${invoice.invoiceNumber} (continued)`, margin, 18);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(grayColor.r, grayColor.g, grayColor.b);
    doc.text(`Page ${currentPage}`, pageWidth - margin, 18, { align: 'right' });

    return drawTableHeader(40);
  };

  const checkPageBreak = (yPos: number, requiredSpace: number): number => {
    if (yPos + requiredSpace > pageBottomMargin) {
      doc.addPage();
      currentPage++;
      return drawContinuationHeader();
    }
    return yPos;
  };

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

  drawHeader();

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

  yPos = Math.max(yPos, rightY) + 20;
  yPos = drawTableHeader(yPos);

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

  const descMaxWidth = colPrice - colDesc - 30;

  items.forEach((item, index) => {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    const titleLines = wrapText(item.title, descMaxWidth);
    
    doc.setFontSize(7);
    doc.setFont('helvetica', 'italic');
    const descLines = wrapText(item.description, descMaxWidth);
    
    const lineHeight = 4;
    const titleHeight = titleLines.length * lineHeight;
    const descHeight = descLines.length * (lineHeight - 0.5);
    const rowHeight = Math.max(18, titleHeight + descHeight + 8);

    yPos = checkPageBreak(yPos, rowHeight);

    if (index % 2 === 1) {
      doc.setFillColor(250, 250, 250);
      doc.rect(margin, yPos - 5, pageWidth - (margin * 2), rowHeight, 'F');
    }

    doc.setFontSize(9);
    doc.setTextColor(darkColor.r, darkColor.g, darkColor.b);
    doc.setFont('helvetica', 'bold');
    let titleY = yPos;
    titleLines.forEach((line) => {
      doc.text(line, colDesc + 5, titleY);
      titleY += lineHeight;
    });

    doc.setFontSize(7);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(grayColor.r, grayColor.g, grayColor.b);
    let descY = titleY + 1;
    descLines.forEach((line) => {
      doc.text(line, colDesc + 5, descY);
      descY += lineHeight - 0.5;
    });

    const valuesY = yPos + (rowHeight / 2) - 5;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(darkColor.r, darkColor.g, darkColor.b);
    doc.text(`£${item.price.toFixed(2)}`, colPrice, valuesY, { align: 'right' });
    doc.text(item.qty.toString(), colQty, valuesY, { align: 'right' });
    doc.text(`£${item.total.toFixed(2)}`, colTotal, valuesY, { align: 'right' });

    yPos += rowHeight;
  });

  yPos = checkPageBreak(yPos, 80);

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

  yPos += 12;
  doc.setFillColor(darkColor.r, darkColor.g, darkColor.b);
  doc.rect(totalsLabelX - 15, yPos - 6, pageWidth - totalsLabelX + 15 - margin + 5, 14, 'F');

  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text('GRAND TOTAL', totalsLabelX - 5, yPos + 3);
  doc.text(`£${serviceAmount.toFixed(2)}`, totalsValueX, yPos + 3, { align: 'right' });

  yPos += 25;
  const linkedPaymentMethod = paymentMethods.find(pm => pm.id === invoice.paymentMethodId);

  yPos = checkPageBreak(yPos, 40);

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

  const footerY = pageHeight - 35;
  
  doc.setFontSize(11);
  doc.setTextColor(darkColor.r, darkColor.g, darkColor.b);
  doc.setFont('helvetica', 'bold');
  doc.text('Thank you for your business!', margin, footerY);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('Terms & Condition:', margin, footerY + 8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(grayColor.r, grayColor.g, grayColor.b);
  const terms = invoice.paymentTerms ? `Payment due ${invoice.paymentTerms.toLowerCase()}.` : 'Payment due upon receipt.';
  doc.text(terms, margin, footerY + 13);

  doc.setFontSize(10);
  doc.setTextColor(darkColor.r, darkColor.g, darkColor.b);
  doc.setFont('helvetica', 'bold');
  doc.text('JamJar Pro', pageWidth - margin, footerY + 5, { align: 'right' });
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(grayColor.r, grayColor.g, grayColor.b);
  doc.text('Professional Music Services', pageWidth - margin, footerY + 10, { align: 'right' });

  doc.save(`invoice-${invoice.invoiceNumber}.pdf`);
}
