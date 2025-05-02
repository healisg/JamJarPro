import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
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
import { Plus } from "lucide-react";
import { DashboardStats, FinancialData, CategorySummary } from "@shared/schema";
import { formatCurrency, formatDateShort } from "@/lib/utils";
import { format, startOfToday } from "date-fns";
import GigForm from "@/components/gig-form";
import ExpenseForm from "@/components/expense-form";

export default function Dashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [financialPeriod, setFinancialPeriod] = useState<string>("quarter");
  const [calendarView, setCalendarView] = useState<"month" | "week">("month");
  const [gigFormOpen, setGigFormOpen] = useState(false);
  const [expenseFormOpen, setExpenseFormOpen] = useState(false);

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

  <Card className="lg:col-span-2">
    <CardHeader className="flex flex-row justify-between items-center space-y-0 pb-2">
      <CardTitle>Financial Overview</CardTitle>
      <div className="flex space-x-2">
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
    </CardHeader>
    <CardContent className="p-0">
      {financialLoading ? (
        <div className="h-60 flex items-center justify-center">
          <p>Loading financial data...</p>
        </div>
      ) : !chartData.length ? (
        <div className="h-60 flex items-center justify-center flex-col">
          <p className="text-muted-foreground">No financial data available</p>
          <p className="text-sm text-muted-foreground">
            Add gigs and expenses to see financial analytics
          </p>
        </div>
      ) : (
        <LineChartComponent
          data={chartData}
          height={240}
          lines={[
            {
              dataKey: "income",
              stroke: "hsl(var(--chart-1))",
              name: "Income",
            },
            {
              dataKey: "expenses-profile-completion",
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
  </Card>;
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

  return (
    <Layout pageTitle="Dashboard">
      {/* Welcome & Date Banner */}
      <div className="mb-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center">
          <div>
            <h2 className="text-2xl font-semibold">
              {getGreeting()}, {user?.fullName || user?.username}
            </h2>
            <p className="text-muted-foreground mt-1">
              {format(startOfToday(), "EEEE, MMMM d, yyyy")}
            </p>
          </div>
          <div className="mt-4 md:mt-0 flex gap-3">
            <Button variant="outline" onClick={() => setExpenseFormOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Expense
            </Button>
            <Button onClick={() => setGigFormOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add New Gig
            </Button>
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <StatsCard
          title="Monthly Income"
          value={statsLoading ? "Loading..." : stats?.monthlyIncome || 0}
          type="income"
          trend={{ value: 12, isPositive: true }}
        />
        <StatsCard
          title="Monthly Expenses"
          value={statsLoading ? "Loading..." : stats?.monthlyExpenses || 0}
          type="expense"
          trend={{ value: 8, isPositive: false }}
        />
        <StatsCard
          title="Upcoming Gigs"
          value={
            statsLoading ? "..." : stats?.upcomingGigsCount.toString() || "0"
          }
          type="gigs"
          description="Next: May 5, 2024"
        />
        <StatsCard
          title="Pending Payments"
          value={statsLoading ? "Loading..." : stats?.pendingPayments || 0}
          type="payments"
          description={`${statsLoading ? "..." : "3"} payments pending`}
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Financial Overview */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row justify-between items-center space-y-0 pb-2">
            <CardTitle>Financial Overview</CardTitle>
            <div className="flex space-x-2">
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
          </CardHeader>
          <CardContent className="p-0">
            {financialLoading ? (
              <div className="h-60 flex items-center justify-center">
                <p>Loading financial data...</p>
              </div>
            ) : !chartData.length ? (
              <div className="h-60 flex items-center justify-center flex-col">
                <p className="text-muted-foreground">
                  No financial data available
                </p>
                <p className="text-sm text-muted-foreground">
                  Add gigs and expenses to see financial analytics
                </p>
              </div>
            ) : (
              <LineChartComponent
                data={chartData}
                height={240}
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

        {/* Upcoming Gigs */}
        <UpcomingGigs />
      </div>

      {/* Second Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        {/* Calendar */}
        <div className="lg:col-span-2">
          <CalendarView view={calendarView} onViewChange={setCalendarView} />
        </div>

        {/* Recent Expenses */}
        <ExpenseList />
      </div>

      {/* Third Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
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

        {/* Activity Feed & Pending Payments */}
        <div className="flex flex-col gap-6 lg:col-span-2">
          {/* Pending Payments */}
          <Card>
            <CardHeader className="flex flex-row justify-between items-center space-y-0 pb-2">
              <CardTitle>Pending Payments</CardTitle>
              <Button variant="link" size="sm" className="text-primary p-0">
                View All
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="border border-border rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <p className="font-medium">The Roxy Theater</p>
                    <span className="font-semibold text-primary">$1,200</span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">
                    Performance Fee • May 12, 2024
                  </p>
                  <div className="flex justify-between items-center mt-3">
                    <span className="bg-amber-500/20 text-amber-500 text-xs px-2 py-1 rounded-full">
                      Due in 10 days
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-primary h-8"
                    >
                      Send Reminder
                    </Button>
                  </div>
                </div>

                <div className="border border-border rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <p className="font-medium">Sound Garden Festival</p>
                    <span className="font-semibold text-primary">$1,500</span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">
                    Deposit • May 18, 2024
                  </p>
                  <div className="flex justify-between items-center mt-3">
                    <span className="bg-amber-500/20 text-amber-500 text-xs px-2 py-1 rounded-full">
                      Due in 15 days
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-primary h-8"
                    >
                      Send Reminder
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card>
            <CardHeader className="flex flex-row justify-between items-center space-y-0 pb-2">
              <CardTitle>Recent Activity</CardTitle>
              <Button variant="link" size="sm" className="text-primary p-0">
                View All
              </Button>
            </CardHeader>
            <CardContent>
              <div className="relative pl-6 space-y-6 before:absolute before:left-1.5 before:top-0 before:h-full before:w-0.5 before:bg-border">
                <div className="relative">
                  <div className="absolute left-[-24px] top-0 w-4 h-4 rounded-full bg-primary border-2 border-background"></div>
                  <p className="font-medium">New gig confirmed</p>
                  <p className="text-sm text-muted-foreground">
                    Sound Garden Festival - May 18, 2024
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    2 hours ago
                  </p>
                </div>

                <div className="relative">
                  <div className="absolute left-[-24px] top-0 w-4 h-4 rounded-full bg-secondary border-2 border-background"></div>
                  <p className="font-medium">Expense added</p>
                  <p className="text-sm text-muted-foreground">
                    Guitar Strings - $45
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Yesterday
                  </p>
                </div>

                <div className="relative">
                  <div className="absolute left-[-24px] top-0 w-4 h-4 rounded-full bg-accent border-2 border-background"></div>
                  <p className="font-medium">Payment received</p>
                  <p className="text-sm text-muted-foreground">
                    The Blue Note Jazz Club - $850
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    2 days ago
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modals */}
      <GigForm open={gigFormOpen} onOpenChange={setGigFormOpen} />

      <ExpenseForm open={expenseFormOpen} onOpenChange={setExpenseFormOpen} />
    </Layout>
  );
}
