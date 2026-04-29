
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { 
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils";
import { 
  DollarSign, 
  Plus, 
  Filter, 
  ArrowUpRight,
  BarChart4,
  LineChart,
  TrendingUp,
  Calendar,
  MoreVertical,
  Download,
  FileText,
  Receipt,
  Target,
  Clock,
  CheckCircle,
  AlertCircle,
  Users,
  MapPin,
  ChevronDown,
  Banknote,
  CreditCard,
  Eye
} from "lucide-react";
import { Gig } from "@shared/schema";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Line,
  LineChart as RechartsLineChart,
  Area,
  AreaChart,
} from "recharts";

// Chart colors
const CHART_COLORS = ['#4364ff', '#36c2b4', '#ff8c42', '#9b5de5', '#42a5f5'];

// Mobile Quick Actions Component
function QuickActions({ onQuickAddIncome, onMarkPaid }: { 
  onQuickAddIncome: () => void;
  onMarkPaid: () => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Button 
        onClick={onQuickAddIncome}
        className="h-12 flex-col gap-1 bg-green-600 hover:bg-green-700"
      >
        <Plus className="h-4 w-4" />
        <span className="text-xs">Add Income</span>
      </Button>
      
      <Button 
        onClick={onMarkPaid}
        variant="outline"
        className="h-12 flex-col gap-1"
      >
        <CheckCircle className="h-4 w-4" />
        <span className="text-xs">Mark Paid</span>
      </Button>
    </div>
  );
}

