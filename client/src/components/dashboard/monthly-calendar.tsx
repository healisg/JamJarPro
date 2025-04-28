import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Gig } from "@shared/schema";
import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Link } from "wouter";

// Calendar view type
type CalendarView = "month" | "week" | "day";

export function MonthlyCalendar() {
  const [view, setView] = useState<CalendarView>("month");
  const [currentDate, setCurrentDate] = useState(new Date());
  
  const { data: gigs, isLoading } = useQuery<Gig[]>({
    queryKey: ["/api/gigs"],
  });
  
  // Get month and year from currentDate
  const currentMonth = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();
  
  // Navigate to previous/next month
  const navigateToPreviousMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth - 1, 1));
  };
  
  const navigateToNextMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth + 1, 1));
  };
  
  // Get days in month
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  
  // Get first day of month (0 = Sunday, 1 = Monday, etc.)
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
  
  // Get previous month's days to fill in
  const prevMonthDays = new Date(currentYear, currentMonth, 0).getDate();
  
  // Format the current month and year
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const monthYearString = `${monthNames[currentMonth]} ${currentYear}`;
  
  // Create calendar data
  const calendarDays = useMemo(() => {
    const days = [];
    
    // Add previous month's days
    for (let i = firstDayOfMonth - 1; i >= 0; i--) {
      days.push({
        day: prevMonthDays - i,
        currentMonth: false,
        date: new Date(currentYear, currentMonth - 1, prevMonthDays - i)
      });
    }
    
    // Add current month's days
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({
        day: i,
        currentMonth: true,
        date: new Date(currentYear, currentMonth, i)
      });
    }
    
    // Add next month's days to fill out the calendar grid (6 rows of 7 days = 42 cells)
    const totalCells = 42;
    const nextMonthDays = totalCells - days.length;
    for (let i = 1; i <= nextMonthDays; i++) {
      days.push({
        day: i,
        currentMonth: false,
        date: new Date(currentYear, currentMonth + 1, i)
      });
    }
    
    return days;
  }, [currentMonth, currentYear, daysInMonth, firstDayOfMonth, prevMonthDays]);
  
  // Find gigs for a specific date
  const getGigsForDate = (date: Date) => {
    if (!gigs) return [];
    
    return gigs.filter(gig => {
      const gigDate = new Date(gig.date);
      return (
        gigDate.getDate() === date.getDate() &&
        gigDate.getMonth() === date.getMonth() &&
        gigDate.getFullYear() === date.getFullYear()
      );
    });
  };
  
  // Find if a date has gigs
  const dateHasGigs = (date: Date) => {
    return getGigsForDate(date).length > 0;
  };
  
  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-2 sm:space-y-0 pb-4">
        <CardTitle>Calendar</CardTitle>
        <div className="flex space-x-2">
          <Button 
            size="sm"
            variant={view === "month" ? "default" : "outline"}
            onClick={() => setView("month")}
          >
            Month
          </Button>
          <Button 
            size="sm"
            variant={view === "week" ? "default" : "outline"}
            onClick={() => setView("week")}
          >
            Week
          </Button>
          <Button 
            size="sm"
            variant={view === "day" ? "default" : "outline"}
            onClick={() => setView("day")}
          >
            Day
          </Button>
        </div>
      </CardHeader>
      
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-[400px] w-full" />
        ) : (
          <div className="mt-4">
            {/* Calendar Navigation */}
            <div className="flex justify-between items-center mb-4">
              <h4 className="font-medium">{monthYearString}</h4>
              <div className="flex space-x-2">
                <Button 
                  size="icon" 
                  variant="ghost" 
                  onClick={navigateToPreviousMonth}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button 
                  size="icon" 
                  variant="ghost" 
                  onClick={navigateToNextMonth}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
            
            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-1">
              {/* Days of Week */}
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                <div key={day} className="text-muted-foreground text-sm text-center py-2">
                  {day}
                </div>
              ))}
              
              {/* Calendar Days */}
              {calendarDays.map((day, index) => {
                const dayGigs = getGigsForDate(day.date);
                const hasGigs = dayGigs.length > 0;
                
                return (
                  <div 
                    key={index}
                    className={cn(
                      "calendar-day border rounded-md p-2 text-sm min-h-[80px]",
                      !day.currentMonth && "text-muted-foreground/40",
                      hasGigs && day.currentMonth && "has-event",
                      hasGigs && day.currentMonth && "border-primary"
                    )}
                  >
                    <div className="font-medium">{day.day}</div>
                    {hasGigs && day.currentMonth && (
                      <div className="mt-1 space-y-1">
                        {dayGigs.slice(0, 2).map((gig) => (
                          <Link key={gig.id} href={`/gigs/${gig.id}`}>
                            <div className="text-xs bg-primary text-primary-foreground rounded px-1 py-0.5 truncate cursor-pointer">
                              {gig.venueName}
                            </div>
                          </Link>
                        ))}
                        {dayGigs.length > 2 && (
                          <Badge className="text-[10px] mt-1" variant="outline">
                            +{dayGigs.length - 2} more
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
