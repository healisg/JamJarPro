import { useQuery } from "@tanstack/react-query";
import { ResponsiveContainer, Pie, PieChart, Cell, Tooltip } from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";
import { Expense } from "@shared/schema";
import { PieChart as PieChartIcon } from "lucide-react";

const EXPENSE_COLORS = ["#d946ef", "#6366f1", "#a78bfa", "#f59e0b", "#10b981", "#3b82f6"];

export function ExpenseCategoryChart() {
  const { data: expenses, isLoading, error, status } = useQuery<Expense[]>({
    queryKey: ['/api/expenses'],
    queryFn: async () => {
      console.log('[ExpenseCategoryChart] Executing queryFn for /api/expenses');
      const res = await fetch('/api/expenses', {
        credentials: 'include',
      });
      
      console.log('[ExpenseCategoryChart] Response status:', res.status);
      
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      
      const data = await res.json();
      console.log('[ExpenseCategoryChart] Received data:', Array.isArray(data) ? `Array(${data.length})` : typeof data);
      return data;
    },
    retry: 2,
    staleTime: 0,
  });
  
  console.log('[ExpenseCategoryChart] Query state:', { 
    hasData: !!expenses, 
    isLoading, 
    error, 
    status,
    expensesType: typeof expenses,
    isArray: Array.isArray(expenses),
    expensesValue: expenses
  });

  // Process expense data by category
  const categoryData = () => {
    if (!expenses || expenses.length === 0) {
      console.log('[ExpenseCategoryChart] No expenses data:', { expenses });
      return [];
    }
    
    console.log('[ExpenseCategoryChart] Processing expenses:', { count: expenses.length });
    
    const categoryTotals: Record<string, number> = {};
    
    expenses.forEach(expense => {
      const category = expense.category || 'Other';
      const amount = expense.amount ? parseFloat(expense.amount.toString()) : 0;
      
      if (!categoryTotals[category]) {
        categoryTotals[category] = 0;
      }
      
      categoryTotals[category] += amount;
    });
    
    const result = Object.entries(categoryTotals)
      .map(([category, amount]) => ({
        name: category.charAt(0).toUpperCase() + category.slice(1),
        value: amount
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
    
    console.log('[ExpenseCategoryChart] Processed result:', { 
      resultCount: result.length,
      categories: result.map(r => r.name)
    });
    
    return result;
  };

  const data = categoryData();
  const hasData = data.length > 0;

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-2 sm:space-y-0 pb-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <PieChartIcon className="h-5 w-5 text-fuchsia-600" />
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
          <div className="h-[280px] w-full flex flex-col items-center justify-center text-muted-foreground bg-gradient-to-b from-blue-50 to-white rounded-2xl">
            <PieChartIcon className="h-12 w-12 mb-3 text-gray-300" />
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
                      backgroundColor: 'white',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                    }}
                    formatter={(value: any) => formatCurrency(value)}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            
            {/* Legend */}
            <div className="mt-6 pt-4 border-t">
              <div className="grid grid-cols-2 gap-3">
                {data.map((category, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <span 
                      className="h-3 w-3 rounded-full flex-shrink-0" 
                      style={{ backgroundColor: EXPENSE_COLORS[index % EXPENSE_COLORS.length] }}
                    ></span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-600 truncate">{category.name}</p>
                      <p className="text-xs font-semibold text-gray-900">{formatCurrency(category.value)}</p>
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
