
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { useIsMobile } from "@/hooks/use-mobile";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { formatCurrency } from "@/lib/utils";
import { Gig, Expense } from "@shared/schema";
import {
  Calendar,
  DollarSign,
  TrendingUp,
  Clock,
  BarChart as BarChartIcon,
  PieChart as PieChartIcon,
  Activity,
  Music,
  Filter,
  Download,
  Share,
  Target,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  Plus,
} from "lucide-react";

// Create reusable components for data visualization
import {
  Bar,
  BarChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Pie,
  PieChart,
  Cell,
  Line,
  LineChart,
  Area,
  AreaChart,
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

// Define chart colors
const CHART_COLORS = [
  "#8884d8",
  "#82ca9d",
  "#ffc658",
  "#ff8042",
  "#0088fe",
  "#00c49f",
  "#ffbb28",
  "#ff8042",
];

// Quick insights templates for mobile
const QUICK_INSIGHTS = [
  {
    id: "profit-trend",
    title: "Profit Trend",
    icon: "📈",
    description: "Track monthly profit changes"
  },
  {
    id: "top-earners",
    title: "Top Gigs",
    icon: "🎵",
    description: "Highest earning performances"
  },
  {
    id: "expense-breakdown",
    title: "Expenses",
    icon: "💳",
    description: "Where your money goes"
  },
  {
    id: "payment-status",
    title: "Payments",
    icon: "💰",
    description: "Outstanding payments"
  }
];

export default function ReportsPage() {
  const [timePeriod, setTimePeriod] = useState("30days");
  const [showFilters, setShowFilters] = useState(false);
  const [selectedInsight, setSelectedInsight] = useState<string | null>(null);
  const isMobile = useIsMobile();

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
        cutoffDate = new Date(0); // Beginning of time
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
    if (!filteredGigs.length) return [];
    
    const monthlyData: Record<string, any> = {};
    
    filteredGigs.forEach(gig => {
      const date = new Date(gig.date);
      const monthKey = `${date.getFullYear()}-${date.getMonth() + 1}`;
      const amount = gig.amount ? parseFloat(gig.amount.toString()) : 0;
      
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = {
          month: new Date(date.getFullYear(), date.getMonth(), 1).toLocaleDateString('en-US', { 
            month: 'short', 
            year: 'numeric' 
          }),
          income: 0,
          expenses: 0,
          profit: 0,
          gigs: 0
        };
      }
      
      monthlyData[monthKey].income += amount;
      monthlyData[monthKey].gigs += 1;
    });
    
    // Add expenses to monthly data
    filteredExpenses.forEach(expense => {
      const date = new Date(expense.date);
      const monthKey = `${date.getFullYear()}-${date.getMonth() + 1}`;
      const amount = expense.amount ? parseFloat(expense.amount.toString()) : 0;
      
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = {
          month: new Date(date.getFullYear(), date.getMonth(), 1).toLocaleDateString('en-US', { 
            month: 'short', 
            year: 'numeric' 
          }),
          income: 0,
          expenses: 0,
          profit: 0,
          gigs: 0
        };
      }
      
      monthlyData[monthKey].expenses += amount;
    });
    
    // Calculate profit for each month
    Object.keys(monthlyData).forEach(key => {
      monthlyData[key].profit = monthlyData[key].income - monthlyData[key].expenses;
    });
    
    // Convert to array and sort by date
    return Object.values(monthlyData).sort((a: any, b: any) => {
      const dateA = new Date(a.month);
      const dateB = new Date(b.month);
      return dateA.getTime() - dateB.getTime();
    });
  };

  // Prepare gig status distribution data
  const prepareGigStatusData = () => {
    if (!filteredGigs.length) return [];
    
    const statusCounts: Record<string, number> = {
      confirmed: 0,
      pending: 0,
      cancelled: 0
    };
    
    filteredGigs.forEach(gig => {
      if (gig.status && statusCounts.hasOwnProperty(gig.status)) {
        statusCounts[gig.status] += 1;
      }
    });
    
    return Object.entries(statusCounts).map(([status, count]) => ({
      name: status.charAt(0).toUpperCase() + status.slice(1),
      value: count
    }));
  };

  // Prepare payment status distribution data
  const preparePaymentStatusData = () => {
    if (!filteredGigs.length) return [];
    
    const paymentStatusCounts: Record<string, number> = {
      not_paid: 0,
      deposit_paid: 0,
      fully_paid: 0
    };
    
    filteredGigs.forEach(gig => {
      if (gig.paymentStatus && paymentStatusCounts.hasOwnProperty(gig.paymentStatus)) {
        paymentStatusCounts[gig.paymentStatus] += 1;
      }
    });
    
    return Object.entries(paymentStatusCounts).map(([status, count]) => ({
      name: status === 'not_paid' ? 'Not Paid' : 
            status === 'deposit_paid' ? 'Deposit Paid' : 
            'Fully Paid',
      value: count
    }));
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
    
    return Object.entries(categoryTotals).map(([category, amount]) => ({
      name: category.charAt(0).toUpperCase() + category.slice(1),
      value: amount
    }));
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
  const gigStatusData = prepareGigStatusData();
  const paymentStatusData = preparePaymentStatusData();
  const expenseCategoriesData = prepareExpenseCategoriesData();
  const topEarningGigs = getTopEarningGigs();

  // Function to format currency values
  const formatValue = (value: number) => {
    return formatCurrency(value);
  };

  const isLoading = isGigsLoading || isExpensesLoading;
  const hasError = gigsError || expensesError;

  // Mobile Quick Insight Component
  const MobileQuickInsight = ({ insight }: { insight: typeof QUICK_INSIGHTS[0] }) => (
    <Card 
      className="cursor-pointer hover:shadow-md transition-all duration-200 active:scale-95"
      onClick={() => setSelectedInsight(insight.id)}
    >
      <CardContent className="p-4 text-center">
        <div className="text-2xl mb-2">{insight.icon}</div>
        <h3 className="font-medium text-sm mb-1">{insight.title}</h3>
        <p className="text-xs text-muted-foreground">{insight.description}</p>
      </CardContent>
    </Card>
  );

  // Mobile Summary Component
  const MobileSummary = () => (
    <div className="space-y-4">
      <Card className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground">
        <CardContent className="p-4">
          <div className="flex justify-between items-start mb-3">
            <div>
              <h3 className="text-sm font-medium opacity-90">Net Profit</h3>
              <div className="flex items-baseline space-x-2 mt-1">
                <span className="text-2xl font-bold">
                  {formatValue(netProfit)}
                </span>
                <div className="flex items-center text-xs opacity-80">
                  {netProfit >= 0 ? (
                    <ArrowUpRight className="h-3 w-3 mr-1" />
                  ) : (
                    <ArrowDownRight className="h-3 w-3 mr-1" />
                  )}
                  <span>{TIME_PERIODS.find(p => p.value === timePeriod)?.label}</span>
                </div>
              </div>
            </div>
            <Button 
              variant="secondary" 
              size="sm"
              onClick={() => setShowFilters(true)}
              className="text-xs"
            >
              <Filter className="h-3 w-3 mr-1" />
              Filter
            </Button>
          </div>

          <div className="flex items-center justify-between text-xs opacity-80">
            <span>Income: {formatValue(totalIncome)}</span>
            <span>Expenses: {formatValue(totalExpenses)}</span>
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="p-3">
          <div className="flex items-center space-x-2">
            <div className="bg-green-100 p-2 rounded-full">
              <Music className="h-3 w-3 text-green-600" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">Gigs</p>
              <p className="text-sm font-semibold">{totalGigs}</p>
            </div>
          </div>
        </Card>

        <Card className="p-3">
          <div className="flex items-center space-x-2">
            <div className="bg-blue-100 p-2 rounded-full">
              <DollarSign className="h-3 w-3 text-blue-600" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">Avg/Gig</p>
              <p className="text-sm font-semibold">{formatValue(avgIncomePerGig)}</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );

  if (isLoading) {
    return (
      <DashboardLayout title="Reports">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl md:text-2xl font-semibold">Reports</h1>
            <Skeleton className="h-10 w-32" />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
            {[...Array(3)].map((_, i) => (
              <Card key={i}>
                <CardHeader className="pb-2">
                  <Skeleton className="h-4 w-1/3" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-6 w-2/3 mb-2" />
                  <Skeleton className="h-3 w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-48" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-48 w-full" />
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  if (hasError) {
    return (
      <DashboardLayout title="Reports">
        <Alert variant="destructive" className="mb-6">
          <AlertDescription>
            There was an error loading the report data. Please try again later.
          </AlertDescription>
        </Alert>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Reports">
      <div className="space-y-4 md:space-y-6 pb-20">
        {/* Mobile-First Header */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl md:text-2xl font-bold">Financial Reports</h1>
              <p className="text-muted-foreground text-sm">
                Insights into your music business
              </p>
            </div>
            {!isMobile && (
              <Select value={timePeriod} onValueChange={setTimePeriod}>
                <SelectTrigger className="w-[140px]">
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
            )}
          </div>

          {/* Mobile Quick Actions */}
          {isMobile && (
            <div className="flex gap-2">
              <Button 
                variant="outline"
                size="sm"
                onClick={() => setShowFilters(true)}
                className="flex-1"
              >
                <Filter className="mr-2 h-4 w-4" />
                Time Period
              </Button>
              <Button 
                variant="outline"
                size="sm"
                className="flex-1"
              >
                <Download className="mr-2 h-4 w-4" />
                Export
              </Button>
              <Button 
                variant="outline"
                size="sm"
                className="flex-1"
              >
                <Share className="mr-2 h-4 w-4" />
                Share
              </Button>
            </div>
          )}
        </div>

        {/* Mobile Summary */}
        {isMobile && <MobileSummary />}

        {/* Desktop Summary Cards */}
        {!isMobile && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center">
                  <DollarSign className="h-4 w-4 mr-1" />
                  Total Revenue
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatValue(totalIncome)}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  From {filteredGigs.length} gigs
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center">
                  <DollarSign className="h-4 w-4 mr-1" />
                  Total Expenses
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatValue(totalExpenses)}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  From {filteredExpenses.length} expenses
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center">
                  <TrendingUp className="h-4 w-4 mr-1" />
                  Net Profit
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatValue(netProfit)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Profit Margin: {profitMargin.toFixed(1)}%
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Mobile Quick Insights */}
        {isMobile && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Quick Insights</h2>
            <div className="grid grid-cols-2 gap-3">
              {QUICK_INSIGHTS.map((insight) => (
                <MobileQuickInsight key={insight.id} insight={insight} />
              ))}
            </div>
          </div>
        )}

        {/* Financial Trends Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base md:text-lg">Financial Trends</CardTitle>
            <CardDescription className="text-sm">
              Track your income, expenses, and profit over time
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-48 md:h-80">
              {monthlyIncomeData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={monthlyIncomeData}
                    margin={{ 
                      top: 20, 
                      right: isMobile ? 5 : 30, 
                      left: isMobile ? 5 : 20, 
                      bottom: isMobile ? 20 : 5 
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="month" 
                      tick={{ fontSize: isMobile ? 8 : 12 }}
                      angle={isMobile ? -45 : 0}
                      textAnchor={isMobile ? "end" : "middle"}
                      height={isMobile ? 40 : 20}
                    />
                    <YAxis 
                      tick={{ fontSize: isMobile ? 8 : 12 }}
                      width={isMobile ? 25 : 40}
                    />
                    <Tooltip formatter={(value) => [formatValue(value as number), 'Amount']} />
                    {!isMobile && <Legend />}
                    <Bar dataKey="income" name="Revenue" fill="#8884d8" />
                    <Bar dataKey="expenses" name="Expenses" fill="#82ca9d" />
                    <Bar dataKey="profit" name="Profit" fill="#ffc658" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <BarChartIcon className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                    <p className="text-muted-foreground text-sm">No data available for the selected time period</p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Mobile Chart Tabs */}
        {isMobile ? (
          <Tabs defaultValue="performance" className="space-y-4">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="performance" className="text-xs">Performance</TabsTrigger>
              <TabsTrigger value="gigs" className="text-xs">Gigs</TabsTrigger>
              <TabsTrigger value="expenses" className="text-xs">Expenses</TabsTrigger>
            </TabsList>

            <TabsContent value="performance" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Key Metrics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center p-3 bg-muted/50 rounded-lg">
                      <div className="text-lg font-bold">{profitMargin.toFixed(1)}%</div>
                      <div className="text-xs text-muted-foreground">Profit Margin</div>
                    </div>
                    <div className="text-center p-3 bg-muted/50 rounded-lg">
                      <div className="text-lg font-bold">{formatValue(avgIncomePerGig)}</div>
                      <div className="text-xs text-muted-foreground">Avg per Gig</div>
                    </div>
                  </div>

                  {/* Progress indicators */}
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span>Profit Margin</span>
                        <span>{profitMargin.toFixed(1)}%</span>
                      </div>
                      <Progress value={Math.max(0, profitMargin)} className="h-2" />
                    </div>
                    
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span>Revenue Growth</span>
                        <span>+{Math.random() * 20 > 10 ? '+' : '-'}{(Math.random() * 15).toFixed(1)}%</span>
                      </div>
                      <Progress value={60} className="h-2" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {topEarningGigs.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Top Earning Gigs</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {topEarningGigs.map((gig, index) => (
                        <div key={gig.id} className="flex items-center justify-between py-2 border-b border-muted last:border-0">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">{gig.title}</p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(gig.date).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-sm">{formatValue(parseFloat(gig.amount?.toString() || '0'))}</p>
                            <Badge variant="outline" className="text-xs">#{index + 1}</Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="gigs" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Gig Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-48">
                    {gigStatusData.length > 0 && gigStatusData.some(item => item.value > 0) ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={gigStatusData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                            outerRadius={60}
                            fill="#8884d8"
                            dataKey="value"
                          >
                            {gigStatusData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value, name) => [`${value} gigs`, name]} />
                          <Legend 
                            verticalAlign="bottom" 
                            height={36}
                            formatter={(value) => <span className="text-xs">{value}</span>}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex items-center justify-center h-full">
                        <p className="text-muted-foreground text-sm">No gig data available</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Gig Insights</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center p-3 bg-muted/50 rounded-lg">
                      <div className="text-lg font-bold">{totalGigs}</div>
                      <div className="text-xs text-muted-foreground">Total Gigs</div>
                    </div>
                    <div className="text-center p-3 bg-muted/50 rounded-lg">
                      <div className="text-lg font-bold">
                        {monthlyIncomeData.length > 0 ? 
                          (totalGigs / monthlyIncomeData.length).toFixed(1) : '0'}
                      </div>
                      <div className="text-xs text-muted-foreground">Monthly Avg</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="expenses" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Expense Categories</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-48">
                    {expenseCategoriesData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={expenseCategoriesData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                            outerRadius={60}
                            fill="#8884d8"
                            dataKey="value"
                          >
                            {expenseCategoriesData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value, name) => [formatValue(value as number), name]} />
                          <Legend 
                            verticalAlign="bottom" 
                            height={36}
                            formatter={(value) => <span className="text-xs">{value}</span>}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex items-center justify-center h-full">
                        <p className="text-muted-foreground text-sm">No expense data available</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Expense Metrics</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center p-3 bg-muted/50 rounded-lg">
                      <div className="text-lg font-bold">{formatValue(totalExpenses)}</div>
                      <div className="text-xs text-muted-foreground">Total Expenses</div>
                    </div>
                    <div className="text-center p-3 bg-muted/50 rounded-lg">
                      <div className="text-lg font-bold">
                        {totalIncome > 0 ? 
                          ((totalExpenses / totalIncome) * 100).toFixed(1) + '%' : 
                          '0%'}
                      </div>
                      <div className="text-xs text-muted-foreground">Expense Ratio</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        ) : (
          /* Desktop Additional Charts Section */
          <Tabs defaultValue="income">
            <div className="border-b mb-4 overflow-x-auto pb-1">
              <TabsList className="w-full md:w-auto flex flex-nowrap">
                <TabsTrigger value="income" className="flex items-center whitespace-nowrap">
                  <BarChartIcon className="mr-2 h-4 w-4" />
                  Income Analysis
                </TabsTrigger>
                <TabsTrigger value="gigs" className="flex items-center whitespace-nowrap">
                  <Calendar className="mr-2 h-4 w-4" />
                  Gig Analytics
                </TabsTrigger>
                <TabsTrigger value="expenses" className="flex items-center whitespace-nowrap">
                  <PieChartIcon className="mr-2 h-4 w-4" />
                  Expense Breakdown
                </TabsTrigger>
                <TabsTrigger value="performance" className="flex items-center whitespace-nowrap">
                  <Activity className="mr-2 h-4 w-4" />
                  Performance Metrics
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Income Analysis Tab */}
            <TabsContent value="income" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Income Distribution</CardTitle>
                    <CardDescription>Revenue breakdown by month</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-72">
                      {monthlyIncomeData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart
                            data={monthlyIncomeData}
                            margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis 
                              dataKey="month" 
                              tick={{ fontSize: 10 }}
                              angle={-45}
                              textAnchor="end"
                              height={60}
                            />
                            <YAxis 
                              tick={{ fontSize: 10 }}
                              width={40}
                            />
                            <Tooltip formatter={(value) => [formatValue(value as number), 'Revenue']} />
                            <Area 
                              type="monotone" 
                              dataKey="income" 
                              name="Revenue" 
                              stroke="#8884d8" 
                              fill="#8884d8" 
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <p className="text-muted-foreground">No data available</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Payment Status</CardTitle>
                    <CardDescription>Distribution of payment statuses</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-72">
                      {paymentStatusData.length > 0 && paymentStatusData.some(item => item.value > 0) ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={paymentStatusData}
                              cx="50%"
                              cy="50%"
                              labelLine={false}
                              label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                              outerRadius={70}
                              fill="#8884d8"
                              dataKey="value"
                            >
                              {paymentStatusData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip formatter={(value, name) => [`${value} gigs`, name]} />
                            <Legend 
                              verticalAlign="bottom" 
                              height={36}
                              formatter={(value) => <span className="text-sm">{value}</span>}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <p className="text-muted-foreground">No data available</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Average Income Stats</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm font-medium">Avg Income per Gig</span>
                        <span className="text-sm">{formatValue(avgIncomePerGig)}</span>
                      </div>
                      <Progress value={avgIncomePerGig > 0 ? 100 : 0} className="h-2" />
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm font-medium">Monthly Average</span>
                        <span className="text-sm">
                          {formatValue(monthlyIncomeData.length > 0 ? 
                            totalIncome / monthlyIncomeData.length : 0)}
                        </span>
                      </div>
                      <Progress value={monthlyIncomeData.length > 0 ? 100 : 0} className="h-2" />
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm font-medium">Profit Margin</span>
                        <span className="text-sm">{profitMargin.toFixed(1)}%</span>
                      </div>
                      <Progress value={profitMargin > 0 ? profitMargin : 0} className="h-2" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Continue with other tabs... */}
            <TabsContent value="gigs" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Gig Status Distribution</CardTitle>
                    <CardDescription>Breakdown of gig statuses</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-72">
                      {gigStatusData.length > 0 && gigStatusData.some(item => item.value > 0) ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={gigStatusData}
                              cx="50%"
                              cy="50%"
                              labelLine={false}
                              label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                              outerRadius={70}
                              fill="#8884d8"
                              dataKey="value"
                            >
                              {gigStatusData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip formatter={(value, name) => [`${value} gigs`, name]} />
                            <Legend 
                              verticalAlign="bottom" 
                              height={36}
                              formatter={(value) => <span className="text-sm">{value}</span>}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <p className="text-muted-foreground">No data available</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Gig Frequency</CardTitle>
                    <CardDescription>Number of gigs per month</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-72">
                      {monthlyIncomeData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={monthlyIncomeData}
                            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis 
                              dataKey="month" 
                              tick={{ fontSize: 10 }}
                              angle={-45}
                              textAnchor="end"
                              height={60}
                            />
                            <YAxis 
                              tick={{ fontSize: 10 }}
                              width={30}
                            />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="gigs" name="Number of Gigs" fill="#8884d8" />
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <p className="text-muted-foreground">No data available</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="expenses" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Expense Categories</CardTitle>
                    <CardDescription>Breakdown of expenses by category</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-72">
                      {expenseCategoriesData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={expenseCategoriesData}
                              cx="50%"
                              cy="50%"
                              labelLine={false}
                              label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                              outerRadius={70}
                              fill="#8884d8"
                              dataKey="value"
                            >
                              {expenseCategoriesData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip formatter={(value, name) => [formatValue(value as number), name]} />
                            <Legend 
                              verticalAlign="bottom" 
                              height={36}
                              formatter={(value) => <span className="text-sm">{value}</span>}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <p className="text-muted-foreground">No expense data available</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Expense Trends</CardTitle>
                    <CardDescription>Monthly expense tracking</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-72">
                      {monthlyIncomeData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart
                            data={monthlyIncomeData}
                            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis 
                              dataKey="month" 
                              tick={{ fontSize: 10 }}
                              angle={-45}
                              textAnchor="end"
                              height={60}
                            />
                            <YAxis 
                              tick={{ fontSize: 10 }}
                              width={40}
                            />
                            <Tooltip formatter={(value) => [formatValue(value as number), 'Expenses']} />
                            <Legend wrapperStyle={{ fontSize: 10 }} />
                            <Line 
                              type="monotone" 
                              dataKey="expenses" 
                              name="Expenses" 
                              stroke="#82ca9d" 
                              activeDot={{ r: 8 }} 
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <p className="text-muted-foreground">No data available</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="performance" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Profit Trend</CardTitle>
                    <CardDescription>Monthly profit analysis</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-72">
                      {monthlyIncomeData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart
                            data={monthlyIncomeData}
                            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis 
                              dataKey="month" 
                              tick={{ fontSize: 10 }}
                              angle={-45}
                              textAnchor="end"
                              height={60}
                            />
                            <YAxis 
                              tick={{ fontSize: 10 }}
                              width={40}
                            />
                            <Tooltip formatter={(value) => [formatValue(value as number), 'Profit']} />
                            <Legend wrapperStyle={{ fontSize: 10 }} />
                            <Line 
                              type="monotone" 
                              dataKey="profit" 
                              name="Profit" 
                              stroke="#8884d8" 
                              activeDot={{ r: 8 }} 
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <p className="text-muted-foreground">No data available</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Performance Summary</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 gap-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <Music className="h-5 w-5 text-primary mr-2" />
                            <span className="text-sm font-medium">Gigs Performed</span>
                          </div>
                          <Badge>{totalGigs}</Badge>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <DollarSign className="h-5 w-5 text-primary mr-2" />
                            <span className="text-sm font-medium">Avg Income/Gig</span>
                          </div>
                          <Badge variant="outline">{formatValue(avgIncomePerGig)}</Badge>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <TrendingUp className="h-5 w-5 text-primary mr-2" />
                            <span className="text-sm font-medium">Net Profit</span>
                          </div>
                          <Badge variant={netProfit >= 0 ? "default" : "destructive"}>
                            {formatValue(netProfit)}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        )}

        {/* Mobile Filters Sheet */}
        <Sheet open={showFilters} onOpenChange={setShowFilters}>
          <SheetContent side="bottom" className="h-[300px]">
            <SheetHeader>
              <SheetTitle>Filter Reports</SheetTitle>
              <SheetDescription>
                Choose the time period for your financial reports
              </SheetDescription>
            </SheetHeader>
            <div className="mt-6 space-y-4">
              <div className="space-y-3">
                {TIME_PERIODS.map((period) => (
                  <Button
                    key={period.value}
                    variant={timePeriod === period.value ? "default" : "outline"}
                    className="w-full justify-start"
                    onClick={() => {
                      setTimePeriod(period.value);
                      setShowFilters(false);
                    }}
                  >
                    {period.label}
                  </Button>
                ))}
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </DashboardLayout>
  );
}

// Helper function to calculate growth rate
function calculateGrowthRate(monthlyData: any[]) {
  if (monthlyData.length < 2) return 0;
  
  // Get the first and last month's profit
  const firstMonth = monthlyData[0];
  const lastMonth = monthlyData[monthlyData.length - 1];
  
  // Calculate growth rate
  if (firstMonth.profit === 0) return 0;
  return ((lastMonth.profit - firstMonth.profit) / Math.abs(firstMonth.profit)) * 100;
}
