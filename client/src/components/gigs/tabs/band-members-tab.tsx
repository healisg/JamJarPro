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
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
            <Users className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-700 mb-2">
            Band Members feature coming soon
          </h3>
          <p className="text-gray-500 max-w-md">
            We're working on this feature to help you manage band members for your gigs. 
            Stay tuned for updates!
          </p>
        </CardContent>
      </Card>
    </div>
  );
}