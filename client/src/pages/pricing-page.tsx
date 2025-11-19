import { useLocation } from "wouter";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Pricing } from "@/components/ui/pricing";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

export default function PricingPage() {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const { user } = useAuth();

  // Helper function to get the correct Stripe price ID
  const getPriceId = (plan: 'pro' | 'manager', isMonthly: boolean): string | null => {
    if (plan === 'pro') {
      return isMonthly
        ? import.meta.env.VITE_STRIPE_PRO_PRICE_ID || null
        : import.meta.env.VITE_STRIPE_PRO_PRICE_ID_ANNUAL || null;
    } else {
      return isMonthly
        ? import.meta.env.VITE_STRIPE_MANAGER_PRICE_ID || null
        : import.meta.env.VITE_STRIPE_MANAGER_PRICE_ID_ANNUAL || null;
    }
  };

  // Handle subscription via Stripe Checkout
  const handleSubscribe = async (plan: string, priceId: string | null) => {
    // Validate price ID is present
    if (!priceId || !priceId.startsWith('price_')) {
      toast({
        title: "Configuration Error",
        description: "Stripe price IDs are not configured. Please contact support.",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await fetch('/api/stripe/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priceId, plan }),
      });
      
      const data = await response.json();
      
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Could not initialize checkout. Please try again later.",
        variant: "destructive",
      });
    }
  };

  // Contact for enterprise plan
  const handleContact = () => {
    window.location.href = "mailto:hello@jamjarpro.com?subject=Custom Pricing Inquiry";
    toast({
      title: "Contact request initiated",
      description: "We'll respond to your inquiry within 24 hours.",
    });
  };

  // Define plans matching JamJar's structure
  const jamjarPlans = [
    {
      name: "FREE",
      price: "0",
      yearlyPrice: "0",
      period: "forever",
      features: [
        "5 gig entries to get started",
        "Basic expense tracking",
        "Simple dashboard",
        "Community support",
      ],
      description: "Perfect for solo musicians just starting out",
      buttonText: user ? "Current Plan" : "Get Started",
      onClick: (isMonthly: boolean) => user ? null : navigate("/auth"),
      isPopular: false,
      disabled: !!user,
    },
    {
      name: "JAMJAR PRO",
      price: "9.99",
      yearlyPrice: "95.88",
      period: "month",
      features: [
        "Unlimited gig entries",
        "Comprehensive expense tracking & categorization",
        "Advanced dashboard with insights",
        "Financial reports & insights",
        "Data export for accounting",
        "Multi-user access (1 collaborator)",
        "Priority support",
      ],
      description: "Everything you need for career growth",
      buttonText: user ? "Upgrade Now" : "Start Free Trial",
      onClick: (isMonthly: boolean) => {
        if (!user) {
          navigate("/auth");
          return;
        }
        const priceId = getPriceId('pro', isMonthly);
        handleSubscribe("pro", priceId);
      },
      isPopular: true,
    },
    {
      name: "MANAGER",
      price: "15.99",
      yearlyPrice: "153.50",
      period: "month",
      features: [
        "All Pro tier features included",
        "Multi-Artist Dashboard (up to 10 artists)",
        "Collaborative Calendar & Scheduling",
        "Financial Overview Across All Artists",
        "Document Repository & Communication Hub",
        "Task Assignment & Permission Controls",
        "Advanced Reporting & Analytics",
        "Dedicated account manager",
      ],
      description: "Advanced collaboration tools for manager-artist relationships",
      buttonText: "Contact Sales",
      onClick: (isMonthly: boolean) => handleContact(),
      isPopular: false,
    },
  ];

  return (
    <DashboardLayout title="Pricing">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <Pricing 
          plans={jamjarPlans}
          title="Simple, Transparent Pricing"
          description="Choose the perfect plan for your music career, whether you're just starting out or managing multiple bands.
No hidden fees, no surprises. Start with a 30-day free trial."
        />

        {/* FAQ Section */}
        <div className="mt-16 md:mt-20">
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-8">Frequently Asked Questions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <div className="bg-card p-6 rounded-lg border">
              <h3 className="text-lg font-semibold mb-3">What's included in the free trial?</h3>
              <p className="text-muted-foreground">
                The 30-day free trial includes full access to all JamJar Pro features with no limitations. You'll be able to test everything before deciding if it's right for you.
              </p>
            </div>

            <div className="bg-card p-6 rounded-lg border">
              <h3 className="text-lg font-semibold mb-3">Can I cancel my subscription anytime?</h3>
              <p className="text-muted-foreground">
                Yes, you can cancel your subscription at any time. You'll continue to have access to premium features until the end of your billing period.
              </p>
            </div>

            <div className="bg-card p-6 rounded-lg border">
              <h3 className="text-lg font-semibold mb-3">Do I need a credit card for the free trial?</h3>
              <p className="text-muted-foreground">
                No, you don't need to provide payment information to start your free trial. We'll remind you before it ends so you can decide if you want to continue.
              </p>
            </div>

            <div className="bg-card p-6 rounded-lg border">
              <h3 className="text-lg font-semibold mb-3">What payment methods do you accept?</h3>
              <p className="text-muted-foreground">
                We accept all major credit cards, debit cards, and PayPal. For annual subscriptions, we can also arrange alternative payment methods.
              </p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}