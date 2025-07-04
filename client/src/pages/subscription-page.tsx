
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { CheckCircle2, XCircle, Clock, CreditCard, Music, Calendar, PieChart, AlertCircle, Loader2, PoundSterling, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useMobile } from "@/hooks/use-mobile";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { apiRequest } from "@/lib/queryClient";
import { formatDate } from "@/lib/utils/date-utils";
import { PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";

// Make sure to call loadStripe outside of a component's render to avoid recreating the Stripe object on every render
let stripePromise: Promise<any> | null = null;
if (import.meta.env.VITE_STRIPE_PUBLIC_KEY) {
  stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY);
} else {
  console.warn("Missing Stripe public key. Subscription functionality will be limited.");
}

// Payment form component
function SubscriptionForm({ clientSecret }: { clientSecret: string }) {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!stripe || !elements) {
      return;
    }
    
    setIsLoading(true);
    
    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: window.location.origin + '/subscription?success=true',
      },
    });
    
    if (error) {
      toast({
        title: "Payment Failed",
        description: error.message,
        variant: "destructive",
      });
    }
    
    setIsLoading(false);
  };
  
  return (
    <form onSubmit={handleSubmit} className="space-y-4 md:space-y-6">
      <PaymentElement />
      <Button 
        type="submit" 
        disabled={!stripe || isLoading} 
        className="w-full"
        size="lg"
      >
        {isLoading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Processing...
          </>
        ) : (
          <>
            Subscribe Now
          </>
        )}
      </Button>
    </form>
  );
}