// Mobile Overview Cards Component
function MobileOverview({ incomeStats }: { incomeStats: any }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
        <CardContent className="p-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs opacity-90">Total Income</p>
              <p className="text-lg font-bold">{formatCurrency(incomeStats.totalIncome)}</p>
            </div>
            <DollarSign className="h-6 w-6 opacity-80" />
          </div>
          <div className="mt-2 text-xs opacity-80">
            {incomeStats.paidGigs + incomeStats.unpaidGigs} gigs
          </div>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
        <CardContent className="p-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs opacity-90">Avg Per Gig</p>
              <p className="text-lg font-bold">{formatCurrency(incomeStats.averagePerGig)}</p>
            </div>
            <BarChart4 className="h-6 w-6 opacity-80" />
          </div>
          <div className="mt-2 text-xs opacity-80">
            Best: {formatCurrency(incomeStats.highestPaying)}
          </div>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white">
        <CardContent className="p-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs opacity-90">Paid Gigs</p>
              <p className="text-lg font-bold">{incomeStats.paidGigs}</p>
            </div>
            <CheckCircle className="h-6 w-6 opacity-80" />
          </div>
          <div className="mt-2 text-xs opacity-80">
            {incomeStats.unpaidGigs} pending
          </div>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-br from-yellow-500 to-yellow-600 text-white">
        <CardContent className="p-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs opacity-90">Due</p>
              <p className="text-lg font-bold">{formatCurrency(incomeStats.unpaidAmount)}</p>
            </div>
            <Clock className="h-6 w-6 opacity-80" />
          </div>
          <div className="mt-2 text-xs opacity-80">
            Outstanding
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Mobile Income Card Component
function MobileIncomeCard({ gig, onMarkPaid, onViewDetails }: { 
  gig: Gig; 
  onMarkPaid: (gig: Gig) => void;
  onViewDetails: (gig: Gig) => void;
}) {
  const getStatusColor = (status?: string | null) => {
    switch (status) {
      case 'fully_paid': return 'bg-green-100 text-green-700 border-green-300 hover:bg-green-200';
      case 'deposit_paid': return 'bg-blue-100 text-blue-700 border-blue-300 hover:bg-blue-200';
      case 'not_paid': return 'bg-red-100 text-red-700 border-red-300 hover:bg-red-200';
      default: return 'bg-muted text-muted-foreground border-border hover:bg-muted/70';
    }
  };

  const getStatusIcon = (status?: string | null) => {
    switch (status) {
      case 'fully_paid': return <CheckCircle className="h-3 w-3" />;
      case 'deposit_paid': return <Clock className="h-3 w-3" />;
      case 'not_paid': return <AlertCircle className="h-3 w-3" />;
      default: return <AlertCircle className="h-3 w-3 opacity-50" />;
    }
  };
  
  const getStatusLabel = (status?: string | null) => {
    switch (status) {
      case 'fully_paid': return 'Paid';
      case 'deposit_paid': return 'Partial';
      case 'not_paid': return 'Unpaid';
      default: return 'Unknown';
    }
  };

  const amount = typeof gig.amount === 'string' ? parseFloat(gig.amount) : (gig.amount || 0);

  return (
    <Card className="border border-border">
      <CardContent className="p-4">
        <div className="flex justify-between items-start mb-3">
          <div className="flex-1">
            <h3 className="font-medium text-sm truncate">{gig.title}</h3>
            <p className="text-xs text-muted-foreground flex items-center mt-1">
              <MapPin className="h-3 w-3 mr-1" />
              {gig.venueName || 'No venue'}
            </p>
            <p className="text-xs text-muted-foreground flex items-center mt-1">
              <Calendar className="h-3 w-3 mr-1" />
              {new Date(gig.date).toLocaleDateString()}
            </p>
          </div>
          <div className="text-right">
            <p className="text-lg font-bold">{formatCurrency(amount)}</p>
            <Badge 
              variant="outline" 
              className={`text-xs px-2 py-1 ${getStatusColor(gig.paymentStatus)}`}
            >
              <span className="flex items-center gap-1">
                {getStatusIcon(gig.paymentStatus)}
                {getStatusLabel(gig.paymentStatus)}
              </span>
            </Badge>
          </div>
        </div>

        <div className="flex gap-2 mt-3">
          <Button 
            size="sm" 
            variant="outline" 
            className="flex-1 h-8 text-xs"
            onClick={() => onViewDetails(gig)}
          >
            <Eye className="h-3 w-3 mr-1" />
            View
          </Button>
          {gig.paymentStatus !== 'fully_paid' && (
            <Button 
              size="sm" 
              className="flex-1 h-8 text-xs bg-green-600 hover:bg-green-700"
              onClick={() => onMarkPaid(gig)}
            >
              <CheckCircle className="h-3 w-3 mr-1" />
              Mark Paid
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// Quick Income Entry Form
function QuickIncomeEntryForm({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [formData, setFormData] = useState({
    title: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    venueName: '',
    paymentStatus: 'not_paid'
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Handle quick income entry
    
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Quick Income Entry</DialogTitle>
          <DialogDescription>
            Add income from a recent gig quickly
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="title" className="text-sm">Gig Title</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g., Wedding Reception"
              className="mt-1"
              required
            />
          </div>
          
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="amount" className="text-sm">Amount</Label>
              <Input
                id="amount"
                type="number"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                placeholder="500"
                className="mt-1"
                required
              />
            </div>
            <div>
              <Label htmlFor="date" className="text-sm">Date</Label>
              <Input
                id="date"
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="mt-1"
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="venue" className="text-sm">Venue</Label>
            <Input
              id="venue"
              value={formData.venueName}
              onChange={(e) => setFormData({ ...formData, venueName: e.target.value })}
              placeholder="Venue name"
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="status" className="text-sm">Payment Status</Label>
            <Select
              value={formData.paymentStatus}
              onValueChange={(value) => setFormData({ ...formData, paymentStatus: value })}
            >
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="fully_paid">Fully Paid</SelectItem>
                <SelectItem value="deposit_paid">Deposit Paid</SelectItem>
                <SelectItem value="not_paid">Not Paid</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="bg-green-600 hover:bg-green-700">
              Add Income
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Income Analytics Page
export default function IncomePage() {
  const [timeFilter, setTimeFilter] = useState("6months");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showQuickEntry, setShowQuickEntry] = useState(false);
  const [showMarkPaid, setShowMarkPaid] = useState(false);
  const [selectedGig, setSelectedGig] = useState<Gig | null>(null);
  
  const isMobile = useIsMobile();
  
  // Fetch gigs data (this will include the income information)
  const { 
    data: gigs,
    isLoading: isGigsLoading,
    error: gigsError
  } = useQuery<Gig[]>({
    queryKey: ['/api/gigs'],
  });

  // Calculate income statistics
  const calculateIncomeStats = () => {
    if (!gigs || gigs.length === 0) return {
      totalIncome: 0,
      averagePerGig: 0,
      highestPaying: 0,
      unpaidAmount: 0,
      paidGigs: 0,
      unpaidGigs: 0,
      monthlyData: [],
      categoryData: [],
      recentIncome: [],
      incomeByVenue: []
    };
    
    const paidStatuses = ['fully_paid', 'deposit_paid'];
    const unpaidStatuses = ['not_paid'];
    
    // Filter gigs based on time period
    const now = new Date();
    let filteredGigs = [...gigs];
    
    if (timeFilter === '1month') {
      const oneMonthAgo = new Date(now);
      oneMonthAgo.setMonth(now.getMonth() - 1);
      filteredGigs = gigs.filter(gig => new Date(gig.date) >= oneMonthAgo);
    } else if (timeFilter === '3months') {
      const threeMonthsAgo = new Date(now);
      threeMonthsAgo.setMonth(now.getMonth() - 3);
      filteredGigs = gigs.filter(gig => new Date(gig.date) >= threeMonthsAgo);
    } else if (timeFilter === '6months') {
      const sixMonthsAgo = new Date(now);
      sixMonthsAgo.setMonth(now.getMonth() - 6);
      filteredGigs = gigs.filter(gig => new Date(gig.date) >= sixMonthsAgo);
    } else if (timeFilter === '1year') {
      const oneYearAgo = new Date(now);
      oneYearAgo.setFullYear(now.getFullYear() - 1);
      filteredGigs = gigs.filter(gig => new Date(gig.date) >= oneYearAgo);
    }
    
    // Filter by payment status if specified
    if (statusFilter !== 'all') {
      filteredGigs = filteredGigs.filter(gig => gig.paymentStatus === statusFilter);
    }
    
    // Helper function to safely convert amount to number
    const getAmount = (gig: Gig): number => {
      if (!gig.amount) return 0;
      if (typeof gig.amount === 'number') return gig.amount;
      try {
        return parseFloat(gig.amount.toString());
      } catch (e) {
        return 0;
      }
    };
    
    // Total income calculations
    const totalIncome = filteredGigs.reduce((sum, gig) => {
      return sum + getAmount(gig);
    }, 0);
    
    // Calculate paid vs unpaid
    const paidGigs = filteredGigs.filter(gig => paidStatuses.includes(gig.paymentStatus || '')).length;
    const unpaidGigs = filteredGigs.filter(gig => unpaidStatuses.includes(gig.paymentStatus || '')).length;
    
    // Calculate unpaid amount
    const unpaidAmount = filteredGigs
      .filter(gig => unpaidStatuses.includes(gig.paymentStatus || ''))
      .reduce((sum, gig) => sum + getAmount(gig), 0);
    
    // Find highest paying gig
    const highestPaying = filteredGigs.length > 0 
      ? Math.max(...filteredGigs.map(gig => getAmount(gig)))
      : 0;
    
    // Average per gig
    const averagePerGig = filteredGigs.length > 0 ? totalIncome / filteredGigs.length : 0;
    
    // Prepare monthly income data
    const monthlyData = prepareMonthlyData(filteredGigs);
    
    // Prepare income by category data
    const categoryData = prepareCategoryData(filteredGigs);
    
    // Recent income transactions
    const recentIncome = [...filteredGigs]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 10);
      
    // Income by venue (top venues)
    const incomeByVenue = prepareVenueData(filteredGigs);
    
    return {
      totalIncome,
      averagePerGig,
      highestPaying,
      unpaidAmount,
      paidGigs,
      unpaidGigs,
      monthlyData,
      categoryData,
      recentIncome,
      incomeByVenue
    };
  };
  
  // Prepare monthly data for charts
  const prepareMonthlyData = (filteredGigs: Gig[]) => {
    const months: Record<string, number> = {};
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    // Initialize months based on time filter
    const now = new Date();
    let monthsToShow = 12;
    
    if (timeFilter === '1month') monthsToShow = 1;
    else if (timeFilter === '3months') monthsToShow = 3;
    else if (timeFilter === '6months') monthsToShow = 6;
    
    for (let i = 0; i < monthsToShow; i++) {
      const date = new Date(now);
      date.setMonth(now.getMonth() - i);
      const monthKey = `${date.getFullYear()}-${date.getMonth() + 1}`;
      months[monthKey] = 0;
    }
    
    // Add gig amounts to respective months
    filteredGigs.forEach(gig => {
      const date = new Date(gig.date);
      const monthKey = `${date.getFullYear()}-${date.getMonth() + 1}`;
      
      if (months[monthKey] !== undefined) {
        if (!gig.amount) {
          months[monthKey] += 0;
        } else if (typeof gig.amount === 'number') {
          months[monthKey] += gig.amount;
        } else {
          try {
            months[monthKey] += parseFloat(gig.amount.toString());
          } catch (e) {
            months[monthKey] += 0;
          }
        }
      }
    });
    
    // Convert to array format for charts
    return Object.entries(months)
      .map(([key, value]) => {
        const [year, month] = key.split('-');
        return {
          month: `${monthNames[parseInt(month) - 1]} ${year}`,
          income: value,
        };
      })
      .sort((a, b) => {
        const dateA = new Date(a.month);
        const dateB = new Date(b.month);
        return dateA.getTime() - dateB.getTime();
      });
  };
  
  // Prepare category data for pie chart
  const prepareCategoryData = (filteredGigs: Gig[]) => {
    const categories: Record<string, number> = {};
    
    filteredGigs.forEach(gig => {
      const category = gig.status || 'Other';
      
      if (!categories[category]) {
        categories[category] = 0;
      }
      
      // Safely get amount
      if (gig.amount) {
        if (typeof gig.amount === 'number') {
          categories[category] += gig.amount;
        } else {
          try {
            categories[category] += parseFloat(gig.amount.toString());
          } catch (e) {
            // If parsing fails, don't add anything
          }
        }
      }
    });
    
    return Object.entries(categories)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  };
  
  // Prepare venue data
  const prepareVenueData = (filteredGigs: Gig[]) => {
    const venues: Record<string, number> = {};
    
    filteredGigs.forEach(gig => {
      const venueName = gig.venueName || 'Unknown Venue';
      
      if (!venues[venueName]) {
        venues[venueName] = 0;
      }
      
      // Safely get amount
      if (gig.amount) {
        if (typeof gig.amount === 'number') {
          venues[venueName] += gig.amount;
        } else {
          try {
            venues[venueName] += parseFloat(gig.amount.toString());
          } catch (e) {
            // If parsing fails, don't add anything
          }
        }
      }
    });
    
    return Object.entries(venues)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5); // Top 5 venues
  };
  
  // Get income stats based on filtered data
  const incomeStats = calculateIncomeStats();

  const handleMarkPaid = (gig: Gig) => {
    setSelectedGig(gig);
    setShowMarkPaid(true);
  };

  const handleViewDetails = (gig: Gig) => {
    // Navigate to gig details or show details modal
    
  };

  if (isMobile) {
    return (
      <DashboardLayout title="Income">
        <div className="space-y-6 pb-20">
          {/* Mobile Header */}
          <div className="space-y-4">
            <div>
              <h1 className="text-2xl font-bold">Income</h1>
              <p className="text-muted-foreground text-sm">
                Track and manage your earning patterns
              </p>
            </div>
            
            <MobileOverview incomeStats={incomeStats} />
          </div>
          
          {/* Quick Actions */}
          <div className="space-y-3">
            <h2 className="text-lg font-semibold">Quick Actions</h2>
            <QuickActions 
              onQuickAddIncome={() => setShowQuickEntry(true)}
              onMarkPaid={() => setShowMarkPaid(true)}
            />
          </div>
          
          {/* Filter Controls */}
          <div className="space-y-3">
            <h2 className="text-lg font-semibold">Filters</h2>
            <div className="grid grid-cols-2 gap-3">
              <Select value={timeFilter} onValueChange={setTimeFilter}>
                <SelectTrigger className="h-10">
                  <Calendar className="mr-2 h-4 w-4" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1month">Last Month</SelectItem>
                  <SelectItem value="3months">Last 3 Months</SelectItem>
                  <SelectItem value="6months">Last 6 Months</SelectItem>
                  <SelectItem value="1year">Last Year</SelectItem>
                  <SelectItem value="all">All Time</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-10">
                  <Filter className="mr-2 h-4 w-4" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="fully_paid">Paid</SelectItem>
                  <SelectItem value="deposit_paid">Partial</SelectItem>
                  <SelectItem value="not_paid">Unpaid</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          {/* Income Trend Chart */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Income Trend</CardTitle>
              <CardDescription className="text-sm">
                Your earning pattern over time
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-48">
                {incomeStats.monthlyData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={incomeStats.monthlyData}
                      margin={{ top: 10, right: 5, left: 5, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="month" 
                        tick={{ fontSize: 10 }}
                        angle={-45}
                        textAnchor="end"
                        height={40}
                      />
                      <YAxis 
                        tick={{ fontSize: 10 }}
                        width={35}
                        tickFormatter={(value) => formatCurrency(value).substring(0, 4)}
                      />
                      <RechartsTooltip formatter={(value) => [formatCurrency(value as number), 'Income']} />
                      <Area 
                        type="monotone" 
                        dataKey="income" 
                        stroke="#4364ff" 
                        fill="#4364ff" 
                        fillOpacity={0.2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <p className="text-muted-foreground text-sm">No income data available</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          
          {/* Recent Income */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Recent Income</h2>
              <Badge variant="secondary" className="text-xs">
                {incomeStats.recentIncome.length} items
              </Badge>
            </div>
            
            <div className="space-y-3">
              {incomeStats.recentIncome.map((gig, index) => (
                <MobileIncomeCard 
                  key={index} 
                  gig={gig} 
                  onMarkPaid={handleMarkPaid}
                  onViewDetails={handleViewDetails}
                />
              ))}
              
              {incomeStats.recentIncome.length === 0 && (
                <Card className="border-dashed">
                  <CardContent className="p-8 text-center">
                    <div className="w-12 h-12 mx-auto mb-3 bg-green-50 rounded-full flex items-center justify-center">
                      <FileText className="h-6 w-6 text-green-500" />
                    </div>
                    <p className="font-semibold text-foreground text-sm">No income recorded yet</p>
                    <p className="text-muted-foreground text-xs mt-1 max-w-[200px] mx-auto leading-relaxed">
                      Add gigs with fees and they'll show up here automatically.
                    </p>
                    <Button
                      size="sm"
                      className="mt-4 rounded-full px-5"
                      onClick={() => setShowQuickEntry(true)}
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add Income
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          {/* Quick Entry Modal */}
          <QuickIncomeEntryForm 
            isOpen={showQuickEntry}
            onClose={() => setShowQuickEntry(false)}
          />
        </div>
      </DashboardLayout>
    );
  }

  // Desktop view with modern dashboard UI
  return (
    <DashboardLayout title="Income">
      <div className="min-h-screen bg-muted">
        <div className="p-6 space-y-6">
          {/* Header with filters */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-foreground">Income Dashboard</h1>
              <p className="text-muted-foreground">
                Track and analyze your earning patterns
              </p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-2">
              <Button onClick={() => setShowQuickEntry(true)} className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white">
                <Plus className="mr-2 h-4 w-4" />
                Quick Add Income
              </Button>
              
              <Select value={timeFilter} onValueChange={setTimeFilter}>
                <SelectTrigger className="w-[160px] bg-card">
                  <Calendar className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="Time Period" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1month">Last Month</SelectItem>
                  <SelectItem value="3months">Last 3 Months</SelectItem>
                  <SelectItem value="6months">Last 6 Months</SelectItem>
                  <SelectItem value="1year">Last Year</SelectItem>
                  <SelectItem value="all">All Time</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[160px] bg-card">
                  <Filter className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="Payment Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Payments</SelectItem>
                  <SelectItem value="fully_paid">Fully Paid</SelectItem>
                  <SelectItem value="deposit_paid">Deposit Paid</SelectItem>
                  <SelectItem value="not_paid">Not Paid</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          {/* Vibrant Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-purple-600 to-indigo-600 rounded-2xl p-6 text-white shadow-lg shadow-purple-200/50">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-sm opacity-90 font-medium">Total Income</p>
                  <p className="text-3xl font-bold mt-1">{formatCurrency(incomeStats.totalIncome)}</p>
                </div>
                <div className="bg-white/20 p-3 rounded-xl backdrop-blur-sm">
                  <DollarSign className="h-6 w-6" />
                </div>
              </div>
              <p className="text-sm opacity-80">
                From {gigs?.length || 0} total gigs
              </p>
            </div>
            
            <div className="bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl p-6 text-white shadow-lg shadow-blue-200/50">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-sm opacity-90 font-medium">Avg Per Gig</p>
                  <p className="text-3xl font-bold mt-1">{formatCurrency(incomeStats.averagePerGig)}</p>
                </div>
                <div className="bg-white/20 p-3 rounded-xl backdrop-blur-sm">
                  <BarChart4 className="h-6 w-6" />
                </div>
              </div>
              <p className="text-sm opacity-80">
                Best: {formatCurrency(incomeStats.highestPaying)}
              </p>
            </div>
            
            <div className="bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl p-6 text-white shadow-lg shadow-green-200/50">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-sm opacity-90 font-medium">Paid Gigs</p>
                  <p className="text-3xl font-bold mt-1">{incomeStats.paidGigs}</p>
                </div>
                <div className="bg-white/20 p-3 rounded-xl backdrop-blur-sm">
                  <CheckCircle className="h-6 w-6" />
                </div>
              </div>
              <p className="text-sm opacity-80">
                {incomeStats.unpaidGigs} pending payment
              </p>
            </div>
            
            <div className="bg-gradient-to-br from-red-500 to-pink-500 rounded-2xl p-6 text-white shadow-lg shadow-red-200/50">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-sm opacity-90 font-medium">Due Payments</p>
                  <p className="text-3xl font-bold mt-1">{formatCurrency(incomeStats.unpaidAmount)}</p>
                </div>
                <div className="bg-white/20 p-3 rounded-xl backdrop-blur-sm">
                  <Clock className="h-6 w-6" />
                </div>
              </div>
              <p className="text-sm opacity-80">
                Outstanding from {incomeStats.unpaidGigs} gigs
              </p>
            </div>
          </div>
          
          {/* Modern Grid Layout */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Income Trend Chart - Spans 2 columns on xl */}
            <div className="xl:col-span-2 bg-card rounded-2xl border border-border shadow-lg p-6">
              <div className="mb-6">
                <h3 className="text-xl font-semibold text-foreground">Income Trend</h3>
                <p className="text-sm text-muted-foreground mt-1">Your earning pattern over time</p>
              </div>
              <div className="h-80">
                {incomeStats.monthlyData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={incomeStats.monthlyData}
                      margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.4} />
                          <stop offset="100%" stopColor="#38bdf8" stopOpacity={0.05} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                      <XAxis 
                        dataKey="month" 
                        tick={{ fontSize: 12, fill: '#6b7280' }}
                        axisLine={{ stroke: '#e5e7eb' }}
                        tickLine={false}
                      />
                      <YAxis 
                        tick={{ fontSize: 12, fill: '#6b7280' }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(value) => formatCurrency(value).substring(0, 5)}
                      />
                      <RechartsTooltip 
                        formatter={(value) => [formatCurrency(value as number), 'Income']}
                        contentStyle={{ 
                          backgroundColor: 'white', 
                          border: '1px solid #e5e7eb',
                          borderRadius: '8px',
                          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                        }}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="income" 
                        name="Income" 
                        stroke="#38bdf8" 
                        strokeWidth={3}
                        fill="url(#incomeGradient)" 
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full bg-gradient-to-b from-blue-50 to-white rounded-xl">
                    <div className="text-center">
                      <LineChart className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                      <p className="text-muted-foreground">No income data available for the selected period</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            {/* Income by Category - Semi-circle Doughnut */}
            <div className="bg-card rounded-2xl border border-border shadow-lg p-6">
              <div className="mb-6">
                <h3 className="text-xl font-semibold text-foreground">Income by Category</h3>
                <p className="text-sm text-muted-foreground mt-1">Breakdown of income sources</p>
              </div>
              <div className="h-80">
                {incomeStats.categoryData.length > 0 ? (
                  <>
                    <ResponsiveContainer width="100%" height="70%">
                      <PieChart>
                        <Pie
                          data={incomeStats.categoryData}
                          cx="50%"
                          cy="80%"
                          startAngle={180}
                          endAngle={0}
                          innerRadius={80}
                          outerRadius={110}
                          paddingAngle={2}
                          dataKey="value"
                        >
                          {incomeStats.categoryData.map((entry, index) => {
                            const colors = ['#d946ef', '#6366f1', '#a78bfa', '#f59e0b', '#10b981'];
                            return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                          })}
                        </Pie>
                        <RechartsTooltip 
                          formatter={(value) => [formatCurrency(value as number), 'Income']}
                          contentStyle={{ 
                            backgroundColor: 'white', 
                            border: '1px solid #e5e7eb',
                            borderRadius: '8px'
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="mt-4 space-y-2">
                      {incomeStats.categoryData.slice(0, 5).map((category, index) => {
                        const colors = ['#d946ef', '#6366f1', '#a78bfa', '#f59e0b', '#10b981'];
                        return (
                          <div key={index} className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-2">
                              <div 
                                className="w-3 h-3 rounded-full" 
                                style={{ backgroundColor: colors[index % colors.length] }}
                              />
                              <span className="text-foreground">{category.name}</span>
                            </div>
                            <span className="font-medium text-foreground">{formatCurrency(category.value)}</span>
                          </div>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-center h-full bg-gradient-to-b from-purple-50 to-white rounded-xl">
                    <div className="text-center">
                      <Target className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                      <p className="text-muted-foreground">No category data available</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          {/* Top Venues and Recent Transactions Row */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* Top Venues */}
            <div className="bg-card rounded-2xl border border-border shadow-lg p-6">
              <div className="mb-6">
                <h3 className="text-xl font-semibold text-foreground">Top Venues</h3>
                <p className="text-sm text-muted-foreground mt-1">Venues generating most revenue</p>
              </div>
              <div className="space-y-4">
                {incomeStats.incomeByVenue.length > 0 ? (
                  incomeStats.incomeByVenue.map((venue, index) => {
                    const maxValue = incomeStats.incomeByVenue[0].value;
                    const percentage = (venue.value / maxValue) * 100;
                    const gradients = [
                      'from-violet-600 to-fuchsia-600',
                      'from-blue-600 to-cyan-600',
                      'from-indigo-600 to-purple-600',
                      'from-pink-600 to-rose-600',
                      'from-emerald-600 to-teal-600'
                    ];
                    return (
                      <div key={index} className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-3">
                            <div className={`flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br ${gradients[index]} text-white font-bold text-xs`}>
                              {index + 1}
                            </div>
                            <span className="font-medium text-foreground">{venue.name}</span>
                          </div>
                          <span className="font-semibold text-foreground">{formatCurrency(venue.value)}</span>
                        </div>
                        <div className="relative h-2 bg-muted rounded-full overflow-hidden">
                          <div 
                            className={`absolute left-0 top-0 h-full bg-gradient-to-r ${gradients[index]} rounded-full transition-all duration-500`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="flex items-center justify-center h-40 bg-gradient-to-b from-blue-50 to-white rounded-xl">
                    <div className="text-center">
                      <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                      <p className="text-muted-foreground">No venue data available</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            {/* Payment Status Breakdown */}
            <div className="bg-card rounded-2xl border border-border shadow-lg p-6">
              <div className="mb-6">
                <h3 className="text-xl font-semibold text-foreground">Payment Status</h3>
                <p className="text-sm text-muted-foreground mt-1">Overview of payment collection</p>
              </div>
              <div className="space-y-6">
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-foreground">Fully Paid</span>
                    <span className="font-semibold text-foreground">{
                      gigs?.filter(g => g.paymentStatus === 'fully_paid').length || 0
                    } gigs ({
                      gigs && gigs.length > 0 
                        ? ((gigs.filter(g => g.paymentStatus === 'fully_paid').length / gigs.length) * 100).toFixed(0) 
                        : 0
                    }%)</span>
                  </div>
                  <div className="relative h-3 bg-muted rounded-full overflow-hidden">
                    <div 
                      className="absolute left-0 top-0 h-full bg-gradient-to-r from-green-500 to-emerald-500 rounded-full transition-all duration-500"
                      style={{ 
                        width: `${gigs && gigs.length > 0 ? (gigs.filter(g => g.paymentStatus === 'fully_paid').length / gigs.length) * 100 : 0}%` 
                      }}
                    />
                  </div>
                </div>
                
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-foreground">Deposit Paid</span>
                    <span className="font-semibold text-foreground">{
                      gigs?.filter(g => g.paymentStatus === 'deposit_paid').length || 0
                    } gigs ({
                      gigs && gigs.length > 0 
                        ? ((gigs.filter(g => g.paymentStatus === 'deposit_paid').length / gigs.length) * 100).toFixed(0) 
                        : 0
                    }%)</span>
                  </div>
                  <div className="relative h-3 bg-muted rounded-full overflow-hidden">
                    <div 
                      className="absolute left-0 top-0 h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full transition-all duration-500"
                      style={{ 
                        width: `${gigs && gigs.length > 0 ? (gigs.filter(g => g.paymentStatus === 'deposit_paid').length / gigs.length) * 100 : 0}%` 
                      }}
                    />
                  </div>
                </div>
                
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-foreground">Not Paid</span>
                    <span className="font-semibold text-foreground">{
                      gigs?.filter(g => g.paymentStatus === 'not_paid').length || 0
                    } gigs ({
                      gigs && gigs.length > 0 
                        ? ((gigs.filter(g => g.paymentStatus === 'not_paid').length / gigs.length) * 100).toFixed(0) 
                        : 0
                    }%)</span>
                  </div>
                  <div className="relative h-3 bg-muted rounded-full overflow-hidden">
                    <div 
                      className="absolute left-0 top-0 h-full bg-gradient-to-r from-red-500 to-pink-500 rounded-full transition-all duration-500"
                      style={{ 
                        width: `${gigs && gigs.length > 0 ? (gigs.filter(g => g.paymentStatus === 'not_paid').length / gigs.length) * 100 : 0}%` 
                      }}
                    />
                  </div>
                </div>
                
                <div className="pt-4 border-t border-border">
                  <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl p-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-foreground">Collection Rate</span>
                      <span className="text-2xl font-bold text-indigo-600">
                        {incomeStats.totalIncome > 0 
                          ? (((incomeStats.totalIncome - incomeStats.unpaidAmount) / incomeStats.totalIncome) * 100).toFixed(1) 
                          : 0}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Recent Transactions */}
          <div className="bg-card rounded-2xl border border-border shadow-lg p-6">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-xl font-semibold text-foreground">Recent Income Transactions</h3>
                <p className="text-sm text-muted-foreground mt-1">Latest income from your gigs</p>
              </div>
              <Button variant="outline" size="sm" className="gap-2">
                <Download className="h-4 w-4" />
                Export
              </Button>
            </div>
            <div>
              {incomeStats.recentIncome.length > 0 ? (
                <div className="space-y-3">
                  {incomeStats.recentIncome.map((gig, index) => (
                    <div 
                      key={index} 
                      className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-r from-muted/50 to-card border border-border hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 text-white font-bold text-sm">
                          {new Date(gig.date).getDate()}
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{gig.title}</p>
                          <div className="flex items-center gap-3 mt-1">
                            <p className="text-sm text-muted-foreground flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {gig.venueName || 'No venue'}
                            </p>
                            <p className="text-sm text-muted-foreground flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {new Date(gig.date).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-lg font-bold text-foreground">
                            {formatCurrency(
                              typeof gig.amount === 'string' 
                                ? parseFloat(gig.amount) 
                                : (gig.amount || 0)
                            )}
                          </p>
                          <Badge 
                            variant={
                              gig.paymentStatus === 'fully_paid' ? 'default' :
                              gig.paymentStatus === 'deposit_paid' ? 'outline' : 'secondary'
                            }
                            className="mt-1"
                          >
                            {gig.paymentStatus === 'fully_paid' ? 'Paid' :
                             gig.paymentStatus === 'deposit_paid' ? 'Partial' : 'Unpaid'}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-14 bg-gradient-to-b from-blue-50 to-white rounded-xl">
                  <div className="w-14 h-14 mb-4 bg-blue-100 rounded-full flex items-center justify-center">
                    <FileText className="h-7 w-7 text-blue-500" />
                  </div>
                  <p className="text-foreground font-semibold text-base">No income transactions yet</p>
                  <p className="text-sm text-muted-foreground mt-1 max-w-xs text-center">
                    Add gigs with fees and they'll appear here automatically — or try widening your filters.
                  </p>
                  <Button
                    size="sm"
                    className="mt-5 rounded-full px-6"
                    onClick={() => setShowQuickEntry(true)}
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Quick Add Income
                  </Button>
                </div>
              )}
            </div>
          </div>
          
          {/* Quick Entry Modal */}
          <QuickIncomeEntryForm 
            isOpen={showQuickEntry}
            onClose={() => setShowQuickEntry(false)}
          />
        </div>
      </div>
    </DashboardLayout>
  );
}

// Helper functions (kept for potential future use)
function calculateGrowthRate(monthlyData: any[]) {
  if (monthlyData.length < 2) return 0;
  const firstMonth = monthlyData[0];
  const lastMonth = monthlyData[monthlyData.length - 1];
  if (firstMonth.income === 0) return 0;
  return ((lastMonth.income - firstMonth.income) / Math.abs(firstMonth.income)) * 100;
}

function calculateStabilityScore(monthlyData: any[]): 'High' | 'Medium' | 'Low' {
  if (monthlyData.length < 3) return 'Low';
  const incomes = monthlyData.map(month => month.income);
  const mean = incomes.reduce((sum, income) => sum + income, 0) / incomes.length;
  if (mean === 0) return 'Low';
  const squaredDifferences = incomes.map(income => Math.pow(income - mean, 2));
  const variance = squaredDifferences.reduce((sum, sqDiff) => sum + sqDiff, 0) / incomes.length;
  const stdDev = Math.sqrt(variance);
  const cv = stdDev / mean;
  if (cv < 0.15) return 'High';
  if (cv < 0.30) return 'Medium';
  return 'Low';
}

function findBestMonth(monthlyData: any[]): string {
  if (monthlyData.length === 0) return 'N/A';
  const bestMonth = monthlyData.reduce((best, current) => 
    current.income > best.income ? current : best, monthlyData[0]);
  return bestMonth.month;
}
