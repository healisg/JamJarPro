import { useQuery } from "@tanstack/react-query";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid, Legend } from "recharts";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { useState, useMemo } from "react";
import { Gig, Expense } from "@shared/schema";

type TimeFrame = "month" | "quarter" | "year";
type MonthlyData = {
  month: string;
  income: number;
  expenses: number;
  profit: number;
};

export function FinancialOverview() {
  const [timeFrame, setTimeFrame] = useState<TimeFrame>("quarter");
  
  // Fetch actual gig data
  const { data: gigs, isLoading: isGigsLoading } = useQuery<Gig[]>({
    queryKey: ['/api/gigs'],
  });
  
  // Fetch actual expense data
  const { data: expenses, isLoading: isExpensesLoading, error: expensesError, status: expensesStatus } = useQuery<Expense[]>({
    queryKey: ['/api/expenses'],
    queryFn: async () => {
      console.log('[FinancialOverview] Executing queryFn for /api/expenses');
      const res = await fetch('/api/expenses', {
        credentials: 'include',
      });
      
      console.log('[FinancialOverview] Response status:', res.status);
      
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      
      const data = await res.json();
      console.log('[FinancialOverview] Received data:', Array.isArray(data) ? `Array(${data.length})` : typeof data);
      return data;
    },
    retry: 2,
    staleTime: 0,
  });
  
  console.log('[FinancialOverview] Query state:', {
    hasGigs: !!gigs,
    hasExpenses: !!expenses,
    isGigsLoading,
    isExpensesLoading,
    expensesError,
    expensesStatus,
    gigsType: typeof gigs,
    expensesType: typeof expenses,
    gigsArray: Array.isArray(gigs),
    expensesArray: Array.isArray(expenses)
  });
  
  // Process the data to create monthly summaries
  const financialData = useMemo(() => {
    if (!gigs || !expenses) return [];
    
    console.log('[FinancialOverview] Processing data:', { 
      gigCount: gigs.length, 
      expenseCount: expenses.length,
      timeFrame 
    });
    
    const monthlyData: Record<string, MonthlyData> = {};
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    // Get date range based on selected timeFrame
    const now = new Date();
    let startDate = new Date();
    if (timeFrame === "month") {
      startDate.setMonth(now.getMonth() - 3);
    } else if (timeFrame === "quarter") {
      startDate.setMonth(now.getMonth() - 6);
    } else {
      startDate.setFullYear(now.getFullYear() - 1);
    }
    
    // Initialize months in range
    for (let d = new Date(startDate); d <= now; d.setMonth(d.getMonth() + 1)) {
      const monthKey = `${d.getFullYear()}-${d.getMonth() + 1}`;
      const monthName = months[d.getMonth()];
      
      monthlyData[monthKey] = {
        month: `${monthName} ${d.getFullYear()}`,
        income: 0,
        expenses: 0,
        profit: 0
      };
    }
    
    // Add gig income
    gigs.forEach(gig => {
      const gigDate = new Date(gig.date);
      const monthKey = `${gigDate.getFullYear()}-${gigDate.getMonth() + 1}`;
      
      if (monthlyData[monthKey]) {
        const amount = gig.amount ? parseFloat(gig.amount.toString()) : 0;
        monthlyData[monthKey].income += amount;
      }
    });
    
    // Add expenses
    expenses.forEach(expense => {
      const expenseDate = new Date(expense.date);
      const monthKey = `${expenseDate.getFullYear()}-${expenseDate.getMonth() + 1}`;
      
      if (monthlyData[monthKey]) {
        const amount = expense.amount ? parseFloat(expense.amount.toString()) : 0;
        monthlyData[monthKey].expenses += amount;
      }
    });
    
    // Calculate profit
    Object.keys(monthlyData).forEach(key => {
      monthlyData[key].profit = monthlyData[key].income - monthlyData[key].expenses;
    });
    
    // Convert to array and sort by date
    const result = Object.entries(monthlyData)
      .map(([key, data]) => data)
      .sort((a, b) => {
        const [aMonth, aYear] = a.month.split(' ');
        const [bMonth, bYear] = b.month.split(' ');
        
        if (aYear !== bYear) {
          return parseInt(aYear) - parseInt(bYear);
        }
        
        return months.indexOf(aMonth) - months.indexOf(bMonth);
      });
    
    console.log('[FinancialOverview] Processed result:', { 
      resultCount: result.length,
      startDate,
      now,
      sampleData: result.slice(0, 2)
    });
    
    return result;
  }, [gigs, expenses, timeFrame]);
  
  const isLoading = isGigsLoading || isExpensesLoading;

  const formatDataValue = (value: number) => {
    return formatCurrency(value);
  };

  // Get total financial data
  const totalIncome = useMemo(() => {
    if (!financialData.length) return 0;
    return financialData.reduce((sum, data) => sum + data.income, 0);
  }, [financialData]);

  const totalExpenses = useMemo(() => {
    if (!financialData.length) return 0;
    return financialData.reduce((sum, data) => sum + data.expenses, 0);
  }, [financialData]);

  const netProfit = totalIncome - totalExpenses;

  // For empty state handling
  const hasFinancialData = financialData.length > 0;

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-2 sm:space-y-0 pb-4">
        <CardTitle>Financial Overview</CardTitle>
        <div className="flex space-x-2">
          <Button 
            size="sm" 
            variant={timeFrame === "month" ? "default" : "outline"}
            onClick={() => setTimeFrame("month")}
          >
            3 Months
          </Button>
          <Button 
            size="sm" 
            variant={timeFrame === "quarter" ? "default" : "outline"}
            onClick={() => setTimeFrame("quarter")}
          >
            6 Months
          </Button>
          <Button 
            size="sm" 
            variant={timeFrame === "year" ? "default" : "outline"}
            onClick={() => setTimeFrame("year")}
          >
            12 Months
          </Button>
        </div>
      </CardHeader>
      
      <CardContent>
        {isLoading ? (
          <div className="h-[240px] w-full flex items-center justify-center">
            <Skeleton className="h-[240px] w-full" />
          </div>
        ) : !hasFinancialData ? (
          <div className="h-[240px] w-full flex flex-col items-center justify-center text-muted-foreground">
            <p>No financial data available for this time period.</p>
            <p className="text-sm mt-2">Add gigs and expenses to see your financial trends.</p>
          </div>
        ) : (
          <>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={financialData}
                  margin={{ top: 10, right: 20, left: 10, bottom: 5 }}
                >
                  <defs>
                    <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.1}/>
                    </linearGradient>
                    <linearGradient id="colorExpenses" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#d946ef" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#d946ef" stopOpacity={0.1}/>
                    </linearGradient>
                    <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0.1}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" opacity={0.5} />
                  <XAxis 
                    dataKey="month" 
                    stroke="#6b7280" 
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis 
                    stroke="#6b7280" 
                    fontSize={12}
                    tickFormatter={formatDataValue}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip 
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ 
                      backgroundColor: 'white',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                    }}
                  />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="income"
                    name="Income"
                    stroke="#38bdf8"
                    strokeWidth={2}
                    fill="url(#colorIncome)"
                  />
                  <Area
                    type="monotone"
                    dataKey="expenses"
                    name="Expenses"
                    stroke="#d946ef"
                    strokeWidth={2}
                    fill="url(#colorExpenses)"
                  />
                  <Area
                    type="monotone"
                    dataKey="profit"
                    name="Net Profit"
                    stroke="#6366f1"
                    strokeWidth={2}
                    fill="url(#colorProfit)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            
            <div className="flex flex-col md:flex-row md:justify-between items-center mt-6 pt-4 border-t">
              <div className="flex justify-center space-x-4 md:space-x-6 mb-2 md:mb-0">
                <div className="flex items-center">
                  <div className="w-3 h-3 rounded-full bg-[#38bdf8] mr-1 md:mr-2"></div>
                  <span className="text-xs md:text-sm text-gray-600">Income</span>
                </div>
                <div className="flex items-center">
                  <div className="w-3 h-3 rounded-full bg-[#d946ef] mr-1 md:mr-2"></div>
                  <span className="text-xs md:text-sm text-gray-600">Expenses</span>
                </div>
                <div className="flex items-center">
                  <div className="w-3 h-3 rounded-full bg-[#6366f1] mr-1 md:mr-2"></div>
                  <span className="text-xs md:text-sm text-gray-600">Net Profit</span>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:flex md:space-x-4 gap-1 text-sm w-full md:w-auto text-center md:text-left">
                <div className="border rounded-md py-1 px-2 md:border-0 md:p-0">
                  <span className="text-gray-600">Total Income:</span>{" "}
                  <span className="font-semibold text-gray-900">{formatCurrency(totalIncome)}</span>
                </div>
                <div className="border rounded-md py-1 px-2 md:border-0 md:p-0">
                  <span className="text-gray-600">Total Expenses:</span>{" "}
                  <span className="font-semibold text-gray-900">{formatCurrency(totalExpenses)}</span>
                </div>
                <div className="border rounded-md py-1 px-2 md:border-0 md:p-0">
                  <span className="text-gray-600">Net Profit:</span>{" "}
                  <span className={`font-semibold ${netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {formatCurrency(netProfit)}
                  </span>
                </div>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
