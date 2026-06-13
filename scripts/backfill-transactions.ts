/**
 * Ledger Spine — One-off backfill script
 *
 * Migrates existing financial records into the `transactions` table:
 *   - expenses            → direction:out  kind:expense
 *   - invoices (paid)     → direction:in   kind:income
 *   - gig_member_payments → direction:out  kind:band_payout
 *
 * Usage:
 *   npx tsx scripts/backfill-transactions.ts
 *
 * Pass --force to re-run even if imported transactions already exist.
 * Prints a reconciliation report to stdout.
 * Exits non-zero if the grand-total does not tie out.
 */

import "dotenv/config";
import { Pool } from "pg";
import { EXPENSE_CATEGORY_MAP } from "../shared/hmrcCategories";

const FORCE = process.argv.includes("--force");

if (!process.env.DATABASE_URL) {
  console.error("ERROR: DATABASE_URL is not set.");
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// ── Tax year derivation (6 April UK boundary) ──────────────────────────────
function deriveTaxYear(txnDate: Date): string {
  const y = txnDate.getFullYear();
  const m = txnDate.getMonth() + 1;
  const d = txnDate.getDate();
  if (m > 4 || (m === 4 && d >= 6)) {
    return `${y}-${String(y + 1).slice(-2)}`;
  }
  return `${y - 1}-${String(y).slice(-2)}`;
}

// ── Money helpers ──────────────────────────────────────────────────────────
function toPence(numericStr: string | null | undefined): number {
  if (!numericStr) return 0;
  return Math.round(parseFloat(numericStr) * 100);
}

function toGBP(pence: number): string {
  return `£${(pence / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
}

// ── Reconciliation state ───────────────────────────────────────────────────
interface ReconcSection {
  label: string;
  kind: string;
  oldTotalPence: number;
  newTotalPence: number;
  rowsMigrated: number;
}

interface FlagGroup {
  oldCategory: string;
  hmrcCategory: string;
  reason: string;
  rowIds: number[];
  totalPence: number;
}

// ── Main ───────────────────────────────────────────────────────────────────
async function main() {
  const client = await pool.connect();

  try {
    // Guard: abort if already backfilled (unless --force)
    const { rows: existing } = await client.query<{ cnt: string }>(
      `SELECT count(*) AS cnt FROM transactions WHERE source = 'import'`
    );
    const existingCount = parseInt(existing[0].cnt, 10);

    if (existingCount > 0 && !FORCE) {
      console.error(
        `\nABORTED: ${existingCount} import-sourced transactions already exist in the ledger.`
      );
      console.error(
        "Run with --force to delete and re-import them, or verify the existing data is correct.\n"
      );
      process.exit(1);
    }

    if (existingCount > 0 && FORCE) {
      console.log(`--force: deleting ${existingCount} previously imported transactions…`);
      await client.query(`DELETE FROM transactions WHERE source = 'import'`);
    }

    await client.query("BEGIN");

    const sections: ReconcSection[] = [];
    const flagGroups: Map<string, FlagGroup> = new Map();

    // ── 1. Expenses ─────────────────────────────────────────────────────────
    const { rows: expenseRows } = await client.query<{
      id: number;
      user_id: number;
      gig_id: number | null;
      title: string;
      amount: string;
      date: string;
      category: string | null;
      receipt: string | null;
    }>(
      `SELECT id, user_id, gig_id, title, amount, date, category, receipt FROM expenses`
    );

    let expOldPence = 0;
    let expNewPence = 0;

    for (const e of expenseRows) {
      const amountMinor = toPence(e.amount);
      expOldPence += Math.round(parseFloat(e.amount) * 100);

      const rawCat = e.category ?? "other";
      const mapping = EXPENSE_CATEGORY_MAP[rawCat] ?? EXPENSE_CATEGORY_MAP["other"];
      const txnDate = new Date(e.date);
      const taxYear = deriveTaxYear(txnDate);

      await client.query(
        `INSERT INTO transactions
           (user_id, gig_id, direction, kind, category, amount_minor, currency,
            txn_date, tax_year, description, counterparty_type, source,
            receipt_url, needs_category_review, review_reason, status,
            created_at, updated_at)
         VALUES ($1,$2,'out','expense',$3,$4,'GBP',$5,$6,$7,'none','import',$8,$9,$10,'confirmed',NOW(),NOW())`,
        [
          e.user_id,
          e.gig_id ?? null,
          mapping.hmrcCategory,
          amountMinor,
          e.date,
          taxYear,
          e.title,
          e.receipt ?? null,
          mapping.needsReview,
          mapping.reviewReason ?? null,
        ]
      );

      expNewPence += amountMinor;

      if (mapping.needsReview) {
        const key = rawCat;
        if (!flagGroups.has(key)) {
          flagGroups.set(key, {
            oldCategory: rawCat,
            hmrcCategory: mapping.hmrcCategory,
            reason: mapping.reviewReason!,
            rowIds: [],
            totalPence: 0,
          });
        }
        const grp = flagGroups.get(key)!;
        grp.rowIds.push(e.id);
        grp.totalPence += amountMinor;
      }
    }

    sections.push({
      label: "expenses → transactions (kind:expense, direction:out)",
      kind: "expense",
      oldTotalPence: expOldPence,
      newTotalPence: expNewPence,
      rowsMigrated: expenseRows.length,
    });

    // ── 2. Invoices (paid) ──────────────────────────────────────────────────
    const { rows: invoiceRows } = await client.query<{
      id: number;
      user_id: number;
      gig_id: number | null;
      client_id: number | null;
      invoice_number: string;
      total_amount: string;
      paid_date: string | null;
      issue_date: string;
    }>(
      `SELECT id, user_id, gig_id, client_id, invoice_number, total_amount,
              paid_date, issue_date
       FROM invoices WHERE status = 'paid'`
    );

    let invOldPence = 0;
    let invNewPence = 0;

    for (const inv of invoiceRows) {
      const amountMinor = toPence(inv.total_amount);
      invOldPence += Math.round(parseFloat(inv.total_amount) * 100);

      const dateStr = inv.paid_date
        ? inv.paid_date.split("T")[0]
        : inv.issue_date;
      const txnDate = new Date(dateStr);
      const taxYear = deriveTaxYear(txnDate);

      await client.query(
        `INSERT INTO transactions
           (user_id, gig_id, direction, kind, category, amount_minor, currency,
            txn_date, tax_year, description, counterparty_type, counterparty_id,
            source, invoice_id, needs_category_review, status, created_at, updated_at)
         VALUES ($1,$2,'in','income','turnover',$3,'GBP',$4,$5,$6,'client',$7,'import',$8,false,'confirmed',NOW(),NOW())`,
        [
          inv.user_id,
          inv.gig_id ?? null,
          amountMinor,
          dateStr,
          taxYear,
          `Invoice ${inv.invoice_number}`,
          inv.client_id ?? null,
          inv.id,
        ]
      );

      invNewPence += amountMinor;
    }

    sections.push({
      label: "invoices (status=paid) → transactions (kind:income, direction:in)",
      kind: "income",
      oldTotalPence: invOldPence,
      newTotalPence: invNewPence,
      rowsMigrated: invoiceRows.length,
    });

    // ── 3. Gig member payments (paid) ───────────────────────────────────────
    // JOIN gigs to get user_id (gigMemberPayments has no user_id column directly)
    const { rows: paymentRows } = await client.query<{
      id: number;
      gig_id: number;
      user_id: number;
      band_member_id: number | null;
      name: string;
      agreed_fee: string;
      paid_date: string | null;
    }>(
      `SELECT gmp.id, gmp.gig_id, g.user_id, gmp.band_member_id,
              gmp.name, gmp.agreed_fee, gmp.paid_date
       FROM gig_member_payments gmp
       JOIN gigs g ON gmp.gig_id = g.id
       WHERE gmp.is_paid = true`
    );

    let payOldPence = 0;
    let payNewPence = 0;

    for (const p of paymentRows) {
      const amountMinor = toPence(p.agreed_fee);
      payOldPence += Math.round(parseFloat(p.agreed_fee) * 100);

      const dateStr = p.paid_date
        ? p.paid_date.split("T")[0]
        : new Date().toISOString().split("T")[0];
      const txnDate = new Date(dateStr);
      const taxYear = deriveTaxYear(txnDate);

      await client.query(
        `INSERT INTO transactions
           (user_id, gig_id, direction, kind, category, amount_minor, currency,
            txn_date, tax_year, description, counterparty_type, counterparty_id,
            source, needs_category_review, status, created_at, updated_at)
         VALUES ($1,$2,'out','band_payout','wages_staff',$3,'GBP',$4,$5,$6,'band_member',$7,'import',false,'confirmed',NOW(),NOW())`,
        [
          p.user_id,
          p.gig_id,
          amountMinor,
          dateStr,
          taxYear,
          `Band payout — ${p.name}`,
          p.band_member_id ?? null,
        ]
      );

      payNewPence += amountMinor;
    }

    sections.push({
      label: "gig_member_payments (is_paid=true) → transactions (kind:band_payout, direction:out)",
      kind: "band_payout",
      oldTotalPence: payOldPence,
      newTotalPence: payNewPence,
      rowsMigrated: paymentRows.length,
    });

    await client.query("COMMIT");

    // ── Reconciliation report ────────────────────────────────────────────────
    const hr = "═".repeat(60);
    const sep = "─".repeat(60);
    console.log(`\n${hr}`);
    console.log("LEDGER BACKFILL — RECONCILIATION REPORT");
    console.log(`${hr}\n`);

    let grandOld = 0;
    let grandNew = 0;
    let anyDiscrepancy = false;

    for (const s of sections) {
      grandOld += s.oldTotalPence;
      grandNew += s.newTotalPence;
      const match = s.oldTotalPence === s.newTotalPence;
      if (!match) anyDiscrepancy = true;

      console.log(`SOURCE: ${s.label}`);
      console.log(`  Rows migrated : ${s.rowsMigrated}`);
      console.log(`  Old total     : ${toGBP(s.oldTotalPence)}`);
      console.log(`  New total     : ${toGBP(s.newTotalPence)}`);
      if (match) {
        console.log(`  Match         : ✓\n`);
      } else {
        const diff = s.newTotalPence - s.oldTotalPence;
        console.log(`  Match         : ✗  DISCREPANCY: ${toGBP(Math.abs(diff))} (${diff > 0 ? "over" : "under"})\n`);
      }
    }

    console.log(sep);
    console.log("GRAND TOTAL");
    const grandMatch = grandOld === grandNew;
    if (!grandMatch) anyDiscrepancy = true;
    console.log(`  Old tables combined : ${toGBP(grandOld)}`);
    console.log(`  New transactions    : ${toGBP(grandNew)}`);
    if (grandMatch) {
      console.log(`  Net discrepancy     : £0.00  ✓`);
    } else {
      const diff = grandNew - grandOld;
      console.log(`  Net discrepancy     : ${toGBP(Math.abs(diff))} ✗`);
    }
    console.log(sep);

    if (flagGroups.size > 0) {
      let totalFlaggedPence = 0;
      let totalFlaggedRows = 0;

      console.log("\n⚠️  FLAGGED ROWS — MANUAL CATEGORY REVIEW REQUIRED");
      console.log("  These rows were migrated with a best-effort HMRC category.");
      console.log("  Do NOT file an MTD return until these are resolved.\n");

      for (const [, grp] of flagGroups) {
        totalFlaggedPence += grp.totalPence;
        totalFlaggedRows += grp.rowIds.length;
        console.log(`  [${grp.oldCategory} → ${grp.hmrcCategory}]  ${grp.rowIds.length} row(s)  ${toGBP(grp.totalPence)}`);
        console.log(`    expense IDs: ${grp.rowIds.slice(0, 20).join(", ")}${grp.rowIds.length > 20 ? ", …" : ""}`);
        console.log(`    Action: ${grp.reason}\n`);
      }

      console.log(`  Total flagged: ${toGBP(totalFlaggedPence)} across ${totalFlaggedRows} row(s)`);
    } else {
      console.log("\n✓  No flagged rows — all categories mapped cleanly.");
    }

    console.log(`\n${hr}\n`);

    if (anyDiscrepancy) {
      console.error("FAILED: totals do not tie out. Investigate before using ledger data.\n");
      process.exit(1);
    } else {
      console.log("SUCCESS: all totals tie out. Backfill complete.\n");
    }
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("BACKFILL FAILED — transaction rolled back:", err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

main();
