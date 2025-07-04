
import { useState } from "react";
import { Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Plus, DollarSign, Filter, Search, Download, ChevronDown,
  Receipt, Calendar, Tag, Trash2, Edit, FileText, AlertCircle,
  Loader2, Camera, PlusCircle, TrendingDown, Clock, ArrowRight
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
  travel: "text-blue-600 bg-blue-100",
  lodging: "text-purple-600 bg-purple-100",
  equipment: "text-amber-600 bg-amber-100",
  transportation: "text-green-600 bg-green-100",
  food: "text-orange-600 bg-orange-100",
  marketing: "text-pink-600 bg-pink-100",
  merchandise: "text-indigo-600 bg-indigo-100",
  other: "text-gray-600 bg-gray-100"
};

// Category icons
const getCategoryIcon = (category: string) => {
  switch (category) {
    case 'travel':
      return <DollarSign className="h-4 w-4" />;
    case 'lodging':
      return <FileText className="h-4 w-4" />;
    case 'equipment':
      return <Receipt className="h-4 w-4" />;
    case 'transportation':
      return <FileText className="h-4 w-4" />;
    case 'food':
      return <Receipt className="h-4 w-4" />;
    case 'marketing':
      return <FileText className="h-4 w-4" />;
    case 'merchandise':
      return <Receipt className="h-4 w-4" />;
    default:
      return <FileText className="h-4 w-4" />;
  }
};

