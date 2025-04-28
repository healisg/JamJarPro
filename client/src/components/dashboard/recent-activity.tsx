import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { cn } from "@/lib/utils";
import { timeAgo } from "@/lib/utils/date-utils";

// Activity colors for the dots
const activityColors = {
  created: "bg-primary",
  updated: "bg-secondary",
  deleted: "bg-destructive",
  registered: "bg-accent",
  logged_in: "bg-purple-500",
  logged_out: "bg-amber-500",
  other: "bg-muted-foreground"
};

export function RecentActivity() {
  const { data: activities, isLoading } = useQuery<Activity[]>({
    queryKey: ["/api/activities"],
  });
  
  // Get the most recent activities
  const recentActivities = activities?.slice(0, 5);
  
  return (
    <Card>
      <CardHeader className="flex flex-row justify-between items-center pb-2">
        <CardTitle>Recent Activity</CardTitle>
        <Link href="/activities" className="text-primary text-sm hover:underline">
          View All
        </Link>
      </CardHeader>
      
      <CardContent>
        {isLoading ? (
          <div className="space-y-6 relative pl-6 before:absolute before:left-1.5 before:top-0 before:h-full before:w-0.5 before:bg-border">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="relative">
                <div className="absolute left-[-24px] top-0 w-4 h-4 rounded-full bg-muted border-2 border-card"></div>
                <div className="space-y-1">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
            ))}
          </div>
        ) : !recentActivities?.length ? (
          <div className="text-center py-8 text-muted-foreground">
            No recent activity
          </div>
        ) : (
          <div className="relative pl-6 space-y-6 before:absolute before:left-1.5 before:top-0 before:h-full before:w-0.5 before:bg-border">
            {recentActivities.map((activity) => {
              // Determine dot color based on action
              const dotColor = activityColors[activity.action] || activityColors.other;
              
              return (
                <div key={activity.id} className="relative">
                  <div className={cn(
                    "absolute left-[-24px] top-0 w-4 h-4 rounded-full border-2 border-card",
                    dotColor
                  )}></div>
                  <p className="font-medium">
                    {activity.action.charAt(0).toUpperCase() + activity.action.slice(1).replace('_', ' ')} {activity.entityType}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {activity.details}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {timeAgo(activity.createdAt)}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
