import { Router, type Request, type Response } from "express";
import { db } from "./db";
import { transactions, insertTransactionSchema } from "@shared/schema";
import { eq, and, gte, lte, desc, sql } from "drizzle-orm";

export const transactionRoutes = Router();

// UK tax year boundary: 6 April. Applied on every write.
function deriveTaxYear(txnDate: Date): string {
  const y = txnDate.getFullYear();
  const m = txnDate.getMonth() + 1;
  const d = txnDate.getDate();
  if (m > 4 || (m === 4 && d >= 6)) {
    return `${y}-${String(y + 1).slice(-2)}`;
  }
  return `${y - 1}-${String(y).slice(-2)}`;
}

function getCurrentTaxYear(): string {
  return deriveTaxYear(new Date());
}

function requireAuth(req: Request, res: Response): number | null {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorised" });
    return null;
  }
  return (req.user as { id: number }).id;
}

// GET /api/transactions
// Query params: taxYear, kind, category, direction, dateFrom, dateTo, gigId, includeVoided
transactionRoutes.get("/transactions", async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (userId === null) return;

  try {
    const conditions = [eq(transactions.userId, userId)];

    if (req.query.taxYear)
      conditions.push(eq(transactions.taxYear, req.query.taxYear as string));
    if (req.query.kind)
      conditions.push(eq(transactions.kind, req.query.kind as any));
    if (req.query.category)
      conditions.push(eq(transactions.category, req.query.category as string));
    if (req.query.direction)
      conditions.push(eq(transactions.direction, req.query.direction as any));
    if (req.query.gigId)
      conditions.push(eq(transactions.gigId, parseInt(req.query.gigId as string, 10)));
    if (req.query.dateFrom)
      conditions.push(gte(transactions.txnDate, req.query.dateFrom as string));
    if (req.query.dateTo)
      conditions.push(lte(transactions.txnDate, req.query.dateTo as string));
    if (!req.query.includeVoided)
      conditions.push(sql`${transactions.status} != 'void'`);

    const rows = await db
      .select()
      .from(transactions)
      .where(and(...conditions))
      .orderBy(desc(transactions.txnDate));

    res.json(rows);
  } catch (err) {
    console.error("GET /api/transactions:", err);
    res.status(500).json({ error: "Failed to fetch transactions" });
  }
});

// GET /api/transactions/summary?taxYear=YYYY-YY
// Returns category-bucketed totals in pence, suitable for MTD aggregation.
transactionRoutes.get("/transactions/summary", async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (userId === null) return;

  const taxYear = (req.query.taxYear as string) || getCurrentTaxYear();

  try {
    const rows = await db
      .select({
        direction: transactions.direction,
        category: transactions.category,
        total: sql<string>`sum(${transactions.amountMinor})`,
      })
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          eq(transactions.taxYear, taxYear),
          sql`${transactions.status} != 'void'`
        )
      )
      .groupBy(transactions.direction, transactions.category);

    const income: Record<string, number> = { total: 0 };
    const expenses: Record<string, number> = { total: 0 };

    for (const row of rows) {
      const amount = parseInt(row.total ?? "0", 10) || 0;
      if (row.direction === "in") {
        income[row.category] = (income[row.category] || 0) + amount;
        income.total += amount;
      } else {
        expenses[row.category] = (expenses[row.category] || 0) + amount;
        expenses.total += amount;
      }
    }

    res.json({ taxYear, income, expenses, net: income.total - expenses.total });
  } catch (err) {
    console.error("GET /api/transactions/summary:", err);
    res.status(500).json({ error: "Failed to fetch summary" });
  }
});

// POST /api/transactions
transactionRoutes.post("/transactions", async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (userId === null) return;

  const parsed = insertTransactionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Validation failed", details: parsed.error.flatten() });
  }

  const data = parsed.data;
  const txnDate = new Date(data.txnDate);
  const taxYear = data.taxYear || deriveTaxYear(txnDate);

  try {
    const [row] = await db
      .insert(transactions)
      .values({
        ...data,
        userId,
        taxYear,
        gigId: data.gigId ?? null,
        invoiceId: data.invoiceId ?? null,
        counterpartyId: data.counterpartyId ?? null,
      })
      .returning();

    res.status(201).json(row);
  } catch (err) {
    console.error("POST /api/transactions:", err);
    res.status(500).json({ error: "Failed to create transaction" });
  }
});

// PATCH /api/transactions/:id
transactionRoutes.patch("/transactions/:id", async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (userId === null) return;
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });

  const [existing] = await db
    .select()
    .from(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.userId, userId)));

  if (!existing) return res.status(404).json({ error: "Not found" });
  if (existing.status === "void")
    return res.status(409).json({ error: "Cannot update a voided transaction" });

  // Strip server-owned fields from the payload
  const { id: _id, userId: _uid, createdAt: _ca, ...patch } = req.body;

  if (patch.txnDate && !patch.taxYear) {
    patch.taxYear = deriveTaxYear(new Date(patch.txnDate));
  }

  try {
    const [updated] = await db
      .update(transactions)
      .set({ ...patch, updatedAt: new Date() })
      .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
      .returning();

    res.json(updated);
  } catch (err) {
    console.error("PATCH /api/transactions/:id:", err);
    res.status(500).json({ error: "Failed to update transaction" });
  }
});

// DELETE /api/transactions/:id — soft void, never hard-deletes
transactionRoutes.delete("/transactions/:id", async (req: Request, res: Response) => {
  const userId = requireAuth(req, res);
  if (userId === null) return;
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });

  const [existing] = await db
    .select()
    .from(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.userId, userId)));

  if (!existing) return res.status(404).json({ error: "Not found" });

  try {
    const [voided] = await db
      .update(transactions)
      .set({ status: "void" as const, updatedAt: new Date() })
      .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
      .returning();

    res.json(voided);
  } catch (err) {
    console.error("DELETE /api/transactions/:id:", err);
    res.status(500).json({ error: "Failed to void transaction" });
  }
});
