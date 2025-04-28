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
        className={`bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 border border-gray-100 cursor-pointer h-full`}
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
                  <circle cx="100" cy="100" r="80" fill="#E8F5E9" />
                  <path d="M90 60V140H110V60H90Z" fill="#4CAF50" />
                  <path d="M60 80V140H80V80H60Z" fill="#81C784" />
                  <path d="M120 100V140H140V100H120Z" fill="#2E7D32" />
                  <text x="100" y="40" fontSize="24" fill="#2E7D32" textAnchor="middle" fontWeight="bold">£</text>
                </svg>
              )}
              
              {title === "Income" && (
                <svg width="80" height="80" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="100" cy="100" r="80" fill="#E3F2FD" />
                  <path d="M100 60L140 100H115V140H85V100H60L100 60Z" fill="#2196F3" />
                  <text x="100" y="40" fontSize="24" fill="#2196F3" textAnchor="middle" fontWeight="bold">£</text>
                </svg>
              )}
              
              {title === "Expenses" && (
                <svg width="80" height="80" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="100" cy="100" r="80" fill="#FFEBEE" />
                  <path d="M100 140L60 100H85V60H115V100H140L100 140Z" fill="#F44336" />
                  <text x="100" y="40" fontSize="24" fill="#F44336" textAnchor="middle" fontWeight="bold">£</text>
                </svg>
              )}
              
              {title === "Bookings" && (
                <svg width="80" height="80" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="100" cy="100" r="80" fill="#F3E5F5" />
                  <rect x="60" y="60" width="80" height="80" rx="8" fill="#9C27B0" />
                  <rect x="70" y="80" width="60" height="10" rx="2" fill="white" />
                  <rect x="70" y="100" width="40" height="10" rx="2" fill="white" />
                  <rect x="70" y="120" width="20" height="10" rx="2" fill="white" />
                </svg>
              )}
            </motion.div>
          </div>
        </div>
        <div className="p-4">
          <h3 className="font-medium text-gray-800">{title}</h3>
          <p className="text-gray-500 text-sm mt-1">{description}</p>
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
      icon: <LucidePiggyBank className="h-6 w-6 text-green-600" />,
      bgClass: "bg-gradient-to-br from-green-50 to-teal-50",
      iconClass: "bg-green-100",
      link: "/budget"
    },
    {
      title: "Income",
      description: "Track your earnings",
      icon: <LucidePoundSterling className="h-6 w-6 text-blue-600" />,
      bgClass: "bg-gradient-to-br from-blue-50 to-indigo-50",
      iconClass: "bg-blue-100",
      link: "/income"
    },
    {
      title: "Expenses",
      description: "Manage your costs",
      icon: <LucideCreditCard className="h-6 w-6 text-red-600" />,
      bgClass: "bg-gradient-to-br from-red-50 to-pink-50",
      iconClass: "bg-red-100",
      link: "/expenses"
    },
    {
      title: "Bookings",
      description: "Schedule your gigs",
      icon: <LucideMusic className="h-6 w-6 text-purple-600" />,
      bgClass: "bg-gradient-to-br from-purple-50 to-fuchsia-50",
      iconClass: "bg-purple-100",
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