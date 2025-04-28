import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { StatsOverview } from "@/components/dashboard/stats-overview";
import { FinancialOverview } from "@/components/dashboard/financial-overview";
import { UpcomingGigs } from "@/components/dashboard/upcoming-gigs";
import { MonthlyCalendar } from "@/components/dashboard/monthly-calendar";
import { RecentExpenses } from "@/components/dashboard/recent-expenses";
import { ExpenseCategories } from "@/components/dashboard/expense-categories";
import { PendingPayments } from "@/components/dashboard/pending-payments";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { GigForm } from "@/components/gigs/gig-form";
import { useAuth } from "@/hooks/use-auth";

export default function HomePage() {
  const [isAddGigModalOpen, setIsAddGigModalOpen] = useState(false);
  const { user } = useAuth();
  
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
  
  return (
    <DashboardLayout title="Dashboard">
      {/* Welcome & Date Banner */}
      <div className="mb-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center">
          <div>
            <h2 className="text-2xl font-semibold">
              {getGreeting()}, {userName}
            </h2>
            <p className="text-muted-foreground mt-1">{formatCurrentDate()}</p>
          </div>
          <div className="mt-4 md:mt-0">
            <Button 
              className="flex items-center" 
              onClick={() => setIsAddGigModalOpen(true)}
            >
              <Plus className="mr-2 h-4 w-4" /> Add New Gig
            </Button>
          </div>
        </div>
      </div>
      
      {/* Stats Overview */}
      <StatsOverview />
      
      {/* Main Content Grid - First Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Financial Overview Chart */}
        <div className="lg:col-span-2">
          <FinancialOverview />
        </div>
        
        {/* Upcoming Gigs */}
        <div>
          <UpcomingGigs />
        </div>
      </div>
      
      {/* Second Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        {/* Monthly Calendar */}
        <div className="lg:col-span-2">
          <MonthlyCalendar />
        </div>
        
        {/* Recent Expenses */}
        <div>
          <RecentExpenses />
        </div>
      </div>
      
      {/* Third Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        {/* Expense Categories */}
        <div>
          <ExpenseCategories />
        </div>
        
        {/* Pending Payments */}
        <div>
          <PendingPayments />
        </div>
        
        {/* Recent Activity */}
        <div>
          <RecentActivity />
        </div>
      </div>
      
      {/* Add Gig Modal */}
      <Dialog open={isAddGigModalOpen} onOpenChange={setIsAddGigModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">Add New Gig</DialogTitle>
          </DialogHeader>
          <GigForm 
            onSuccess={() => setIsAddGigModalOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
