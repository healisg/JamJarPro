#!/usr/bin/env node
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const outputDir = path.join(process.cwd(), 'uploads', 'downloads');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

const outputPath = path.join(outputDir, 'musicians-tax-deduction-checklist.pdf');

const doc = new PDFDocument({
  size: 'A4',
  margins: { top: 50, bottom: 50, left: 55, right: 55 },
});

const stream = fs.createWriteStream(outputPath);
doc.pipe(stream);

const PURPLE = '#7c3aed';
const DARK = '#111827';
const MID = '#374151';
const LIGHT = '#6b7280';
const GREEN = '#16a34a';
const BG_PURPLE = '#faf5ff';

// Header band
doc.rect(0, 0, doc.page.width, 130).fill(PURPLE);

// Logo / title in header
doc.fillColor('#ffffff')
   .font('Helvetica-Bold')
   .fontSize(22)
   .text('JamJar Pro', 55, 32);

doc.fillColor('rgba(255,255,255,0.75)')
   .font('Helvetica')
   .fontSize(11)
   .text('Built for musicians, by musicians', 55, 58);

doc.fillColor('#ffffff')
   .font('Helvetica-Bold')
   .fontSize(17)
   .text("Musicians' Tax Deduction Checklist", 55, 82);

doc.fillColor('rgba(255,255,255,0.85)')
   .font('Helvetica')
   .fontSize(10)
   .text('Most commonly missed UK deductions for self-employed musicians', 55, 104);

// Body start
let y = 150;
const col1 = 55;
const colWidth = doc.page.width - 110;

// Intro
doc.fillColor(DARK)
   .font('Helvetica')
   .fontSize(10.5)
   .text(
     'As a self-employed musician in the UK, you can claim business expenses against your taxable income — reducing your Self Assessment tax bill. Many musicians miss deductions they are legally entitled to. Use this checklist before filing with HMRC.',
     col1, y, { width: colWidth, lineGap: 3 }
   );

y += 55;

// Section helper
function section(title, items, footnote) {
  // Check page space
  if (y > doc.page.height - 180) {
    doc.addPage();
    y = 55;
  }

  // Section header bar
  doc.rect(col1, y, colWidth, 26).fill(BG_PURPLE).stroke('#e9d5ff');
  doc.fillColor(PURPLE)
     .font('Helvetica-Bold')
     .fontSize(11)
     .text(title, col1 + 10, y + 7, { width: colWidth - 20 });

  y += 34;

  items.forEach(({ label, notes }) => {
    if (y > doc.page.height - 100) {
      doc.addPage();
      y = 55;
    }

    // Checkbox square
    doc.rect(col1, y + 1, 11, 11).stroke(LIGHT);

    // Label
    doc.fillColor(DARK)
       .font('Helvetica-Bold')
       .fontSize(10)
       .text(label, col1 + 18, y, { width: colWidth - 18 });

    const labelHeight = doc.heightOfString(label, { width: colWidth - 18, fontSize: 10 });

    if (notes) {
      doc.fillColor(LIGHT)
         .font('Helvetica')
         .fontSize(9)
         .text(notes, col1 + 18, y + labelHeight + 1, { width: colWidth - 18 });
      const notesHeight = doc.heightOfString(notes, { width: colWidth - 18, fontSize: 9 });
      y += labelHeight + notesHeight + 10;
    } else {
      y += labelHeight + 10;
    }
  });

  if (footnote) {
    doc.fillColor(GREEN)
       .font('Helvetica-Oblique')
       .fontSize(8.5)
       .text(footnote, col1 + 18, y, { width: colWidth - 18 });
    y += 18;
  }

  y += 8;
}

section('Travel & Mileage', [
  {
    label: 'Car mileage to gigs (HMRC approved rate)',
    notes: '45p per mile for first 10,000 miles, 25p thereafter. Keep a mileage log with dates, destinations and purpose.',
  },
  {
    label: 'Train, bus, tube and taxi fares to gigs',
    notes: 'Public transport to a performance venue is allowable. Keep all receipts or booking confirmations.',
  },
  {
    label: 'Parking charges at gig venues',
    notes: 'Parking costs incurred solely for business travel can be claimed.',
  },
  {
    label: 'Travel to rehearsals (not your regular rehearsal space)',
    notes: 'Travel to occasional or one-off rehearsal locations counts if it is not your regular place of work.',
  },
], '⚠ Commuting from home to a fixed regular venue (e.g. a residency) is NOT allowable.');

