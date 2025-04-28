import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Gig } from "@shared/schema";
import { cn, formatDateShort } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  add,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  isEqual,
  isSameDay,
  isSameMonth,
  isToday,
  parse,
  startOfToday,
  startOfWeek,
  endOfWeek,
  startOfMonth,
} from "date-fns";

interface CalendarProps {
  view: "month" | "week";
  onViewChange: (view: "month" | "week") => void;
}

export default function CalendarView({ view, onViewChange }: CalendarProps) {
  const today = startOfToday();
  const [selectedDay, setSelectedDay] = useState(today);
  const [currentMonth, setCurrentMonth] = useState(format(today, "MMM-yyyy"));
  const firstDayCurrentMonth = parse(currentMonth, "MMM-yyyy", new Date());

  // Fetch gigs for calendar
  const { data: gigs = [], isLoading } = useQuery<Gig[]>({
    queryKey: ["/api/gigs"],
  });

  // Navigation functions
  const previousMonth = () => {
    const firstDayPreviousMonth = add(firstDayCurrentMonth, { months: -1 });
    setCurrentMonth(format(firstDayPreviousMonth, "MMM-yyyy"));
  };

  const nextMonth = () => {
    const firstDayNextMonth = add(firstDayCurrentMonth, { months: 1 });
    setCurrentMonth(format(firstDayNextMonth, "MMM-yyyy"));
  };

  const previousWeek = () => {
    const previousWeekDay = add(startOfWeek(selectedDay), { weeks: -1 });
    setSelectedDay(previousWeekDay);
  };

  const nextWeek = () => {
    const nextWeekDay = add(startOfWeek(selectedDay), { weeks: 1 });
    setSelectedDay(nextWeekDay);
  };

  // Calendar dates for month view
  const daysInMonth = eachDayOfInterval({
    start: startOfWeek(startOfMonth(firstDayCurrentMonth)),
    end: endOfWeek(endOfMonth(firstDayCurrentMonth)),
  });

  // Calendar dates for week view
  const daysInWeek = eachDayOfInterval({
    start: startOfWeek(selectedDay),
    end: endOfWeek(selectedDay),
  });

  // Check if a day has gigs
  const hasGigOnDay = (day: Date) => {
    return gigs.some(gig => isSameDay(new Date(gig.date), day));
  };

  // Get gigs for a specific day
  const getGigsForDay = (day: Date) => {
    return gigs.filter(gig => isSameDay(new Date(gig.date), day));
  };

  // Days of the week
  const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <Card className="h-full">
      <CardHeader className="flex-row justify-between items-center space-y-0 pb-3">
        <CardTitle>Calendar</CardTitle>
        <div className="flex space-x-2">
          <Button
            variant={view === "month" ? "default" : "outline"}
            onClick={() => onViewChange("month")}
            size="sm"
          >
            Month
          </Button>
          <Button
            variant={view === "week" ? "default" : "outline"}
            onClick={() => onViewChange("week")}
            size="sm"
          >
            Week
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {/* Calendar Navigation */}
        <div className="flex justify-between items-center mb-4">
          <h4 className="font-medium">
            {view === "month"
              ? format(firstDayCurrentMonth, "MMMM yyyy")
              : `Week of ${format(startOfWeek(selectedDay), "MMM d")} - ${format(
                  endOfWeek(selectedDay),
                  "MMM d, yyyy"
                )}`}
          </h4>
          <div className="flex space-x-2">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={view === "month" ? previousMonth : previousWeek}
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="sr-only">Previous</span>
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={view === "month" ? nextMonth : nextWeek}
            >
              <ChevronRight className="h-4 w-4" />
              <span className="sr-only">Next</span>
            </Button>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-1 text-center">
          {/* Days of Week Headers */}
          {daysOfWeek.map((day) => (
            <div key={day} className="text-muted-foreground text-sm py-2">
              {day}
            </div>
          ))}

          {/* Calendar Days */}
          {view === "month"
            ? daysInMonth.map((day, dayIdx) => {
                const formattedDay = format(day, "d");
                const isCurrentMonth = isSameMonth(day, firstDayCurrentMonth);
                const hasGig = hasGigOnDay(day);
                
                return (
                  <div
                    key={dayIdx}
                    className={cn(
                      "calendar-day border rounded-md p-1 text-sm min-h-[70px]",
                      !isCurrentMonth && "text-muted-foreground/40",
                      isToday(day) && "border-primary font-semibold",
                      hasGig && isCurrentMonth && "has-event",
                      "relative overflow-hidden"
                    )}
                  >
                    <span 
                      className={cn(
                        "inline-block w-6 h-6 rounded-full text-center leading-6 mb-1",
                        isToday(day) && "bg-primary text-primary-foreground"
                      )}
                    >
                      {formattedDay}
                    </span>
                    
                    {hasGig && isCurrentMonth && (
                      <div className="mt-1">
                        {getGigsForDay(day).slice(0, 2).map((gig, idx) => (
                          <div
                            key={idx}
                            className={cn(
                              "text-xs rounded-sm px-1 py-0.5 truncate mb-0.5",
                              gig.status === "confirmed" ? "bg-secondary text-secondary-foreground" :
                              gig.status === "pending" ? "bg-amber-500 text-amber-500-foreground" :
                              "bg-muted text-muted-foreground"
                            )}
                          >
                            {gig.title}
                          </div>
                        ))}
                        {getGigsForDay(day).length > 2 && (
                          <div className="text-xs text-muted-foreground">
                            +{getGigsForDay(day).length - 2} more
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            : daysInWeek.map((day, dayIdx) => {
                const formattedDay = format(day, "d");
                const hasGig = hasGigOnDay(day);
                
                return (
                  <div
                    key={dayIdx}
                    className={cn(
                      "calendar-day border rounded-md p-2 text-sm min-h-[110px]",
                      isToday(day) && "border-primary font-semibold",
                      hasGig && "has-event",
                      "relative overflow-auto"
                    )}
                  >
                    <div 
                      className={cn(
                        "sticky top-0 bg-card z-10 pb-1 mb-1",
                        isToday(day) && "text-primary font-semibold"
                      )}
                    >
                      {format(day, "EEE")}, {formattedDay}
                    </div>
                    
                    {hasGig && (
                      <div className="space-y-1">
                        {getGigsForDay(day).map((gig, idx) => (
                          <div
                            key={idx}
                            className={cn(
                              "text-xs rounded-sm px-1 py-1",
                              gig.status === "confirmed" ? "bg-secondary/20 text-secondary border-l-2 border-secondary" :
                              gig.status === "pending" ? "bg-amber-500/20 text-amber-500 border-l-2 border-amber-500" :
                              "bg-muted text-muted-foreground"
                            )}
                          >
                            <div className="font-medium truncate">{gig.title}</div>
                            <div className="text-xs">{format(new Date(gig.date), "h:mm a")}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
        </div>
      </CardContent>
    </Card>
  );
}
