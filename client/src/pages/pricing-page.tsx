import { useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { CheckCircle2, XCircle, Calendar, PieChart, BarChart3, Download, FileText, Users, Gift, MessageCircle, CheckSquare, Shield } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

// Feature definition
interface Feature {
  name: string;
  included: boolean;
  highlight?: boolean;
  icon?: React.ReactNode;
  description?: string;
}

// Plan definition
interface Plan {
  id: string;
  name: string;
  description: string;
  monthlyPrice: number;
  yearlyPrice: number;
  features: Feature[];
  popular?: boolean;
  badge?: string;
  buttonText: string;
  ctaAction: () => void;
}

export default function PricingPage() {
  const [billingPeriod, setBillingPeriod] = useState<"monthly" | "yearly">("monthly");
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const { user } = useAuth();
  
  // Navigate to subscription page for payment processing
  const handleSubscribe = (plan: string) => {
    navigate("/subscription");
  };
  
  // Contact for enterprise plan
  const handleContact = () => {
    window.location.href = "mailto:support@jamjar.com?subject=Custom Pricing Inquiry";
    toast({
      title: "Contact request initiated",
      description: "We'll respond to your inquiry within 24 hours.",
    });
  };
  
  // Define plans
  const plans: Plan[] = [
    {
      id: "free",
      name: "Freemium",
      description: "Basic features for solo musicians",
      monthlyPrice: 0,
      yearlyPrice: 0,
      buttonText: "Get Started",
      ctaAction: () => navigate("/dashboard"),
      features: [
        { name: "Limited gig entries (5 max)", included: true, icon: <Calendar className="h-4 w-4 mr-2" /> },
        { name: "Basic expense tracking", included: true, icon: <PieChart className="h-4 w-4 mr-2" /> },
        { name: "Simple dashboard", included: true, icon: <BarChart3 className="h-4 w-4 mr-2" /> },
        { name: "Financial insights & reports", included: false, icon: <FileText className="h-4 w-4 mr-2" /> },
        { name: "Data export", included: false, icon: <Download className="h-4 w-4 mr-2" /> },
        { name: "Multi-user access", included: false, icon: <Users className="h-4 w-4 mr-2" /> },
      ]
    },
    {
      id: "pro",
      name: "JamJar Pro",
      description: "Everything you need for career growth",
      monthlyPrice: 9.99,
      yearlyPrice: 95.90, // ~20% off
      popular: true,
      badge: "Most Popular",
      buttonText: "Upgrade Now",
      ctaAction: () => handleSubscribe("pro"),
      features: [
        { name: "Unlimited gig entries", included: true, highlight: true, icon: <Calendar className="h-4 w-4 mr-2" /> },
        { name: "Comprehensive expense tracking", included: true, highlight: true, icon: <PieChart className="h-4 w-4 mr-2" /> },
        { name: "Advanced dashboard with insights", included: true, icon: <BarChart3 className="h-4 w-4 mr-2" /> },
        { name: "Financial reports & insights", included: true, icon: <FileText className="h-4 w-4 mr-2" /> },
        { name: "Data export for accounting", included: true, icon: <Download className="h-4 w-4 mr-2" /> },
        { name: "Multi-user access (1 collaborator)", included: true, icon: <Users className="h-4 w-4 mr-2" /> },
      ]
    },
    {
      id: "manager",
      name: "Manager",
      description: "Advanced collaboration tools for manager-artist relationships",
      monthlyPrice: 15.99,
      yearlyPrice: 153.50, // ~20% off
      badge: "Premium",
      buttonText: "Upgrade Now",
      ctaAction: () => handleSubscribe("manager"),
      features: [
        { name: "All Pro tier features included", included: true, icon: <Calendar className="h-4 w-4 mr-2" /> },
        { name: "Multi-Artist Dashboard (up to 10 artists)", included: true, highlight: true, icon: <Users className="h-4 w-4 mr-2" /> },
        { name: "Collaborative Calendar & Scheduling", included: true, highlight: true, icon: <Calendar className="h-4 w-4 mr-2" /> },
        { name: "Financial Overview Across All Artists", included: true, icon: <PieChart className="h-4 w-4 mr-2" /> },
        { name: "Document Repository & Sharing", included: true, icon: <FileText className="h-4 w-4 mr-2" /> },
        { name: "In-App Communication Hub", included: true, icon: <MessageCircle className="h-4 w-4 mr-2" /> },
        { name: "Task Assignment & Tracking", included: true, icon: <CheckSquare className="h-4 w-4 mr-2" /> },
        { name: "Permission Controls & Access Management", included: true, icon: <Shield className="h-4 w-4 mr-2" /> },
        { name: "Advanced Reporting & Analytics", included: true, icon: <BarChart3 className="h-4 w-4 mr-2" /> },
        { name: "Professional Export Capabilities", included: true, icon: <Download className="h-4 w-4 mr-2" /> },
      ]
    }
  ];
  
  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1, 
      transition: { 
        staggerChildren: 0.1,
        delayChildren: 0.1 
      } 
    }
  };
  
  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <DashboardLayout title="Pricing">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-16">
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl">
              <span className="block mb-1">Simple, transparent pricing</span>
              <span className="block text-primary">No hidden fees, no surprises</span>
            </h1>
            <p className="mt-4 text-xl text-gray-500 max-w-2xl mx-auto">
              Choose the perfect plan for your music career, whether you're just starting out or managing multiple bands.
            </p>
            
            <div className="flex justify-center mt-8">
              <div className="bg-gray-100 p-1 rounded-full flex items-center">
                <span className={`px-3 py-1 ${billingPeriod === 'monthly' ? 'bg-white rounded-full shadow-sm' : ''}`}>Monthly</span>
                <Switch 
                  checked={billingPeriod === "yearly"}
                  onCheckedChange={(checked) => setBillingPeriod(checked ? "yearly" : "monthly")}
                  className="mx-2"
                />
                <span className={`px-3 py-1 flex items-center ${billingPeriod === 'yearly' ? 'bg-white rounded-full shadow-sm' : ''}`}>
                  Yearly
                  <Badge variant="outline" className="ml-2 bg-green-500/20 text-green-700 hover:bg-green-500/30 border-0">
                    Save 20%
                  </Badge>
                </span>
              </div>
            </div>
          </motion.div>
          
          {/* Free Trial Banner */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="mt-8 bg-gradient-to-r from-indigo-500/10 to-purple-500/10 p-6 rounded-xl max-w-xl mx-auto"
          >
            <div className="flex items-center justify-center">
              <Gift className="h-8 w-8 text-primary mr-3" />
              <div className="text-left">
                <h3 className="text-lg font-semibold text-gray-900">Start with a 30-day free trial</h3>
                <p className="text-gray-600">Try JamJar Pro with full features. No credit card required.</p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Pricing Cards */}
        <motion.div 
          className="grid grid-cols-1 md:grid-cols-3 gap-8"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {plans.map((plan) => (
            <motion.div 
              key={plan.id}
              variants={itemVariants}
              className={`flex flex-col ${plan.popular ? 'border-primary ring-1 ring-primary' : ''} rounded-xl overflow-hidden`}
            >
              <Card className={`flex flex-col h-full ${plan.popular ? 'shadow-lg' : 'shadow-sm'}`}>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <div>
                      <CardTitle className="text-xl">{plan.name}</CardTitle>
                      <CardDescription>{plan.description}</CardDescription>
                    </div>
                    {plan.badge && (
                      <Badge className="bg-primary/20 text-primary hover:bg-primary/30 border-0">
                        {plan.badge}
                      </Badge>
                    )}
                  </div>
                  <div className="mt-4">
                    {plan.monthlyPrice >= 0 ? (
                      <>
                        <span className="text-3xl font-bold">
                          £{billingPeriod === "monthly" ? plan.monthlyPrice : plan.yearlyPrice}
                        </span>
                        <span className="text-muted-foreground ml-1">
                          {billingPeriod === "monthly" ? "/ month" : "/ year"}
                        </span>
                        
                        {billingPeriod === "yearly" && plan.monthlyPrice > 0 && (
                          <div className="text-sm mt-1 text-green-600">
                            That's just £{(plan.yearlyPrice / 12).toFixed(2)} per month
                          </div>
                        )}
                      </>
                    ) : (
                      <span className="text-2xl font-bold">Custom Pricing</span>
                    )}
                  </div>
                </CardHeader>
                
                <CardContent className="flex-grow">
                  <h3 className="text-sm font-medium text-gray-700 mb-4">Plan includes:</h3>
                  <div className="space-y-4">
                    {plan.features.map((feature, index) => (
                      <div key={index} className="flex items-start">
                        {feature.included ? (
                          <CheckCircle2 className={`h-5 w-5 ${feature.highlight ? 'text-primary' : 'text-green-500'} mt-0.5 mr-2 flex-shrink-0`} />
                        ) : (
                          <XCircle className="h-5 w-5 text-muted-foreground mt-0.5 mr-2 flex-shrink-0" />
                        )}
                        <span className={`${!feature.included ? 'text-muted-foreground' : ''} ${feature.highlight ? 'font-medium' : ''} flex items-center`}>
                          {feature.icon}
                          {feature.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
                
                <CardFooter className="mt-auto">
                  <Button 
                    onClick={plan.ctaAction}
                    className={`w-full ${plan.popular ? '' : 'bg-gray-100 text-gray-900 hover:bg-gray-200'}`}
                    variant={plan.popular ? "default" : "outline"}
                    disabled={plan.id === "free" && user !== null}
                  >
                    {plan.buttonText}
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          ))}
        </motion.div>
        
        {/* FAQ Section */}
        <div className="mt-20">
          <h2 className="text-2xl font-bold text-center mb-8">Frequently Asked Questions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">What's included in the free trial?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  The 30-day free trial includes full access to all JamJar Pro features with no limitations. You'll be able to test everything before deciding if it's right for you.
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Can I cancel my subscription anytime?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Yes, you can cancel your subscription at any time. You'll continue to have access to premium features until the end of your billing period.
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Do I need a credit card for the free trial?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  No, you don't need to provide payment information to start your free trial. We'll remind you before it ends so you can decide if you want to continue.
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">What payment methods do you accept?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  We accept all major credit cards, debit cards, and PayPal. For annual subscriptions, we can also arrange alternative payment methods.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
