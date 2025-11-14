import { DemoDataProvider } from '@/contexts/demo-data-context';
import { FinancialOverview } from '@/components/dashboard/financial-overview';
import { UpcomingGigs } from '@/components/dashboard/upcoming-gigs';
import { ExpenseCategoryChart } from '@/components/dashboard/expense-category-chart';
import { QuickStats } from '@/components/dashboard/quick-stats';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';

// Mock user for demo
const DEMO_USER = {
  id: 1,
  username: 'demo_musician',
  email: 'demo@jamjarpro.com',
  fullName: 'Alex Morgan',
  genre: 'jazz',
  accountType: 'individual' as const,
  subscriptionStatus: 'active' as const,
  googleCalendarConnected: false,
};

interface DemoDashboardProps {
  onClose?: () => void;
  onJoinWaitlist?: () => void;
}

export function DemoDashboard({ onClose, onJoinWaitlist }: DemoDashboardProps) {
  return (
    <DemoDataProvider>
      <div className="relative min-h-[80vh] bg-gradient-to-br from-neutral-50 to-neutral-100 p-6">
        {/* Close button */}
        {onClose && (
          <Button
            onClick={onClose}
            variant="ghost"
            size="icon"
            className="absolute top-4 right-4 rounded-full hover:bg-neutral-200"
          >
            <X className="h-4 w-4" />
          </Button>
        )}

        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-neutral-900 mb-2">
              Welcome back, {DEMO_USER.fullName?.split(' ')[0]}
            </h1>
            <p className="text-neutral-600">
              Here's what's happening with your gigs and finances
            </p>
          </div>

          {/* Quick Stats */}
          <QuickStats />

          {/* Main Dashboard Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left column - 2 parts */}
            <div className="lg:col-span-2 space-y-6">
              <FinancialOverview />
              <UpcomingGigs />
            </div>

            {/* Right column - 1 part */}
            <div className="space-y-6">
              <ExpenseCategoryChart />
            </div>
          </div>

          {/* Call to Action */}
          {onJoinWaitlist && (
            <div className="bg-gradient-to-r from-neutral-800 to-neutral-900 p-6 rounded-lg text-center text-white mt-8">
              <h3 className="text-xl font-semibold mb-2">Ready to Get Started?</h3>
              <p className="text-neutral-300 mb-4">Join the waitlist to get early access to JamJar Pro</p>
              <Button 
                onClick={onJoinWaitlist}
                data-testid="demo-modal-join-waitlist-cta"
                className="bg-white text-neutral-900 hover:bg-gray-100 transition-all duration-300 ease-out hover:scale-105"
              >
                Join Waitlist Now
              </Button>
            </div>
          )}
        </div>
      </div>
    </DemoDataProvider>
  );
}
