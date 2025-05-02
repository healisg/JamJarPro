import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Expense, Gig } from "@shared/schema";
import Sidebar from "@/components/sidebar";
import ExpenseForm from "@/components/expense-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  Plus, 
  Search, 
  MoreHorizontal, 
  Calendar, 
  Edit, 
  Trash2, 
  ChevronDown, 
  PlaneTakeoff, 
  Hotel, 
  Guitar, 
  Utensils, 
  Tag,
  DollarSign 
} from "lucide-react";
import { cn, formatCurrency, formatDateShort } from "@/lib/utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { BarChartComponent } from "@/components/ui/chart";

export default function Expenses() {
  const [isAddingExpense, setIsAddingExpense] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [timeFilter, setTimeFilter] = useState<string>("all");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch expenses and gigs
  const { data: expenses, isLoading, error } = useQuery<Expense[]>({
    queryKey: ["/api/expenses"],
  });

  const { data: gigs } = useQuery<Gig[]>({
    queryKey: ["/api/gigs"],
  });

  // Delete expense mutation
  const deleteExpenseMutation = useMutation({
    mutationFn: async (expenseId: number) => {
      return apiRequest("DELETE", `/api/expenses/${expenseId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/expense-categories"] });
      toast({
        title: "Expense deleted",
        description: "The expense has been deleted successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error deleting expense",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Calculate monthly expenses for chart
  const monthlyExpenseData = React.useMemo(() => {
    if (!expenses) return [];
    
    const now = new Date();
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    
    // Get current month and 5 months back
    const monthsData = Array(6).fill(0).map((_, index) => {
      const month = (now.getMonth() - (5 - index) + 12) % 12;
      const year = now.getFullYear() - (month > now.getMonth() ? 1 : 0);
      
      return {
        month: month,
        year: year,
        name: `${monthNames[month]} ${year !== now.getFullYear() ? year : ''}`,
        total: 0
      };
    });
    
    // Calculate totals per month
    expenses.forEach(expense => {
      const expenseDate = new Date(expense.date);
      const expenseMonth = expenseDate.getMonth();
      const expenseYear = expenseDate.getFullYear();
      
      const monthData = monthsData.find(m => m.month === expenseMonth && m.year === expenseYear);
      if (monthData) {
        monthData.total += expense.amount;
      }
    });
    
    return monthsData;
  }, [expenses]);

  // Calculate categories for chart
  const categoryData = React.useMemo(() => {
    if (!expenses) return [];
    
    const categories: Record<string, number> = {
      travel: 0,
      equipment: 0,
      lodging: 0,
      food: 0,
      other: 0
    };
    
    expenses.forEach(expense => {
      categories[expense.category] += expense.amount;
    });
    
    return Object.entries(categories).map(([category, amount]) => ({
      name: category.charAt(0).toUpperCase() + category.slice(1),
      total: amount
    }));
  }, [expenses]);

  // Filter and sort expenses
  const filteredExpenses = React.useMemo(() => {
    if (!expenses) return [];

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    
    return expenses.filter((expense) => {
      // Apply search filter
      const matchesSearch =
        searchQuery === "" ||
        expense.title.toLowerCase().includes(searchQuery.toLowerCase());

      // Apply category filter
      const matchesCategory =
        categoryFilter === "all" || expense.category === categoryFilter;
      
      // Apply time filter
      const expenseDate = new Date(expense.date);
      let matchesTimeFilter = true;
      
      if (timeFilter === "month") {
        matchesTimeFilter = expenseDate >= startOfMonth;
      } else if (timeFilter === "year") {
        matchesTimeFilter = expenseDate >= startOfYear;
      }

      return matchesSearch && matchesCategory && matchesTimeFilter;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [expenses, searchQuery, categoryFilter, timeFilter]);

  // Helper to get gig name by ID
  const getGigName = (gigId?: number) => {
    if (!gigId || !gigs) return "—";
    const gig = gigs.find(g => g.id === gigId);
    return gig ? gig.title : "—";
  };

  const handleEditExpense = (expense: Expense) => {
    setEditingExpense(expense);
  };

  const handleDeleteExpense = (expenseId: number) => {
    if (confirm("Are you sure you want to delete this expense?")) {
      deleteExpenseMutation.mutate(expenseId);
    }
  };

  // Get category icon
  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "travel":
        return <PlaneTakeoff className="h-4 w-4" />;
      case "equipment":
        return <Guitar className="h-4 w-4" />;
      case "lodging":
        return <Hotel className="h-4 w-4" />;
      case "food":
        return <Utensils className="h-4 w-4" />;
      default:
        return <Tag className="h-4 w-4" />;
    }
  };

  return (
    <Layout pageTitle="Expenses">
      <div className="mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-semibold">Expenses</h2>
            <p className="text-muted-foreground">
              Track and manage your music-related expenses
            </p>
          </div>
          <Button onClick={() => setIsAddingExpense(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add New Expense
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Monthly Expense Trends */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row justify-between items-center space-y-0 pb-2">
            <h3 className="font-semibold text-lg">Monthly Expense Trends</h3>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="h-60 flex items-center justify-center">
                <p>Loading expense data...</p>
              </div>
            ) : !monthlyExpenseData.length ? (
              <div className="h-60 flex items-center justify-center flex-col">
                <p className="text-muted-foreground">No expense data available</p>
                <p className="text-sm text-muted-foreground">Add expenses to see monthly trends</p>
              </div>
            ) : (
              <BarChartComponent
                data={monthlyExpenseData}
                height={240}
                bars={[
                  { dataKey: "total", fill: "hsl(var(--primary))", name: "Total Expenses" }
                ]}
              />
            )}
          </CardContent>
        </Card>

        {/* Expense by Category */}
        <Card>
          <CardHeader className="flex flex-row justify-between items-center space-y-0 pb-2">
            <h3 className="font-semibold text-lg">Expenses by Category</h3>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="py-4">
                <p>Loading category data...</p>
              </div>
            ) : !categoryData.length ? (
              <div className="py-4">
                <p className="text-muted-foreground">No category data available</p>
              </div>
            ) : (
              <div className="space-y-4">
                {categoryData.map((category, index) => (
                  <div key={index} className="flex items-center">
                    <div className={cn(
                      "p-2 rounded-md mr-3",
                      category.name.toLowerCase() === "travel" ? "bg-primary/10 text-primary" :
                      category.name.toLowerCase() === "equipment" ? "bg-amber-500/10 text-amber-500" :
                      category.name.toLowerCase() === "lodging" ? "bg-destructive/10 text-destructive" :
                      category.name.toLowerCase() === "food" ? "bg-secondary/10 text-secondary" :
                      "bg-accent/10 text-accent"
                    )}>
                      {getCategoryIcon(category.name.toLowerCase())}
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-center">
                        <span className="font-medium">{category.name}</span>
                        <span>{formatCurrency(category.total)}</span>
                      </div>
                      <div className="w-full bg-muted h-2 rounded-full mt-1">
                        <div 
                          className={cn(
                            "h-2 rounded-full",
                            category.name.toLowerCase() === "travel" ? "bg-primary" :
                            category.name.toLowerCase() === "equipment" ? "bg-amber-500" :
                            category.name.toLowerCase() === "lodging" ? "bg-destructive" :
                            category.name.toLowerCase() === "food" ? "bg-secondary" :
                            "bg-accent"
                          )}
                          style={{ 
                            width: `${Math.max(
                              5, 
                              (category.total / Math.max(...categoryData.map(c => c.total))) * 100
                            )}%` 
                          }}
                        ></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="p-4">
          <div className="flex flex-col space-y-3 sm:flex-row sm:space-y-0 sm:space-x-3 justify-between items-start sm:items-center">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search expenses..."
                className="pl-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex space-x-3 w-full sm:w-auto">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="w-36">
                    {categoryFilter === "all"
                      ? "All Categories"
                      : categoryFilter.charAt(0).toUpperCase() +
                        categoryFilter.slice(1)}
                    <ChevronDown className="ml-2 h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setCategoryFilter("all")}>
                    All Categories
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setCategoryFilter("travel")}>
                    Travel
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setCategoryFilter("equipment")}>
                    Equipment
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setCategoryFilter("lodging")}>
                    Lodging
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setCategoryFilter("food")}>
                    Food
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setCategoryFilter("other")}>
                    Other
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="w-32">
                    {timeFilter === "all"
                      ? "All Time"
                      : timeFilter === "month"
                      ? "This Month"
                      : "This Year"}
                    <ChevronDown className="ml-2 h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setTimeFilter("all")}>
                    All Time
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setTimeFilter("month")}>
                    This Month
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setTimeFilter("year")}>
                    This Year
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Tabs defaultValue="list">
            <div className="border-b px-4">
              <TabsList className="w-full justify-start">
                <TabsTrigger value="list" className="flex-1 sm:flex-none">
                  List View
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="list" className="p-1">
              {isLoading ? (
                <div className="flex justify-center items-center py-8">
                  <p>Loading expenses...</p>
                </div>
              ) : error ? (
                <div className="flex justify-center items-center py-8">
                  <p className="text-destructive">Error loading expenses: {(error as Error).message}</p>
                </div>
              ) : filteredExpenses.length === 0 ? (
                <div className="flex flex-col justify-center items-center py-12">
                  <DollarSign className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-1">No expenses found</h3>
                  <p className="text-muted-foreground text-center max-w-md mb-6">
                    {searchQuery || categoryFilter !== "all" || timeFilter !== "all"
                      ? "Try adjusting your filters to see more results."
                      : "You haven't added any expenses yet. Add your first expense to track your spending."}
                  </p>
                  {!searchQuery && categoryFilter === "all" && timeFilter === "all" && (
                    <Button onClick={() => setIsAddingExpense(true)}>
                      <Plus className="mr-2 h-4 w-4" />
                      Add New Expense
                    </Button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Expense</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Associated Gig</TableHead>
                        <TableHead className="w-[80px]">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredExpenses.map((expense) => (
                        <TableRow key={expense.id}>
                          <TableCell>
                            <div className="font-medium">{expense.title}</div>
                            {expense.notes && (
                              <div className="text-sm text-muted-foreground truncate max-w-[200px]">
                                {expense.notes}
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge className={cn(
                              "flex items-center space-x-1 w-fit",
                              expense.category === "travel" ? "bg-primary/10 text-primary hover:bg-primary/20" :
                              expense.category === "equipment" ? "bg-amber-500/10 text-amber-500 hover:bg-amber-500/20" :
                              expense.category === "lodging" ? "bg-destructive/10 text-destructive hover:bg-destructive/20" :
                              expense.category === "food" ? "bg-secondary/10 text-secondary hover:bg-secondary/20" :
                              "bg-accent/10 text-accent hover:bg-accent/20"
                            )}>
                              <span>{getCategoryIcon(expense.category)}</span>
                              <span>{expense.category.charAt(0).toUpperCase() + expense.category.slice(1)}</span>
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              <Calendar className="h-4 w-4 mr-1 text-muted-foreground" />
                              <span>{formatDateShort(expense.date)}</span>
                            </div>
                          </TableCell>
                          <TableCell className="font-medium text-destructive">
                            {formatCurrency(expense.amount)}
                          </TableCell>
                          <TableCell>
                            {expense.gigId ? getGigName(expense.gigId) : "—"}
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreHorizontal className="h-4 w-4" />
                                  <span className="sr-only">Actions</span>
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                <DropdownMenuItem onClick={() => handleEditExpense(expense)}>
                                  <Edit className="mr-2 h-4 w-4" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem 
                                  className="text-destructive focus:text-destructive" 
                                  onClick={() => handleDeleteExpense(expense.id)}
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Add/Edit Expense Modal */}
      <ExpenseForm 
        open={isAddingExpense || !!editingExpense} 
        onOpenChange={(open) => {
          if (!open) {
            setIsAddingExpense(false);
            setEditingExpense(null);
          }
        }}
        defaultValues={editingExpense || undefined}
        expenseId={editingExpense?.id}
      />
    </Layout>
  );
}
