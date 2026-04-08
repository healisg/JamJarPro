import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { FinancialOverview } from "@/components/dashboard/financial-overview";
import { UpcomingGigs } from "@/components/dashboard/upcoming-gigs";
import { MonthlyCalendar } from "@/components/dashboard/monthly-calendar";
import { ExpenseCategoryChart } from "@/components/dashboard/expense-category-chart";
import { ActionCards } from "@/components/dashboard/action-cards";
import { WelcomeCard } from "@/components/dashboard/welcome-card";
import { QuickStats } from "@/components/dashboard/quick-stats";
import { PendingPayments } from "@/components/dashboard/pending-payments";
import AvailabilityChecker from "@/components/availability-checker";
import { MileageSummaryCard } from "@/components/mileage/mileage-summary-card";
import { useState, useEffect } from "react";
import { Plus, Zap, Clock, Sparkles, TrendingUp, TrendingDown, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MobileGigForm } from "@/components/gigs/mobile-gig-form";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/api";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { analytics } from "@/lib/analytics";
import { formatCurrency } from "@/lib/utils";

interface StatsData {
  totalIncome: number;
  pendingGigs: number;
  totalExpenses: number;
  gigCount: number;
}

export default function HomePage() {
  const [isAddGigModalOpen, setIsAddGigModalOpen] = useState(false);
  const [hideIncome, setHideIncome] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Fetch stats for hero section
  const { data: stats = {} as StatsData } = useQuery<StatsData>({
    queryKey: ["/api/stats"],
    queryFn: async () => {
      const res = await fetch("/api/stats", {
        credentials: "include",
      });
      
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      
      return res.json();
    },
    refetchOnWindowFocus: false,
  });
  
  // Track page view
  useEffect(() => {
    analytics.pageView('dashboard', 'JamJar Pro - Dashboard');
    
    if (user) {
      analytics.setUser(user.id.toString(), {
        user_type: user.accountType || 'individual',
        subscription_status: user.subscriptionStatus || 'free_trial'
      });
    }
  }, [user]);
  
  // Get user's full name or username for greeting
  const userName = user?.fullName || user?.username || "";
  
  // Get appropriate greeting based on time of day
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };
  
  // Format current date
  const formatCurrentDate = () => {
    const options: Intl.DateTimeFormatOptions = { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    };
    return new Date().toLocaleDateString('en-US', options);
  };
  
  // Calculate net income
  const netIncome = (stats?.totalIncome || 0) - (stats?.totalExpenses || 0);
  const isProfit = netIncome >= 0;

  // Handle mobile gig form submission
  const handleMobileSubmit = async (data: any) => {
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
        
        throw new Error(errorData.message || "Failed to create gig");
      }
      
      const result = await res.json();

      queryClient.invalidateQueries({ queryKey: ["/api/gigs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      
      // Track gig creation
      analytics.trackGigCreated(data.gigType);

      toast({
        title: "Success!",
        description: user?.subscriptionTier === 'pro' 
          ? "Gig created successfully! ✓ Unlimited gigs with Pro." 
          : "Gig created successfully.",
      });

      setIsAddGigModalOpen(false);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create gig. Please try again.",
        variant: "destructive",
      });
    }
  };
  
  return (
    <DashboardLayout title="Dashboard">
      {/* Hero Section with Gradient Background */}
      <motion.div 
        className="bg-gradient-to-br from-purple-600 via-indigo-600 to-blue-600 rounded-3xl pt-16 pb-8 px-8 mb-8 text-white shadow-2xl shadow-purple-200/50 relative overflow-hidden"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-96 h-96 bg-white rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2"></div>
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-white rounded-full blur-3xl transform -translate-x-1/2 translate-y-1/2"></div>
        </div>
        
        <div className="relative">
          {/* Date and Greeting */}
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="h-5 w-5" />
            <span className="text-sm font-medium text-white drop-shadow-lg">
              {formatCurrentDate()}
            </span>
          </div>
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
            {/* Left: Greeting and Net Income */}
            <div className="flex-1">
              <h1 className="text-4xl md:text-5xl font-bold mb-4">
                {getGreeting()}, {userName}!
              </h1>
              
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
                <div className="flex items-center gap-3 mb-2">
                  {isProfit ? (
                    <TrendingUp className="h-6 w-6 text-green-300" />
                  ) : (
                    <TrendingDown className="h-6 w-6 text-red-300" />
                  )}
                  <span className="text-sm font-medium text-white/80">Your Net Income</span>
                  <button
                    onClick={() => setHideIncome(!hideIncome)}
                    className="ml-auto p-2 rounded-lg hover:bg-white/10 transition-colors duration-200"
                    data-testid="button-toggle-income-visibility"
                    title={hideIncome ? "Show income" : "Hide income"}
                  >
                    {hideIncome ? (
                      <EyeOff className="h-5 w-5 text-white/70 hover:text-white/90" />
                    ) : (
                      <Eye className="h-5 w-5 text-white/70 hover:text-white/90" />
                    )}
                  </button>
                </div>
                <div className="text-5xl font-bold">
                  {hideIncome ? '••••' : formatCurrency(netIncome)}
                </div>
                {!hideIncome && (
                  <div className="mt-2 text-sm text-white/70">
                    Total Income: {formatCurrency(stats?.totalIncome || 0)} • 
                    Total Expenses: {formatCurrency(stats?.totalExpenses || 0)}
                  </div>
                )}
              </div>
            </div>
            
            {/* Right: Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button 
                  className="flex items-center bg-white text-purple-600 hover:bg-white/90 transition-all duration-300 shadow-lg h-12 px-6" 
                  onClick={() => setIsAddGigModalOpen(true)}
                  data-testid="button-add-gig-hero"
                >
                  <Plus className="mr-2 h-5 w-5" /> Add New Gig
                </Button>
              </motion.div>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <AvailabilityChecker
                  trigger={
                    <Button 
                      variant="outline"
                      className="flex items-center border-2 border-white/30 bg-white/10 text-white hover:bg-white/20 hover:border-white/50 transition-all duration-300 shadow-lg h-12 px-6 backdrop-blur-sm"
                      data-testid="button-availability-checker-hero"
                    >
                      <Clock className="mr-2 h-5 w-5" /> Check Availability
                    </Button>
                  }
                />
              </motion.div>
            </div>
          </div>
        </div>
      </motion.div>
      
      {/* QuickStats - Simplified animations */}
      <div className="mb-8">
        <QuickStats />
      </div>
      
      {/* Interactive Action Cards with Animations */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.5 }}
        className="mb-8"
      >
        <ActionCards />
      </motion.div>
      
      {/* Main Content Grid - First Row with Motion */}
      <motion.div 
        className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, duration: 0.5 }}
      >
        {/* Financial Overview Chart */}
        <motion.div 
          className="lg:col-span-2 transition-all duration-300 hover:shadow-md bg-white rounded-xl overflow-hidden border border-gray-100"
          whileHover={{ y: -5, transition: { duration: 0.2 } }}
        >
          <FinancialOverview />
        </motion.div>
        
        {/* Upcoming Gigs */}
        <motion.div 
          className="transition-all duration-300 hover:shadow-md bg-white rounded-xl overflow-hidden border border-gray-100"
          whileHover={{ y: -5, transition: { duration: 0.2 } }}
        >
          <UpcomingGigs />
        </motion.div>
      </motion.div>
      
      {/* Second Row with Motion */}
      <motion.div 
        className="grid grid-cols-1 lg:grid-cols-3 gap-6"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.5 }}
      >
        {/* Monthly Calendar */}
        <motion.div 
          className="lg:col-span-2 transition-all duration-300 hover:shadow-md bg-white rounded-xl overflow-hidden border border-gray-100"
          whileHover={{ y: -5, transition: { duration: 0.2 } }}
        >
          <MonthlyCalendar />
        </motion.div>
        
        {/* Expense Category Chart */}
        <motion.div 
          className="transition-all duration-300 hover:shadow-md bg-white rounded-xl overflow-hidden border border-gray-100"
          whileHover={{ y: -5, transition: { duration: 0.2 } }}
        >
          <ExpenseCategoryChart />
        </motion.div>
      </motion.div>

      {/* Pending Payments */}
      <motion.div
        className="mt-6"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6, duration: 0.5 }}
      >
        <PendingPayments />
      </motion.div>

      {/* Mileage Summary Card */}
      <motion.div
        className="mt-6"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7, duration: 0.5 }}
      >
        <MileageSummaryCard />
      </motion.div>
      
      {/* Add Gig Modal */}
      <MobileGigForm
        open={isAddGigModalOpen}
        onOpenChange={setIsAddGigModalOpen}
        onSubmit={handleMobileSubmit}
      />
    </DashboardLayout>
  );
}
