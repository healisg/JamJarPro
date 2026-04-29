import { useQuery } from "@tanstack/react-query";
import { ResponsiveContainer, Pie, PieChart, Cell, Tooltip } from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import { Expense } from "@shared/schema";
import { PieChart as PieChartIcon } from "lucide-react";

// Brand-aligned palette: amber-led, no purples
const EXPENSE_COLORS = ["#d29139", "#10b981", "#3b82f6", "#f97316", "#06b6d4", "#a16207"];

export function ExpenseCategoryChart() {
  const { data: expenses, isLoading } = useQuery<Expense[]>({
    queryKey: ['/api/expenses'],
    queryFn: async () => {
      const res = await fetch('/api/expenses', {
        credentials: 'include',
      });
      
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      
      return res.json();
    },
    retry: 2,
    staleTime: 0,
  });

  // Process expense data by category
  const categoryData = () => {
    if (!expenses || expenses.length === 0) {
      return [];
    }
    
    const categoryTotals: Record<string, number> = {};
    
    expenses.forEach(expense => {
      const category = expense.category || 'Other';
      const amount = expense.amount ? parseFloat(expense.amount.toString()) : 0;
      
      if (!categoryTotals[category]) {
        categoryTotals[category] = 0;
      }
      
      categoryTotals[category] += amount;
    });
    
    return Object.entries(categoryTotals)
      .map(([category, amount]) => ({
        name: category.charAt(0).toUpperCase() + category.slice(1),
        value: amount
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  };

  const data = categoryData();
  const hasData = data.length > 0;

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-2 sm:space-y-0 pb-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <PieChartIcon className="h-5 w-5 text-primary" />
            Expense Categories
          </CardTitle>
          <CardDescription className="mt-1">
            {hasData ? `${data.length} categories tracked` : 'No expense data yet'}
          </CardDescription>
        </div>
      </CardHeader>
      
      <CardContent>
        {isLoading ? (
          <div className="h-[280px] w-full flex items-center justify-center">
            <Skeleton className="h-[280px] w-full" />
          </div>
        ) : !hasData ? (
          <div className="h-[280px] w-full flex flex-col items-center justify-center text-muted-foreground bg-muted/40 rounded-2xl border border-border">
            <PieChartIcon className="h-12 w-12 mb-3 text-muted-foreground/50" />
            <p className="font-medium">No expense categories yet</p>
            <p className="text-sm mt-1">Add expenses to see your spending breakdown</p>
          </div>
        ) : (
          <>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    startAngle={180}
                    endAngle={0}
                    innerRadius={80}
                    outerRadius={110}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {data.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={EXPENSE_COLORS[index % EXPENSE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                      color: 'hsl(var(--foreground))',
                    }}
                    itemStyle={{ color: 'hsl(var(--foreground))' }}
                    formatter={(value: any) => formatCurrency(value)}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            
            {/* Legend */}
            <div className="mt-6 pt-4 border-t border-border">
              <div className="grid grid-cols-2 gap-3">
                {data.map((category, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <span 
                      className="h-3 w-3 rounded-full flex-shrink-0" 
                      style={{ backgroundColor: EXPENSE_COLORS[index % EXPENSE_COLORS.length] }}
                    ></span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-muted-foreground truncate">{category.name}</p>
                      <p className="text-xs font-semibold text-foreground">{formatCurrency(category.value)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
