import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Expense } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState, useMemo } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

type TimePeriod = "month" | "quarter" | "year";

const CATEGORY_COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--secondary))",
  "hsl(var(--accent))",
  "hsl(var(--chart-4))",
  "hsl(var(--destructive))",
  "hsl(var(--chart-5))",
  "hsl(var(--muted-foreground))",
  "hsl(var(--foreground) / 0.8)",
  "#f97316",
];

const BAND_PAYOUT_COLOR = "#f97316";

interface TooltipPayload { name: string; value: number; }
const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: TooltipPayload[] }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card p-2 border border-border rounded-md shadow-sm">
        <p className="font-medium">{payload[0].name}</p>
        <p className="text-sm">{`${payload[0].value.toFixed(2)}%`}</p>
      </div>
    );
  }
  return null;
};

interface BandPaymentEntry {
  id: number;
  agreedFee: string;
  feeType: string;
  isPaid: boolean;
  gigDate?: string;
  computedAmount: number;
}

export function ExpenseCategories() {
  const [timePeriod, setTimePeriod] = useState<TimePeriod>("month");

  const { data: expenses, isLoading: expensesLoading } = useQuery<Expense[]>({
    queryKey: ["/api/expenses"],
  });

  const { data: bandPayments = [], isLoading: bandLoading } = useQuery<BandPaymentEntry[]>({
    queryKey: ["/api/band-member-payments"],
  });

  const isLoading = expensesLoading || bandLoading;

  const cutoffDate = useMemo(() => {
    const now = new Date();
    const d = new Date();
    if (timePeriod === "month") d.setMonth(now.getMonth() - 1);
    else if (timePeriod === "quarter") d.setMonth(now.getMonth() - 3);
    else d.setFullYear(now.getFullYear() - 1);
    return d;
  }, [timePeriod]);

  const filteredExpenses = useMemo(() => {
    if (!expenses) return [];
    return expenses.filter(e => new Date(e.date) >= cutoffDate);
  }, [expenses, cutoffDate]);

  const filteredBandPayments = useMemo(() => {
    return bandPayments.filter(p => {
      if (!p.gigDate) return true;
      return new Date(p.gigDate) >= cutoffDate;
    });
  }, [bandPayments, cutoffDate]);

  const categoryData = useMemo(() => {
    const categoryMap: Record<string, number> = {};

    filteredExpenses.forEach(e => {
      const cat = e.category || 'other';
      categoryMap[cat] = (categoryMap[cat] || 0) + Number(e.amount);
    });

    const bandTotal = filteredBandPayments
      .filter(p => p.isPaid)
      .reduce((sum, p) => sum + (p.computedAmount ?? Number(p.agreedFee)), 0);
    if (bandTotal > 0) {
      categoryMap['band_payout'] = (categoryMap['band_payout'] || 0) + bandTotal;
    }

    const total = Object.values(categoryMap).reduce((s, v) => s + v, 0);
    if (!total) return [];

    return Object.entries(categoryMap).map(([category, amount], i) => ({
      name: category === 'band_payout' ? 'Band Payout' : category.charAt(0).toUpperCase() + category.slice(1),
      value: (amount / total) * 100,
      isBandPayout: category === 'band_payout',
      color: category === 'band_payout' ? BAND_PAYOUT_COLOR : CATEGORY_COLORS[i % (CATEGORY_COLORS.length - 1)],
    }));
  }, [filteredExpenses, filteredBandPayments]);

  return (
    <Card>
      <CardHeader className="flex flex-row justify-between items-center pb-2">
        <CardTitle>Expense Categories</CardTitle>
        <Select value={timePeriod} onValueChange={(v: TimePeriod) => setTimePeriod(v)}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Select period" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="month">This Month</SelectItem>
            <SelectItem value="quarter">This Quarter</SelectItem>
            <SelectItem value="year">This Year</SelectItem>
          </SelectContent>
        </Select>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="h-[240px] flex items-center justify-center">
            <Skeleton className="h-[240px] w-full rounded-full" />
          </div>
        ) : !categoryData.length ? (
          <div className="h-[240px] flex items-center justify-center text-muted-foreground">
            No expense data available
          </div>
        ) : (
          <div>
            <div className="h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2 mt-4">
              {categoryData.map((category, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: category.color }} />
                    <span className={`text-sm ${category.isBandPayout ? 'font-medium' : ''}`}>
                      {category.name}
                      {category.isBandPayout && <span className="ml-1 text-xs text-muted-foreground">(paid, tax deductible)</span>}
                    </span>
                  </div>
                  <span className="text-sm font-medium">{category.value.toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
