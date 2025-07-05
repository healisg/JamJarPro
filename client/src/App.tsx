import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "next-themes";
import NotFound from "@/pages/not-found";
import HomePage from "@/pages/home-page";
import GigsPage from "@/pages/gigs-page";
import GigDetailPage from "@/pages/gig-detail";
import ExpensesPage from "@/pages/expenses-page";
import ExpenseDetailPage from "@/pages/expense-detail";
import InvoicesPage from "@/pages/invoices-page";
import SubscriptionPage from "@/pages/subscription-page";
import ProfilePage from "@/pages/profile-page";
import CalendarPage from "@/pages/calendar-page";
import DocumentsPage from "@/pages/documents-page";
import ReportsPage from "@/pages/reports-page";
import BudgetPage from "@/pages/budget-page";
import IncomePage from "@/pages/income-page";
// Temporarily comment out PricingPage until it's fixed
// import PricingPage from "@/pages/pricing-page";
import AuthPage from "@/pages/auth-page";
import { useAuth } from "@/hooks/useAuth";

function Landing() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">JamJar Pro</h1>
          <p className="text-gray-600 mb-8">Professional business management for musicians</p>
          <a 
            href="/api/login"
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
          >
            Sign In with Replit
          </a>
        </div>
      </div>
    </div>
  );
}

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <Switch>
      {!isAuthenticated ? (
        <Route path="/" component={Landing} />
      ) : (
        <>
          <Route path="/" component={HomePage} />
          <Route path="/gigs" component={GigsPage} />
          <Route path="/gigs/:id" component={GigDetailPage} />
          <Route path="/expenses" component={ExpensesPage} />
          <Route path="/expenses/:id" component={ExpenseDetailPage} />
          <Route path="/invoices" component={InvoicesPage} />
          <Route path="/subscription" component={SubscriptionPage} />
          <Route path="/profile" component={ProfilePage} />
          <Route path="/calendar" component={CalendarPage} />
          <Route path="/documents" component={DocumentsPage} />
          <Route path="/reports" component={ReportsPage} />
          <Route path="/budget" component={BudgetPage} />
          <Route path="/income" component={IncomePage} />
        </>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
