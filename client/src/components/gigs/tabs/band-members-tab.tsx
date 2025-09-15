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
      <Card className="border-dashed border-2 border-gray-200 bg-gray-50">
        <CardContent className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-20 h-20 bg-gray-200 rounded-full flex items-center justify-center mb-6">
            <Users className="h-10 w-10 text-gray-400" />
          </div>
          <h3 className="text-xl font-semibold text-gray-700 mb-3">
            Band Members feature coming soon
          </h3>
          <p className="text-gray-500 max-w-lg leading-relaxed">
            We're working on this feature to help you manage band members for your gigs. Stay tuned for updates!
          </p>
        </CardContent>
      </Card>
    </div>
  );
}