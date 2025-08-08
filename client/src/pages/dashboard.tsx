import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "@/components/layout";
import StatsCard from "@/components/dashboard/stats-card";
import UpcomingGigs from "@/components/dashboard/upcoming-gigs";
import ExpenseList from "@/components/dashboard/expense-list";
import CalendarView from "@/components/dashboard/calendar-view";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { LineChartComponent, PieChartComponent } from "@/components/ui/chart";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { Plus, TrendingUp, Calendar, Receipt, DollarSign, Clock } from "lucide-react";
import { DashboardStats, FinancialData, CategorySummary } from "@shared/schema";
import { formatCurrency, formatDateShort } from "@/lib/utils";
import { format, startOfToday } from "date-fns";
import GigForm from "@/components/gig-form";
import ExpenseForm from "@/components/expense-form";
import AvailabilityChecker from "@/components/availability-checker";
import { useMediaQuery } from "@/hooks/use-media-query";
import { apiRequest } from "@/lib/api";
import { MobileGigForm } from "@/components/gigs/mobile-gig-form";
import { MobileExpenseForm } from "@/components/expenses/mobile-expense-form";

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
        description: "Failed to create gig. Please try again.",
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

  const chartData = React.useMemo(() => {
    if (!financialData) return [];

    return financialData.labels.map((label, index) => ({
      name: label,
      income: financialData.income[index],
      expenses: financialData.expenses[index],
      profit: financialData.profit[index],
    }));
  }, [financialData]);

  // Format category data for pie chart
  const categoryData = React.useMemo(() => {
    if (!expenseCategories) return [];
    return expenseCategories.map((cat) => ({
      name: cat.category.charAt(0).toUpperCase() + cat.category.slice(1),
      value: cat.amount,
      percentage: cat.percentage,
    }));
  }, [expenseCategories]);

  // Color scheme for charts
  const pieChartColors = [
    "hsl(var(--chart-1))",
    "hsl(var(--chart-2))",
    "hsl(var(--chart-3))",
    "hsl(var(--chart-4))",
    "hsl(var(--chart-5))",
  ];

  // Greeting based on time of day
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  // Calculate current month profit
  const currentMonthProfit = stats?.monthlyIncome - stats?.monthlyExpenses || 0;
  const profitTrend = currentMonthProfit > 0 ? "up" : "down";

  return (
    <Layout pageTitle="Dashboard">
      {/* Mobile-optimized Header */}
      <div className="mb-4 md:mb-6">
        <div className="flex flex-col space-y-3 md:flex-row md:justify-between md:items-center md:space-y-0">
          <div>
            <h2 className="text-xl md:text-2xl font-semibold">
              {getGreeting()}, {user?.fullName?.split(" ")[0] || user?.username}
            </h2>
            <p className="text-muted-foreground text-sm md:text-base mt-1">
              {format(startOfToday(), "EEEE, MMMM d, yyyy")}
            </p>
          </div>
        </div>
      </div>

      {/* Main Financial Card - Mobile First */}
      <Card className="mb-4 md:mb-6 bg-gradient-to-br from-primary to-primary/80 text-primary-foreground">
        <CardContent className="p-4 md:p-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="text-sm md:text-base font-medium opacity-90">Monthly Net Income</h3>
              <div className="flex items-baseline space-x-2 mt-1">
                <span className="text-2xl md:text-3xl font-bold">
                  {formatCurrency(currentMonthProfit)}
                </span>
                <div className="flex items-center text-xs md:text-sm opacity-80">
                  <TrendingUp className={`h-3 w-3 md:h-4 md:w-4 mr-1 ${profitTrend === 'down' ? 'rotate-180' : ''}`} />
                  <span>This month</span>
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <Button 
                variant="secondary" 
                size="sm"
                onClick={() => setGigFormOpen(true)}
                className="text-xs md:text-sm"
              >
                <Plus className="h-3 w-3 md:h-4 md:w-4 mr-1" />
                Add Gig
              </Button>
              <AvailabilityChecker
                trigger={
                  <Button 
                    variant="outline" 
                    size="sm"
                    className="text-xs md:text-sm bg-white/20 hover:bg-white/30 border-white/30"
                  >
                    <Clock className="h-3 w-3 md:h-4 md:w-4 mr-1" />
                    Check
                  </Button>
                }
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs md:text-sm opacity-80">
            <span>Income: {formatCurrency(stats?.monthlyIncome || 0)}</span>
            <span>Expenses: {formatCurrency(stats?.monthlyExpenses || 0)}</span>
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats Grid - Mobile Optimized */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-6 mb-4 md:mb-6">
        <Card className="p-3 md:p-4">
          <div className="flex items-center space-x-2 md:space-x-3">
            <div className="bg-green-100 p-2 rounded-full">
              <DollarSign className="h-3 w-3 md:h-4 md:w-4 text-green-600" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs md:text-sm text-muted-foreground truncate">Income</p>
              <p className="text-sm md:text-base font-semibold">
                {statsLoading ? "..." : formatCurrency(stats?.monthlyIncome || 0)}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-3 md:p-4">
          <div className="flex items-center space-x-2 md:space-x-3">
            <div className="bg-red-100 p-2 rounded-full">
              <Receipt className="h-3 w-3 md:h-4 md:w-4 text-red-600" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs md:text-sm text-muted-foreground truncate">Expenses</p>
              <p className="text-sm md:text-base font-semibold">
                {statsLoading ? "..." : formatCurrency(stats?.monthlyExpenses || 0)}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-3 md:p-4">
          <div className="flex items-center space-x-2 md:space-x-3">
            <div className="bg-blue-100 p-2 rounded-full">
              <Calendar className="h-3 w-3 md:h-4 md:w-4 text-blue-600" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs md:text-sm text-muted-foreground truncate">Gigs</p>
              <p className="text-sm md:text-base font-semibold">
                {statsLoading ? "..." : stats?.upcomingGigsCount.toString() || "0"}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-3 md:p-4">
          <div className="flex items-center space-x-2 md:space-x-3">
            <div className="bg-purple-100 p-2 rounded-full">
              <TrendingUp className="h-3 w-3 md:h-4 md:w-4 text-purple-600" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs md:text-sm text-muted-foreground truncate">Pending</p>
              <p className="text-sm md:text-base font-semibold">
                {statsLoading ? "..." : formatCurrency(stats?.pendingPayments || 0)}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Action Buttons - Mobile Friendly */}
      <div className="grid grid-cols-3 gap-2 mb-4 md:hidden">
        <Button onClick={() => setGigFormOpen(true)} className="w-full">
          <Plus className="mr-2 h-4 w-4" />
          Add Gig
        </Button>
        <AvailabilityChecker
          trigger={
            <Button variant="outline" className="w-full">
              <Clock className="mr-2 h-4 w-4" />
              Check
            </Button>
          }
        />
        <Button variant="outline" onClick={() => setExpenseFormOpen(true)} className="w-full">
          <Plus className="mr-2 h-4 w-4" />
          Add Expense
        </Button>
      </div>

      {/* Main Content Grid - Responsive */}
      <div className="space-y-4 md:space-y-6">
        {/* Financial Overview */}
        <Card>
          <CardHeader className="flex flex-col space-y-2 md:flex-row md:justify-between md:items-center md:space-y-0 pb-2">
            <CardTitle className="text-base md:text-lg">Financial Overview</CardTitle>
            <div className="flex space-x-1 md:space-x-2">
              <Button
                size="sm"
                variant={financialPeriod === "month" ? "default" : "outline"}
                onClick={() => setFinancialPeriod("month")}
                className="text-xs md:text-sm px-2 md:px-3"
              >
                Month
              </Button>
              <Button
                size="sm"
                variant={financialPeriod === "quarter" ? "default" : "outline"}
                onClick={() => setFinancialPeriod("quarter")}
                className="text-xs md:text-sm px-2 md:px-3"
              >
                Quarter
              </Button>
              <Button
                size="sm"
                variant={financialPeriod === "year" ? "default" : "outline"}
                onClick={() => setFinancialPeriod("year")}
                className="text-xs md:text-sm px-2 md:px-3"
              >
                Year
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-3 md:p-6">
            {financialLoading ? (
              <div className="h-40 md:h-60 flex items-center justify-center">
                <p className="text-sm">Loading financial data...</p>
              </div>
            ) : !chartData.length ? (
              <div className="h-40 md:h-60 flex items-center justify-center flex-col">
                <p className="text-muted-foreground text-sm">
                  No financial data available
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Add gigs and expenses to see financial analytics
                </p>
              </div>
            ) : (
              <LineChartComponent
                data={chartData}
                height={window.innerWidth < 768 ? 200 : 240}
                lines={[
                  {
                    dataKey: "income",
                    stroke: "hsl(var(--chart-1))",
                    name: "Income",
                  },
                  {
                    dataKey: "expenses",
                    stroke: "hsl(var(--chart-2))",
                    name: "Expenses",
                  },
                  {
                    dataKey: "profit",
                    stroke: "hsl(var(--chart-3))",
                    name: "Net Profit",
                  },
                ]}
              />
            )}
          </CardContent>
        </Card>

        {/* Grid Layout for Mobile */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
          {/* Upcoming Gigs */}
          <UpcomingGigs />

          {/* Recent Expenses */}
          <ExpenseList />
        </div>

        {/* Calendar - Full Width on Mobile */}
        <div className="lg:hidden">
          <CalendarView view={calendarView} onViewChange={setCalendarView} />
        </div>

        {/* Desktop Layout for Larger Screens */}
        <div className="hidden lg:grid lg:grid-cols-3 lg:gap-6">
          {/* Calendar */}
          <div className="lg:col-span-2">
            <CalendarView view={calendarView} onViewChange={setCalendarView} />
          </div>

          {/* Expense Categories */}
          <Card>
            <CardHeader className="flex flex-row justify-between items-center space-y-0 pb-2">
              <CardTitle>Expense Categories</CardTitle>
              <select
                className="text-sm bg-muted border border-border rounded-md p-1"
                defaultValue="month"
              >
                <option value="month">This Month</option>
                <option value="quarter">This Quarter</option>
                <option value="year">This Year</option>
              </select>
            </CardHeader>
            <CardContent className="p-0">
              {categoriesLoading ? (
                <div className="h-60 flex items-center justify-center">
                  <p>Loading expense categories...</p>
                </div>
              ) : !categoryData.length ? (
                <div className="h-60 flex items-center justify-center flex-col">
                  <p className="text-muted-foreground">
                    No expense data available
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Add expenses to see category breakdown
                  </p>
                </div>
              ) : (
                <PieChartComponent
                  data={categoryData}
                  nameKey="name"
                  dataKey="value"
                  colors={pieChartColors}
                  innerRadius="40%"
                  height={240}
                />
              )}
            </CardContent>
            <CardFooter>
              <div className="space-y-2 w-full">
                {categoryData.map((category, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div
                        className="w-3 h-3 rounded-full mr-2"
                        style={{
                          backgroundColor:
                            pieChartColors[index % pieChartColors.length],
                        }}
                      />
                      <span className="text-sm">{category.name}</span>
                    </div>
                    <span className="text-sm font-medium">
                      {category.percentage}%
                    </span>
                  </div>
                ))}
              </div>
            </CardFooter>
          </Card>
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