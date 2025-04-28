import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Expense } from "@shared/schema";
import { cn, formatCurrency, formatDateShort, getCategoryIcon } from "@/lib/utils";
import { Link } from "wouter";
import { 
  PlaneTakeoff, 
  Hotel, 
  Utensils, 
  Guitar, 
  Tag, 
  Receipt, 
  ShoppingBag 
} from "lucide-react";

export default function ExpenseList() {
  // Fetch expenses from the server
  const { data: expenses, isLoading, error } = useQuery<Expense[]>({
    queryKey: ["/api/expenses"],
  });

  // Sort expenses by date (newest first) and get the 5 most recent
  const recentExpenses = React.useMemo(() => {
    if (!expenses) return [];
    
    return expenses
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);
  }, [expenses]);

  // Get icon component based on expense category
  const getCategoryIconComponent = (category: string) => {
    switch (category.toLowerCase()) {
      case "travel":
        return <PlaneTakeoff className="h-4 w-4" />;
      case "equipment":
        return <Guitar className="h-4 w-4" />;
      case "lodging":
        return <Hotel className="h-4 w-4" />;
      case "food":
        return <Utensils className="h-4 w-4" />;
      case "other":
      default:
        return <Tag className="h-4 w-4" />;
    }
  };

  // Get background color based on expense category
  const getCategoryColorClass = (category: string) => {
    switch (category.toLowerCase()) {
      case "travel":
        return "bg-primary/10 text-primary";
      case "equipment":
        return "bg-amber-500/10 text-amber-500";
      case "lodging":
        return "bg-destructive/10 text-destructive";
      case "food":
        return "bg-secondary/10 text-secondary";
      case "other":
      default:
        return "bg-accent/10 text-accent";
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent Expenses</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-lg animate-pulse">
                <div className="flex items-center">
                  <div className="bg-muted h-10 w-10 rounded-lg mr-3" />
                  <div>
                    <div className="h-4 w-32 bg-muted rounded mb-2" />
                    <div className="h-3 w-24 bg-muted rounded" />
                  </div>
                </div>
                <div className="h-4 w-16 bg-muted rounded" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent Expenses</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-destructive">Error loading expenses: {error.message}</p>
        </CardContent>
      </Card>
    );
  }

  if (!recentExpenses.length) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent Expenses</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Receipt className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No expenses yet</h3>
            <p className="text-muted-foreground mt-1">
              Add your first expense to track your spending
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex justify-between items-center pb-2">
        <CardTitle>Recent Expenses</CardTitle>
        <Link href="/expenses">
          <a className="text-primary text-sm hover:underline">View All</a>
        </Link>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {recentExpenses.map((expense) => (
            <div 
              key={expense.id} 
              className="flex items-center justify-between p-3 hover:bg-muted/50 rounded-lg transition-colors duration-200"
            >
              <div className="flex items-center">
                <div className={cn("p-2 rounded-lg mr-3", getCategoryColorClass(expense.category))}>
                  {getCategoryIconComponent(expense.category)}
                </div>
                <div>
                  <p className="font-medium">{expense.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {expense.category.charAt(0).toUpperCase() + expense.category.slice(1)} • {formatDateShort(expense.date)}
                  </p>
                </div>
              </div>
              <span className="font-medium text-destructive">
                -{formatCurrency(expense.amount)}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
