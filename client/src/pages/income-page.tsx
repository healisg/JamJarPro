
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'fully_paid': return 'bg-green-100 text-green-700 border-green-200';
      case 'deposit_paid': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'not_paid': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getStatusIcon = (status?: string) => {
    switch (status) {
      case 'fully_paid': return <CheckCircle className="h-3 w-3" />;
      case 'deposit_paid': return <Clock className="h-3 w-3" />;
      case 'not_paid': return <AlertCircle className="h-3 w-3" />;
      default: return <Clock className="h-3 w-3" />;
    }
  };

  const amount = typeof gig.amount === 'string' ? parseFloat(gig.amount) : (gig.amount || 0);

  return (
    <Card className="border border-gray-200">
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
                {gig.paymentStatus === 'fully_paid' ? 'Paid' :
                 gig.paymentStatus === 'deposit_paid' ? 'Partial' : 'Unpaid'}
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
    console.log('Quick income entry:', formData);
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
  const [activeTab, setActiveTab] = useState("overview");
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
    console.log('View gig details:', gig);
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
                  <CardContent className="p-6 text-center">
                    <FileText className="h-12 w-12 text-muted-foreground opacity-50 mx-auto mb-2" />
                    <p className="text-muted-foreground text-sm">No income transactions found</p>
                    <Button 
                      size="sm" 
                      className="mt-3"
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

  // Desktop view remains largely the same but with improved responsive design
  return (
    <DashboardLayout title="Income">
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Income</h1>
            <p className="text-muted-foreground">
              Track and analyze your earning patterns
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
            <Button onClick={() => setShowQuickEntry(true)} className="bg-green-600 hover:bg-green-700">
              <Plus className="mr-2 h-4 w-4" />
              Quick Add Income
            </Button>
            
            <Select
              value={timeFilter}
              onValueChange={setTimeFilter}
            >
              <SelectTrigger className="w-[160px]">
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
            
            <Select
              value={statusFilter}
              onValueChange={setStatusFilter}
            >
              <SelectTrigger className="w-[160px]">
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
        
        {/* Income Overview Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Total Income</p>
                  <p className="text-2xl font-bold">{formatCurrency(incomeStats.totalIncome)}</p>
                </div>
                <div className="bg-blue-100 p-3 rounded-full">
                  <DollarSign className="h-6 w-6 text-blue-600" />
                </div>
              </div>
              <div className="mt-4 text-xs text-muted-foreground">
                <span>
                  From {gigs?.length || 0} gigs
                </span>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Average Per Gig</p>
                  <p className="text-2xl font-bold">{formatCurrency(incomeStats.averagePerGig)}</p>
                </div>
                <div className="bg-green-100 p-3 rounded-full">
                  <BarChart4 className="h-6 w-6 text-green-600" />
                </div>
              </div>
              <div className="mt-4 text-xs text-muted-foreground">
                <span>
                  Highest: {formatCurrency(incomeStats.highestPaying)}
                </span>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Payment Status</p>
                  <p className="text-2xl font-bold">{incomeStats.paidGigs} <span className="text-sm font-normal">paid</span></p>
                </div>
                <div className="bg-purple-100 p-3 rounded-full">
                  <TrendingUp className="h-6 w-6 text-purple-600" />
                </div>
              </div>
              <div className="mt-4 text-xs text-muted-foreground">
                <span>
                  {incomeStats.unpaidGigs} unpaid gigs
                </span>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Due Payments</p>
                  <p className="text-2xl font-bold">{formatCurrency(incomeStats.unpaidAmount)}</p>
                </div>
                <div className="bg-yellow-100 p-3 rounded-full">
                  <Calendar className="h-6 w-6 text-yellow-600" />
                </div>
              </div>
              <div className="mt-4 text-xs text-muted-foreground">
                <span>
                  Outstanding from {incomeStats.unpaidGigs} gigs
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="w-full md:w-auto flex flex-nowrap overflow-x-auto pb-1">
            <TabsTrigger value="overview" className="flex items-center whitespace-nowrap">
              <BarChart4 className="mr-2 h-4 w-4" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="transactions" className="flex items-center whitespace-nowrap">
              <DollarSign className="mr-2 h-4 w-4" />
              Transactions
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center whitespace-nowrap">
              <LineChart className="mr-2 h-4 w-4" />
              Analytics
            </TabsTrigger>
          </TabsList>
          
          {/* Overview Tab Content */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Income Trend Chart */}
              <Card className="col-span-1 md:col-span-2">
                <CardHeader>
                  <CardTitle>Income Trend</CardTitle>
                  <CardDescription>Your earning pattern over time</CardDescription>
                </CardHeader>
                <CardContent className="h-80">
                  {incomeStats.monthlyData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={incomeStats.monthlyData}
                        margin={{ top: 10, right: 30, left: 10, bottom: 20 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="month" 
                          tick={{ fontSize: 12 }}
                          angle={-45}
                          textAnchor="end"
                          height={60}
                        />
                        <YAxis 
                          tick={{ fontSize: 12 }}
                          width={60}
                          tickFormatter={(value) => formatCurrency(value).substring(0, 5)}
                        />
                        <RechartsTooltip formatter={(value) => [formatCurrency(value as number), 'Income']} />
                        <Area 
                          type="monotone" 
                          dataKey="income" 
                          name="Income" 
                          stroke="#4364ff" 
                          fill="#4364ff" 
                          fillOpacity={0.2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <p className="text-muted-foreground">No income data available for the selected period</p>
                    </div>
                  )}
                </CardContent>
              </Card>
              
              {/* Income by Category */}
              <Card>
                <CardHeader>
                  <CardTitle>Income by Category</CardTitle>
                  <CardDescription>Breakdown of income sources</CardDescription>
                </CardHeader>
                <CardContent className="h-80">
                  {incomeStats.categoryData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={incomeStats.categoryData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {incomeStats.categoryData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <RechartsTooltip 
                          formatter={(value) => [formatCurrency(value as number), 'Income']}
                          contentStyle={{ fontSize: '12px' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <p className="text-muted-foreground">No category data available</p>
                    </div>
                  )}
                </CardContent>
                <CardFooter>
                  <div className="w-full space-y-1">
                    {incomeStats.categoryData.map((category, index) => (
                      <div key={index} className="flex items-center justify-between text-sm">
                        <div className="flex items-center">
                          <div 
                            className="w-3 h-3 rounded-full mr-2" 
                            style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
                          ></div>
                          <span>{category.name}</span>
                        </div>
                        <span>{formatCurrency(category.value)}</span>
                      </div>
                    ))}
                  </div>
                </CardFooter>
              </Card>
              
              {/* Top Income Sources */}
              <Card>
                <CardHeader>
                  <CardTitle>Top Income Sources</CardTitle>
                  <CardDescription>Venues generating most revenue</CardDescription>
                </CardHeader>
                <CardContent className="h-80">
                  {incomeStats.incomeByVenue.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={incomeStats.incomeByVenue}
                        layout="vertical"
                        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          type="number"
                          tick={{ fontSize: 12 }}
                          tickFormatter={(value) => formatCurrency(value).substring(0, 5)}
                        />
                        <YAxis 
                          dataKey="name" 
                          type="category"
                          tick={{ fontSize: 12 }}
                          width={120}
                        />
                        <RechartsTooltip formatter={(value) => [formatCurrency(value as number), 'Revenue']} />
                        <Bar 
                          dataKey="value" 
                          fill="#4364ff" 
                          name="Revenue" 
                          radius={[0, 4, 4, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <p className="text-muted-foreground">No venue data available</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          {/* Transactions Tab Content */}
          <TabsContent value="transactions" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle>Recent Income Transactions</CardTitle>
                  <Button variant="outline" size="sm">
                    <Download className="mr-2 h-4 w-4" />
                    Export
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {gigs && gigs.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Gig Title</TableHead>
                        <TableHead>Venue</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {incomeStats.recentIncome.map((gig, index) => (
                        <TableRow key={index}>
                          <TableCell>
                            {new Date(gig.date).toLocaleDateString()}
                          </TableCell>
                          <TableCell className="font-medium">{gig.title}</TableCell>
                          <TableCell>{gig.venueName || "-"}</TableCell>
                          <TableCell>{formatCurrency(
                            typeof gig.amount === 'string' 
                              ? parseFloat(gig.amount) 
                              : (gig.amount || 0)
                          )}</TableCell>
                          <TableCell>
                            <Badge variant={
                              gig.paymentStatus === 'fully_paid' ? 'default' :
                              gig.paymentStatus === 'deposit_paid' ? 'outline' : 'secondary'
                            }>
                              {gig.paymentStatus === 'fully_paid' ? 'Paid' :
                               gig.paymentStatus === 'deposit_paid' ? 'Partial' : 'Unpaid'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="flex flex-col items-center justify-center py-8">
                    <FileText className="h-12 w-12 text-muted-foreground opacity-50 mb-2" />
                    <p className="text-muted-foreground">No income transactions found</p>
                    <p className="text-sm text-muted-foreground mb-4">Try a different time period or payment status filter</p>
                  </div>
                )}
              </CardContent>
            </Card>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Payment Status</CardTitle>
                  <CardDescription>Overview of gig payment status</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Fully Paid</span>
                      <span className="font-medium">{
                        gigs?.filter(g => g.paymentStatus === 'fully_paid').length || 0
                      } gigs</span>
                    </div>
                    <Progress value={
                      gigs && gigs.length > 0 
                        ? (gigs.filter(g => g.paymentStatus === 'fully_paid').length / gigs.length) * 100 
                        : 0
                    } className="h-2" />
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Deposit Paid</span>
                      <span className="font-medium">{
                        gigs?.filter(g => g.paymentStatus === 'deposit_paid').length || 0
                      } gigs</span>
                    </div>
                    <Progress value={
                      gigs && gigs.length > 0 
                        ? (gigs.filter(g => g.paymentStatus === 'deposit_paid').length / gigs.length) * 100 
                        : 0
                    } className="h-2" />
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Not Paid</span>
                      <span className="font-medium">{
                        gigs?.filter(g => g.paymentStatus === 'not_paid').length || 0
                      } gigs</span>
                    </div>
                    <Progress value={
                      gigs && gigs.length > 0 
                        ? (gigs.filter(g => g.paymentStatus === 'not_paid').length / gigs.length) * 100 
                        : 0
                    } className="h-2" />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Payment Summary</CardTitle>
                  <CardDescription>Financial summary of your gigs</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm">Total Earned</span>
                      <span className="text-sm font-medium">{formatCurrency(incomeStats.totalIncome)}</span>
                    </div>
                    <Separator />
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm">Paid Income</span>
                      <span className="text-sm font-medium">{formatCurrency(
                        gigs?.filter(g => g.paymentStatus === 'fully_paid' || g.paymentStatus === 'deposit_paid')
                          .reduce((sum, gig) => sum + (gig.amount ? parseFloat(gig.amount.toString()) : 0), 0) || 0
                      )}</span>
                    </div>
                    <Separator />
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm">Pending Income</span>
                      <span className="text-sm font-medium">{formatCurrency(incomeStats.unpaidAmount)}</span>
                    </div>
                    <Separator />
                  </div>
                  
                  <div className="flex justify-between rounded-lg bg-muted p-3">
                    <span className="font-medium">Collection Rate</span>
                    <span className="font-medium">
                      {incomeStats.totalIncome > 0 
                        ? (((incomeStats.totalIncome - incomeStats.unpaidAmount) / incomeStats.totalIncome) * 100).toFixed(1) 
                        : 0}%
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          {/* Analytics Tab Content */}
          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Income vs Time Analysis</CardTitle>
                  <CardDescription>Earning pattern analysis over time</CardDescription>
                </CardHeader>
                <CardContent className="h-80">
                  {incomeStats.monthlyData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsLineChart
                        data={incomeStats.monthlyData}
                        margin={{ top: 10, right: 30, left: 10, bottom: 20 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="month" 
                          tick={{ fontSize: 12 }}
                          angle={-45}
                          textAnchor="end"
                          height={60}
                        />
                        <YAxis 
                          tick={{ fontSize: 12 }}
                          width={60}
                          tickFormatter={(value) => formatCurrency(value).substring(0, 5)}
                        />
                        <RechartsTooltip formatter={(value) => [formatCurrency(value as number), 'Income']} />
                        <Line 
                          type="monotone" 
                          dataKey="income" 
                          name="Income" 
                          stroke="#4364ff" 
                          activeDot={{ r: 8 }}
                          strokeWidth={2}
                        />
                      </RechartsLineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <p className="text-muted-foreground">No income data available for the selected period</p>
                    </div>
                  )}
                </CardContent>
              </Card>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">Income Patterns</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Average Monthly Income</span>
                          <span className="font-medium">
                            {formatCurrency(
                              incomeStats.monthlyData.length > 0
                                ? incomeStats.totalIncome / incomeStats.monthlyData.length
                                : 0
                            )}
                          </span>
                        </div>
                        <Progress value={100} className="h-1" />
                      </div>
                      
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Growth Rate</span>
                          <span className="font-medium">
                            {incomeStats.monthlyData.length >= 2 ?
                              calculateGrowthRate(incomeStats.monthlyData).toFixed(1) + '%' :
                              'N/A'}
                          </span>
                        </div>
                        <Progress 
                          value={
                            incomeStats.monthlyData.length >= 2 ?
                            Math.min(Math.max(calculateGrowthRate(incomeStats.monthlyData) + 50, 0), 100) :
                            0
                          } 
                          className="h-1" 
                        />
                      </div>
                      
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Income Stability</span>
                          <span className="font-medium">
                            {calculateStabilityScore(incomeStats.monthlyData)}
                          </span>
                        </div>
                        <Progress 
                          value={
                            calculateStabilityScore(incomeStats.monthlyData) === 'High' ? 90 :
                            calculateStabilityScore(incomeStats.monthlyData) === 'Medium' ? 60 : 30
                          } 
                          className="h-1" 
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">Payment Analysis</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Payment Rate</span>
                          <span className="font-medium">
                            {gigs && gigs.length > 0 ?
                              ((gigs.filter(g => g.paymentStatus === 'fully_paid').length / gigs.length) * 100).toFixed(1) + '%' :
                              '0%'}
                          </span>
                        </div>
                        <Progress 
                          value={
                            gigs && gigs.length > 0 ?
                            (gigs.filter(g => g.paymentStatus === 'fully_paid').length / gigs.length) * 100 :
                            0
                          } 
                          className="h-1" 
                        />
                      </div>
                      
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Pending Payment</span>
                          <span className="font-medium">
                            {gigs && gigs.length > 0 ?
                              ((gigs.filter(g => g.paymentStatus === 'not_paid').length / gigs.length) * 100).toFixed(1) + '%' :
                              '0%'}
                          </span>
                        </div>
                        <Progress 
                          value={
                            gigs && gigs.length > 0 ?
                            (gigs.filter(g => g.paymentStatus === 'not_paid').length / gigs.length) * 100 :
                            0
                          } 
                          className="h-1" 
                        />
                      </div>
                      
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span>Collection Efficiency</span>
                          <span className="font-medium">
                            {incomeStats.totalIncome > 0 ?
                              (((incomeStats.totalIncome - incomeStats.unpaidAmount) / incomeStats.totalIncome) * 100).toFixed(1) + '%' :
                              '0%'}
                          </span>
                        </div>
                        <Progress 
                          value={
                            incomeStats.totalIncome > 0 ?
                            ((incomeStats.totalIncome - incomeStats.unpaidAmount) / incomeStats.totalIncome) * 100 :
                            0
                          } 
                          className="h-1" 
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">Income Performance</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Best Month</span>
                        <Badge variant="outline">
                          {findBestMonth(incomeStats.monthlyData)}
                        </Badge>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Avg. Per Gig</span>
                        <Badge variant="outline">
                          {formatCurrency(incomeStats.averagePerGig)}
                        </Badge>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Top Income Source</span>
                        <Badge variant="outline">
                          {incomeStats.categoryData[0]?.name || 'N/A'}
                        </Badge>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Growth Trend</span>
                        <Badge 
                          variant={
                            incomeStats.monthlyData.length >= 2 && calculateGrowthRate(incomeStats.monthlyData) > 0 ? 'default' :
                            incomeStats.monthlyData.length >= 2 && calculateGrowthRate(incomeStats.monthlyData) < 0 ? 'destructive' :
                            'outline'
                          }
                        >
                          {incomeStats.monthlyData.length >= 2 ?
                            calculateGrowthRate(incomeStats.monthlyData) > 0 ? 'Positive' :
                            calculateGrowthRate(incomeStats.monthlyData) < 0 ? 'Negative' : 'Stable' :
                            'N/A'}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {/* Quick Entry Modal */}
        <QuickIncomeEntryForm 
          isOpen={showQuickEntry}
          onClose={() => setShowQuickEntry(false)}
        />
      </div>
    </DashboardLayout>
  );
}

// Helper functions for analytics

// Calculate growth rate
function calculateGrowthRate(monthlyData: any[]) {
  if (monthlyData.length < 2) return 0;
  
  // Get the first and last month's income
  const firstMonth = monthlyData[0];
  const lastMonth = monthlyData[monthlyData.length - 1];
  
  // Calculate growth rate
  if (firstMonth.income === 0) return 0;
  return ((lastMonth.income - firstMonth.income) / Math.abs(firstMonth.income)) * 100;
}

// Calculate income stability score
function calculateStabilityScore(monthlyData: any[]): 'High' | 'Medium' | 'Low' {
  if (monthlyData.length < 3) return 'Low';
  
  // Calculate coefficient of variation (standard deviation / mean)
  const incomes = monthlyData.map(month => month.income);
  const mean = incomes.reduce((sum, income) => sum + income, 0) / incomes.length;
  
  if (mean === 0) return 'Low';
  
  const squaredDifferences = incomes.map(income => Math.pow(income - mean, 2));
  const variance = squaredDifferences.reduce((sum, sqDiff) => sum + sqDiff, 0) / incomes.length;
  const stdDev = Math.sqrt(variance);
  
  const cv = stdDev / mean;
  
  // Interpret the CV
  if (cv < 0.15) return 'High';
  if (cv < 0.30) return 'Medium';
  return 'Low';
}

// Find the best month by income
function findBestMonth(monthlyData: any[]): string {
  if (monthlyData.length === 0) return 'N/A';
  
  const bestMonth = monthlyData.reduce((best, current) => 
    current.income > best.income ? current : best, monthlyData[0]);
  
  return bestMonth.month;
}
