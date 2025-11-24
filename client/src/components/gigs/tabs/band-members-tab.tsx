import { Card, CardContent } from '@/components/ui/card';
import { Users } from 'lucide-react';

interface BandMembersTabProps {
  gigId: number;
}

export function BandMembersTab({ gigId }: BandMembersTabProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Band Members</h2>
          <p className="text-muted-foreground">
            Manage who's playing for this gig
          </p>
        </div>
      </div>

      {/* Coming Soon Notification */}
      <div className="bg-gradient-to-b from-blue-50 to-white rounded-2xl py-16 text-center">
        <div className="w-16 h-16 mx-auto mb-6 bg-blue-100 rounded-full flex items-center justify-center">
          <Users className="h-8 w-8 text-blue-600" />
        </div>
        <h3 className="text-xl font-semibold mb-2 text-gray-900">
          Band Members feature coming soon
        </h3>
        <p className="text-gray-600 max-w-lg mx-auto">
          We're working on this feature to help you manage band members for your gigs. Stay tuned for updates!
        </p>
      </div>
    </div>
  );
}