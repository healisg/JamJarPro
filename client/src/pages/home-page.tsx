import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { FinancialOverview } from "@/components/dashboard/financial-overview";
import { UpcomingGigs } from "@/components/dashboard/upcoming-gigs";
import { MonthlyCalendar } from "@/components/dashboard/monthly-calendar";
import { RecentExpenses } from "@/components/dashboard/recent-expenses";
import { ActionCards } from "@/components/dashboard/action-cards";
import { WelcomeCard } from "@/components/dashboard/welcome-card";
import { QuickStats } from "@/components/dashboard/quick-stats";
import AvailabilityChecker from "@/components/availability-checker";
import { useState, useEffect } from "react";
import { Plus, Zap, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MobileGigForm } from "@/components/gigs/mobile-gig-form";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { analytics } from "@/lib/analytics";

export default function HomePage() {
  const [isAddGigModalOpen, setIsAddGigModalOpen] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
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

  // Handle mobile gig form submission
  const handleMobileSubmit = async (data: any) => {
    try {
      const gigData = {
        ...data,
        time: data.time || null,
        notes: data.notes || null,
      };

      const res = await apiRequest("POST", "/api/gigs", gigData);
      const result = await res.json();

      queryClient.invalidateQueries({ queryKey: ["/api/gigs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      
      // Track gig creation
      analytics.trackGigCreated(data.gigType);

      toast({
        title: "Success!",
        description: "Gig created successfully.",
      });

      setIsAddGigModalOpen(false);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create gig. Please try again.",
        variant: "destructive",
      });
    }
  };
  
  return (
    <DashboardLayout title="Dashboard">
      {/* Welcome & Date Banner with Animation */}
      <motion.div 
        className="mb-8"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center">
          <motion.div
            initial={{ x: -20 }}
            animate={{ x: 0 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 100 }}
          >
            <h2 className="text-2xl font-semibold text-gray-800">
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary">
                {getGreeting()},
              </span>{" "}
              {userName}
            </h2>
            <p className="text-gray-500 mt-1">{formatCurrentDate()}</p>
          </motion.div>
          <motion.div 
            className="mt-4 md:mt-0 flex gap-3"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.4 }}
          >
            <motion.div whileHover={{ scale: 1.05 }}>
              <Button 
                className="flex items-center bg-gradient-to-r from-primary to-secondary hover:opacity-90 transition-all duration-300 shadow-md" 
                onClick={() => setIsAddGigModalOpen(true)}
              >
                <Plus className="mr-2 h-4 w-4 animate-pulse" /> Add New Gig
              </Button>
            </motion.div>
            <motion.div whileHover={{ scale: 1.05 }}>
              <AvailabilityChecker
                trigger={
                  <Button 
                    variant="outline"
                    className="flex items-center border-2 border-primary/20 hover:border-primary/40 hover:bg-primary/5 transition-all duration-300 shadow-md"
                  >
                    <Clock className="mr-2 h-4 w-4" /> Availability Checker
                  </Button>
                }
              />
            </motion.div>
          </motion.div>
        </div>
      </motion.div>
      
      {/* Interactive Welcome Card - Removed heavy animation */}
      <div className="mb-8">
        <WelcomeCard />
      </div>
      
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
        
        {/* Recent Expenses */}
        <motion.div 
          className="transition-all duration-300 hover:shadow-md bg-white rounded-xl overflow-hidden border border-gray-100"
          whileHover={{ y: -5, transition: { duration: 0.2 } }}
        >
          <RecentExpenses />
        </motion.div>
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
