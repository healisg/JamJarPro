import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import {
  BookOpen,
  Plus,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Minus,
  RefreshCw,
  Eye,
  EyeOff,
} from "lucide-react";
import { useTransactions, useCreateTransaction, useVoidTransaction, useTransactionSummary } from "@/hooks/useTransactions";
import { HMRC_CATEGORIES, HMRC_CATEGORY_LABELS, EXPENSE_CATEGORY_SET, INCOME_CATEGORY_SET } from "@shared/hmrcCategories";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { DashboardLayout } from "@/components/layout/dashboard-layout";

// ── Helpers ──────────────────────────────────────────────────────────────────

function penceToGBP(pence: number): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(pence / 100);
}

function poundsToPence(pounds: string): number {
  return Math.round(parseFloat(pounds) * 100);
}

// Tax years available for filter (current + 4 previous)
function buildTaxYearOptions(): string[] {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const d = now.getDate();
  const currentStart = m > 4 || (m === 4 && d >= 6) ? y : y - 1;
  return Array.from({ length: 5 }, (_, i) => {
    const start = currentStart - i;
    return `${start}-${String(start + 1).slice(-2)}`;
  });
}

const KIND_LABELS: Record<string, string> = {
  income: "Income",
  expense: "Expense",
  band_payout: "Band Payout",
  dep_payout: "Dep Payout",
  refund: "Refund",
};

const DIRECTION_OPTIONS = [
  { value: "in", label: "Money In" },
  { value: "out", label: "Money Out" },
];

const KIND_OPTIONS = Object.entries(KIND_LABELS).map(([value, label]) => ({
  value,
  label,
}));

// ── New Transaction form schema ──────────────────────────────────────────────

const newTxnSchema = z.object({
  direction: z.enum(["in", "out"]),
  kind: z.enum(["income", "expense", "band_payout", "dep_payout", "refund"]),
  category: z.string().min(1, "Select a category"),
  amountGBP: z
    .string()
    .refine((v) => !isNaN(parseFloat(v)) && parseFloat(v) > 0, {
      message: "Enter a positive amount",
    }),
  txnDate: z.string().min(1, "Date is required"),
  description: z.string().optional(),
});

type NewTxnValues = z.infer<typeof newTxnSchema>;

// ── Main page ────────────────────────────────────────────────────────────────

