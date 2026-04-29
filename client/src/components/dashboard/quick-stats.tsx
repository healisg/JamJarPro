import { motion } from "framer-motion";
import { 
  LucidePoundSterling, 
  LucideCalendar,
  LucideReceipt,
  LucideTrendingUp
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { formatCurrency } from "@/lib/utils";

interface StatsData {
  totalIncome: number;
  pendingGigs: number;
  totalExpenses: number;
  gigCount: number;
}

type ColorKey = 'emerald' | 'amber' | 'rose' | 'sky';

export function QuickStats() {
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

  // Default values
  const totalIncome = stats?.totalIncome || 0;
  const pendingGigs = stats?.pendingGigs || 0;
  const totalExpenses = stats?.totalExpenses || 0;
  const gigCount = stats?.gigCount || 0;

  const statItems = [
    {
      title: "Total Income",
      value: formatCurrency(totalIncome),
      icon: <LucidePoundSterling />,
      color: 'emerald' as ColorKey,
      delay: 0.1
    },
    {
      title: "Upcoming Gigs",
      value: pendingGigs,
      icon: <LucideCalendar />,
      color: 'amber' as ColorKey,
      delay: 0.2
    },
    {
      title: "Total Expenses",
      value: formatCurrency(totalExpenses),
      icon: <LucideReceipt />,
      color: 'rose' as ColorKey,
      delay: 0.3
    },
    {
      title: "Completed Gigs",
      value: gigCount,
      icon: <LucideTrendingUp />,
      color: 'sky' as ColorKey,
      delay: 0.4
    }
  ];

  // Decorative brand-aligned saturated cards: white text reads in both light and dark mode.
  const colorVariants = {
    emerald: {
      bg: "bg-gradient-to-br from-emerald-500 to-green-600",
      icon: "text-white",
      text: "text-white/90"
    },
    amber: {
      bg: "bg-gradient-to-br from-amber-500 to-orange-600",
      icon: "text-white",
      text: "text-white/90"
    },
    rose: {
      bg: "bg-gradient-to-br from-rose-500 to-pink-600",
      icon: "text-white",
      text: "text-white/90"
    },
    sky: {
      bg: "bg-gradient-to-br from-sky-500 to-cyan-600",
      icon: "text-white",
      text: "text-white/90"
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {statItems.map((item, index) => (
        <motion.div
          key={index}
          className={`rounded-2xl p-6 ${colorVariants[item.color].bg} shadow-lg hover:shadow-xl transition-shadow`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: item.delay, duration: 0.3 }}
          whileHover={{ y: -5, scale: 1.02, transition: { duration: 0.2 } }}
        >
          <div className="flex flex-col">
            <div className={`rounded-full p-3 bg-white/20 w-fit ${colorVariants[item.color].icon}`}>
              {item.icon}
            </div>
            <div className="mt-4">
              <h3 className="text-sm font-medium text-white/80">{item.title}</h3>
              <div className="mt-2 flex items-baseline">
                <p className="text-3xl font-bold text-white">{item.value}</p>
                <motion.div 
                  className={`ml-2 text-[9px] leading-none font-bold ${colorVariants[item.color].text} flex items-center bg-white/20 px-1 py-0.5 rounded-full shrink-0 tabular-nums whitespace-nowrap`}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: item.delay + 0.2 }}
                >
                  {item.title === "Total Income" && totalIncome > 0 && (
                    <>
                      <svg className="h-2 w-2 mr-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 10l7-7m0 0l7 7m-7-7v18" />
                      </svg>
                      <span>12%</span>
                    </>
                  )}
                </motion.div>
              </div>
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}