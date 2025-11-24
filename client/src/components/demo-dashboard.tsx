import { useState } from 'react';
import { DemoDataProvider } from '@/contexts/demo-data-context';
import { FinancialOverview } from '@/components/dashboard/financial-overview';
import { UpcomingGigs } from '@/components/dashboard/upcoming-gigs';
import { ExpenseCategoryChart } from '@/components/dashboard/expense-category-chart';
import { QuickStats } from '@/components/dashboard/quick-stats';
import { DemoGigDetail } from '@/components/demo-gig-detail';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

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
  const [currentView, setCurrentView] = useState<'dashboard' | 'gig-detail'>('dashboard');
  const [selectedGigId, setSelectedGigId] = useState<number | null>(null);
  const [showWaitlistPopup, setShowWaitlistPopup] = useState(false);

  const handleGigClick = (gigId: number) => {
    setSelectedGigId(gigId);
    setCurrentView('gig-detail');
  };

  const handleBackToDashboard = () => {
    setCurrentView('dashboard');
    setSelectedGigId(null);
  };

  const handleTriggerWaitlist = () => {
    setShowWaitlistPopup(true);
  };

  const handleCloseWaitlistPopup = () => {
    setShowWaitlistPopup(false);
    if (onJoinWaitlist) {
      onJoinWaitlist();
    }
  };

  return (
    <DemoDataProvider>
      {currentView === 'dashboard' ? (
        <div className="relative min-h-[80vh] bg-gradient-to-br from-neutral-50 to-neutral-100 p-6">
          {/* Close button */}
          {onClose && (
            <Button
              onClick={onClose}
              variant="ghost"
              size="icon"
              className="absolute top-4 right-4 rounded-full hover:bg-neutral-200 z-50"
              data-testid="button-close-demo"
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
                <UpcomingGigs onGigClick={handleGigClick} />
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
      ) : (
        <DemoGigDetail
          gigId={selectedGigId || 1}
          onClose={onClose}
          onBack={handleBackToDashboard}
          onTriggerWaitlist={handleTriggerWaitlist}
        />
      )}

      {/* Waitlist Popup Dialog */}
      <Dialog open={showWaitlistPopup} onOpenChange={setShowWaitlistPopup}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl">Love what you see?</DialogTitle>
            <DialogDescription className="text-base">
              Join the waitlist to get early access to JamJar Pro and manage your music career like a pro!
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <div className="flex items-start">
                <div className="mr-3 text-2xl">🎵</div>
                <div>
                  <h4 className="font-semibold">Track Every Gig</h4>
                  <p className="text-sm text-neutral-600">Never miss a booking detail</p>
                </div>
              </div>
              <div className="flex items-start">
                <div className="mr-3 text-2xl">💰</div>
                <div>
                  <h4 className="font-semibold">Manage Finances</h4>
                  <p className="text-sm text-neutral-600">Income, expenses, and taxes in one place</p>
                </div>
              </div>
              <div className="flex items-start">
                <div className="mr-3 text-2xl">📊</div>
                <div>
                  <h4 className="font-semibold">Insights & Reports</h4>
                  <p className="text-sm text-neutral-600">Understand your music business</p>
                </div>
              </div>
            </div>
            <Button 
              onClick={handleCloseWaitlistPopup}
              className="w-full bg-neutral-900 hover:bg-neutral-800 text-white"
              data-testid="button-popup-join-waitlist"
            >
              Join the Waitlist
            </Button>
            <Button 
              onClick={() => setShowWaitlistPopup(false)}
              variant="ghost"
              className="w-full"
              data-testid="button-continue-demo"
            >
              Continue Exploring Demo
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </DemoDataProvider>
  );
}
