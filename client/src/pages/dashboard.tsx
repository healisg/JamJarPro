import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "@/components/layout";
import { UpcomingGigs } from "@/components/dashboard/upcoming-gigs";
import ExpenseList from "@/components/dashboard/expense-list";
import CalendarView from "@/components/dashboard/calendar-view";
import { GettingStartedChecklist } from "@/components/dashboard/getting-started-checklist";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { 
  Plus, 
  TrendingUp, 
  Calendar, 
  Receipt, 
  DollarSign, 
  Clock,
  Sparkles,
  ArrowUp,
  ArrowDown
} from "lucide-react";
// Dashboard-specific types
interface DashboardStats {
  monthlyIncome: number;
  monthlyExpenses: number;
  upcomingGigsCount: number;
  pendingPayments: number;
}

interface FinancialData {
  labels: string[];
  income: number[];
  expenses: number[];
  profit: number[];
}

interface CategorySummary {
  name: string;
  value: number;
  count: number;
}
import { formatCurrency, formatDateShort } from "@/lib/utils";
import { format, startOfToday } from "date-fns";
import GigForm from "@/components/gig-form";
import ExpenseForm from "@/components/expense-form";
import AvailabilityChecker from "@/components/availability-checker";
import { useMediaQuery } from "@/hooks/use-media-query";
import { apiRequest } from "@/lib/api";
import { MobileGigForm } from "@/components/gigs/mobile-gig-form";
import { MobileExpenseForm } from "@/components/expenses/mobile-expense-form";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

