import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import { Gig, Expense } from "@shared/schema";
import {
  Calendar,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Download,
} from "lucide-react";

import {
  ResponsiveContainer,
  Pie,
  PieChart,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  RadialBarChart,
  RadialBar,
} from "recharts";

// Define the time periods for filtering
const TIME_PERIODS = [
  { value: "7days", label: "7 Days" },
  { value: "30days", label: "30 Days" },
  { value: "90days", label: "90 Days" },
  { value: "6months", label: "6 Months" },
  { value: "1year", label: "1 Year" },
  { value: "all", label: "All Time" },
];

// Vibrant colors matching the HTML dashboard
const EXPENSE_COLORS = ["#d946ef", "#6366f1", "#a78bfa", "#f59e0b", "#10b981", "#3b82f6"];

export default function ReportsPage() {
  const [timePeriod, setTimePeriod] = useState("6months");

  // Fetch gigs data
  const { 
    data: gigs,
    isLoading: isGigsLoading,
    error: gigsError
  } = useQuery<Gig[]>({
    queryKey: ['/api/gigs'],
    queryFn: async () => {
      const res = await fetch("/api/gigs", {
        credentials: "include",
      });
      
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      
      return res.json();
    },
  });

  // Fetch expenses data
  const { 
    data: expenses,
    isLoading: isExpensesLoading,
    error: expensesError
  } = useQuery<Expense[]>({
    queryKey: ['/api/expenses'],
    queryFn: async () => {
      const res = await fetch("/api/expenses", {
        credentials: "include",
      });
      
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      
      return res.json();
    },
  });

  // Filter data based on selected time period
  const getFilteredData = (data: any[], dateField: string) => {
    if (!data) return [];
    
    const now = new Date();
    let cutoffDate = new Date();
    
    switch (timePeriod) {
      case "7days":
        cutoffDate.setDate(now.getDate() - 7);
        break;
      case "30days":
        cutoffDate.setDate(now.getDate() - 30);
        break;
      case "90days":
        cutoffDate.setDate(now.getDate() - 90);
        break;
      case "6months":
        cutoffDate.setMonth(now.getMonth() - 6);
        break;
      case "1year":
        cutoffDate.setFullYear(now.getFullYear() - 1);
        break;
      case "all":
      default:
        cutoffDate = new Date(0);
        break;
    }
    
    return data.filter(item => new Date(item[dateField]) >= cutoffDate);
  };

  // Get filtered gigs and expenses
  const filteredGigs = gigs ? getFilteredData(gigs, 'date') : [];
  const filteredExpenses = expenses ? getFilteredData(expenses, 'date') : [];

  // Calculate total income
  const totalIncome = filteredGigs.reduce((sum, gig) => {
    return sum + (gig.amount ? parseFloat(gig.amount.toString()) : 0);
  }, 0);

  // Calculate total expenses
  const totalExpenses = filteredExpenses.reduce((sum, expense) => {
    return sum + (expense.amount ? parseFloat(expense.amount.toString()) : 0);
  }, 0);

  // Calculate net profit
  const netProfit = totalIncome - totalExpenses;

  // Calculate performance metrics
  const totalGigs = filteredGigs.length;
  const avgIncomePerGig = totalGigs > 0 ? totalIncome / totalGigs : 0;
  const profitMargin = totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0;

  // Prepare data for income by month chart
  const prepareMonthlyIncomeData = () => {
    if (!filteredGigs.length && !filteredExpenses.length) return [];
    
    const monthlyData: Record<string, any> = {};
    
    filteredGigs.forEach(gig => {
      const date = new Date(gig.date);
      const monthKey = `${date.getFullYear()}-${date.getMonth() + 1}`;
      const amount = gig.amount ? parseFloat(gig.amount.toString()) : 0;
      
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = {
          month: date.toLocaleDateString('en-US', { month: 'short' }),
          income: 0,
          expenses: 0,
          profit: 0,
        };
      }
      
      monthlyData[monthKey].income += amount;
    });
    
    // Add expenses to monthly data
    filteredExpenses.forEach(expense => {
      const date = new Date(expense.date);
      const monthKey = `${date.getFullYear()}-${date.getMonth() + 1}`;
      const amount = expense.amount ? parseFloat(expense.amount.toString()) : 0;
      
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = {
          month: date.toLocaleDateString('en-US', { month: 'short' }),
          income: 0,
          expenses: 0,
          profit: 0,
        };
      }
      
      monthlyData[monthKey].expenses += amount;
    });
    
    // Calculate profit for each month
    Object.keys(monthlyData).forEach(key => {
      monthlyData[key].profit = monthlyData[key].income - monthlyData[key].expenses;
    });
    
    // Convert to array and sort by date
    return Object.entries(monthlyData)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, data]) => data);
  };

  // Prepare expense categories data
  const prepareExpenseCategoriesData = () => {
    if (!filteredExpenses.length) return [];
    
    const categoryTotals: Record<string, number> = {};
    
    filteredExpenses.forEach(expense => {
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

  // Get top earning gigs
  const getTopEarningGigs = () => {
    return filteredGigs
      .filter(gig => gig.amount && gig.amount > 0)
      .sort((a, b) => parseFloat(b.amount?.toString() || '0') - parseFloat(a.amount?.toString() || '0'))
      .slice(0, 5);
  };

  // Prepare the data for the charts
  const monthlyIncomeData = prepareMonthlyIncomeData();
  const expenseCategoriesData = prepareExpenseCategoriesData();
  const topEarningGigs = getTopEarningGigs();

  // Prepare radial bar data for profit margin
  const profitMarginData = [{
    name: 'Profit Margin',
    value: Math.max(0, Math.min(100, profitMargin)),
    fill: profitMargin >= 50 ? '#10b981' : profitMargin >= 25 ? '#f59e0b' : '#ef4444'
  }];

  const isLoading = isGigsLoading || isExpensesLoading;
  const hasError = gigsError || expensesError;

  if (isLoading) {
    return (
      <DashboardLayout title="Reports">
        <div className="min-h-screen bg-gray-50 p-4 md:p-8">
          <div className="max-w-7xl mx-auto">
            <div className="animate-pulse space-y-6">
              <div className="h-8 bg-gray-200 rounded w-48"></div>
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="xl:col-span-2 h-96 bg-gray-200 rounded-2xl"></div>
                <div className="h-96 bg-gray-200 rounded-2xl"></div>
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (hasError) {
    return (
      <DashboardLayout title="Reports">
        <div className="min-h-screen bg-gray-50 p-4 md:p-8">
          <div className="max-w-7xl mx-auto">
            <Card className="border-red-200 bg-red-50">
              <CardContent className="p-6">
                <p className="text-red-800">
                  There was an error loading the report data. Please try again later.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Financial Reports">
      <div className="min-h-screen bg-gray-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Page Header */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-[28px] font-semibold text-gray-900 tracking-tight">Dashboard</h1>
              <p className="text-sm text-gray-600">
                Insights overview · {TIME_PERIODS.find(p => p.value === timePeriod)?.label}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Select value={timePeriod} onValueChange={setTimePeriod}>
                <SelectTrigger className="w-[140px] bg-white border-gray-200">
                  <Calendar className="h-4 w-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIME_PERIODS.map((period) => (
                    <SelectItem key={period.value} value={period.value}>
                      {period.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button className="flex items-center gap-2 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white shadow-lg">
                <Download className="h-4 w-4" />
                Export
              </Button>
            </div>
          </div>

          {/* Main Grid */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            {/* Income Trends - Spans 2 columns on xl screens */}
            <Card className="xl:col-span-2 bg-white border border-gray-100 rounded-2xl shadow-lg shadow-gray-200/50">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-[18px] tracking-tight font-semibold text-gray-900">
                      Income & Expenses
                    </CardTitle>
                    <CardDescription className="text-xs text-gray-500 mt-1">
                      {TIME_PERIODS.find(p => p.value === timePeriod)?.label}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-gray-600">
                      <span className="h-2 w-2 rounded-full bg-sky-400"></span>
                      Income
                    </span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="h-64">
                  {monthlyIncomeData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={monthlyIncomeData}
                        margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.35} />
                            <stop offset="100%" stopColor="#38bdf8" stopOpacity={0.05} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis 
                          dataKey="month" 
                          tick={{ fill: '#6b7280', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis 
                          tick={{ fill: '#6b7280', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(value) => `£${value}`}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'white',
                            border: '1px solid #e5e7eb',
                            borderRadius: '8px',
                            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                          }}
                          formatter={(value: any) => [formatCurrency(value), '']}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="income" 
                          stroke="#38bdf8" 
                          strokeWidth={2}
                          fill="url(#incomeGradient)"
                          fillOpacity={1}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <p className="text-gray-400 text-sm">No data available for this period</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Expense Categories - Pie Chart */}
            <Card className="bg-white border border-gray-100 rounded-2xl shadow-lg shadow-gray-200/50">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-[18px] tracking-tight font-semibold text-gray-900">
                      Expense Categories
                    </CardTitle>
                    <CardDescription className="text-xs text-emerald-500 mt-1 flex items-center gap-1">
                      <TrendingUp className="h-3.5 w-3.5" />
                      {expenseCategoriesData.length} categories tracked
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="h-56 md:h-64">
                  {expenseCategoriesData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={expenseCategoriesData}
                          cx="50%"
                          cy="50%"
                          startAngle={180}
                          endAngle={0}
                          innerRadius={80}
                          outerRadius={110}
                          paddingAngle={2}
                          dataKey="value"
                        >
                          {expenseCategoriesData.map((entry, index) => (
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
                            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                          }}
                          formatter={(value: any) => formatCurrency(value)}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <p className="text-gray-400 text-sm">No expense data available</p>
                    </div>
                  )}
                </div>
                <div className="mt-6 flex flex-wrap items-center gap-4 text-xs">
                  {expenseCategoriesData.slice(0, 3).map((category, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <span 
                        className="h-2 w-2 rounded-full" 
                        style={{ backgroundColor: EXPENSE_COLORS[index % EXPENSE_COLORS.length] }}
                      ></span>
                      <span className="text-gray-600">{category.name}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Second Row - Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Total Income Card */}
            <Card className="bg-white border border-gray-100 rounded-2xl shadow-lg shadow-gray-200/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">Total Income</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-gray-900">{formatCurrency(totalIncome)}</div>
                <p className="text-xs text-gray-500 mt-2">From {totalGigs} gigs</p>
                <div className="mt-4 flex items-center gap-2 text-xs">
                  {totalIncome > 0 ? (
                    <>
                      <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
                      <span className="text-emerald-500">Active income</span>
                    </>
                  ) : (
                    <>
                      <TrendingDown className="h-3.5 w-3.5 text-gray-400" />
                      <span className="text-gray-400">No income yet</span>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Cashflow Card */}
            <Card className="bg-white border border-gray-100 rounded-2xl shadow-lg shadow-gray-200/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">Cashflow</CardTitle>
                <CardDescription className="text-xs">per period</CardDescription>
              </CardHeader>
              <CardContent>
                <div className={`text-3xl font-bold ${netProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {formatCurrency(netProfit)}
                </div>
                <p className="text-xs text-gray-500 mt-2">Net profit margin</p>
                <div className="mt-4 flex items-center gap-2 text-xs">
                  {netProfit >= 0 ? (
                    <>
                      <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
                      <span className="text-emerald-500">Profitable</span>
                    </>
                  ) : (
                    <>
                      <TrendingDown className="h-3.5 w-3.5 text-red-500" />
                      <span className="text-red-500">Loss</span>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Profit Margin - Circular Progress */}
            <Card className="bg-white border border-gray-100 rounded-2xl shadow-lg shadow-gray-200/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">Profit Margin</CardTitle>
                <CardDescription className="text-xs">{TIME_PERIODS.find(p => p.value === timePeriod)?.label}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-48 flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadialBarChart
                      cx="50%"
                      cy="50%"
                      innerRadius="70%"
                      outerRadius="90%"
                      barSize={15}
                      data={profitMarginData}
                      startAngle={90}
                      endAngle={-270}
                    >
                      <RadialBar
                        background={{ fill: '#f3f4f6' }}
                        dataKey="value"
                        cornerRadius={10}
                      />
                      <text
                        x="50%"
                        y="50%"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        className="text-3xl font-bold fill-gray-900"
                      >
                        {profitMargin.toFixed(0)}%
                      </text>
                    </RadialBarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Third Row - Top Earning Gigs */}
          {topEarningGigs.length > 0 && (
            <Card className="bg-white border border-gray-100 rounded-2xl shadow-lg shadow-gray-200/50">
              <CardHeader>
                <CardTitle className="text-[18px] tracking-tight font-semibold text-gray-900">
                  Top Earning Gigs
                </CardTitle>
                <CardDescription className="text-xs text-gray-500">
                  Your highest revenue performances
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {topEarningGigs.map((gig, index) => {
                    const percentage = totalIncome > 0 ? (parseFloat(gig.amount?.toString() || '0') / totalIncome) * 100 : 0;
                    return (
                      <div key={gig.id} className="flex items-center gap-4">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white text-sm font-semibold">
                          {index + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <p className="font-medium text-sm text-gray-900 truncate">{gig.title}</p>
                            <p className="font-semibold text-sm text-gray-900 ml-4">
                              {formatCurrency(parseFloat(gig.amount?.toString() || '0'))}
                            </p>
                          </div>
                          <div className="w-full bg-gray-100 rounded-full h-2">
                            <div
                              className="h-2 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500"
                              style={{ width: `${Math.min(percentage, 100)}%` }}
                            ></div>
                          </div>
                          <p className="text-xs text-gray-500 mt-1">
                            {new Date(gig.date).toLocaleDateString('en-GB', { 
                              day: 'numeric', 
                              month: 'short', 
                              year: 'numeric' 
                            })}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
