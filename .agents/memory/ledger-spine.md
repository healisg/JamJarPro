---
name: Ledger Spine — Item 1
description: Architecture decisions and gotchas for the transactions table (Ledger Spine build, Financial OS Item 1).
---

## Schema location
`shared/schema.ts` (NOT `db/schema.ts`). All IDs are `serial` integers, not uuid.

## Money convention
`transactions.amountMinor` is `integer` pence. Existing tables (`expenses.amount`, `invoices.totalAmount`, `gigMemberPayments.agreedFee`) use `numeric` (decimal pounds). Backfill converts: `Math.round(parseFloat(amount) * 100)`.

## Tax year derivation (6 April boundary)
```ts
function deriveTaxYear(d: Date): string {
  const y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate();
  return (m > 4 || (m === 4 && day >= 6))
    ? `${y}-${String(y+1).slice(-2)}`
    : `${y-1}-${String(y).slice(-2)}`;
}
```
Same logic lives in `server/utils/uk-tax.ts` as `getCurrentTaxYear()`.

## PG enum types
Created directly via SQL (drizzle-kit push is interactive and can't be scripted easily). The five new enums: `transaction_direction`, `transaction_kind`, `transaction_source`, `transaction_status`, `counterparty_type`.

## Files
- `shared/hmrcCategories.ts` — HMRC category constants + old→new mapping + flag policy
- `server/transactionRoutes.ts` — 5 routes, mounted in `server/routes.ts` as `app.use('/api', transactionRoutes)` after `verifySupabaseToken`
- `client/src/hooks/useTransactions.ts` — TanStack Query v5 hooks
- `client/src/pages/ledger.tsx` — Ledger page, uses `DashboardLayout`
- `scripts/backfill-transactions.ts` — one-off, manual run only with `npx tsx scripts/backfill-transactions.ts`

## Backfill
Run manually: `npx tsx scripts/backfill-transactions.ts`. Use `--force` to re-run. Outputs reconciliation report; exits non-zero on discrepancy. Never auto-runs. Flagged rows (equipment, lodging, food, other) are migrated but listed for manual review.

## Soft-delete only
DELETE route voids (`status = 'void'`) — never hard-deletes. All list queries exclude void by default.

**Why:** HMRC audit trail requires financial records to be permanently retrievable.