export default function Dashboard() {
  const [gigFormOpen, setGigFormOpen] = useState(false);
  const [expenseFormOpen, setExpenseFormOpen] = useState(false);
  const { toast } = useToast();
  const isMobile = useMediaQuery("(max-width: 768px)");
  const queryClient = useQueryClient();

  const handleMobileGigSubmit = async (data: any) => {
    try {
      const gigData = {
        ...data,
        time: data.time || null,
        notes: data.notes || null,
      };

      const res = await apiRequest("POST", "/api/gigs", gigData);
      
      // Check if the request was successful
      if (!res.ok) {
        const errorData = await res.json();
        
        // Handle gig limit error specifically
        if (res.status === 403 && errorData.error === "Gig limit reached") {
          toast({
            title: "Gig Limit Reached",
            description: errorData.message || "You've reached your gig limit. Please upgrade to add more gigs.",
            variant: "destructive",
          });
          return;
        }
        
        // Handle other errors
        throw new Error(errorData.message || "Failed to create gig");
      }
      
      const result = await res.json();

      queryClient.invalidateQueries({ queryKey: ["/api/gigs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });

      toast({
        title: "Success!",
        description: "Gig created successfully.",
      });

      setGigFormOpen(false);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create gig. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleMobileExpenseSubmit = async (data: any) => {
    try {
      const response = await apiRequest("POST", "/api/expenses", {
        ...data,
        gigId: data.gigId || null,
      });

      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });

      toast({
        title: "Success!",
        description: "Expense added successfully.",
      });

      setExpenseFormOpen(false);

    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add expense. Please try again.",
        variant: "destructive",
      });
    }
  };

  const { user } = useAuth();
  const [financialPeriod, setFinancialPeriod] = useState<string>("quarter");
  const [calendarView, setCalendarView] = useState<"month" | "week">("month");

  // Fetch dashboard stats
  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  // Fetch financial data
  const { data: financialData, isLoading: financialLoading } =
    useQuery<FinancialData>({
      queryKey: ["/api/dashboard/financial", financialPeriod],
      queryFn: async ({ queryKey }) => {
        const res = await fetch(
          `/api/dashboard/financial?period=${queryKey[1]}`,
        );
        if (!res.ok) throw new Error("Failed to fetch financial data");
        return res.json();
      },
    });

  // Fetch expense categories
  const { data: expenseCategories, isLoading: categoriesLoading } = useQuery<
    CategorySummary[]
  >({
    queryKey: ["/api/dashboard/expense-categories", "month"],
    queryFn: async ({ queryKey }) => {
      const res = await fetch(
        `/api/dashboard/expense-categories?period=${queryKey[1]}`,
      );
      if (!res.ok) throw new Error("Failed to fetch expense categories");
      return res.json();
    },
  });

  const chartData = financialData?.labels.map((label: string, index: number) => ({
    name: label,
    income: financialData.income[index],
    expenses: financialData.expenses[index],
    profit: financialData.profit[index],
  })) || [];

  // Format category data for pie chart
  const totalExpenses = expenseCategories?.reduce((sum, cat) => sum + cat.value, 0) || 0;
  const categoryData = expenseCategories?.map((cat) => ({
    name: cat.name?.charAt(0).toUpperCase() + (cat.name?.slice(1) || ''),
    value: cat.value,
    percentage: totalExpenses > 0 ? ((cat.value / totalExpenses) * 100).toFixed(1) : '0',
  })) || [];

  // Vibrant colors for semi-circle chart
  const COLORS = ['#d946ef', '#6366f1', '#a78bfa', '#f59e0b', '#10b981'];

  // Greeting based on time of day
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  // Calculate current month profit
  const currentMonthProfit = (stats?.monthlyIncome || 0) - (stats?.monthlyExpenses || 0);
  const profitTrend = currentMonthProfit >= 0 ? "up" : "down";
  const profitPercentage = stats?.monthlyIncome && stats?.monthlyIncome > 0 
    ? ((currentMonthProfit / stats.monthlyIncome) * 100).toFixed(0) 
    : "0";

  return (
    <Layout pageTitle="Dashboard">
      <div className="min-h-screen bg-muted -m-6 p-6">
        <div className="space-y-6">
          {/* Hero Section with Impact */}
          <div className="bg-gradient-to-br from-purple-600 via-indigo-600 to-blue-600 rounded-3xl p-8 text-white shadow-2xl shadow-purple-200/50 relative overflow-hidden">
            {/* Background pattern */}
            <div className="absolute inset-0 opacity-10">
              <div className="absolute top-0 right-0 w-96 h-96 bg-card rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2"></div>
              <div className="absolute bottom-0 left-0 w-96 h-96 bg-card rounded-full blur-3xl transform -translate-x-1/2 translate-y-1/2"></div>
            </div>
            
            <div className="relative z-10">
              {/* Greeting */}
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-5 w-5" />
                <span className="text-sm font-medium opacity-90">
                  {format(startOfToday(), "EEEE, MMMM d, yyyy")}
                </span>
              </div>
              
              <h1 className="text-4xl md:text-5xl font-bold mb-6">
                {getGreeting()}, {user?.fullName?.split(" ")[0] || user?.username}
              </h1>
              
              {/* Main Metric */}
              <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
                <div>
                  <p className="text-white/80 text-sm font-medium mb-2">Monthly Net Income</p>
                  <div className="flex items-baseline gap-3">
                    <span className="text-6xl font-bold">
                      {formatCurrency(currentMonthProfit)}
                    </span>
                    <div className={`flex items-center gap-1 px-3 py-1 rounded-full ${
                      profitTrend === 'up' ? 'bg-green-500/20' : 'bg-red-500/20'
                    }`}>
                      {profitTrend === 'up' ? (
                        <ArrowUp className="h-4 w-4" />
                      ) : (
                        <ArrowDown className="h-4 w-4" />
                      )}
                      <span className="text-sm font-semibold">{profitPercentage}%</span>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-6 mt-4 text-sm">
                    <div>
                      <span className="text-white/70">Income: </span>
                      <span className="font-semibold">{formatCurrency(stats?.monthlyIncome || 0)}</span>
                    </div>
                    <div>
                      <span className="text-white/70">Expenses: </span>
                      <span className="font-semibold">{formatCurrency(stats?.monthlyExpenses || 0)}</span>
                    </div>
                  </div>
                </div>
                
                {/* Quick Actions */}
                <div className="flex gap-3">
                  <Button 
                    onClick={() => setGigFormOpen(true)}
                    className="bg-white/20 hover:bg-white/30 border border-white/30 backdrop-blur-sm text-white"
                    size="lg"
                  >
                    <Plus className="mr-2 h-5 w-5" />
                    Add Gig
                  </Button>
                  <AvailabilityChecker
                    trigger={
                      <Button 
                        variant="outline" 
                        size="lg"
                        className="bg-card text-purple-600 hover:bg-white/90 border-0"
                      >
                        <Clock className="mr-2 h-5 w-5" />
                        Check Availability
                      </Button>
                    }
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Vibrant Gradient Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Income */}
            <div className="bg-gradient-to-br from-green-600 to-emerald-600 rounded-2xl p-6 text-white shadow-lg shadow-green-200/50">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-white/20 p-3 rounded-xl">
                  <DollarSign className="h-6 w-6" />
                </div>
                <TrendingUp className="h-5 w-5 opacity-70" />
              </div>
              <p className="text-white/80 text-sm font-medium mb-1">Monthly Income</p>
              <p className="text-3xl font-bold">
                {statsLoading ? "..." : formatCurrency(stats?.monthlyIncome || 0)}
              </p>
            </div>

            {/* Total Expenses */}
            <div className="bg-gradient-to-br from-red-600 to-pink-600 rounded-2xl p-6 text-white shadow-lg shadow-red-200/50">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-white/20 p-3 rounded-xl">
                  <Receipt className="h-6 w-6" />
                </div>
                <Receipt className="h-5 w-5 opacity-70" />
              </div>
              <p className="text-white/80 text-sm font-medium mb-1">Monthly Expenses</p>
              <p className="text-3xl font-bold">
                {statsLoading ? "..." : formatCurrency(stats?.monthlyExpenses || 0)}
              </p>
            </div>

            {/* Upcoming Gigs */}
            <div className="bg-gradient-to-br from-blue-600 to-cyan-600 rounded-2xl p-6 text-white shadow-lg shadow-blue-200/50">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-white/20 p-3 rounded-xl">
                  <Calendar className="h-6 w-6" />
                </div>
                <Calendar className="h-5 w-5 opacity-70" />
              </div>
              <p className="text-white/80 text-sm font-medium mb-1">Upcoming Gigs</p>
              <p className="text-3xl font-bold">
                {statsLoading ? "..." : stats?.upcomingGigsCount || 0}
              </p>
            </div>

            {/* Pending Payments */}
            <div className="bg-gradient-to-br from-purple-600 to-indigo-600 rounded-2xl p-6 text-white shadow-lg shadow-purple-200/50">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-white/20 p-3 rounded-xl">
                  <Clock className="h-6 w-6" />
                </div>
                <Clock className="h-5 w-5 opacity-70" />
              </div>
              <p className="text-white/80 text-sm font-medium mb-1">Pending Payments</p>
              <p className="text-3xl font-bold">
                {statsLoading ? "..." : formatCurrency(stats?.pendingPayments || 0)}
              </p>
            </div>
          </div>

          {/* Financial Overview Chart */}
          <div className="bg-card rounded-2xl border border-border shadow-lg p-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
              <div>
                <h3 className="text-xl font-semibold text-foreground">Financial Overview</h3>
                <p className="text-sm text-muted-foreground mt-1">Income, expenses, and profit trends</p>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant={financialPeriod === "month" ? "default" : "outline"}
                  onClick={() => setFinancialPeriod("month")}
                >
                  Month
                </Button>
                <Button
                  size="sm"
                  variant={financialPeriod === "quarter" ? "default" : "outline"}
                  onClick={() => setFinancialPeriod("quarter")}
                >
                  Quarter
                </Button>
                <Button
                  size="sm"
                  variant={financialPeriod === "year" ? "default" : "outline"}
                  onClick={() => setFinancialPeriod("year")}
                >
                  Year
                </Button>
              </div>
            </div>

            {financialLoading ? (
              <div className="h-80 flex items-center justify-center">
                <p className="text-muted-foreground">Loading financial data...</p>
              </div>
            ) : !chartData.length ? (
              <div className="h-80 flex flex-col items-center justify-center bg-gradient-to-b from-blue-50 to-white rounded-xl">
                <DollarSign className="h-16 w-16 text-muted-foreground mb-3" />
                <p className="text-muted-foreground font-medium">No financial data available</p>
                <p className="text-sm text-muted-foreground mt-1">Add gigs and expenses to see analytics</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={320}>
                <AreaChart
                  data={chartData}
                  margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorExpenses" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis 
                    dataKey="name" 
                    stroke="#9ca3af"
                    fontSize={12}
                  />
                  <YAxis 
                    stroke="#9ca3af"
                    fontSize={12}
                    tickFormatter={(value) => `£${value > 1000 ? (value / 1000).toFixed(0) + 'k' : value}`}
                  />
                  <RechartsTooltip 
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
                    stroke="#10b981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorIncome)"
                    name="Income"
                  />
                  <Area
                    type="monotone"
                    dataKey="expenses"
                    stroke="#ef4444"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorExpenses)"
                    name="Expenses"
                  />
                  <Area
                    type="monotone"
                    dataKey="profit"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorProfit)"
                    name="Net Profit"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Getting Started Checklist – visible for new users only */}
          <GettingStartedChecklist
            onGigFormOpen={() => setGigFormOpen(true)}
            onExpenseFormOpen={() => setExpenseFormOpen(true)}
          />

          {/* Upcoming Gigs and Recent Expenses */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <UpcomingGigs />
            <ExpenseList />
          </div>

          {/* Calendar and Expense Categories */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Calendar - 2 columns on desktop */}
            <div className="lg:col-span-2">
              <CalendarView view={calendarView} onViewChange={setCalendarView} />
            </div>

            {/* Expense Categories - Semi-circle Doughnut */}
            <div className="bg-card rounded-2xl border border-border shadow-lg">
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="text-xl font-semibold text-foreground">Expense Categories</h3>
                    <p className="text-sm text-muted-foreground mt-1">Monthly breakdown</p>
                  </div>
                </div>

                {categoriesLoading ? (
                  <div className="h-60 flex items-center justify-center">
                    <p className="text-muted-foreground">Loading categories...</p>
                  </div>
                ) : !categoryData.length ? (
                  <div className="h-60 flex flex-col items-center justify-center bg-gradient-to-b from-blue-50 to-white rounded-xl">
                    <Receipt className="h-12 w-12 text-muted-foreground mb-3" />
                    <p className="text-muted-foreground font-medium">No expense data</p>
                    <p className="text-sm text-muted-foreground mt-1">Add expenses to see breakdown</p>
                  </div>
                ) : (
                  <>
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie
                          data={categoryData}
                          cx="50%"
                          cy="100%"
                          startAngle={180}
                          endAngle={0}
                          innerRadius={60}
                          outerRadius={100}
                          dataKey="value"
                          paddingAngle={2}
                        >
                          {categoryData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <RechartsTooltip 
                          formatter={(value: any) => formatCurrency(value)}
                          contentStyle={{ 
                            backgroundColor: 'white', 
                            border: '1px solid #e5e7eb',
                            borderRadius: '8px'
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>

                    <div className="space-y-3 mt-6">
                      {categoryData.map((category, index) => (
                        <div key={index} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: COLORS[index % COLORS.length] }}
                            />
                            <span className="text-sm text-foreground">{category.name}</span>
                          </div>
                          <span className="text-sm font-semibold text-foreground">
                            {category.percentage}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Action Buttons */}
          <div className="grid grid-cols-2 gap-3 lg:hidden fixed bottom-4 left-4 right-4 z-40">
            <Button 
              onClick={() => setGigFormOpen(true)} 
              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 shadow-lg"
              size="lg"
            >
              <Plus className="mr-2 h-5 w-5" />
              Add Gig
            </Button>
            <Button 
              onClick={() => setExpenseFormOpen(true)} 
              variant="outline" 
              className="bg-card shadow-lg"
              size="lg"
            >
              <Plus className="mr-2 h-5 w-5" />
              Add Expense
            </Button>
          </div>
        </div>
      </div>

      {/* Modals */}
      {isMobile ? (
        <MobileGigForm
          open={gigFormOpen}
          onOpenChange={setGigFormOpen}
          onSubmit={handleMobileGigSubmit}
        />
      ) : (
        <GigForm
          open={gigFormOpen}
          onOpenChange={setGigFormOpen}
        />
      )}
      {isMobile ? (
        <MobileExpenseForm
          open={expenseFormOpen}
          onOpenChange={setExpenseFormOpen}
          onSubmit={handleMobileExpenseSubmit}
        />
      ) : (
        <ExpenseForm open={expenseFormOpen} onOpenChange={setExpenseFormOpen} />
      )}
    </Layout>
  );
}
