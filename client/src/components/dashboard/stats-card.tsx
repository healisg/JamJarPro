import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn, formatCurrency } from "@/lib/utils";
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Receipt, 
  Music, 
  File 
} from "lucide-react";

interface StatsCardProps {
  title: string;
  value: number | string;
  description?: string;
  type: "income" | "expense" | "gigs" | "payments";
  trend?: {
    value: number;
    isPositive: boolean;
  };
  className?: string;
}

export default function StatsCard({
  title,
  value,
  description,
  type,
  trend,
  className
}: StatsCardProps) {
  // Determine icon and colors based on type
  const getTypeStyles = () => {
    switch (type) {
      case "income":
        return {
          icon: <DollarSign />,
          bgColor: "bg-primary/10 dark:bg-primary/20",
          iconColor: "text-primary"
        };
      case "expense":
        return {
          icon: <Receipt />,
          bgColor: "bg-destructive/10 dark:bg-destructive/20",
          iconColor: "text-destructive"
        };
      case "gigs":
        return {
          icon: <Music />,
          bgColor: "bg-secondary/10 dark:bg-secondary/20",
          iconColor: "text-secondary"
        };
      case "payments":
        return {
          icon: <File />,
          bgColor: "bg-amber-500/10 dark:bg-amber-500/20",
          iconColor: "text-amber-500"
        };
      default:
        return {
          icon: <DollarSign />,
          bgColor: "bg-primary/10",
          iconColor: "text-primary"
        };
    }
  };

  const { icon, bgColor, iconColor } = getTypeStyles();

  return (
    <Card className={cn("hover:shadow-md transition-shadow duration-200", className)}>
      <CardContent className="p-6">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-muted-foreground text-sm">{title}</p>
            <h3 className="text-2xl font-semibold mt-1">
              {typeof value === "number" && (type === "income" || type === "expense" || type === "payments")
                ? formatCurrency(value)
                : value}
            </h3>
            
            {trend && (
              <p className={cn(
                "text-sm flex items-center mt-1",
                trend.isPositive ? "text-secondary" : "text-destructive"
              )}>
                {trend.isPositive ? (
                  <TrendingUp className="mr-1 h-4 w-4" />
                ) : (
                  <TrendingDown className="mr-1 h-4 w-4" />
                )}
                {trend.value}% from last month
              </p>
            )}
            
            {description && (
              <p className="text-sm text-muted-foreground flex items-center mt-1">
                {description}
              </p>
            )}
          </div>
          
          <div className={cn("p-3 rounded-lg", bgColor)}>
            <div className={cn("h-5 w-5", iconColor)}>
              {icon}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
