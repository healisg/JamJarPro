import { Route, Switch } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/hooks/use-auth";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/lib/ThemeProvider";
import ProtectedRoute from "@/lib/protected-route";

// Pages
import LandingPage from "@/pages/landing-page";
import HomePage from "@/pages/home-page";
import AuthPage from "@/pages/auth-page";
import GigsPage from "@/pages/gigs-page";
import ExpensesPage from "@/pages/expenses-page";
import ReportsPage from "@/pages/reports-page";
import ProfilePage from "@/pages/profile-page";
import CalendarPage from "@/pages/calendar-page";
import IncomePage from "@/pages/income-page";
import BudgetPage from "@/pages/budget-page";
import InvoicesPage from "@/pages/invoices-page";
import DocumentsPage from "@/pages/documents-page";
import PricingPage from "@/pages/pricing-page";
import SubscriptionPage from "@/pages/subscription-page";
import ManagerDashboardPage from "@/pages/manager-dashboard-page";
import GigDetailPage from "@/pages/gig-detail";
import ExpenseDetailPage from "@/pages/expense-detail";
import NotFoundPage from "@/pages/not-found";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/landing" component={LandingPage} />
      <Route path="/auth" component={AuthPage} />
      <Route path="/" component={() => <ProtectedRoute><HomePage /></ProtectedRoute>} />
      <Route path="/gigs" component={() => <ProtectedRoute><GigsPage /></ProtectedRoute>} />
      <Route path="/gigs/:id" component={() => <ProtectedRoute><GigDetailPage /></ProtectedRoute>} />
      <Route path="/expenses" component={() => <ProtectedRoute><ExpensesPage /></ProtectedRoute>} />
      <Route path="/expenses/:id" component={() => <ProtectedRoute><ExpenseDetailPage /></ProtectedRoute>} />
      <Route path="/reports" component={() => <ProtectedRoute><ReportsPage /></ProtectedRoute>} />
      <Route path="/profile" component={() => <ProtectedRoute><ProfilePage /></ProtectedRoute>} />
      <Route path="/calendar" component={() => <ProtectedRoute><CalendarPage /></ProtectedRoute>} />
      <Route path="/income" component={() => <ProtectedRoute><IncomePage /></ProtectedRoute>} />
      <Route path="/budget" component={() => <ProtectedRoute><BudgetPage /></ProtectedRoute>} />
      <Route path="/invoices" component={() => <ProtectedRoute><InvoicesPage /></ProtectedRoute>} />
      <Route path="/documents" component={() => <ProtectedRoute><DocumentsPage /></ProtectedRoute>} />
      <Route path="/pricing" component={() => <ProtectedRoute><PricingPage /></ProtectedRoute>} />
      <Route path="/subscription" component={() => <ProtectedRoute><SubscriptionPage /></ProtectedRoute>} />
      <Route path="/manager-dashboard" component={() => <ProtectedRoute><ManagerDashboardPage /></ProtectedRoute>} />
      <Route component={NotFoundPage} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="light">
        <AuthProvider>
          <Toaster />
          <Router />
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;