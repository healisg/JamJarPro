import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  ChevronLeft, 
  ChevronRight, 
  Music, 
  Calendar as CalendarIcon, 
  AlertCircle,
  Plus,
  ArrowLeft,
  ArrowRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Link } from 'wouter';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, isSameMonth, isToday, isSameDay, addDays } from 'date-fns';
import GigForm from '@/components/gig-form';
import { useIsMobile } from '@/hooks/use-mobile';

// Type for a calendar gig event
type GigEvent = {
  id: number;
  title: string;
  date: string;
  time: string | null;
  status: 'confirmed' | 'pending' | 'cancelled';
};

export default function CalendarView() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [gigFormOpen, setGigFormOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [currentWeekStart, setCurrentWeekStart] = useState<Date | null>(null);
  const isMobile = useIsMobile();
  
  // For mobile: Set the current week when the current date changes
  useEffect(() => {
    if (isMobile) {
      // Find the start of the week (Sunday)
      const dayOfWeek = getDay(currentDate);
      const newWeekStart = new Date(currentDate);
      newWeekStart.setDate(currentDate.getDate() - dayOfWeek);
      setCurrentWeekStart(newWeekStart);
    } else {
      setCurrentWeekStart(null);
    }
  }, [currentDate, isMobile]);

  // Get all gigs
  const { data: gigs = [], isLoading } = useQuery({
    queryKey: ['/api/gigs'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/gigs');
      return res.json();
    }
  });

  // Convert gigs to calendar events
  const gigEvents: GigEvent[] = gigs.map((gig: any) => ({
    id: gig.id,
    title: gig.title,
    date: gig.date,
    time: gig.time,
    status: gig.status
  }));

  // Get calendar grid days
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });
  
  // Include days from the previous month to start the calendar on Sunday
  const startDay = getDay(monthStart);
  const prevMonthDays = Array.from({ length: startDay }).map((_, i) => {
    const d = new Date(monthStart);
    d.setDate(d.getDate() - (startDay - i));
    return d;
  });
  
  // Include days from the next month to end the calendar on Saturday
  const endDay = getDay(monthEnd);
  const nextMonthDays = Array.from({ length: 6 - endDay }).map((_, i) => {
    const d = new Date(monthEnd);
    d.setDate(d.getDate() + (i + 1));
    return d;
  });
  
  // Combine all days
  const calendarDays = [...prevMonthDays, ...monthDays, ...nextMonthDays];
  
  // Get events for a specific day
  const getEventsForDay = (date: Date) => {
    return gigEvents.filter(event => {
      const eventDate = new Date(event.date);
      return isSameDay(eventDate, date);
    });
  };
  
  // Navigate to previous month
  const prevMonth = () => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() - 1);
    setCurrentDate(newDate);
  };
  
  // Navigate to next month
  const nextMonth = () => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + 1);
    setCurrentDate(newDate);
  };
  
  // Navigate to current month
  const goToToday = () => {
    setCurrentDate(new Date());
  };
  
  // Mobile-specific navigation functions
  const prevWeek = () => {
    if (currentWeekStart) {
      const newWeekStart = new Date(currentWeekStart);
      newWeekStart.setDate(newWeekStart.getDate() - 7);
      setCurrentWeekStart(newWeekStart);
      setCurrentDate(newWeekStart);
    }
  };
  
  const nextWeek = () => {
    if (currentWeekStart) {
      const newWeekStart = new Date(currentWeekStart);
      newWeekStart.setDate(newWeekStart.getDate() + 7);
      setCurrentWeekStart(newWeekStart);
      setCurrentDate(newWeekStart);
    }
  };
  
  // Get mobile week days
  const getMobileWeekDays = () => {
    if (!currentWeekStart) return [];
    
    return Array.from({ length: 7 }).map((_, i) => {
      const day = new Date(currentWeekStart);
      day.setDate(currentWeekStart.getDate() + i);
      return day;
    });
  };
  
  // Get status color for a gig
  const getStatusColor = (status: string) => {
    switch(status) {
      case 'confirmed':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'pending':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  // Handle day click to add a new gig
  const handleDayClick = (day: Date, isCurrentMonth: boolean) => {
    if (isCurrentMonth) {
      setSelectedDate(day);
      setGigFormOpen(true);
    }
  };
  
  return (
    <>
      <Card className="w-full">
        <CardHeader className={`flex ${isMobile ? 'flex-col space-y-3' : 'flex-row justify-between'} items-center pb-3`}>
          <CardTitle className="text-xl flex items-center gap-2">
            <CalendarIcon className="h-5 w-5" />
            Calendar View
          </CardTitle>
          <div className={`flex items-center ${isMobile ? 'w-full justify-between' : 'gap-2'}`}>
            <Button variant="outline" size="sm" onClick={goToToday}>
              Today
            </Button>
            {isMobile ? (
              <div className="flex items-center">
                <Button variant="ghost" size="icon" onClick={prevWeek} className="h-8 w-8">
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div className="w-28 flex items-center justify-center font-medium text-sm">
                  {currentWeekStart && `Week of ${format(currentWeekStart, 'MMM d')}`}
                </div>
                <Button variant="ghost" size="icon" onClick={nextWeek} className="h-8 w-8">
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="flex">
                <Button variant="ghost" size="icon" onClick={prevMonth}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="w-36 flex items-center justify-center font-medium">
                  {format(currentDate, 'MMMM yyyy')}
                </div>
                <Button variant="ghost" size="icon" onClick={nextMonth}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center h-96">
              <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" aria-label="Loading"/>
            </div>
          ) : isMobile ? (
            // Mobile weekly view
            <>
              <div className="space-y-2">
                {/* Mobile week day names */}
                <div className="grid grid-cols-7 gap-2 mb-2">
                  {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
                    <div key={i} className="text-center font-medium text-sm">
                      {day}
                    </div>
                  ))}
                </div>
                
                {/* Mobile week day numbers */}
                <div className="grid grid-cols-7 gap-2 mb-4">
                  {getMobileWeekDays().map((day, i) => {
                    const isCurrentDay = isToday(day);
                    const isCurrentMonth = isSameMonth(day, currentDate);
                    
                    return (
                      <div 
                        key={i}
                        onClick={() => handleDayClick(day, true)}
                        className={`
                          h-10 w-10 rounded-full flex items-center justify-center 
                          cursor-pointer mx-auto text-sm
                          ${isCurrentDay ? 
                            'bg-primary text-white' : 
                            isCurrentMonth ? 
                              'hover:bg-gray-100 dark:hover:bg-gray-800' : 
                              'text-gray-400 dark:text-gray-600'
                          }
                        `}
                      >
                        {format(day, 'd')}
                      </div>
                    );
                  })}
                </div>
                
                {/* Mobile day events list - dynamically show events for the week */}
                <div className="space-y-3">
                  {getMobileWeekDays().map((day, i) => {
                    const dayEvents = getEventsForDay(day);
                    const dayName = format(day, 'EEEE');
                    const dayDate = format(day, 'MMM d');
                    
                    return dayEvents.length > 0 ? (
                      <div key={i} className="border rounded-md p-3">
                        <div className="font-medium mb-2">
                          {dayName}, {dayDate}
                        </div>
                        <div className="space-y-2">
                          {dayEvents.map((event) => (
                            <Link key={event.id} href={`/gigs/${event.id}`}>
                              <div 
                                className={`p-2 rounded cursor-pointer border ${getStatusColor(event.status)}`}
                              >
                                <div className="flex items-center">
                                  <Music className="h-4 w-4 mr-2" />
                                  <span className="font-medium">{event.title}</span>
                                </div>
                                {event.time && (
                                  <div className="text-sm opacity-80 mt-1 ml-6">
                                    {event.time}
                                  </div>
                                )}
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    ) : null;
                  })}
                  
                  {/* If no events in this week */}
                  {getMobileWeekDays().flatMap(day => getEventsForDay(day)).length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      <Music className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                      <p>No gigs this week</p>
                      <p className="text-sm mt-1">Tap on any day to add a gig</p>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            // Desktop monthly view
            <>
              {/* Calendar header (days of week) */}
              <div className="grid grid-cols-7 gap-1 mb-1">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                  <div key={day} className="text-center font-medium text-sm py-2">
                    {day}
                  </div>
                ))}
              </div>
              
              {/* Calendar grid */}
              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((day, i) => {
                  const dayEvents = getEventsForDay(day);
                  const isCurrentMonth = isSameMonth(day, currentDate);
                  const isCurrentDay = isToday(day);
                  
                  return (
                    <div 
                      key={i}
                      className={`min-h-24 p-1 border rounded-sm ${
                        isCurrentMonth ? 'bg-white dark:bg-gray-900 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/80' : 'bg-gray-50 dark:bg-gray-800/50 text-gray-400 dark:text-gray-500'
                      } ${
                        isCurrentDay ? 'border-primary' : 'border-gray-200 dark:border-gray-800'
                      }`}
                      onClick={() => handleDayClick(day, isCurrentMonth)}
                    >
                      <div className="text-right mb-1 flex justify-between items-center">
                        <span className={`text-xs ${isCurrentMonth ? 'opacity-50' : 'opacity-30'}`}>
                          {dayEvents.length > 0 ? `${dayEvents.length} gig${dayEvents.length > 1 ? 's' : ''}` : ''}
                        </span>
                        <span className={`text-sm ${isCurrentDay ? 'bg-primary text-white rounded-full w-6 h-6 inline-block text-center' : ''}`}>
                          {format(day, 'd')}
                        </span>
                      </div>
                      
                      <div className="space-y-1">
                        {dayEvents.length > 0 ? (
                          dayEvents.map((event) => (
                            <Link key={event.id} href={`/gigs/${event.id}`} onClick={(e) => e.stopPropagation()}>
                              <div 
                                className={`text-xs p-1 rounded cursor-pointer border ${getStatusColor(event.status)}`}
                              >
                                <div className="flex items-center">
                                  <Music className="h-3 w-3 mr-1" />
                                  <span className="font-medium truncate">{event.title}</span>
                                </div>
                                {event.time && (
                                  <div className="text-xs opacity-80 ml-4">
                                    {event.time}
                                  </div>
                                )}
                              </div>
                            </Link>
                          ))
                        ) : (
                          isCurrentMonth && 
                          <div className="h-12 flex items-center justify-center">
                            {isCurrentMonth && 
                              <Plus className="h-4 w-4 text-gray-300 dark:text-gray-600" />
                            }
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
          
          {/* Legend */}
          <div className="mt-4 flex flex-wrap gap-3 text-xs">
            <div className="flex items-center">
              <span className="inline-block w-3 h-3 bg-green-100 border border-green-300 rounded-sm mr-1"></span>
              <span>Confirmed</span>
            </div>
            <div className="flex items-center">
              <span className="inline-block w-3 h-3 bg-amber-100 border border-amber-300 rounded-sm mr-1"></span>
              <span>Pending</span>
            </div>
            <div className="flex items-center">
              <span className="inline-block w-3 h-3 bg-red-100 border border-red-300 rounded-sm mr-1"></span>
              <span>Cancelled</span>
            </div>
            <div className="flex items-center ml-auto">
              <AlertCircle className="h-3 w-3 mr-1" />
              <span>Click on any day to add a gig</span>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Add Gig Form */}
      {selectedDate && (
        <GigForm 
          open={gigFormOpen} 
          onOpenChange={setGigFormOpen}
          defaultValues={{
            date: selectedDate,
            status: "pending" as "pending",
            paymentStatus: "not_paid" as "not_paid",
          }}
        />
      )}
    </>
  );
}