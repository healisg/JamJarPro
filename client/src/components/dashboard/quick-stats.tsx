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

type ColorKey = 'emerald' | 'violet' | 'amber' | 'blue';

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
      color: 'violet' as ColorKey,
      delay: 0.2
    },
    {
      title: "Total Expenses",
      value: formatCurrency(totalExpenses),
      icon: <LucideReceipt />,
      color: 'amber' as ColorKey,
      delay: 0.3
    },
    {
      title: "Completed Gigs",
      value: gigCount,
      icon: <LucideTrendingUp />,
      color: 'blue' as ColorKey,
      delay: 0.4
    }
  ];

  const colorVariants = {
    emerald: {
      bg: "bg-emerald-50",
      icon: "bg-emerald-100 text-emerald-600",
      text: "text-emerald-700"
    },
    violet: {
      bg: "bg-violet-50",
      icon: "bg-violet-100 text-violet-600",
      text: "text-violet-700"
    },
    amber: {
      bg: "bg-amber-50",
      icon: "bg-amber-100 text-amber-600",
      text: "text-amber-700"
    },
    blue: {
      bg: "bg-blue-50",
      icon: "bg-blue-100 text-blue-600",
      text: "text-blue-700"
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {statItems.map((item, index) => (
        <motion.div
          key={index}
          className={`rounded-xl p-4 ${colorVariants[item.color].bg} border border-gray-100`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: item.delay, duration: 0.3 }}
          whileHover={{ y: -5, transition: { duration: 0.2 } }}
        >
          <div className="flex">
            <div className={`rounded-full p-3 ${colorVariants[item.color].icon}`}>
              {item.icon}
            </div>
            <div className="ml-4">
              <h3 className="text-sm font-medium text-gray-700">{item.title}</h3>
              <div className="mt-1 flex items-baseline">
                <p className="text-xl font-bold text-gray-900">{item.value}</p>
                <motion.div 
                  className={`ml-2 text-xs font-medium ${colorVariants[item.color].text} flex items-center`}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: item.delay + 0.2 }}
                >
                  {item.title === "Total Income" && totalIncome > 0 && (
                    <>
                      <svg className="h-3 w-3 mr-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
                      </svg>
                      12%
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