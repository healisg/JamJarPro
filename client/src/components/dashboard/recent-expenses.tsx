import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Expense } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { formatCurrency } from "@/lib/utils/currency-utils";
import { formatDate } from "@/lib/utils/date-utils";
import { 
  Plane, 
  Hotel, 
  Wrench, 
  Car, 
  Utensils,
  ShoppingCart, 
  Bookmark,
  Music
} from "lucide-react";

// Map expense categories to icons
const categoryIcons = {
  travel: Plane,
  lodging: Hotel,
  equipment: Wrench,
  transportation: Car,
  food: Utensils,
  merchandise: ShoppingCart,
  marketing: Music,
  other: Bookmark
};

// Map expense categories to background colors
const categoryColors = {
  travel: "bg-primary/10",
  lodging: "bg-destructive/10",
  equipment: "bg-amber-500/10",
  transportation: "bg-secondary/10",
  food: "bg-accent/10",
  merchandise: "bg-purple-500/10",
  marketing: "bg-blue-500/10",
  other: "bg-muted"
};

// Map expense categories to text colors
const categoryTextColors = {
  travel: "text-primary",
  lodging: "text-destructive",
  equipment: "text-amber-500",
  transportation: "text-secondary",
  food: "text-accent",
  merchandise: "text-purple-500",
  marketing: "text-blue-500",
  other: "text-muted-foreground"
};

export function RecentExpenses() {
  const { data: expenses, isLoading } = useQuery<Expense[]>({
    queryKey: ["/api/expenses"],
    queryFn: async () => {
      const res = await fetch("/api/expenses", {
        credentials: "include",
      });
      
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      
      return res.json();
    },
  });
  
  // Sort and get recent expenses
  const recentExpenses = expenses
    ?.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);
  
  return (
    <Card>
      <CardHeader className="flex flex-row justify-between items-center pb-2">
        <CardTitle>Recent Expenses</CardTitle>
        <Link href="/expenses" className="text-primary text-sm hover:underline">
          View All
        </Link>
      </CardHeader>
      
      <CardContent>
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Skeleton className="h-10 w-10 rounded-lg" />
                  <div>
                    <Skeleton className="h-4 w-32 mb-1" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        ) : !recentExpenses?.length ? (
          <div className="text-center py-8 text-muted-foreground">
            No expenses recorded yet
          </div>
        ) : (
          <div className="space-y-4">
            {recentExpenses.map((expense) => {
              const category = expense.category || 'other';
              const IconComponent = categoryIcons[category];
              const bgColor = categoryColors[category];
              const textColor = categoryTextColors[category];
              
              return (
                <Link key={expense.id} href={`/expenses/${expense.id}`}>
                  <div className="flex items-center justify-between p-3 hover:bg-muted/50 rounded-lg transition-colors duration-200 cursor-pointer">
                    <div className="flex items-center">
                      <div className={`${bgColor} p-2 rounded-lg mr-3`}>
                        <IconComponent className={`h-5 w-5 ${textColor}`} />
                      </div>
                      <div>
                        <p className="font-medium">{expense.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {category.charAt(0).toUpperCase() + category.slice(1)} • {formatDate(expense.date)}
                        </p>
                      </div>
                    </div>
                    <span className="font-medium text-destructive">
                      -{formatCurrency(Number(expense.amount))}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