export default function LedgerPage() {
  const { toast } = useToast();
  const taxYearOptions = buildTaxYearOptions();

  const [selectedTaxYear, setSelectedTaxYear] = useState(taxYearOptions[0]);
  const [kindFilter, setKindFilter] = useState("all");
  const [directionFilter, setDirectionFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [showVoided, setShowVoided] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  const filters = {
    taxYear: selectedTaxYear,
    ...(kindFilter !== "all" && { kind: kindFilter }),
    ...(directionFilter !== "all" && { direction: directionFilter }),
    ...(categoryFilter !== "all" && { category: categoryFilter }),
    ...(showVoided && { includeVoided: "1" }),
  };

  const { data: transactions = [], isLoading, refetch } = useTransactions(filters as any);
  const { data: summary } = useTransactionSummary(selectedTaxYear);
  const createMutation = useCreateTransaction();
  const voidMutation = useVoidTransaction();

  const form = useForm<NewTxnValues>({
    resolver: zodResolver(newTxnSchema),
    defaultValues: {
      direction: "out",
      kind: "expense",
      category: "",
      amountGBP: "",
      txnDate: new Date().toISOString().split("T")[0],
      description: "",
    },
  });

  const watchDirection = form.watch("direction");
  const availableCategories = HMRC_CATEGORIES.filter((c) =>
    watchDirection === "in" ? INCOME_CATEGORY_SET.has(c) : EXPENSE_CATEGORY_SET.has(c)
  );

  async function onSubmit(values: NewTxnValues) {
    await createMutation.mutateAsync({
      direction: values.direction,
      kind: values.kind,
      category: values.category,
      amountMinor: poundsToPence(values.amountGBP),
      txnDate: values.txnDate,
      description: values.description || null,
      currency: "GBP",
      counterpartyType: "none",
      source: "manual",
      needsCategoryReview: false,
      status: "confirmed",
    });
    toast({ title: "Transaction added" });
    form.reset();
    setDialogOpen(false);
    refetch();
  }

  async function handleVoid(id: number) {
    if (!confirm("Void this transaction? This cannot be undone.")) return;
    await voidMutation.mutateAsync(id);
    toast({ title: "Transaction voided" });
    refetch();
  }

  const netMinor = (summary?.income.total ?? 0) - (summary?.expenses.total ?? 0);
  const hasFlagged = transactions.some((t) => t.needsCategoryReview);

  return (
    <DashboardLayout title="Ledger">
      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BookOpen className="h-6 w-6 text-primary" />
            <div>
              <h1 className="text-2xl font-semibold">Ledger</h1>
              <p className="text-sm text-muted-foreground">
                HMRC-aligned transaction spine — tax year {selectedTaxYear}
              </p>
            </div>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2">
                <Plus className="h-4 w-4" />
                New Transaction
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Add Transaction</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <FormField
                      control={form.control}
                      name="direction"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Direction</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {DIRECTION_OPTIONS.map((o) => (
                                <SelectItem key={o.value} value={o.value}>
                                  {o.label}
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
                      name="kind"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Kind</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {KIND_OPTIONS.map((o) => (
                                <SelectItem key={o.value} value={o.value}>
                                  {o.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>HMRC Category</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select category…" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {availableCategories.map((c) => (
                              <SelectItem key={c} value={c}>
                                {HMRC_CATEGORY_LABELS[c]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <FormField
                      control={form.control}
                      name="amountGBP"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Amount (£)</FormLabel>
                          <FormControl>
                            <Input placeholder="0.00" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="txnDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Date</FormLabel>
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
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea rows={2} placeholder="Optional note…" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={createMutation.isPending}
                  >
                    {createMutation.isPending ? "Saving…" : "Add Transaction"}
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Review flag banner */}
        {hasFlagged && (
          <div className="flex items-center gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-400">
            <AlertTriangle className="h-4 w-4 flex-shrink-0" />
            <span>
              Some transactions were migrated with an uncertain HMRC category and need manual
              review before filing. Look for the{" "}
              <Badge variant="outline" className="mx-1 border-amber-500 text-amber-600 text-[10px]">
                review
              </Badge>{" "}
              badge.
            </span>
          </div>
        )}

        {/* Summary cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-green-500" />
                Income
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-green-600">
                {summary ? penceToGBP(summary.income.total) : "—"}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">{selectedTaxYear}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <TrendingDown className="h-4 w-4 text-red-500" />
                Expenses
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-red-600">
                {summary ? penceToGBP(summary.expenses.total) : "—"}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">{selectedTaxYear}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Minus className="h-4 w-4 text-primary" />
                Net Profit
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p
                className={`text-2xl font-bold ${
                  netMinor >= 0 ? "text-green-600" : "text-red-600"
                }`}
              >
                {summary ? penceToGBP(netMinor) : "—"}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">{selectedTaxYear}</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 items-center">
          <Select value={selectedTaxYear} onValueChange={setSelectedTaxYear}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {taxYearOptions.map((y) => (
                <SelectItem key={y} value={y}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={kindFilter} onValueChange={setKindFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="All kinds" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All kinds</SelectItem>
              {KIND_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={directionFilter} onValueChange={setDirectionFilter}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="All directions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All directions</SelectItem>
              <SelectItem value="in">Money In</SelectItem>
              <SelectItem value="out">Money Out</SelectItem>
            </SelectContent>
          </Select>

          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-52">
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {HMRC_CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {HMRC_CATEGORY_LABELS[c]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => setShowVoided((v) => !v)}
          >
            {showVoided ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {showVoided ? "Hide voided" : "Show voided"}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            className="gap-2"
            onClick={() => refetch()}
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">
                Loading transactions…
              </div>
            ) : transactions.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 gap-3 text-muted-foreground">
                <BookOpen className="h-8 w-8 opacity-30" />
                <p className="text-sm">No transactions for {selectedTaxYear}</p>
                <p className="text-xs">Add one above, or run the backfill script to import existing records.</p>
              </div>
            ) : (
              <TooltipProvider>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-28">Date</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead className="w-48">Category</TableHead>
                      <TableHead className="w-28">Kind</TableHead>
                      <TableHead className="w-24 text-right">Amount</TableHead>
                      <TableHead className="w-20 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.map((txn) => {
                      const isVoided = txn.status === "void";
                      return (
                        <TableRow
                          key={txn.id}
                          className={isVoided ? "opacity-40 line-through" : ""}
                        >
                          <TableCell className="text-sm tabular-nums text-muted-foreground">
                            {format(new Date(txn.txnDate), "dd MMM yy")}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <span className="text-sm">
                                {txn.description || (
                                  <span className="text-muted-foreground italic">—</span>
                                )}
                              </span>
                              {txn.needsCategoryReview && !isVoided && (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Badge
                                      variant="outline"
                                      className="border-amber-500 text-amber-600 text-[10px] px-1.5 cursor-help"
                                    >
                                      review
                                    </Badge>
                                  </TooltipTrigger>
                                  <TooltipContent className="max-w-xs text-xs">
                                    {txn.reviewReason || "HMRC category needs verification"}
                                  </TooltipContent>
                                </Tooltip>
                              )}
                              {txn.source === "import" && (
                                <Badge
                                  variant="secondary"
                                  className="text-[10px] px-1.5"
                                >
                                  imported
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-xs font-normal">
                              {HMRC_CATEGORY_LABELS[txn.category as keyof typeof HMRC_CATEGORY_LABELS] ??
                                txn.category}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <span className="text-xs text-muted-foreground">
                              {KIND_LABELS[txn.kind] ?? txn.kind}
                            </span>
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            <span
                              className={`font-medium ${
                                txn.direction === "in"
                                  ? "text-green-600"
                                  : "text-red-600"
                              }`}
                            >
                              {txn.direction === "in" ? "+" : "−"}
                              {penceToGBP(txn.amountMinor)}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            {!isVoided && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
                                onClick={() => handleVoid(txn.id)}
                                disabled={voidMutation.isPending}
                              >
                                Void
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TooltipProvider>
            )}
          </CardContent>
        </Card>

        <p className="text-xs text-muted-foreground text-center pb-4">
          All amounts in GBP · Tax year runs 6 April – 5 April ·{" "}
          {transactions.length} transaction{transactions.length !== 1 ? "s" : ""} shown
        </p>
      </div>
    </DashboardLayout>
  );
}
