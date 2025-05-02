import { useState } from "react";
import { Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Plus, DollarSign, Filter, Search, Download, ChevronDown,
  Receipt, Calendar, Tag, Trash2, Edit, FileText, AlertCircle,
  Loader2
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { formatCurrency } from "@/lib/utils/currency-utils";
import { formatDate } from "@/lib/utils/date-utils";
import { useToast } from "@/hooks/use-toast";
import { Expense, InsertExpense, Gig } from "@shared/schema";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";

// Category colors for icons
const categoryColors: Record<string, string> = {
  travel: "text-primary bg-primary/10",
  lodging: "text-destructive bg-destructive/10",
  equipment: "text-amber-500 bg-amber-500/10",
  transportation: "text-secondary bg-secondary/10",
  food: "text-accent bg-accent/10",
  marketing: "text-blue-500 bg-blue-500/10",
  merchandise: "text-purple-500 bg-purple-500/10",
  other: "text-muted-foreground bg-muted"
};

// Category icons
const getCategoryIcon = (category: string) => {
  switch (category) {
    case 'travel':
      return <DollarSign className="h-5 w-5" />;
    case 'lodging':
      return <FileText className="h-5 w-5" />;
    case 'equipment':
      return <Receipt className="h-5 w-5" />;
    case 'transportation':
      return <FileText className="h-5 w-5" />;
    case 'food':
      return <Receipt className="h-5 w-5" />;
    case 'marketing':
      return <FileText className="h-5 w-5" />;
    case 'merchandise':
      return <Receipt className="h-5 w-5" />;
    default:
      return <FileText className="h-5 w-5" />;
  }
};

// Expense form schema
const expenseFormSchema = z.object({
  title: z.string().min(2, "Title is required"),
  amount: z.string().refine(val => !isNaN(parseFloat(val)) && parseFloat(val) > 0, {
    message: "Amount must be a positive number",
  }),
  date: z.string().refine(val => !isNaN(Date.parse(val)), {
    message: "Valid date is required",
  }),
  category: z.enum(['travel', 'equipment', 'lodging', 'food', 'marketing', 'transportation', 'merchandise', 'other']),
  gigId: z.number().nullable().optional(),
  notes: z.string().optional(),
  receipt: z.string().optional(),
});

type ExpenseFormValues = z.infer<typeof expenseFormSchema>;

export default function ExpensesPage() {
  const { toast } = useToast();
  const [isAddExpenseModalOpen, setIsAddExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterDate, setFilterDate] = useState("all");
  
  // Fetch expenses
  const { data: expenses, isLoading, isError } = useQuery<Expense[]>({
    queryKey: ["/api/expenses"],
  });
  
  // Fetch gigs for the dropdown
  const { data: gigs } = useQuery<Gig[]>({
    queryKey: ["/api/gigs"],
  });
  
  // Delete expense mutation
  const deleteExpenseMutation = useMutation({
    mutationFn: async (expenseId: number) => {
      await apiRequest("DELETE", `/api/expenses/${expenseId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      toast({
        title: "Expense deleted",
        description: "The expense has been deleted successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to delete expense: ${error.message}`,
        variant: "destructive",
      });
    },
  });
  
  // Create expense mutation
  const createExpenseMutation = useMutation({
    mutationFn: async (data: InsertExpense) => {
      const res = await apiRequest("POST", "/api/expenses", data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Expense added",
        description: "The expense has been added successfully.",
      });
      setIsAddExpenseModalOpen(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to add expense: ${error.message}`,
        variant: "destructive",
      });
    },
  });
  
  // Update expense mutation
  const updateExpenseMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<InsertExpense> }) => {
      const res = await apiRequest("PUT", `/api/expenses/${id}`, data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Expense updated",
        description: "The expense has been updated successfully.",
      });
      setEditingExpense(null);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to update expense: ${error.message}`,
        variant: "destructive",
      });
    },
  });
  
  // Form for adding/editing expenses
  const form = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: {
      title: "",
      amount: "",
      date: new Date().toISOString().split('T')[0],
      category: "other",
      gigId: null,
      notes: "",
      receipt: "",
    },
  });
  
  // Reset form when opening modal
  const handleOpenAddExpenseModal = () => {
    form.reset({
      title: "",
      amount: "",
      date: new Date().toISOString().split('T')[0],
      category: "other",
      gigId: null,
      notes: "",
      receipt: "",
    });
    setIsAddExpenseModalOpen(true);
  };
  
  // Set form values when editing
  const handleEditExpense = (expense: Expense) => {
    form.reset({
      title: expense.title,
      amount: expense.amount.toString(),
      date: new Date(expense.date).toISOString().split('T')[0],
      category: expense.category || "other",
      gigId: expense.gigId || null,
      notes: expense.notes || "",
      receipt: expense.receipt || "",
    });
    setEditingExpense(expense);
  };
  
  // Handle form submission
  const onSubmit = (values: ExpenseFormValues) => {
    const expenseData: InsertExpense = {
      title: values.title,
      amount: parseFloat(values.amount),
      date: values.date,
      category: values.category,
      gigId: values.gigId || null,
      notes: values.notes || null,
      receipt: values.receipt || null,
    };
    
    if (editingExpense) {
      updateExpenseMutation.mutate({ id: editingExpense.id, data: expenseData });
    } else {
      createExpenseMutation.mutate(expenseData);
    }
  };
  
  // Handle expense deletion
  const handleDeleteExpense = (expenseId: number) => {
    if (confirm("Are you sure you want to delete this expense?")) {
      deleteExpenseMutation.mutate(expenseId);
    }
  };
  
  // Filter expenses
  const filteredExpenses = expenses?.filter(expense => {
    // Search filter
    const matchesSearch = 
      searchQuery === "" || 
      expense.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      expense.notes?.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Category filter
    const matchesCategory = 
      filterCategory === "all" || 
      expense.category === filterCategory;
    
    // Date filter
    let matchesDate = true;
    const expenseDate = new Date(expense.date);
    const today = new Date();
    
    if (filterDate === "thisMonth") {
      const currentMonth = today.getMonth();
      const currentYear = today.getFullYear();
      matchesDate = 
        expenseDate.getMonth() === currentMonth && 
        expenseDate.getFullYear() === currentYear;
    } else if (filterDate === "last30Days") {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(today.getDate() - 30);
      matchesDate = expenseDate >= thirtyDaysAgo;
    } else if (filterDate === "thisYear") {
      matchesDate = expenseDate.getFullYear() === today.getFullYear();
    }
    
    return matchesSearch && matchesCategory && matchesDate;
  });
  
  // Calculate total expenses
  const totalExpenses = filteredExpenses?.reduce((sum, expense) => sum + Number(expense.amount), 0) || 0;
  
  // Get expenses by category for the chart
  const expensesByCategory = filteredExpenses?.reduce((acc: Record<string, number>, expense) => {
    const category = expense.category || 'other';
    acc[category] = (acc[category] || 0) + Number(expense.amount);
    return acc;
  }, {} as Record<string, number>) || {};
  
  // Group expenses by month for the chart
  const expensesByMonth = filteredExpenses?.reduce((acc: Record<string, number>, expense) => {
    const date = new Date(expense.date);
    const monthYear = `${date.toLocaleString('default', { month: 'short' })} ${date.getFullYear()}`;
    acc[monthYear] = (acc[monthYear] || 0) + Number(expense.amount);
    return acc;
  }, {} as Record<string, number>) || {};
  
  return (
    <DashboardLayout title="Expenses">
      {/* Header section with Add Expense button */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <h1 className="text-2xl font-semibold">Track Your Expenses</h1>
        <div className="flex mt-4 md:mt-0 space-x-2">
          <Button variant="outline">
            <Download className="mr-2 h-4 w-4" /> Export
          </Button>
          <Button onClick={handleOpenAddExpenseModal}>
            <Plus className="mr-2 h-4 w-4" /> Add Expense
          </Button>
        </div>
      </div>
      
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <div className="bg-primary/10 p-2 rounded-full">
                <DollarSign className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Expenses</p>
                <p className="text-2xl font-semibold">{formatCurrency(totalExpenses)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <div className="bg-secondary/10 p-2 rounded-full">
                <Receipt className="h-5 w-5 text-secondary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Expenses Count</p>
                <p className="text-2xl font-semibold">{filteredExpenses?.length || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <div className="bg-accent/10 p-2 rounded-full">
                <Calendar className="h-5 w-5 text-accent" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Date Range</p>
                <p className="text-lg font-semibold">
                  {filterDate === "all" ? "All Time" :
                   filterDate === "thisMonth" ? "This Month" :
                   filterDate === "last30Days" ? "Last 30 Days" :
                   "This Year"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Filters and Search */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input 
            placeholder="Search expenses..." 
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        <Select 
          value={filterCategory} 
          onValueChange={setFilterCategory}
        >
          <SelectTrigger>
            <SelectValue placeholder="Filter by category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            <SelectItem value="travel">Travel</SelectItem>
            <SelectItem value="equipment">Equipment</SelectItem>
            <SelectItem value="lodging">Lodging</SelectItem>
            <SelectItem value="food">Food</SelectItem>
            <SelectItem value="marketing">Marketing</SelectItem>
            <SelectItem value="transportation">Transportation</SelectItem>
            <SelectItem value="merchandise">Merchandise</SelectItem>
            <SelectItem value="other">Other</SelectItem>
          </SelectContent>
        </Select>
        
        <Select 
          value={filterDate} 
          onValueChange={setFilterDate}
        >
          <SelectTrigger>
            <SelectValue placeholder="Filter by date" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Time</SelectItem>
            <SelectItem value="thisMonth">This Month</SelectItem>
            <SelectItem value="last30Days">Last 30 Days</SelectItem>
            <SelectItem value="thisYear">This Year</SelectItem>
          </SelectContent>
        </Select>
      </div>
      
      {/* Expenses List */}
      <Card className="mt-6">
        <CardHeader className="pb-2">
          <CardTitle>Expense Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          {/* Loading State */}
          {isLoading && (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center justify-between p-4 border-b">
                  <div className="flex items-center space-x-4">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div>
                      <Skeleton className="h-5 w-40 mb-1" />
                      <Skeleton className="h-4 w-24" />
                    </div>
                  </div>
                  <Skeleton className="h-6 w-20" />
                </div>
              ))}
            </div>
          )}
          
          {/* Error State */}
          {isError && (
            <Alert variant="destructive" className="my-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                There was an error loading your expenses. Please try again later.
              </AlertDescription>
            </Alert>
          )}
          
          {/* Empty State */}
          {!isLoading && filteredExpenses?.length === 0 && (
            <div className="text-center py-12">
              <Receipt className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No expenses found</h3>
              <p className="text-muted-foreground mb-4">
                {searchQuery || filterCategory !== "all" || filterDate !== "all"
                  ? "Try adjusting your filters or search query."
                  : "You haven't recorded any expenses yet."}
              </p>
              {!searchQuery && filterCategory === "all" && filterDate === "all" && (
                <Button onClick={handleOpenAddExpenseModal}>
                  <Plus className="mr-2 h-4 w-4" /> Add Your First Expense
                </Button>
              )}
            </div>
          )}
          
          {/* Expense List */}
          {!isLoading && filteredExpenses && filteredExpenses.length > 0 && (
            <div className="space-y-4">
              {filteredExpenses.map((expense) => {
                const category = expense.category || 'other';
                const colorClass = categoryColors[category];
                const expenseDate = formatDate(expense.date);
                const amount = formatCurrency(Number(expense.amount));
                
                // Find associated gig if any
                const associatedGig = expense.gigId 
                  ? gigs?.find(gig => gig.id === expense.gigId) 
                  : null;
                
                return (
                  <div 
                    key={expense.id} 
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border-b hover:bg-muted/30 transition-colors cursor-pointer"
                    onClick={() => {
                      // Navigate to the expense detail page
                      window.location.href = `/expenses/${expense.id}`;
                    }}
                  >
                    <div className="flex items-start sm:items-center space-x-4">
                      <div className={`p-3 rounded-full ${colorClass}`}>
                        {getCategoryIcon(category)}
                      </div>
                      <div>
                        <p className="font-medium">{expense.title}</p>
                        <div className="flex flex-col sm:flex-row sm:items-center text-xs text-muted-foreground mt-1 space-y-1 sm:space-y-0 sm:space-x-2">
                          <div className="flex items-center">
                            <Calendar className="h-3 w-3 mr-1" />
                            {expenseDate}
                          </div>
                          <div className="flex items-center">
                            <Tag className="h-3 w-3 mr-1" />
                            {category.charAt(0).toUpperCase() + category.slice(1)}
                          </div>
                          {associatedGig && (
                            <Badge variant="outline" className="text-xs">
                              {associatedGig.title}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center mt-4 sm:mt-0">
                      <span className="font-semibold text-destructive mr-4">{amount}</span>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation(); // Prevent navigation when clicking the dropdown
                            }}
                          >
                            <ChevronDown className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={(e) => {
                            e.stopPropagation(); // Prevent navigation when clicking menu items
                            handleEditExpense(expense);
                          }}>
                            <Edit className="h-4 w-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => {
                            e.stopPropagation(); // Prevent navigation when clicking menu items
                            handleDeleteExpense(expense.id);
                          }} className="text-destructive">
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
      
      {/* Add/Edit Expense Modal */}
      <Dialog 
        open={isAddExpenseModalOpen || Boolean(editingExpense)} 
        onOpenChange={(open) => {
          if (!open) {
            setIsAddExpenseModalOpen(false);
            setEditingExpense(null);
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingExpense ? "Edit Expense" : "Add New Expense"}
            </DialogTitle>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Flight to New York" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
                          $
                        </span>
                        <Input placeholder="0.00" className="pl-7" {...field} />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="travel">Travel</SelectItem>
                        <SelectItem value="equipment">Equipment</SelectItem>
                        <SelectItem value="lodging">Lodging</SelectItem>
                        <SelectItem value="food">Food</SelectItem>
                        <SelectItem value="marketing">Marketing</SelectItem>
                        <SelectItem value="transportation">Transportation</SelectItem>
                        <SelectItem value="merchandise">Merchandise</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="gigId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Associated Gig (Optional)</FormLabel>
                    <Select
                      value={field.value?.toString() || "none"}
                      onValueChange={(value) => field.onChange(value !== "none" ? parseInt(value) : null)}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="None" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {gigs?.map((gig) => (
                          <SelectItem key={gig.id} value={gig.id.toString()}>
                            {gig.title} {gig.date && `(${formatDate(gig.date)})`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes (Optional)</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Add any additional details..." 
                        className="resize-none"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsAddExpenseModalOpen(false);
                    setEditingExpense(null);
                  }}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  disabled={createExpenseMutation.isPending || updateExpenseMutation.isPending}
                >
                  {(createExpenseMutation.isPending || updateExpenseMutation.isPending) && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {editingExpense ? "Update" : "Save"} Expense
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
