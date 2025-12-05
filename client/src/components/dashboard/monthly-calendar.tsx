import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Gig } from "@shared/schema";
import { useState, useMemo, useEffect } from "react";
import { ChevronLeft, ChevronRight, ArrowLeft, ArrowRight, Music } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Link } from "wouter";
import { useIsMobile } from "@/hooks/use-mobile";
import { format, getDay, isSameDay, startOfWeek, addDays, isToday } from "date-fns";

// Calendar view type
type CalendarView = "month" | "week" | "day";

export function MonthlyCalendar() {
  const [view, setView] = useState<CalendarView>("month");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [currentWeekStart, setCurrentWeekStart] = useState<Date | null>(null);
  const isMobile = useIsMobile();
  
  // Set the current week when the current date changes or when switching to week view
  useEffect(() => {
    if (view === "week" || isMobile) {
      // Find the start of the week (Sunday)
      const dayOfWeek = getDay(currentDate);
      const weekStart = new Date(currentDate);
      weekStart.setDate(currentDate.getDate() - dayOfWeek);
      setCurrentWeekStart(weekStart);
    }
  }, [currentDate, isMobile, view]);
  
  const { data: gigs, isLoading } = useQuery<Gig[]>({
    queryKey: ["/api/gigs"],
    queryFn: async () => {
      const res = await fetch("/api/gigs", {
        credentials: "include",
      });
      
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      
      return res.json();
    },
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
  
  // Mobile specific navigation functions
  const navigateToPreviousWeek = () => {
    if (currentWeekStart) {
      const newDate = new Date(currentWeekStart);
      newDate.setDate(newDate.getDate() - 7);
      setCurrentWeekStart(newDate);
      setCurrentDate(newDate);
    }
  };
  
  const navigateToNextWeek = () => {
    if (currentWeekStart) {
      const newDate = new Date(currentWeekStart);
      newDate.setDate(newDate.getDate() + 7);
      setCurrentWeekStart(newDate);
      setCurrentDate(newDate);
    }
  };
  
  // Get week days for mobile view
  const getWeekDays = () => {
    if (!currentWeekStart) return [];
    
    return Array.from({ length: 7 }).map((_, i) => {
      const day = new Date(currentWeekStart);
      day.setDate(currentWeekStart.getDate() + i);
      return day;
    });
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
            className={isMobile ? "h-7 text-xs px-2" : ""}
          >
            {isMobile ? "Mo" : "Month"}
          </Button>
          <Button 
            size="sm"
            variant={view === "week" ? "default" : "outline"}
            onClick={() => setView("week")}
            className={isMobile ? "h-7 text-xs px-2" : ""}
          >
            {isMobile ? "Wk" : "Week"}
          </Button>
          <Button 
            size="sm"
            variant={view === "day" ? "default" : "outline"}
            onClick={() => setView("day")}
            className={isMobile ? "h-7 text-xs px-2" : ""}
          >
            {isMobile ? "Day" : "Day"}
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
              {view === "month" && (
                <>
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
                </>
              )}
              {view === "week" && (
                <>
                  <h4 className="font-medium text-sm">
                    {currentWeekStart && `Week of ${format(currentWeekStart, 'MMM d, yyyy')}`}
                  </h4>
                  <div className="flex space-x-2">
                    <Button 
                      size="icon" 
                      variant="ghost" 
                      onClick={navigateToPreviousWeek}
                      className="h-8 w-8"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <Button 
                      size="icon" 
                      variant="ghost" 
                      onClick={navigateToNextWeek}
                      className="h-8 w-8"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </>
              )}
              {view === "day" && (
                <>
                  <h4 className="font-medium">
                    {format(currentDate, 'EEEE, MMMM d, yyyy')}
                  </h4>
                  <div className="flex space-x-2">
                    <Button 
                      size="icon" 
                      variant="ghost" 
                      onClick={() => setCurrentDate(new Date(currentDate.getTime() - 24 * 60 * 60 * 1000))}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button 
                      size="icon" 
                      variant="ghost" 
                      onClick={() => setCurrentDate(new Date(currentDate.getTime() + 24 * 60 * 60 * 1000))}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </>
              )}
            </div>
            
            {/* MONTH VIEW */}
            {view === "month" && (
              <div>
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
                          "calendar-day border rounded-md p-2 text-sm min-h-[80px] cursor-pointer hover:bg-muted/50 transition-colors",
                          !day.currentMonth && "text-muted-foreground/40",
                          hasGigs && day.currentMonth && "has-event",
                          hasGigs && day.currentMonth && "border-primary",
                          isSameDay(day.date, currentDate) && "ring-2 ring-primary"
                        )}
                        onClick={() => {
                          setCurrentDate(day.date);
                          setView("day");
                        }}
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

            {/* WEEK VIEW */}
            {view === "week" && (
              <div className="space-y-4">
                {/* Week day selector */}
                <div className="grid grid-cols-7 gap-2">
                  {getWeekDays().map((day, index) => {
                    const dayName = format(day, 'E');
                    const dayNumber = format(day, 'd');
                    const isCurrentDay = isToday(day);
                    const isSelected = isSameDay(day, currentDate);
                    const hasEvents = getGigsForDate(day).length > 0;
                    
                    return (
                      <div 
                        key={index}
                        className={cn(
                          "flex flex-col items-center cursor-pointer p-2 rounded-lg hover:bg-muted/50 transition-colors",
                          isCurrentDay && "text-primary font-bold",
                          isSelected && "bg-muted",
                          hasEvents && "relative"
                        )}
                        onClick={() => {
                          setCurrentDate(day);
                          setView("day");
                        }}
                      >
                        <div className="text-xs text-muted-foreground mb-1">{dayName}</div>
                        <div className={cn(
                          "w-8 h-8 rounded-full flex items-center justify-center text-sm",
                          isCurrentDay && "bg-primary text-white",
                          hasEvents && !isCurrentDay && "border-2 border-primary"
                        )}>
                          {dayNumber}
                        </div>
                      </div>
                    );
                  })}
                </div>
                
                {/* Daily events */}
                <div className="space-y-3 mt-4">
                  {getWeekDays().map((day, index) => {
                    const dayGigs = getGigsForDate(day);
                    if (dayGigs.length === 0) return null;
                    
                    const dayName = format(day, 'EEEE');
                    const dayDate = format(day, 'MMM d');
                    
                    return (
                      <div key={index} className="border rounded-md overflow-hidden">
                        <div className="bg-muted px-3 py-2 font-medium text-sm">
                          {dayName}, {dayDate}
                        </div>
                        <div className="p-3 space-y-2">
                          {dayGigs.map((gig) => (
                            <Link key={gig.id} href={`/gigs/${gig.id}`}>
                              <div className="bg-primary/10 rounded-md p-2 text-sm">
                                <div className="flex items-center">
                                  <Music className="h-4 w-4 mr-2 text-primary" />
                                  <span className="font-medium">{gig.title}</span>
                                </div>
                                <div className="ml-6 text-xs text-muted-foreground mt-1 flex flex-col">
                                  <span>{gig.venueName}</span>
                                  {gig.time && <span>{gig.time}</span>}
                                </div>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                  
                  {/* If no events this week */}
                  {getWeekDays().flatMap(day => getGigsForDate(day)).length === 0 && (
                    <div className="text-center py-10 text-muted-foreground">
                      <Music className="h-10 w-10 mx-auto mb-2 opacity-30" />
                      <p>No gigs scheduled this week</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* DAY VIEW */}
            {view === "day" && (
              <div className="space-y-4">
                {/* Today button */}
                <div className="flex justify-center">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => setCurrentDate(new Date())}
                    className={cn(isToday(currentDate) && "bg-primary text-primary-foreground")}
                  >
                    Today
                  </Button>
                </div>

                {/* Day's gigs */}
                <div className="space-y-3">
                  {getGigsForDate(currentDate).length > 0 ? (
                    getGigsForDate(currentDate).map((gig) => (
                      <Link key={gig.id} href={`/gigs/${gig.id}`}>
                        <div className="border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center">
                              <div className="bg-primary/10 p-2 rounded-lg mr-3">
                                <Music className="h-5 w-5 text-primary" />
                              </div>
                              <div>
                                <h4 className="font-medium">{gig.title}</h4>
                                <p className="text-sm text-muted-foreground">{gig.venueName}</p>
                              </div>
                            </div>
                            {gig.time && (
                              <Badge variant="outline">{gig.time}</Badge>
                            )}
                          </div>
                          {gig.venueAddress && (
                            <p className="text-sm text-muted-foreground mt-2 ml-12">{gig.venueAddress}</p>
                          )}
                          {gig.amount && (
                            <p className="text-sm font-medium text-green-600 mt-2 ml-12">£{gig.amount}</p>
                          )}
                        </div>
                      </Link>
                    ))
                  ) : (
                    <div className="text-center py-16 text-muted-foreground">
                      <Music className="h-12 w-12 mx-auto mb-3 opacity-30" />
                      <p className="text-lg">No gigs scheduled</p>
                      <p className="text-sm mt-1">for {format(currentDate, 'MMMM d, yyyy')}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
