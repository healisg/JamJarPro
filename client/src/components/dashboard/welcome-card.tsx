import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";

export function WelcomeCard() {
  const { user } = useAuth();
  const userName = user?.fullName?.split(" ")[0] || user?.username || "there";
  const [randomTip, setRandomTip] = useState<string>("");
  const [showSparkle, setShowSparkle] = useState(false);
  const [_, setLocation] = useLocation();

  const musicianTips = [
    "Track your travel expenses for tax deductions",
    "Set up automatic reminders for upcoming gigs",
    "Always back up your setlist before a show",
    "Compare venue earnings to optimize your schedule",
    "Keep records of all equipment purchases",
    "Log rehearsal hours for better time management",
    "Review venue contracts before confirming gigs"
  ];

  useEffect(() => {
    const randomIndex = Math.floor(Math.random() * musicianTips.length);
    setRandomTip(musicianTips[randomIndex]);
    
    // Show sparkle effect after a delay
    const timer = setTimeout(() => {
      setShowSparkle(true);
    }, 1500);
    
    return () => clearTimeout(timer);
  }, []);

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  const sparkleVariants = {
    hidden: { scale: 0, opacity: 0 },
    visible: { 
      scale: 1, 
      opacity: 1,
      transition: { 
        type: "spring",
        stiffness: 300,
        damping: 10
      }
    }
  };

  return (
    <motion.div 
      className="bg-gradient-to-br from-primary/10 to-secondary/5 rounded-xl p-6 relative overflow-hidden"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Decorative elements */}
      <div className="absolute -top-10 -right-10 w-40 h-40 bg-gradient-to-br from-primary/20 to-secondary/20 rounded-full blur-2xl"></div>
      <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-gradient-to-tr from-accent/20 to-primary/20 rounded-full blur-2xl"></div>
      
      {/* Sparkle animation when tip appears */}
      {showSparkle && (
        <motion.div
          className="absolute top-0 right-0 p-4"
          variants={sparkleVariants}
          initial="hidden"
          animate="visible"
        >
          <Sparkles className="h-6 w-6 text-yellow-400" />
        </motion.div>
      )}
      
      <motion.div variants={containerVariants} initial="hidden" animate="show">
        <motion.div variants={itemVariants}>
          <h3 className="text-xl font-semibold text-gray-800">Welcome back, {userName}!</h3>
        </motion.div>
        
        <motion.div variants={itemVariants} className="mt-3">
          <div className="flex items-start space-x-2">
            <div className="mt-0.5 bg-yellow-400/20 rounded-full p-1">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-yellow-600" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
              </svg>
            </div>
            <p className="text-gray-700">{randomTip}</p>
          </div>
        </motion.div>
        
        {/* 
          This button encourages users to complete their profile for a better experience.
          It links to the profile page where users can:
          1. Add their profile picture
          2. Update contact information
          3. Add tax/payment details 
          4. Set notification preferences
          5. Complete their musician/band bio that venues will see
        */}
        <motion.div variants={itemVariants} className="mt-4">
          <Button 
            variant="ghost" 
            className="text-primary hover:text-primary/80 hover:bg-primary/5 p-0 font-medium flex items-center"
            onClick={() => setLocation('/profile')}
          >
            Complete your profile
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
          <p className="mt-1 text-xs text-gray-500">
            Fill out your profile to help venues find you and streamline payments
          </p>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}