section('Musical Instruments & Equipment', [
  {
    label: 'Instrument purchase or repair costs',
    notes: 'Instruments used solely for performance are fully deductible as capital expenditure (Annual Investment Allowance).',
  },
  {
    label: 'Strings, reeds, sticks, drumheads and consumables',
    notes: 'Consumable accessories are 100% allowable in the year of purchase.',
  },
  {
    label: 'Amplifiers, PA systems, DI boxes, microphones',
    notes: 'Equipment used exclusively for performance can be claimed in full.',
  },
  {
    label: 'Instrument cases, stands, straps and accessories',
    notes: 'Accessories that are solely for business use are deductible.',
  },
  {
    label: 'Equipment hire / backline rental',
    notes: 'Temporary equipment hire for specific gigs is deductible.',
  },
], null);

section('Home Studio & Workspace', [
  {
    label: 'A proportion of home broadband costs',
    notes: 'If you use broadband for professional purposes (online bookings, promotion, online sessions), claim the business-use proportion.',
  },
  {
    label: 'Home studio equipment (interfaces, monitors, DAW software)',
    notes: 'Exclusively professional-use studio gear is fully claimable.',
  },
  {
    label: 'Software subscriptions (DAW, notation, backing tracks)',
    notes: 'Annual or monthly subscriptions to professional music software are allowable.',
  },
  {
    label: 'Home-use proportion (if you have a dedicated music room)',
    notes: 'Use a fair proportion — e.g. 1 room out of 5 = 20% of relevant bills. HMRC accepts simplified flat-rate calculations too.',
  },
], '⚠ Claiming a room exclusively for business may affect CGT on your home. Seek advice if in doubt.');

section('Unions, Professional Bodies & Insurance', [
  {
    label: 'Musicians\' Union membership fees',
    notes: 'Annual MU subscription is fully deductible as a professional association fee.',
  },
  {
    label: 'ISM (Incorporated Society of Musicians) membership',
    notes: 'Fully deductible professional body membership.',
  },
  {
    label: 'Equity or PRS / PPL registration fees',
    notes: 'Professional registrations required for your trade are allowable.',
  },
  {
    label: 'Public liability insurance for performances',
    notes: 'Venue-required or professional PLI is a legitimate business expense.',
  },
  {
    label: 'Instrument insurance',
    notes: 'Insurance on professional instruments used for performance is deductible.',
  },
], null);

section('Professional Development & Marketing', [
  {
    label: 'Music lessons, masterclasses, and workshops',
    notes: 'Costs to maintain or develop existing professional skills are allowable. Training in a new trade is NOT.',
  },
  {
    label: 'Music books, scores, and sheet music',
    notes: 'Reference material used for professional purposes can be claimed.',
  },
  {
    label: 'Website design, hosting, and domain fees',
    notes: 'Professional website costs are fully deductible.',
  },
  {
    label: 'Recording, mixing, and mastering for promotional material',
    notes: 'Studio costs for demos, EPKs, or promotional recordings are business expenses.',
  },
  {
    label: 'Professional photographs and press pack design',
    notes: 'Promotional photography and graphic design for your music career are allowable.',
  },
  {
    label: 'Social media advertising and promotion',
    notes: 'Paid social media ads used to promote performances or recordings are deductible.',
  },
], null);

section('Stage Clothing & Costume', [
  {
    label: 'Stage costumes that are not suitable for everyday wear',
    notes: 'Specialist stage wear — theatrical costumes, uniforms, or distinctive performance clothing — is allowable.',
  },
], '⚠ Generic smart/casual clothing you could wear outside work (suits, black trousers) is NOT allowable — even if required by the venue.');

section('Accountancy & Professional Services', [
  {
    label: 'Accountant or bookkeeper fees',
    notes: 'Fees paid to prepare your Self Assessment return or manage your accounts are deductible.',
  },
  {
    label: 'Bank charges on a dedicated business account',
    notes: 'Monthly or transaction fees for a business bank account can be claimed.',
  },
  {
    label: 'Contract review by a solicitor or music lawyer',
    notes: 'Legal fees for reviewing a performance contract or management agreement are allowable.',
  },
], null);

// Footer strip
const footerY = doc.page.height - 48;
doc.rect(0, footerY, doc.page.width, 48).fill('#1f2937');

doc.fillColor('#ffffff')
   .font('Helvetica-Bold')
   .fontSize(9)
   .text('JamJar Pro — jamjarpro.com', col1, footerY + 10);

doc.fillColor('rgba(255,255,255,0.55)')
   .font('Helvetica')
   .fontSize(8.5)
   .text('This checklist is for guidance only and is not professional tax advice. Always verify with HMRC or a qualified accountant.', col1, footerY + 24, { width: colWidth });

doc.end();

stream.on('finish', () => {
  console.log('PDF generated at:', outputPath);
});

stream.on('error', (err) => {
  console.error('Error generating PDF:', err);
  process.exit(1);
});