// Quick expense categories for mobile
const quickCategories = [
  { id: 'travel', name: 'Travel', icon: '✈️' },
  { id: 'food', name: 'Food', icon: '🍕' },
  { id: 'equipment', name: 'Equipment', icon: '🎸' },
  { id: 'transportation', name: 'Transport', icon: '🚗' },
];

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
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterDate, setFilterDate] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  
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
      setIsQuickAddOpen(false);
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

  // Quick add form
  const quickForm = useForm<ExpenseFormValues>({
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

  // Quick add with category
  const handleQuickAdd = (category: string) => {
    quickForm.reset({
      title: "",
      amount: "",
      date: new Date().toISOString().split('T')[0],
      category: category as any,
      gigId: null,
      notes: "",
      receipt: "",
    });
    setIsQuickAddOpen(true);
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

  // Handle quick form submission
  const onQuickSubmit = (values: ExpenseFormValues) => {
    const expenseData: InsertExpense = {
      title: values.title,
      amount: parseFloat(values.amount),
      date: values.date,
      category: values.category,
      gigId: values.gigId || null,
      notes: values.notes || null,
      receipt: values.receipt || null,
    };
    
    createExpenseMutation.mutate(expenseData);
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
  
  return (
    <DashboardLayout title="Expenses">
      {/* Mobile-First Header with Value Display */}
      <div className="space-y-4 mb-6">
        <div className="text-center md:text-left">
          <h1 className="text-xl md:text-2xl font-semibold mb-2">Your Expenses</h1>
          <div className="bg-gradient-to-r from-red-500 to-pink-600 rounded-xl p-4 md:p-6 text-white">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-red-100 text-sm">Total This Month</p>
                <p className="text-2xl md:text-3xl font-bold">{formatCurrency(totalExpenses)}</p>
              </div>
              <div className="bg-white/20 p-2 rounded-lg">
                <TrendingDown className="h-5 w-5 md:h-6 md:w-6" />
              </div>
            </div>
            <div className="flex items-center text-sm text-red-100">
              <Clock className="h-4 w-4 mr-1" />
              <span>{filteredExpenses?.length || 0} expenses tracked</span>
            </div>
          </div>
        </div>

        {/* Quick Add Categories - Mobile Optimized */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {quickCategories.map((category) => (
            <Card 
              key={category.id}
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => handleQuickAdd(category.id)}
            >
              <CardContent className="p-3 text-center">
                <div className="text-2xl mb-1">{category.icon}</div>
                <p className="text-xs font-medium">{category.name}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Mobile Action Buttons */}
        <div className="flex gap-2">
          <Button 
            onClick={() => setIsQuickAddOpen(true)} 
            className="flex-1"
          >
            <PlusCircle className="mr-2 h-4 w-4" />
            Quick Add
          </Button>
          <Button 
            variant="outline" 
            onClick={handleOpenAddExpenseModal}
            className="flex-1"
          >
            <Plus className="mr-2 h-4 w-4" />
            Detailed
          </Button>
          <Button 
            variant="outline"
            size="icon"
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter className="h-4 w-4" />
          </Button>
        </div>

        {/* Collapsible Filters */}
        {showFilters && (
          <div className="space-y-3 p-4 bg-muted/30 rounded-lg">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input 
                placeholder="Search expenses..." 
                className="pl-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="Category" />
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
              
              <Select value={filterDate} onValueChange={setFilterDate}>
                <SelectTrigger>
                  <SelectValue placeholder="Date" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Time</SelectItem>
                  <SelectItem value="thisMonth">This Month</SelectItem>
                  <SelectItem value="last30Days">Last 30 Days</SelectItem>
                  <SelectItem value="thisYear">This Year</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}
      </div>
      
      {/* Expenses List - Mobile Optimized */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Recent Expenses</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {/* Loading State */}
          {isLoading && (
            <div className="space-y-3 p-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center space-x-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-32 mb-1" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                  <Skeleton className="h-4 w-16" />
                </div>
              ))}
            </div>
          )}
          
          {/* Error State */}
          {isError && (
            <Alert variant="destructive" className="m-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                There was an error loading your expenses. Please try again later.
              </AlertDescription>
            </Alert>
          )}
          
          {/* Empty State */}
          {!isLoading && filteredExpenses?.length === 0 && (
            <div className="text-center py-12 px-4">
              <Receipt className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No expenses found</h3>
              <p className="text-muted-foreground mb-4 text-sm">
                {searchQuery || filterCategory !== "all" || filterDate !== "all"
                  ? "Try adjusting your filters or search query."
                  : "Start tracking your expenses to see them here."}
              </p>
              {!searchQuery && filterCategory === "all" && filterDate === "all" && (
                <Button onClick={() => setIsQuickAddOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" /> Add Your First Expense
                </Button>
              )}
            </div>
          )}
          
          {/* Expense List - Mobile Optimized */}
          {!isLoading && filteredExpenses && filteredExpenses.length > 0 && (
            <div className="divide-y">
              {filteredExpenses.map((expense) => {
                const category = expense.category || 'other';
                const colorClass = categoryColors[category];
                const expenseDate = formatDate(expense.date);
                const amount = formatCurrency(Number(expense.amount));
                
                return (
                  <div 
                    key={expense.id} 
                    className="flex items-center p-4 hover:bg-muted/30 transition-colors"
                  >
                    <div className={`p-2 rounded-lg mr-3 ${colorClass}`}>
                      {getCategoryIcon(category)}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{expense.title}</p>
                      <div className="flex items-center text-xs text-muted-foreground mt-1">
                        <span className="capitalize">{category}</span>
                        <span className="mx-1">•</span>
                        <span>{expenseDate}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <span className="font-semibold text-destructive text-sm">{amount}</span>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <ChevronDown className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleEditExpense(expense)}>
                            <Edit className="h-4 w-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDeleteExpense(expense.id)} className="text-destructive">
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

      {/* Quick Add Modal */}
      <Dialog open={isQuickAddOpen} onOpenChange={setIsQuickAddOpen}>
        <DialogContent className="max-w-sm mx-4">
          <DialogHeader>
            <DialogTitle>Quick Add Expense</DialogTitle>
          </DialogHeader>
          
          <Form {...quickForm}>
            <form onSubmit={quickForm.handleSubmit(onQuickSubmit)} className="space-y-4">
              <FormField
                control={quickForm.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>What did you buy?</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Coffee, Uber ride" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={quickForm.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
                          $
                        </span>
                        <Input 
                          placeholder="0.00" 
                          className="pl-7 text-lg"
                          type="number"
                          step="0.01"
                          {...field} 
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={quickForm.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="travel">✈️ Travel</SelectItem>
                        <SelectItem value="food">🍕 Food</SelectItem>
                        <SelectItem value="equipment">🎸 Equipment</SelectItem>
                        <SelectItem value="transportation">🚗 Transportation</SelectItem>
                        <SelectItem value="lodging">🏨 Lodging</SelectItem>
                        <SelectItem value="marketing">📢 Marketing</SelectItem>
                        <SelectItem value="merchandise">👕 Merchandise</SelectItem>
                        <SelectItem value="other">📝 Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="flex space-x-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsQuickAddOpen(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  disabled={createExpenseMutation.isPending}
                  className="flex-1"
                >
                  {createExpenseMutation.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Add Expense
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      {/* Detailed Add/Edit Expense Modal */}
      <Dialog 
        open={isAddExpenseModalOpen || Boolean(editingExpense)} 
        onOpenChange={(open) => {
          if (!open) {
            setIsAddExpenseModalOpen(false);
            setEditingExpense(null);
          }
        }}
      >
        <DialogContent className="max-w-md mx-4">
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
