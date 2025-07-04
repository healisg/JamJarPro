import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { CheckCircle2, XCircle, Clock, CreditCard, Music, Calendar, PieChart, AlertCircle, Loader2, PoundSterling } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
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
    <form onSubmit={handleSubmit} className="space-y-6">
      <PaymentElement />
      <Button 
        type="submit" 
        disabled={!stripe || isLoading} 
        className="w-full"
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
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-semibold mb-6">Subscription Management</h1>
        
        {/* Subscription Status Card */}
        <Card className="mb-8">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Your Subscription</CardTitle>
                <CardDescription>Current plan and billing details</CardDescription>
              </div>
              <Badge 
                variant={isTrialActive ? "outline" : isSubscribed ? "default" : "destructive"}
                className={isTrialActive ? "bg-amber-500/20 text-amber-600 hover:bg-amber-500/30" : ""}
              >
                {isTrialActive ? "Free Trial" : 
                 isSubscribed ? "Active" : 
                 isPastDue ? "Past Due" : 
                 isCancelled ? "Cancelled" : "Inactive"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-4 border-b">
                <div className="flex items-center space-x-2">
                  <Clock className="h-5 w-5 text-muted-foreground" />
                  <span>Status</span>
                </div>
                <div className="font-medium">
                  {isTrialActive ? `Free Trial (${trialDaysRemaining} days remaining)` : 
                   isSubscribed ? "Active" : 
                   isPastDue ? "Past Due" :
                   isCancelled ? "Cancelled" : "Inactive"}
                </div>
              </div>
              
              <div className="flex items-center justify-between pb-4 border-b">
                <div className="flex items-center space-x-2">
                  <CreditCard className="h-5 w-5 text-muted-foreground" />
                  <span>Plan</span>
                </div>
                <div className="font-medium">
                  {isTrialActive || isSubscribed ? "JamJar Pro" : "Free"}
                </div>
              </div>
              
              {(isSubscribed || isCancelled || isPastDue) && user?.subscriptionEndDate && (
                <div className="flex items-center justify-between pb-4 border-b">
                  <div className="flex items-center space-x-2">
                    <Calendar className="h-5 w-5 text-muted-foreground" />
                    <span>{isCancelled ? "Access Until" : "Next Billing Date"}</span>
                  </div>
                  <div className="font-medium">
                    {formatDate(user.subscriptionEndDate)}
                  </div>
                </div>
              )}
              
              {isTrialActive && user?.subscriptionEndDate && (
                <div className="flex items-center justify-between pb-4 border-b">
                  <div className="flex items-center space-x-2">
                    <Calendar className="h-5 w-5 text-muted-foreground" />
                    <span>Trial Ends</span>
                  </div>
                  <div className="font-medium">
                    {formatDate(user.subscriptionEndDate)}
                  </div>
                </div>
              )}
            </div>
            
            {isTrialActive && (
              <Alert className="mt-4">
                <Clock className="h-4 w-4" />
                <AlertTitle>Your free trial is active</AlertTitle>
                <AlertDescription>
                  You have {trialDaysRemaining} days remaining in your trial. Subscribe to continue using all features after your trial ends.
                </AlertDescription>
              </Alert>
            )}
            
            {isPastDue && (
              <Alert variant="destructive" className="mt-4">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Payment issue detected</AlertTitle>
                <AlertDescription>
                  Your latest payment couldn't be processed. Please update your payment method to avoid losing access.
                </AlertDescription>
              </Alert>
            )}
            
            {isCancelled && (
              <Alert className="mt-4">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Subscription cancelled</AlertTitle>
                <AlertDescription>
                  Your subscription has been cancelled and will end on {formatDate(user?.subscriptionEndDate)}. You can resubscribe at any time.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
          <CardFooter className="flex justify-end space-x-2">
            {isSubscribed && (
              <Button 
                variant="outline" 
                onClick={handleCancelSubscription}
              >
                Cancel Subscription
              </Button>
            )}
            
            {isTrialActive && (
              <Button onClick={handleSubscribe}>
                Subscribe Now
              </Button>
            )}
            
            {(isPastDue || isCancelled) && (
              <Button onClick={handleSubscribe}>
                Reactivate Subscription
              </Button>
            )}
          </CardFooter>
        </Card>
        
        {/* Plans Comparison */}
        {!clientSecret && (
          <Tabs defaultValue="monthly" className="mb-8">
            <div className="flex justify-center mb-6">
              <TabsList>
                <TabsTrigger value="monthly">Monthly Billing</TabsTrigger>
                <TabsTrigger value="yearly">Annual Billing (20% off)</TabsTrigger>
              </TabsList>
            </div>
            
            <TabsContent value="monthly">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Free Plan */}
                <Card>
                  <CardHeader>
                    <CardTitle>Free</CardTitle>
                    <CardDescription>Basic features for music professionals</CardDescription>
                    <div className="mt-4">
                      <span className="text-3xl font-bold">£0</span>
                      <span className="text-muted-foreground"> / month</span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-start">
                        <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                        <span>Limited gig entries (up to 5)</span>
                      </div>
                      <div className="flex items-start">
                        <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                        <span>Basic expense tracking</span>
                      </div>
                      <div className="flex items-start">
                        <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                        <span>Simple dashboard</span>
                      </div>
                      <div className="flex items-start">
                        <XCircle className="h-5 w-5 text-muted-foreground mt-0.5 mr-2" />
                        <span className="text-muted-foreground">Financial insights & reports</span>
                      </div>
                      <div className="flex items-start">
                        <XCircle className="h-5 w-5 text-muted-foreground mt-0.5 mr-2" />
                        <span className="text-muted-foreground">Data export</span>
                      </div>
                      <div className="flex items-start">
                        <XCircle className="h-5 w-5 text-muted-foreground mt-0.5 mr-2" />
                        <span className="text-muted-foreground">Advanced analytics</span>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter>
                    <Button variant="outline" className="w-full" disabled>
                      Current Plan
                    </Button>
                  </CardFooter>
                </Card>
                
                {/* Pro Plan */}
                <Card className="border-primary">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle>Pro</CardTitle>
                        <CardDescription>Everything you need for career growth</CardDescription>
                      </div>
                      <Badge>Recommended</Badge>
                    </div>
                    <div className="mt-4">
                      <span className="text-3xl font-bold">£9.99</span>
                      <span className="text-muted-foreground"> / month</span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-start">
                        <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                        <span>Unlimited gig entries</span>
                      </div>
                      <div className="flex items-start">
                        <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                        <span>Comprehensive expense tracking & categorization</span>
                      </div>
                      <div className="flex items-start">
                        <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                        <span>Advanced dashboard with insights</span>
                      </div>
                      <div className="flex items-start">
                        <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                        <span>Financial reports & insights</span>
                      </div>
                      <div className="flex items-start">
                        <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                        <span>Data export for accounting</span>
                      </div>
                      <div className="flex items-start">
                        <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                        <span>Advanced analytics & predictions</span>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter>
                    <Button 
                      className="w-full" 
                      onClick={handleSubscribe}
                      disabled={isSubscribed}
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
            
            <TabsContent value="yearly">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Free Plan */}
                <Card>
                  <CardHeader>
                    <CardTitle>Free</CardTitle>
                    <CardDescription>Basic features for music professionals</CardDescription>
                    <div className="mt-4">
                      <span className="text-3xl font-bold">£0</span>
                      <span className="text-muted-foreground"> / year</span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-start">
                        <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                        <span>Limited gig entries (up to 5)</span>
                      </div>
                      <div className="flex items-start">
                        <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                        <span>Basic expense tracking</span>
                      </div>
                      <div className="flex items-start">
                        <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                        <span>Simple dashboard</span>
                      </div>
                      <div className="flex items-start">
                        <XCircle className="h-5 w-5 text-muted-foreground mt-0.5 mr-2" />
                        <span className="text-muted-foreground">Financial insights & reports</span>
                      </div>
                      <div className="flex items-start">
                        <XCircle className="h-5 w-5 text-muted-foreground mt-0.5 mr-2" />
                        <span className="text-muted-foreground">Data export</span>
                      </div>
                      <div className="flex items-start">
                        <XCircle className="h-5 w-5 text-muted-foreground mt-0.5 mr-2" />
                        <span className="text-muted-foreground">Advanced analytics</span>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter>
                    <Button variant="outline" className="w-full" disabled>
                      Current Plan
                    </Button>
                  </CardFooter>
                </Card>
                
                {/* Pro Plan */}
                <Card className="border-primary">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle>Pro</CardTitle>
                        <CardDescription>Everything you need for career growth</CardDescription>
                      </div>
                      <Badge>Save 20%</Badge>
                    </div>
                    <div className="mt-4">
                      <span className="text-3xl font-bold">£95.88</span>
                      <span className="text-muted-foreground"> / year</span>
                      <p className="text-sm text-muted-foreground mt-1">Equivalent to £7.99/month</p>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-start">
                        <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                        <span>Unlimited gig entries</span>
                      </div>
                      <div className="flex items-start">
                        <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                        <span>Comprehensive expense tracking & categorization</span>
                      </div>
                      <div className="flex items-start">
                        <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                        <span>Advanced dashboard with insights</span>
                      </div>
                      <div className="flex items-start">
                        <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                        <span>Financial reports & insights</span>
                      </div>
                      <div className="flex items-start">
                        <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                        <span>Data export for accounting</span>
                      </div>
                      <div className="flex items-start">
                        <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 mr-2" />
                        <span>Advanced analytics & predictions</span>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter>
                    <Button 
                      className="w-full" 
                      onClick={handleSubscribe}
                      disabled={isSubscribed}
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
        )}
        
        {/* Payment Form */}
        {clientSecret && stripePromise && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Complete Your Subscription</CardTitle>
              <CardDescription>Enter your payment details to start your subscription</CardDescription>
            </CardHeader>
            <CardContent>
              <Elements stripe={stripePromise} options={{ clientSecret }}>
                <SubscriptionForm clientSecret={clientSecret} />
              </Elements>
            </CardContent>
          </Card>
        )}
        
        {/* Features Section */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold mb-4">Why Upgrade to JamJar Pro?</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="bg-muted/30">
              <CardContent className="pt-6">
                <div className="flex flex-col items-center text-center">
                  <div className="bg-primary/10 p-3 rounded-full mb-4">
                    <Music className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-2">Unlimited Gigs</h3>
                  <p className="text-muted-foreground">Never worry about limits. Track all your performances in one place.</p>
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-muted/30">
              <CardContent className="pt-6">
                <div className="flex flex-col items-center text-center">
                  <div className="bg-secondary/10 p-3 rounded-full mb-4">
                    <PoundSterling className="h-6 w-6 text-secondary" />
                  </div>
                  <h3 className="font-semibold mb-2">Financial Clarity</h3>
                  <p className="text-muted-foreground">Detailed expense tracking and income management for tax season.</p>
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-muted/30">
              <CardContent className="pt-6">
                <div className="flex flex-col items-center text-center">
                  <div className="bg-accent/10 p-3 rounded-full mb-4">
                    <PieChart className="h-6 w-6 text-accent" />
                  </div>
                  <h3 className="font-semibold mb-2">Advanced Analytics</h3>
                  <p className="text-muted-foreground">Gain insights into your financial health and make better decisions.</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
        
        {/* FAQ Section */}
        <div>
          <h2 className="text-xl font-semibold mb-4">Frequently Asked Questions</h2>
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold mb-1">Can I cancel my subscription at any time?</h3>
                  <p className="text-muted-foreground">Yes, you can cancel your subscription at any time. You'll continue to have access to Pro features until the end of your billing period.</p>
                </div>
                <Separator />
                <div>
                  <h3 className="font-semibold mb-1">What happens to my data if I downgrade?</h3>
                  <p className="text-muted-foreground">Your data is preserved, but you'll only be able to access your 5 most recent gigs. All other data will be hidden until you upgrade again.</p>
                </div>
                <Separator />
                <div>
                  <h3 className="font-semibold mb-1">Is there a limit to how many expenses I can track?</h3>
                  <p className="text-muted-foreground">Pro subscribers have unlimited expense tracking. Free users are limited to 10 expenses per month.</p>
                </div>
                <Separator />
                <div>
                  <h3 className="font-semibold mb-1">How secure is my payment information?</h3>
                  <p className="text-muted-foreground">We use Stripe for payment processing. Your card details are never stored on our servers and all transactions are encrypted.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