export default function SubscriptionPage() {
  const { toast } = useToast();
  const { user } = useAuth();
  const isMobile = useMobile();
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  
  // Check if user is on trial
  const isTrialActive = user?.subscriptionStatus === 'free_trial';
  const isSubscribed = user?.subscriptionStatus === 'active';
  const isPastDue = user?.subscriptionStatus === 'past_due';
  const isCancelled = user?.subscriptionStatus === 'cancelled';
  
  // Calculate days remaining in trial
  const trialDaysRemaining = user?.subscriptionEndDate 
    ? Math.max(0, Math.ceil((new Date(user.subscriptionEndDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)))
    : 0;
  
  // Create subscription
  const handleSubscribe = async () => {
    try {
      const response = await apiRequest("POST", "/api/create-subscription");
      const data = await response.json();
      setClientSecret(data.clientSecret);
    } catch (error) {
      toast({
        title: "Error",
        description: "Could not initialize subscription. Please try again later.",
        variant: "destructive",
      });
    }
  };
  
  // Cancel subscription
  const handleCancelSubscription = async () => {
    if (!confirm("Are you sure you want to cancel your subscription? You will lose access to premium features at the end of your billing period.")) {
      return;
    }
    
    try {
      await apiRequest("POST", "/api/cancel-subscription");
      toast({
        title: "Subscription cancelled",
        description: "Your subscription has been cancelled. You will have access until the end of your billing period.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Could not cancel subscription. Please try again later.",
        variant: "destructive",
      });
    }
  };
  
  // Check for success message in URL (from Stripe redirect)
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const success = urlParams.get('success');
    
    if (success === 'true') {
      toast({
        title: "Subscription Successful",
        description: "Thank you for subscribing to JamJar Pro!",
      });
      
      // Clean up URL
      window.history.replaceState({}, document.title, "/subscription");
    }
  }, [toast]);
  
  return (
    <DashboardLayout title="Subscription">
      {/* Mobile-First Header */}
      <div className="mb-4 md:mb-6">
        <div className="flex flex-col space-y-3 md:flex-row md:justify-between md:items-center md:space-y-0">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Subscription</h1>
            <p className="text-muted-foreground text-sm md:text-base">
              Manage your plan and billing
            </p>
          </div>
        </div>
      </div>
      
      <div className="space-y-4 md:space-y-6">
        {/* Subscription Status Card */}
        <Card>
          <CardHeader className="pb-3 md:pb-6">
            <div className="flex flex-col space-y-2 md:flex-row md:items-center md:justify-between md:space-y-0">
              <div>
                <CardTitle className="text-lg md:text-xl">Your Subscription</CardTitle>
                <CardDescription className="text-sm">Current plan and billing details</CardDescription>
              </div>
              <Badge 
                variant={isTrialActive ? "outline" : isSubscribed ? "default" : "destructive"}
                className={`w-fit ${isTrialActive ? "bg-amber-500/20 text-amber-600 hover:bg-amber-500/30" : ""}`}
              >
                {isTrialActive ? "Free Trial" : 
                 isSubscribed ? "Active" : 
                 isPastDue ? "Past Due" : 
                 isCancelled ? "Cancelled" : "Inactive"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 md:space-y-4">
            <div className="space-y-3 md:space-y-4">
              <div className="flex items-center justify-between py-2 md:py-3 border-b">
                <div className="flex items-center space-x-2">
                  <Clock className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground" />
                  <span className="text-sm md:text-base">Status</span>
                </div>
                <div className="font-medium text-sm md:text-base text-right">
                  {isTrialActive ? `Free Trial (${trialDaysRemaining} days left)` : 
                   isSubscribed ? "Active" : 
                   isPastDue ? "Past Due" :
                   isCancelled ? "Cancelled" : "Inactive"}
                </div>
              </div>
              
              <div className="flex items-center justify-between py-2 md:py-3 border-b">
                <div className="flex items-center space-x-2">
                  <CreditCard className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground" />
                  <span className="text-sm md:text-base">Plan</span>
                </div>
                <div className="font-medium text-sm md:text-base">
                  {isTrialActive || isSubscribed ? "JamJar Pro" : "Free"}
                </div>
              </div>
              
              {(isSubscribed || isCancelled || isPastDue) && user?.subscriptionEndDate && (
                <div className="flex items-center justify-between py-2 md:py-3 border-b">
                  <div className="flex items-center space-x-2">
                    <Calendar className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground" />
                    <span className="text-sm md:text-base">{isCancelled ? "Access Until" : "Next Billing"}</span>
                  </div>
                  <div className="font-medium text-sm md:text-base">
                    {formatDate(user.subscriptionEndDate)}
                  </div>
                </div>
              )}
              
              {isTrialActive && user?.subscriptionEndDate && (
                <div className="flex items-center justify-between py-2 md:py-3">
                  <div className="flex items-center space-x-2">
                    <Calendar className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground" />
                    <span className="text-sm md:text-base">Trial Ends</span>
                  </div>
                  <div className="font-medium text-sm md:text-base">
                    {formatDate(user.subscriptionEndDate)}
                  </div>
                </div>
              )}
            </div>
            
            {isTrialActive && (
              <Alert className="mt-3 md:mt-4">
                <Clock className="h-4 w-4" />
                <AlertTitle className="text-sm md:text-base">Your free trial is active</AlertTitle>
                <AlertDescription className="text-sm">
                  You have {trialDaysRemaining} days remaining in your trial. Subscribe to continue using all features after your trial ends.
                </AlertDescription>
              </Alert>
            )}
            
            {isPastDue && (
              <Alert variant="destructive" className="mt-3 md:mt-4">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle className="text-sm md:text-base">Payment issue detected</AlertTitle>
                <AlertDescription className="text-sm">
                  Your latest payment couldn't be processed. Please update your payment method to avoid losing access.
                </AlertDescription>
              </Alert>
            )}
            
            {isCancelled && (
              <Alert className="mt-3 md:mt-4">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle className="text-sm md:text-base">Subscription cancelled</AlertTitle>
                <AlertDescription className="text-sm">
                  Your subscription has been cancelled and will end on {formatDate(user?.subscriptionEndDate)}. You can resubscribe at any time.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
          <CardFooter className="flex flex-col space-y-2 md:flex-row md:justify-end md:space-y-0 md:space-x-2 pt-3 md:pt-6">
            {isSubscribed && (
              <Button 
                variant="outline" 
                onClick={handleCancelSubscription}
                className="w-full md:w-auto"
                size={isMobile ? "lg" : "default"}
              >
                Cancel Subscription
              </Button>
            )}
            
            {isTrialActive && (
              <Button 
                onClick={handleSubscribe}
                className="w-full md:w-auto"
                size={isMobile ? "lg" : "default"}
              >
                Subscribe Now
              </Button>
            )}
            
            {(isPastDue || isCancelled) && (
              <Button 
                onClick={handleSubscribe}
                className="w-full md:w-auto"
                size={isMobile ? "lg" : "default"}
              >
                Reactivate Subscription
              </Button>
            )}
          </CardFooter>
        </Card>
        
        {/* Plans Comparison */}
        {!clientSecret && (
          <div className="space-y-4 md:space-y-6">
            <Tabs defaultValue="monthly">
              <div className="flex justify-center mb-4 md:mb-6">
                <TabsList className="grid w-full max-w-md grid-cols-2">
                  <TabsTrigger value="monthly" className="text-xs md:text-sm">Monthly</TabsTrigger>
                  <TabsTrigger value="yearly" className="text-xs md:text-sm">Annual (20% off)</TabsTrigger>
                </TabsList>
              </div>
              
              <TabsContent value="monthly" className="space-y-4 md:space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                  {/* Free Plan */}
                  <Card>
                    <CardHeader className="pb-3 md:pb-6">
                      <CardTitle className="text-lg md:text-xl">Free</CardTitle>
                      <CardDescription className="text-sm">Basic features for music professionals</CardDescription>
                      <div className="mt-3 md:mt-4">
                        <span className="text-2xl md:text-3xl font-bold">£0</span>
                        <span className="text-muted-foreground text-sm md:text-base"> / month</span>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3 md:space-y-4">
                      <div className="space-y-2 md:space-y-3">
                        <div className="flex items-start">
                          <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5 text-green-500 mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-sm md:text-base">Limited gig entries (up to 5)</span>
                        </div>
                        <div className="flex items-start">
                          <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5 text-green-500 mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-sm md:text-base">Basic expense tracking</span>
                        </div>
                        <div className="flex items-start">
                          <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5 text-green-500 mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-sm md:text-base">Simple dashboard</span>
                        </div>
                        <div className="flex items-start">
                          <XCircle className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-muted-foreground text-sm md:text-base">Financial insights & reports</span>
                        </div>
                        <div className="flex items-start">
                          <XCircle className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-muted-foreground text-sm md:text-base">Data export</span>
                        </div>
                        <div className="flex items-start">
                          <XCircle className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-muted-foreground text-sm md:text-base">Advanced analytics</span>
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter className="pt-3 md:pt-6">
                      <Button variant="outline" className="w-full" disabled size={isMobile ? "lg" : "default"}>
                        Current Plan
                      </Button>
                    </CardFooter>
                  </Card>
                  
                  {/* Pro Plan */}
                  <Card className="border-primary">
                    <CardHeader className="pb-3 md:pb-6">
                      <div className="flex flex-col space-y-2 md:flex-row md:justify-between md:items-start md:space-y-0">
                        <div>
                          <CardTitle className="text-lg md:text-xl">Pro</CardTitle>
                          <CardDescription className="text-sm">Everything you need for career growth</CardDescription>
                        </div>
                        <Badge className="w-fit">Recommended</Badge>
                      </div>
                      <div className="mt-3 md:mt-4">
                        <span className="text-2xl md:text-3xl font-bold">£9.99</span>
                        <span className="text-muted-foreground text-sm md:text-base"> / month</span>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3 md:space-y-4">
                      <div className="space-y-2 md:space-y-3">
                        <div className="flex items-start">
                          <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5 text-green-500 mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-sm md:text-base">Unlimited gig entries</span>
                        </div>
                        <div className="flex items-start">
                          <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5 text-green-500 mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-sm md:text-base">Comprehensive expense tracking & categorization</span>
                        </div>
                        <div className="flex items-start">
                          <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5 text-green-500 mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-sm md:text-base">Advanced dashboard with insights</span>
                        </div>
                        <div className="flex items-start">
                          <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5 text-green-500 mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-sm md:text-base">Financial reports & insights</span>
                        </div>
                        <div className="flex items-start">
                          <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5 text-green-500 mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-sm md:text-base">Data export for accounting</span>
                        </div>
                        <div className="flex items-start">
                          <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5 text-green-500 mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-sm md:text-base">Advanced analytics & predictions</span>
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter className="pt-3 md:pt-6">
                      <Button 
                        className="w-full" 
                        onClick={handleSubscribe}
                        disabled={isSubscribed}
                        size={isMobile ? "lg" : "default"}
                      >
                        {isSubscribed 
                          ? 'Current Plan' 
                          : isTrialActive 
                            ? 'Upgrade Now' 
                            : 'Subscribe'}
                      </Button>
                    </CardFooter>
                  </Card>
                </div>
              </TabsContent>
              
              <TabsContent value="yearly" className="space-y-4 md:space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                  {/* Free Plan */}
                  <Card>
                    <CardHeader className="pb-3 md:pb-6">
                      <CardTitle className="text-lg md:text-xl">Free</CardTitle>
                      <CardDescription className="text-sm">Basic features for music professionals</CardDescription>
                      <div className="mt-3 md:mt-4">
                        <span className="text-2xl md:text-3xl font-bold">£0</span>
                        <span className="text-muted-foreground text-sm md:text-base"> / year</span>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3 md:space-y-4">
                      <div className="space-y-2 md:space-y-3">
                        <div className="flex items-start">
                          <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5 text-green-500 mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-sm md:text-base">Limited gig entries (up to 5)</span>
                        </div>
                        <div className="flex items-start">
                          <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5 text-green-500 mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-sm md:text-base">Basic expense tracking</span>
                        </div>
                        <div className="flex items-start">
                          <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5 text-green-500 mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-sm md:text-base">Simple dashboard</span>
                        </div>
                        <div className="flex items-start">
                          <XCircle className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-muted-foreground text-sm md:text-base">Financial insights & reports</span>
                        </div>
                        <div className="flex items-start">
                          <XCircle className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-muted-foreground text-sm md:text-base">Data export</span>
                        </div>
                        <div className="flex items-start">
                          <XCircle className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-muted-foreground text-sm md:text-base">Advanced analytics</span>
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter className="pt-3 md:pt-6">
                      <Button variant="outline" className="w-full" disabled size={isMobile ? "lg" : "default"}>
                        Current Plan
                      </Button>
                    </CardFooter>
                  </Card>
                  
                  {/* Pro Plan */}
                  <Card className="border-primary">
                    <CardHeader className="pb-3 md:pb-6">
                      <div className="flex flex-col space-y-2 md:flex-row md:justify-between md:items-start md:space-y-0">
                        <div>
                          <CardTitle className="text-lg md:text-xl">Pro</CardTitle>
                          <CardDescription className="text-sm">Everything you need for career growth</CardDescription>
                        </div>
                        <Badge className="w-fit">Save 20%</Badge>
                      </div>
                      <div className="mt-3 md:mt-4">
                        <span className="text-2xl md:text-3xl font-bold">£95.88</span>
                        <span className="text-muted-foreground text-sm md:text-base"> / year</span>
                        <p className="text-xs md:text-sm text-muted-foreground mt-1">Equivalent to £7.99/month</p>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3 md:space-y-4">
                      <div className="space-y-2 md:space-y-3">
                        <div className="flex items-start">
                          <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5 text-green-500 mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-sm md:text-base">Unlimited gig entries</span>
                        </div>
                        <div className="flex items-start">
                          <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5 text-green-500 mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-sm md:text-base">Comprehensive expense tracking & categorization</span>
                        </div>
                        <div className="flex items-start">
                          <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5 text-green-500 mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-sm md:text-base">Advanced dashboard with insights</span>
                        </div>
                        <div className="flex items-start">
                          <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5 text-green-500 mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-sm md:text-base">Financial reports & insights</span>
                        </div>
                        <div className="flex items-start">
                          <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5 text-green-500 mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-sm md:text-base">Data export for accounting</span>
                        </div>
                        <div className="flex items-start">
                          <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5 text-green-500 mt-0.5 mr-2 flex-shrink-0" />
                          <span className="text-sm md:text-base">Advanced analytics & predictions</span>
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter className="pt-3 md:pt-6">
                      <Button 
                        className="w-full" 
                        onClick={handleSubscribe}
                        disabled={isSubscribed}
                        size={isMobile ? "lg" : "default"}
                      >
                        {isSubscribed 
                          ? 'Current Plan' 
                          : isTrialActive 
                            ? 'Upgrade Now' 
                            : 'Subscribe'}
                      </Button>
                    </CardFooter>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        )}
        
        {/* Payment Form */}
        {clientSecret && stripePromise && (
          <Card>
            <CardHeader className="pb-3 md:pb-6">
              <CardTitle className="text-lg md:text-xl">Complete Your Subscription</CardTitle>
              <CardDescription className="text-sm">Enter your payment details to start your subscription</CardDescription>
            </CardHeader>
            <CardContent>
              <Elements stripe={stripePromise} options={{ clientSecret }}>
                <SubscriptionForm clientSecret={clientSecret} />
              </Elements>
            </CardContent>
          </Card>
        )}
        
        {/* Features Section */}
        <div className="space-y-4 md:space-y-6">
          <h2 className="text-lg md:text-xl font-semibold">Why Upgrade to JamJar Pro?</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
            <Card className="bg-muted/30">
              <CardContent className="pt-4 md:pt-6">
                <div className="flex flex-col items-center text-center">
                  <div className="bg-primary/10 p-2 md:p-3 rounded-full mb-3 md:mb-4">
                    <Music className="h-5 w-5 md:h-6 md:w-6 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-2 text-sm md:text-base">Unlimited Gigs</h3>
                  <p className="text-muted-foreground text-xs md:text-sm">Never worry about limits. Track all your performances in one place.</p>
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-muted/30">
              <CardContent className="pt-4 md:pt-6">
                <div className="flex flex-col items-center text-center">
                  <div className="bg-secondary/10 p-2 md:p-3 rounded-full mb-3 md:mb-4">
                    <PoundSterling className="h-5 w-5 md:h-6 md:w-6 text-secondary" />
                  </div>
                  <h3 className="font-semibold mb-2 text-sm md:text-base">Financial Clarity</h3>
                  <p className="text-muted-foreground text-xs md:text-sm">Detailed expense tracking and income management for tax season.</p>
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-muted/30">
              <CardContent className="pt-4 md:pt-6">
                <div className="flex flex-col items-center text-center">
                  <div className="bg-accent/10 p-2 md:p-3 rounded-full mb-3 md:mb-4">
                    <PieChart className="h-5 w-5 md:h-6 md:w-6 text-accent" />
                  </div>
                  <h3 className="font-semibold mb-2 text-sm md:text-base">Advanced Analytics</h3>
                  <p className="text-muted-foreground text-xs md:text-sm">Gain insights into your financial health and make better decisions.</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
        
        {/* FAQ Section */}
        <div className="space-y-4 md:space-y-6">
          <h2 className="text-lg md:text-xl font-semibold">Frequently Asked Questions</h2>
          <Card>
            <CardContent className="pt-4 md:pt-6">
              <div className="space-y-4 md:space-y-6">
                <div>
                  <h3 className="font-semibold mb-1 text-sm md:text-base">Can I cancel my subscription at any time?</h3>
                  <p className="text-muted-foreground text-xs md:text-sm">Yes, you can cancel your subscription at any time. You'll continue to have access to Pro features until the end of your billing period.</p>
                </div>
                <Separator />
                <div>
                  <h3 className="font-semibold mb-1 text-sm md:text-base">What happens to my data if I downgrade?</h3>
                  <p className="text-muted-foreground text-xs md:text-sm">Your data is preserved, but you'll only be able to access your 5 most recent gigs. All other data will be hidden until you upgrade again.</p>
                </div>
                <Separator />
                <div>
                  <h3 className="font-semibold mb-1 text-sm md:text-base">Is there a limit to how many expenses I can track?</h3>
                  <p className="text-muted-foreground text-xs md:text-sm">Pro subscribers have unlimited expense tracking. Free users are limited to 10 expenses per month.</p>
                </div>
                <Separator />
                <div>
                  <h3 className="font-semibold mb-1 text-sm md:text-base">How secure is my payment information?</h3>
                  <p className="text-muted-foreground text-xs md:text-sm">We use Stripe for payment processing. Your card details are never stored on our servers and all transactions are encrypted.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
