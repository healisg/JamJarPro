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
import ManagerDashboardPage from "@/pages/manager-dashboard-page";
// Temporarily comment out PricingPage until it's fixed
// import PricingPage from "@/pages/pricing-page";
import AuthPage from "@/pages/auth-page";
import { ProtectedRoute } from "@/lib/protected-route";
import { AuthProvider } from "@/hooks/use-auth";

function Router() {
  return (
    <Switch>
      <ProtectedRoute path="/" component={HomePage} />
      <ProtectedRoute path="/gigs" component={GigsPage} />
      <ProtectedRoute path="/gigs/:id" component={GigDetailPage} />
      <ProtectedRoute path="/expenses" component={ExpensesPage} />
      <ProtectedRoute path="/expenses/:id" component={ExpenseDetailPage} />
      <ProtectedRoute path="/invoices" component={InvoicesPage} />
      <ProtectedRoute path="/subscription" component={SubscriptionPage} />
      <ProtectedRoute path="/profile" component={ProfilePage} />
      <ProtectedRoute path="/calendar" component={CalendarPage} />
      <ProtectedRoute path="/documents" component={DocumentsPage} />
      <ProtectedRoute path="/reports" component={ReportsPage} />
      <ProtectedRoute path="/budget" component={BudgetPage} />
      <ProtectedRoute path="/income" component={IncomePage} />
      <ProtectedRoute path="/manager" component={ManagerDashboardPage} />
      {/* Temporarily comment out Pricing page route 
      <ProtectedRoute path="/pricing" component={PricingPage} /> */}
      <Route path="/auth" component={AuthPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="light">
        <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <Router />
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
