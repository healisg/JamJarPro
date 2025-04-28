import { useQuery } from "@tanstack/react-query";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid, Legend } from "recharts";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils/currency-utils";
import { useState } from "react";

type TimeFrame = "month" | "quarter" | "year";

export function FinancialOverview() {
  const [timeFrame, setTimeFrame] = useState<TimeFrame>("quarter");
  
  // This would be a real API call in production
  const { data, isLoading } = useQuery({
    queryKey: ["/api/financial-data", timeFrame],
    queryFn: async () => {
      // Example placeholder data for visualization
      const monthlyData = [
        { month: "Jan", income: 3500, expenses: 950, profit: 2550 },
        { month: "Feb", income: 4200, expenses: 1100, profit: 3100 },
        { month: "Mar", income: 3800, expenses: 980, profit: 2820 },
        { month: "Apr", income: 4600, expenses: 1250, profit: 3350 },
        { month: "May", income: 4850, expenses: 1245, profit: 3605 },
        { month: "Jun", income: 5200, expenses: 1400, profit: 3800 },
        { month: "Jul", income: 4900, expenses: 1300, profit: 3600 },
        { month: "Aug", income: 4700, expenses: 1200, profit: 3500 },
        { month: "Sep", income: 5500, expenses: 1450, profit: 4050 },
        { month: "Oct", income: 6100, expenses: 1600, profit: 4500 },
        { month: "Nov", income: 5800, expenses: 1500, profit: 4300 },
        { month: "Dec", income: 6500, expenses: 1700, profit: 4800 },
      ];
      
      if (timeFrame === "month") {
        return monthlyData.slice(-3);
      } else if (timeFrame === "quarter") {
        return monthlyData.slice(-6);
      } else {
        return monthlyData;
      }
    },
  });

  const formatDataValue = (value: number) => {
    return formatCurrency(value);
  };

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-2 sm:space-y-0 pb-4">
        <CardTitle>Financial Overview</CardTitle>
        <div className="flex space-x-2">
          <Button 
            size="sm" 
            variant={timeFrame === "month" ? "default" : "outline"}
            onClick={() => setTimeFrame("month")}
          >
            Month
          </Button>
          <Button 
            size="sm" 
            variant={timeFrame === "quarter" ? "default" : "outline"}
            onClick={() => setTimeFrame("quarter")}
          >
            Quarter
          </Button>
          <Button 
            size="sm" 
            variant={timeFrame === "year" ? "default" : "outline"}
            onClick={() => setTimeFrame("year")}
          >
            Year
          </Button>
        </div>
      </CardHeader>
      
      <CardContent>
        {isLoading ? (
          <div className="h-[240px] w-full flex items-center justify-center">
            <Skeleton className="h-[240px] w-full" />
          </div>
        ) : (
          <>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={data}
                  margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="month" stroke="var(--foreground)" fontSize={12} />
                  <YAxis 
                    stroke="var(--foreground)" 
                    fontSize={12}
                    tickFormatter={formatDataValue}
                  />
                  <Tooltip 
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ 
                      backgroundColor: 'var(--background)',
                      borderColor: 'var(--border)',
                      borderRadius: 'var(--radius)'
                    }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="income"
                    name="Income"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 6 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="expenses"
                    name="Expenses"
                    stroke="hsl(var(--destructive))"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 6 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="profit"
                    name="Net Profit"
                    stroke="hsl(var(--secondary))"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            
            <div className="flex justify-center mt-4 space-x-6">
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-full bg-primary mr-2"></div>
                <span className="text-sm text-muted-foreground">Income</span>
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-full bg-destructive mr-2"></div>
                <span className="text-sm text-muted-foreground">Expenses</span>
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-full bg-secondary mr-2"></div>
                <span className="text-sm text-muted-foreground">Net Profit</span>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
