import { Route, Switch } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/hooks/use-auth";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/lib/ThemeProvider";
import { ProtectedRoute } from "@/lib/protected-route";
import "@/lib/analytics"; // Initialize analytics globally

// Pages
import LandingPage from "@/pages/landing-page";
import HomePage from "@/pages/home-page";
import Dashboard from "@/pages/dashboard";
import AuthPage from "@/pages/auth-page";
import GigsPage from "@/pages/gigs-page";
import ExpensesPage from "@/pages/expenses-page";
import ReportsPage from "@/pages/reports-page";
import ProfilePage from "@/pages/profile-page";
import CalendarPage from "@/pages/calendar-page";
import IncomePage from "@/pages/income-page";
import BudgetPage from "@/pages/budget-page";
import DocumentsPage from "@/pages/documents-page";
import PricingPage from "@/pages/pricing-page";
import SubscriptionPage from "@/pages/subscription-page";
import ManagerDashboardPage from "@/pages/manager-dashboard-page";
import GigDetailNew from "@/pages/gig-detail-new";
import ExpenseDetailPage from "@/pages/expense-detail";
import NotFoundPage from "@/pages/not-found";
import PrivacyPage from "@/pages/privacy-page";
import TaxesPage from "@/pages/taxes-page";
import TermsPage from "@/pages/terms-page";
import ContactPage from "@/pages/contact-page";
import HelpPage from "@/pages/help-page";
import PayInvoicePage from "@/pages/pay-invoice-page";
import ResetPasswordPage from "@/pages/reset-password-page";
import BookPage from "@/pages/book-page";
import WaitlistConfirmed from "@/pages/waitlist-confirmed";
import ContactsPage from "@/pages/contacts-page";
import ViewQuotePage from "@/pages/view-quote-page";
import BandRosterPage from "@/pages/band-roster-page";
import ManagerSubmissionsPage from "@/pages/manager-submissions-page";
import SharedHubPage from "@/pages/shared-hub-page";
import SubmitPage from "@/pages/submit-page";
import AdminWaitlistPage from "@/pages/admin-waitlist-page";
import LedgerPage from "@/pages/ledger";
import { AdminRoute } from "@/lib/admin-route";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/landing" component={LandingPage} />
      <Route path="/auth" component={AuthPage} />
      <Route path="/app">
        <ProtectedRoute>
          <HomePage />
        </ProtectedRoute>
      </Route>
      <Route path="/" component={LandingPage} />
      <Route path="/gigs">
        <ProtectedRoute>
          <GigsPage />
        </ProtectedRoute>
      </Route>
      <Route path="/gigs/:id">
        <ProtectedRoute>
          <GigDetailNew />
        </ProtectedRoute>
      </Route>
      <Route path="/expenses">
        <ProtectedRoute>
          <ExpensesPage />
        </ProtectedRoute>
      </Route>
      <Route path="/expenses/:id">
        <ProtectedRoute>
          <ExpenseDetailPage />
        </ProtectedRoute>
      </Route>
      <Route path="/reports">
        <ProtectedRoute>
          <ReportsPage />
        </ProtectedRoute>
      </Route>
      <Route path="/taxes">
        <ProtectedRoute>
          <TaxesPage />
        </ProtectedRoute>
      </Route>
      <Route path="/profile">
        <ProtectedRoute>
          <ProfilePage />
        </ProtectedRoute>
      </Route>
      <Route path="/calendar">
        <ProtectedRoute>
          <CalendarPage />
        </ProtectedRoute>
      </Route>
      <Route path="/income">
        <ProtectedRoute>
          <IncomePage />
        </ProtectedRoute>
      </Route>
      <Route path="/budget">
        <ProtectedRoute>
          <BudgetPage />
        </ProtectedRoute>
      </Route>
      <Route path="/documents">
        <ProtectedRoute>
          <DocumentsPage />
        </ProtectedRoute>
      </Route>
      <Route path="/pricing">
        <ProtectedRoute>
          <PricingPage />
        </ProtectedRoute>
      </Route>
      <Route path="/subscription">
        <ProtectedRoute>
          <SubscriptionPage />
        </ProtectedRoute>
      </Route>
      <Route path="/manager-dashboard">
        <ProtectedRoute>
          <ManagerDashboardPage />
        </ProtectedRoute>
      </Route>
      <Route path="/manager">
        <ProtectedRoute>
          <ManagerDashboardPage />
        </ProtectedRoute>
      </Route>
      <Route path="/privacy" component={PrivacyPage} />
      <Route path="/terms" component={TermsPage} />
      <Route path="/contact" component={ContactPage} />
      <Route path="/help" component={HelpPage} />
      <Route path="/pay/:token" component={PayInvoicePage} />
      <Route path="/quote/:token" component={ViewQuotePage} />
      <Route path="/reset-password" component={ResetPasswordPage} />
      <Route path="/book/:username" component={BookPage} />
      <Route path="/contacts">
        <ProtectedRoute>
          <ContactsPage />
        </ProtectedRoute>
      </Route>
      <Route path="/band-roster">
        <ProtectedRoute>
          <BandRosterPage />
        </ProtectedRoute>
      </Route>
      <Route path="/manager/submissions">
        <ProtectedRoute>
          <ManagerSubmissionsPage />
        </ProtectedRoute>
      </Route>
      <Route path="/shared-hub">
        <ProtectedRoute>
          <SharedHubPage />
        </ProtectedRoute>
      </Route>
      <Route path="/submit/:token" component={SubmitPage} />
      <Route path="/waitlist" component={LandingPage} />
      <Route path="/waitlist/confirmed" component={WaitlistConfirmed} />
      <Route path="/admin/waitlist">
        <AdminRoute>
          <AdminWaitlistPage />
        </AdminRoute>
      </Route>
      <Route path="/ledger">
        <ProtectedRoute>
          <LedgerPage />
        </ProtectedRoute>
      </Route>
      <Route component={NotFoundPage} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light">
        <AuthProvider>
          <Toaster />
          <Router />
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;