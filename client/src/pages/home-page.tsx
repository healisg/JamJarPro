import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { 
  Music, 
  Calendar, 
  DollarSign, 
  TrendingUp, 
  Bell, 
  ChevronDown,
  Mic,
  CreditCard,
  ShoppingBag,
  Car,
  Pizza,
  Upload,
  Plus,
  CalendarIcon
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MobileGigForm } from "@/components/gigs/mobile-gig-form";
import { apiRequest } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/utils";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { Link } from "wouter";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { MonthlyCalendar } from "@/components/dashboard/monthly-calendar";
import { DashboardLayout } from "@/components/layout/dashboard-layout";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export default function HomePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isAddGigModalOpen, setIsAddGigModalOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Fetch dashboard stats
  const { data: stats } = useQuery<{
    gigCount: string;
    pendingGigs: string;
    totalIncome: string;
    totalExpenses: string;
    pendingPayments: string;
  }>({
    queryKey: ["/api/stats"],
  });

  // Fetch gigs
  const { data: gigs = [] } = useQuery({
    queryKey: ["/api/gigs"],
  });

  // Fetch expenses
  const { data: expenses = [] } = useQuery({
    queryKey: ["/api/expenses"],
  });

  // Update clock every minute
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  // Get greeting based on time
  const getGreeting = () => {
    const hour = currentTime.getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  // Handle gig submission
  const handleMobileSubmit = async (data: any) => {
    try {
      const gigData = {
        ...data,
        time: data.time || null,
        notes: data.notes || null,
      };

      await apiRequest("POST", "/api/gigs", gigData);
      
      queryClient.invalidateQueries({ queryKey: ["/api/gigs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });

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

  // Chart data
  const chartData = {
    labels: ['Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan'],
    datasets: [{
      data: [12400, 13850, 14220, 15010, 16120, 18420],
      borderColor: '#facc15',
      backgroundColor: 'rgba(234, 179, 8, 0.2)',
      borderWidth: 3,
      tension: 0.4,
      fill: true,
      pointRadius: 6,
      pointBackgroundColor: '#facc15',
      pointBorderColor: '#0e0e10',
      pointBorderWidth: 2,
    }]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false }
    },
    scales: {
      x: {
        ticks: { color: 'rgba(255,255,255,0.6)' },
        grid: { color: 'rgba(255,255,255,0.08)' }
      },
      y: {
        ticks: {
          color: 'rgba(255,255,255,0.6)',
          callback: (value: any) => `$${value/1000}k`
        },
        grid: { color: 'rgba(255,255,255,0.08)' }
      }
    }
  };

  // Get upcoming gigs
  const upcomingGigs = gigs
    .filter((gig: any) => new Date(gig.date) >= new Date())
    .sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 3);

  // Get recent expenses
  const recentExpenses = expenses
    .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 3);

  return (
    <DashboardLayout title="Dashboard">
      <div className="min-h-screen bg-gradient-to-br from-[#18181c] via-[#111114] to-[#0e0e10] -m-8 p-8">
          
          {/* Top bar */}
          <header className="flex items-center justify-between px-6 lg:px-10 py-6 border-b border-white/10 bg-gradient-to-r from-[#0e0e10] to-[#141417]">
            <div className="flex items-center gap-4">
              <div className="p-2 rounded-xl" style={{background:'linear-gradient(135deg,#facc15,#f59e0b)'}}>
                <div className="bg-[#0e0e10] rounded-lg p-2">
                  <Music className="w-6 h-6 text-yellow-400" />
                </div>
              </div>
              <div>
                <p className="text-2xl font-semibold tracking-tight">JamJar Pro</p>
                <span className="text-xs text-white/60">Centralized Music Career</span>
              </div>
            </div>

            <div className="flex items-center gap-6">
              <div className="hidden md:flex items-center gap-2 text-sm">
                <span className="text-white/60">Sync Status:</span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                  <span className="text-green-400 font-medium">Up to date</span>
                </span>
              </div>
              <button className="p-2 rounded-lg hover:bg-white/5 transition">
                <Bell className="w-5 h-5 text-white/70" />
              </button>
              <Link href="/profile" className="flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 transition cursor-pointer">
                {user?.profileImage ? (
                  <img src={user.profileImage} className="h-9 w-9 rounded-full object-cover ring-2 ring-yellow-400/30" alt="" />
                ) : (
                  <div className="h-9 w-9 rounded-full bg-yellow-400/30 flex items-center justify-center">
                    <span className="text-sm font-semibold">{user?.fullName?.[0] || user?.username?.[0]}</span>
                  </div>
                )}
                <div className="hidden sm:block leading-tight">
                  <p className="text-sm font-semibold">{user?.fullName || user?.username}</p>
                  <span className="text-xs text-white/60">{user?.accountType === 'manager' ? 'Manager' : 'Artist'}</span>
                </div>
                <ChevronDown className="hidden sm:block w-4 h-4 text-white/60" />
              </Link>
            </div>
          </header>

          {/* Content */}
          <main className="lg:px-10 pt-10 pr-6 pb-10 pl-6 space-y-12">
            
            {/* Greeting + quick info */}
            <section className="space-y-8">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-semibold tracking-tight">{getGreeting()}, {user?.fullName?.split(' ')[0] || user?.username}</h1>
                  <p className="text-white/60 mt-1">Here's a snapshot of today's progress</p>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-white/60" />
                    <span>{format(currentTime, 'MMM dd · yyyy')}</span>
                  </div>
                  <div className="w-px h-4 bg-white/20"></div>
                  <div className="flex items-center gap-2">
                    <span>{format(currentTime, 'HH:mm')}</span>
                  </div>
                </div>
              </div>

              {/* Stat cards */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                <motion.div 
                  className="col-span-2 flex flex-col justify-between bg-gradient-to-br from-[#19191d] to-[#131315] rounded-2xl p-8 border border-white/5"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                >
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <p className="text-sm text-white/60 mb-2">Projected Earnings ({format(new Date(), 'MMM')})</p>
                      <div className="flex items-end gap-2">
                        <span className="text-sm">$</span>
                        <span className="text-5xl font-semibold tracking-tight">
                          {stats ? parseFloat(stats.totalIncome).toLocaleString() : '0'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-2 text-sm">
                        <TrendingUp className="w-4 h-4 text-green-400" />
                        <span className="text-green-400 font-medium">+9.2%</span>
                        <span className="text-white/60">vs last month</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-white/60 mb-1">Pending payments</p>
                      <span className="text-2xl text-green-400 font-semibold">
                        ${stats ? parseFloat(stats.pendingPayments).toLocaleString() : '0'}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Link href="/invoices">
                      <Button className="flex items-center gap-2 bg-yellow-500 hover:bg-yellow-600 text-black font-semibold text-sm px-6 py-3 rounded-xl transition">
                        <DollarSign className="w-4 h-4" />
                        Invoice
                      </Button>
                    </Link>
                    <Button className="flex items-center gap-2 border border-white/10 bg-[#202024] hover:bg-[#2a2a2e] text-sm font-semibold px-6 py-3 rounded-xl transition">
                      <Upload className="w-4 h-4" />
                      Export
                    </Button>
                  </div>
                </motion.div>

                <div className="space-y-6">
                  <motion.div 
                    className="bg-[#19191d] rounded-2xl p-6 border border-white/5"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                  >
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="font-semibold">Upcoming Gigs</h3>
                      <Mic className="w-5 h-5 text-yellow-400" />
                    </div>
                    <p className="text-3xl font-semibold tracking-tight">{stats?.pendingGigs || '0'}</p>
                    <p className="text-sm text-white/60">
                      {upcomingGigs[0] ? `Next show: ${format(new Date(upcomingGigs[0].date), 'MMM dd')}` : 'No upcoming gigs'}
                    </p>
                  </motion.div>
                  <motion.div 
                    className="bg-[#19191d] rounded-2xl p-6 border border-white/5"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                  >
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="font-semibold">Expense Budget</h3>
                      <CreditCard className="w-5 h-5 text-red-400" />
                    </div>
                    <p className="text-3xl font-semibold tracking-tight">
                      ${stats ? (5000 - parseFloat(stats.totalExpenses)).toLocaleString() : '5,000'}
                    </p>
                    <p className="text-sm text-white/60">Remaining this month</p>
                  </motion.div>
                </div>
              </div>
            </section>

            {/* Earnings chart */}
            <section className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-semibold tracking-tight">Earnings Trend</h2>
                <div className="flex gap-2 text-sm">
                  <button className="px-4 py-2 bg-[#202024] hover:bg-[#2a2a2e] rounded-lg">1M</button>
                  <button className="px-4 py-2 bg-yellow-500 text-black rounded-lg">3M</button>
                  <button className="px-4 py-2 bg-[#202024] hover:bg-[#2a2a2e] rounded-lg">1Y</button>
                </div>
              </div>

              <motion.div 
                className="bg-[#19191d] rounded-2xl p-6 border border-white/5"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
              >
                <div style={{height:'280px'}}>
                  <Line data={chartData} options={chartOptions} />
                </div>
              </motion.div>
            </section>

            {/* Calendar Section */}
            <section className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
                  <CalendarIcon className="h-6 w-6 text-yellow-400" />
                  Monthly Calendar
                </h2>
                <Link href="/calendar">
                  <Button variant="outline" className="text-sm">
                    View Full Calendar
                  </Button>
                </Link>
              </div>

              <motion.div 
                className="bg-[#19191d] rounded-2xl border border-white/5 overflow-hidden"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.35 }}
              >
                <div className="calendar-dark-theme">
                  <MonthlyCalendar />
                </div>
              </motion.div>
            </section>

            {/* Tables */}
            <section className="grid lg:grid-cols-2 gap-6">
              {/* Upcoming gigs table */}
              <motion.div 
                className="bg-[#19191d] rounded-2xl border border-white/5 overflow-hidden"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.4 }}
              >
                <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
                  <h2 className="text-xl font-semibold tracking-tight">Gig Schedule</h2>
                  <button 
                    onClick={() => setIsAddGigModalOpen(true)}
                    className="text-sm text-yellow-400 hover:text-yellow-300 font-medium"
                  >
                    Add Gig
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-white/10 text-sm">
                    <thead className="bg-[#1b1b1f]">
                      <tr>
                        <th className="px-6 py-3 text-left font-semibold">Date</th>
                        <th className="px-6 py-3 text-left font-semibold">Venue</th>
                        <th className="px-6 py-3 text-left font-semibold">City</th>
                        <th className="px-6 py-3 text-left font-semibold">Fee</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {upcomingGigs.map((gig: any) => (
                        <tr key={gig.id} className="hover:bg-white/5">
                          <td className="px-6 py-4">{format(new Date(gig.date), 'MMM dd')}</td>
                          <td className="px-6 py-4">{gig.venueName}</td>
                          <td className="px-6 py-4">{gig.city || 'TBD'}</td>
                          <td className="px-6 py-4 font-semibold">{formatCurrency(gig.amount || 0)}</td>
                        </tr>
                      ))}
                      {upcomingGigs.length === 0 && (
                        <tr>
                          <td colSpan={4} className="px-6 py-8 text-center text-white/40">
                            No upcoming gigs
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </motion.div>

              {/* Recent expenses */}
              <motion.div 
                className="bg-[#19191d] rounded-2xl border border-white/5 p-6 flex flex-col"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.5 }}
              >
                <h2 className="text-xl font-semibold tracking-tight mb-4">Recent Expenses</h2>
                <div className="space-y-4 flex-1 overflow-y-auto">
                  {recentExpenses.map((expense: any) => (
                    <div key={expense.id} className="flex justify-between items-center bg-[#0e0e10] p-3 rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-red-400/20 flex items-center justify-center">
                          {expense.category === 'equipment' && <ShoppingBag className="w-5 h-5 text-red-400" />}
                          {expense.category === 'travel' && <Car className="w-5 h-5 text-red-400" />}
                          {expense.category === 'food' && <Pizza className="w-5 h-5 text-red-400" />}
                          {!['equipment', 'travel', 'food'].includes(expense.category) && <CreditCard className="w-5 h-5 text-red-400" />}
                        </div>
                        <div>
                          <p className="font-medium">{expense.title}</p>
                          <p className="text-xs text-white/60">{format(new Date(expense.date), 'MMM dd')}</p>
                        </div>
                      </div>
                      <p className="font-semibold text-red-400">- {formatCurrency(expense.amount)}</p>
                    </div>
                  ))}
                  {recentExpenses.length === 0 && (
                    <div className="text-center py-8 text-white/40">
                      No recent expenses
                    </div>
                  )}
                </div>
              </motion.div>
            </section>

            {/* Floating action button for mobile */}
            <div className="fixed bottom-6 right-6 lg:hidden">
              <Button 
                onClick={() => setIsAddGigModalOpen(true)}
                className="h-14 w-14 rounded-full bg-yellow-500 hover:bg-yellow-600 text-black shadow-lg"
              >
                <Plus className="h-6 w-6" />
              </Button>
            </div>
          </main>
      </div>

      {/* Add Gig Modal */}
      <Dialog open={isAddGigModalOpen} onOpenChange={setIsAddGigModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Gig</DialogTitle>
          </DialogHeader>
          <MobileGigForm onSubmit={handleMobileSubmit} />
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}