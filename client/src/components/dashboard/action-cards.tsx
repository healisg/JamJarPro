import { Link } from "wouter";
import { motion } from "framer-motion";
import { LucideCreditCard, LucidePoundSterling, LucidePiggyBank, LucideMusic } from "lucide-react";

interface ActionCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  bgClass: string;
  iconClass: string;
  link: string;
}

const ActionCard = ({ title, description, icon, bgClass, iconClass, link }: ActionCardProps) => {
  return (
    <Link href={link}>
      <motion.div
        className={`bg-card rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 border border-border cursor-pointer h-full`}
        whileHover={{ y: -5 }}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <div className={`relative p-6 ${bgClass}`}>
          <div className={`absolute top-4 right-4 ${iconClass} rounded-full p-2 transition-transform duration-300 group-hover:scale-110`}>
            {icon}
          </div>
          <div className="flex items-center justify-center h-24">
            <motion.div 
              className="flex items-center"
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 2, repeat: Infinity, repeatType: "mirror" }}
            >
              {title === "Budget" && (
                <svg width="80" height="80" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="100" cy="100" r="80" fill="currentColor" className="text-emerald-500/15" />
                  <path d="M90 60V140H110V60H90Z" fill="currentColor" className="text-emerald-500" />
                  <path d="M60 80V140H80V80H60Z" fill="currentColor" className="text-emerald-400" />
                  <path d="M120 100V140H140V100H120Z" fill="currentColor" className="text-emerald-700" />
                  <text x="100" y="40" fontSize="24" fill="currentColor" className="text-emerald-700" textAnchor="middle" fontWeight="bold">£</text>
                </svg>
              )}
              
              {title === "Income" && (
                <svg width="80" height="80" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="100" cy="100" r="80" fill="currentColor" className="text-sky-500/15" />
                  <path d="M100 60L140 100H115V140H85V100H60L100 60Z" fill="currentColor" className="text-sky-500" />
                  <text x="100" y="40" fontSize="24" fill="currentColor" className="text-sky-500" textAnchor="middle" fontWeight="bold">£</text>
                </svg>
              )}
              
              {title === "Expenses" && (
                <svg width="80" height="80" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="100" cy="100" r="80" fill="currentColor" className="text-rose-500/15" />
                  <path d="M100 140L60 100H85V60H115V100H140L100 140Z" fill="currentColor" className="text-rose-500" />
                  <text x="100" y="40" fontSize="24" fill="currentColor" className="text-rose-500" textAnchor="middle" fontWeight="bold">£</text>
                </svg>
              )}
              
              {title === "Bookings" && (
                <svg width="80" height="80" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="100" cy="100" r="80" fill="currentColor" className="text-primary/15" />
                  <rect x="60" y="60" width="80" height="80" rx="8" fill="currentColor" className="text-primary" />
                  <rect x="70" y="80" width="60" height="10" rx="2" fill="currentColor" className="text-primary-foreground" />
                  <rect x="70" y="100" width="40" height="10" rx="2" fill="currentColor" className="text-primary-foreground" />
                  <rect x="70" y="120" width="20" height="10" rx="2" fill="currentColor" className="text-primary-foreground" />
                </svg>
              )}
            </motion.div>
          </div>
        </div>
        <div className="p-4">
          <h3 className="font-medium text-foreground">{title}</h3>
          <p className="text-muted-foreground text-sm mt-1">{description}</p>
        </div>
      </motion.div>
    </Link>
  );
};

export function ActionCards() {
  const cards = [
    {
      title: "Budget",
      description: "Set financial goals",
      icon: <LucidePiggyBank className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />,
      bgClass: "bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/30",
      iconClass: "bg-emerald-100 dark:bg-emerald-900/40",
      link: "/budget"
    },
    {
      title: "Income",
      description: "Track your earnings",
      icon: <LucidePoundSterling className="h-6 w-6 text-sky-600 dark:text-sky-400" />,
      bgClass: "bg-gradient-to-br from-sky-50 to-indigo-50 dark:from-sky-950/30 dark:to-indigo-950/30",
      iconClass: "bg-sky-100 dark:bg-sky-900/40",
      link: "/income"
    },
    {
      title: "Expenses",
      description: "Manage your costs",
      icon: <LucideCreditCard className="h-6 w-6 text-rose-600 dark:text-rose-400" />,
      bgClass: "bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-950/30 dark:to-pink-950/30",
      iconClass: "bg-rose-100 dark:bg-rose-900/40",
      link: "/expenses"
    },
    {
      title: "Bookings",
      description: "Schedule your gigs",
      icon: <LucideMusic className="h-6 w-6 text-primary" />,
      bgClass: "bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30",
      iconClass: "bg-primary/15",
      link: "/gigs"
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {cards.map((card, index) => (
        <ActionCard key={index} {...card} />
      ))}
    </div>
  );
}
