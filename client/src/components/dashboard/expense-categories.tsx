import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Expense } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState, useMemo } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";

// Time periods for filter
type TimePeriod = "month" | "quarter" | "year";

// Category colors
const CATEGORY_COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--secondary))",
  "hsl(var(--accent))",
  "hsl(var(--chart-4))",
  "hsl(var(--destructive))",
  "hsl(var(--chart-5))",
  "hsl(var(--muted-foreground))",
  "hsl(var(--foreground) / 0.8)",
];

// Custom tooltip for pie chart
const CustomTooltip = ({ active, payload }) => {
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

export function ExpenseCategories() {
  const [timePeriod, setTimePeriod] = useState<TimePeriod>("month");
  
  const { data: expenses, isLoading } = useQuery<Expense[]>({
    queryKey: ["/api/expenses"],
  });
  
  // Filter expenses based on time period
  const filteredExpenses = useMemo(() => {
    if (!expenses) return [];
    
    const now = new Date();
    const cutoffDate = new Date();
    
    if (timePeriod === "month") {
      cutoffDate.setMonth(now.getMonth() - 1);
    } else if (timePeriod === "quarter") {
      cutoffDate.setMonth(now.getMonth() - 3);
    } else {
      cutoffDate.setFullYear(now.getFullYear() - 1);
    }
    
    return expenses.filter(expense => new Date(expense.date) >= cutoffDate);
  }, [expenses, timePeriod]);
  
  // Calculate category percentages
  const categoryData = useMemo(() => {
    if (!filteredExpenses.length) return [];
    
    // Group expenses by category and calculate total amount
    const categoryMap = filteredExpenses.reduce((acc, expense) => {
      const category = expense.category || 'other';
      acc[category] = (acc[category] || 0) + Number(expense.amount);
      return acc;
    }, {});
    
    // Calculate total expenses
    const totalExpenses = Object.values(categoryMap).reduce((sum: number, amount: number) => sum + amount, 0);
    
    // Convert to percentage and format for chart
    return Object.entries(categoryMap).map(([category, amount]) => ({
      name: category.charAt(0).toUpperCase() + category.slice(1),
      value: totalExpenses ? (Number(amount) / totalExpenses) * 100 : 0
    }));
  }, [filteredExpenses]);
  
  return (
    <Card>
      <CardHeader className="flex flex-row justify-between items-center pb-2">
        <CardTitle>Expense Categories</CardTitle>
        <Select 
          value={timePeriod} 
          onValueChange={(value: TimePeriod) => setTimePeriod(value)}
        >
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
                      <Cell 
                        key={`cell-${index}`} 
                        fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]}
                      />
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
                    <div
                      className="w-3 h-3 rounded-full mr-2"
                      style={{ backgroundColor: CATEGORY_COLORS[index % CATEGORY_COLORS.length] }}
                    />
                    <span className="text-sm">{category.name}</span>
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
