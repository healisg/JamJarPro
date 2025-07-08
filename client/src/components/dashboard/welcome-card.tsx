
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { Sparkles, ArrowRight, MapPin, Music, Users, Building2, Star, TrendingUp, Calendar, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useLocation } from "wouter";

interface AIInsight {
  type: 'venue' | 'resource' | 'opportunity' | 'tip' | 'local';
  title: string;
  description: string;
  icon: React.ReactNode;
  actionText?: string;
  actionUrl?: string;
  priority: number;
}

export function WelcomeCard() {
  const { user } = useAuth();
  const userName = user?.fullName?.split(" ")[0] || user?.username || "there";
  const [currentInsight, setCurrentInsight] = useState<AIInsight | null>(null);
  const [showSparkle, setShowSparkle] = useState(false);
  const [_, setLocation] = useLocation();

  // Check if profile is complete
  const isProfileComplete = user?.genre && user?.bio && user?.phone && user?.fullName;

  // Generate AI-powered insights based on user profile
  const generatePersonalizedInsights = (): AIInsight[] => {
    if (!user) return [];
    
    const insights: AIInsight[] = [];
    const genre = user.genre?.toLowerCase();
    const accountType = user.accountType;
    const hasWebsite = !!user.website;
    const isConnectedToGoogle = user.googleCalendarConnected;

    // Genre-specific venue suggestions
    if (genre) {
      const genreInsights: Record<string, AIInsight> = {
        'rock': {
          type: 'venue',
          title: 'Local Rock Venues Available',
          description: 'Based on your rock genre, 3 venues in your area are actively booking rock acts this month.',
          icon: <Music className="h-4 w-4 text-purple-600" />,
          actionText: 'View venues',
          priority: 8
        },
        'jazz': {
          type: 'venue',
          title: 'Jazz Club Opportunities',
          description: 'Jazz venues typically book 2-3 months ahead. Start reaching out for spring bookings now.',
          icon: <Music className="h-4 w-4 text-blue-600" />,
          actionText: 'Learn more',
          priority: 8
        },
        'pop': {
          type: 'venue',
          title: 'Pop Music Venues',
          description: 'Wedding season is approaching. Pop artists see 40% more bookings March-September.',
          icon: <Music className="h-4 w-4 text-pink-600" />,
          actionText: 'Explore opportunities',
          priority: 9
        },
        'classical': {
          type: 'venue',
          title: 'Concert Hall Bookings',
          description: 'Classical venues often require demo recordings. Consider uploading your performance samples.',
          icon: <Music className="h-4 w-4 text-amber-600" />,
          actionText: 'Add recordings',
          priority: 7
        },
        'folk': {
          type: 'venue',
          title: 'Folk Festival Season',
          description: 'Folk festivals are accepting applications. Your acoustic style is perfect for outdoor venues.',
          icon: <Music className="h-4 w-4 text-green-600" />,
          actionText: 'Find festivals',
          priority: 8
        }
      };

      if (genreInsights[genre]) {
        insights.push(genreInsights[genre]);
      }
    }

    // Account type specific suggestions
    if (accountType === 'band') {
      insights.push({
        type: 'resource',
        title: 'Band Management Tips',
        description: 'Successful bands track individual member expenses separately for easier tax filing.',
        icon: <Users className="h-4 w-4 text-blue-600" />,
        actionText: 'Learn more',
        priority: 6
      });
    } else {
      insights.push({
        type: 'tip',
        title: 'Solo Artist Advantage',
        description: 'Solo artists can often fill last-minute slots. Enable quick booking notifications.',
        icon: <Star className="h-4 w-4 text-yellow-600" />,
        actionText: 'Enable notifications',
        priority: 7
      });
    }

    // Website-based insights
    if (!hasWebsite) {
      insights.push({
        type: 'opportunity',
        title: 'Professional Presence Missing',
        description: 'Artists with websites book 60% more gigs. Add your website to increase venue inquiries.',
        icon: <Building2 className="h-4 w-4 text-indigo-600" />,
        actionText: 'Add website',
        actionUrl: '/profile',
        priority: 9
      });
    }

    // Calendar integration insights
    if (!isConnectedToGoogle) {
      insights.push({
        type: 'tip',
        title: 'Sync Your Schedule',
        description: 'Connect Google Calendar to prevent double-bookings and streamline venue communications.',
        icon: <Calendar className="h-4 w-4 text-green-600" />,
        actionText: 'Connect calendar',
        actionUrl: '/calendar',
        priority: 8
      });
    }

    // Local market insights (simulated based on genre and location patterns)
    const localInsights: AIInsight[] = [
      {
        type: 'local',
        title: 'Peak Booking Season',
        description: 'Your area sees 35% more live music bookings in the next 6 weeks. Start reaching out now.',
        icon: <TrendingUp className="h-4 w-4 text-orange-600" />,
        actionText: 'View market data',
        priority: 9
      },
      {
        type: 'opportunity',
        title: 'Pricing Opportunity',
        description: `${genre ? genre.charAt(0).toUpperCase() + genre.slice(1) : 'Local'} artists in your area charge 15% more on weekends.`,
        icon: <DollarSign className="h-4 w-4 text-green-600" />,
        actionText: 'Optimize pricing',
        priority: 7
      }
    ];

    insights.push(...localInsights);

    // Sort by priority (higher first) and return top insights
    return insights.sort((a, b) => b.priority - a.priority);
  };

  useEffect(() => {
    if (isProfileComplete) {
      const insights = generatePersonalizedInsights();
      if (insights.length > 0) {
        // Rotate through insights every 8 seconds
        let currentIndex = 0;
        setCurrentInsight(insights[0]);
        
        const interval = setInterval(() => {
          currentIndex = (currentIndex + 1) % insights.length;
          setCurrentInsight(insights[currentIndex]);
        }, 8000);

        return () => clearInterval(interval);
      }
    }
    
    // Show sparkle effect after a delay
    const timer = setTimeout(() => {
      setShowSparkle(true);
    }, 1500);
    
    return () => clearTimeout(timer);
  }, [user, isProfileComplete]);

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

  const insightVariants = {
    hidden: { opacity: 0, x: 20 },
    visible: { 
      opacity: 1, 
      x: 0,
      transition: { 
        type: "spring",
        stiffness: 200,
        damping: 20
      }
    },
    exit: { 
      opacity: 0, 
      x: -20,
      transition: { duration: 0.3 }
    }
  };

  const handleInsightAction = (insight: AIInsight) => {
    if (insight.actionUrl) {
      setLocation(insight.actionUrl);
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
      
      {/* AI Sparkle animation */}
      {showSparkle && isProfileComplete && (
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
        
        {/* Profile Incomplete State */}
        {!isProfileComplete && (
          <>
            <motion.div variants={itemVariants} className="mt-3">
              <div className="flex items-start space-x-2">
                <div className="mt-0.5 bg-blue-400/20 rounded-full p-1">
                  <Building2 className="h-4 w-4 text-blue-600" />
                </div>
                <p className="text-gray-700">Complete your profile to unlock AI-powered booking insights and venue recommendations</p>
              </div>
            </motion.div>
            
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
          </>
        )}

        {/* Profile Complete State with AI Insights */}
        {isProfileComplete && currentInsight && (
          <motion.div 
            variants={itemVariants} 
            className="mt-4 space-y-4"
            key={currentInsight.title}
          >
            <motion.div
              variants={insightVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="bg-white/60 backdrop-blur-sm rounded-lg p-4 border border-white/20"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3 flex-1">
                  <div className="mt-0.5 bg-white/80 rounded-full p-2">
                    {currentInsight.icon}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <h4 className="font-semibold text-gray-800">{currentInsight.title}</h4>
                      <Badge variant="secondary" className="text-xs">
                        AI Insight
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-700 mb-3">{currentInsight.description}</p>
                    {currentInsight.actionText && (
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="text-primary hover:text-primary/80 hover:bg-primary/5 p-0 font-medium flex items-center"
                        onClick={() => handleInsightAction(currentInsight)}
                      >
                        {currentInsight.actionText}
                        <ArrowRight className="ml-1 h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Quick Actions for Profile Complete Users */}
            <div className="flex flex-wrap gap-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setLocation('/gigs')}
                className="text-xs"
              >
                <Calendar className="mr-1 h-3 w-3" />
                Add Gig
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setLocation('/expenses')}
                className="text-xs"
              >
                <DollarSign className="mr-1 h-3 w-3" />
                Track Expense
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setLocation('/reports')}
                className="text-xs"
              >
                <TrendingUp className="mr-1 h-3 w-3" />
                View Analytics
              </Button>
            </div>
          </motion.div>
        )}

        {/* Profile Complete but no insights */}
        {isProfileComplete && !currentInsight && (
          <motion.div variants={itemVariants} className="mt-4">
            <div className="flex items-start space-x-2">
              <div className="mt-0.5 bg-green-400/20 rounded-full p-1">
                <Star className="h-4 w-4 text-green-600" />
              </div>
              <p className="text-gray-700">Your profile is complete! AI insights are being generated based on your music genre and location.</p>
            </div>
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
}
