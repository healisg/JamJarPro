import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { analytics } from "@/lib/analytics";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Plus, DollarSign, Filter, Search, Download, ChevronDown,
  Receipt, Calendar, Tag, Trash2, Edit, FileText, AlertCircle,
  Loader2, Camera, PlusCircle, TrendingDown, Clock, ArrowRight,
  BadgeCheck, Car
} from "lucide-react";
import { MileageTab } from "@/components/mileage/mileage-tab";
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
import { MobileExpenseForm } from "@/components/expenses/mobile-expense-form";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Switch } from "@/components/ui/switch";

// Category colors for icons
const categoryColors: Record<string, string> = {
  travel: "text-blue-600 bg-blue-100",
  lodging: "text-purple-600 bg-purple-100",
  equipment: "text-amber-600 bg-amber-100",
  transportation: "text-green-600 bg-green-100",
  food: "text-orange-600 bg-orange-100",
  marketing: "text-pink-600 bg-pink-100",
  merchandise: "text-indigo-600 bg-indigo-100",
  other: "text-muted-foreground bg-muted"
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
  const [expenseToDelete, setExpenseToDelete] = useState<number | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  
  // Track page view
  useEffect(() => {
    analytics.pageView('expenses', 'JamJar Pro - Expenses');
    analytics.trackFeatureUsage('expenses_page');
  }, []);

  // Fetch expenses - with proper authentication handling and explicit queryFn
  const { data: expenses, isLoading, isError, error, refetch } = useQuery<Expense[]>({
    queryKey: ["/api/expenses"],
    queryFn: async () => {
      console.log("Fetching expenses from /api/expenses");
      const res = await fetch("/api/expenses", {
        credentials: "include",
      });
      
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      
      const data = await res.json();
      console.log("Successfully fetched expenses:", data?.length || 0);
      return data;
    },
  });



  // Fetch gigs for the dropdown
  const { data: gigs } = useQuery<Gig[]>({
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

  // Delete expense mutation
  const deleteExpenseMutation = useMutation({
    mutationFn: async (expenseId: number) => {
      await apiRequest("DELETE", `/api/expenses/${expenseId}`);
    },
    onSuccess: async () => {
      console.log("Expense deletion successful, forcing refetch");
      // Force immediate refetch to ensure UI updates
      await refetch();
      queryClient.invalidateQueries({ queryKey: ["/api/stats"], refetchType: 'active' });
      toast({
        title: "Expense deleted",
        description: "The expense has been deleted successfully.",
      });
      setExpenseToDelete(null);
      setIsDeleteDialogOpen(false);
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
    onSuccess: async (data) => {
      console.log("Expense creation successful, forcing refetch");
      // Track expense creation
      analytics.trackExpenseAdded(data.category, !!data.receipt);
      
      // Force immediate refetch to ensure new expense appears
      await refetch();
      queryClient.invalidateQueries({ queryKey: ["/api/stats"], refetchType: 'active' });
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
    onSuccess: async () => {
      console.log("Expense update successful, forcing refetch");
      // Force immediate refetch to ensure UI updates
      await refetch();
      queryClient.invalidateQueries({ queryKey: ["/api/stats"], refetchType: 'active' });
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

  // Toggle tax deductible mutation
  const toggleTaxDeductibleMutation = useMutation({
    mutationFn: async ({ id, taxDeductible }: { id: number; taxDeductible: boolean }) => {
      const res = await apiRequest("PUT", `/api/expenses/${id}/tax-deductible`, { taxDeductible });
      return await res.json();
    },
    onSuccess: async () => {
      await refetch();
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/taxes/summary"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"], refetchType: 'active' });
      toast({
        title: "Tax status updated",
        description: "Expense tax deduction status has been updated.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to update tax status: ${error.message}`,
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

  // Handle form submission - with direct refetch for immediate UI updates
  const handleSubmit = async (data: ExpenseFormValues) => {
    try {
      console.log("Submitting expense form:", data);
      const response = await apiRequest("POST", "/api/expenses", {
        ...data,
        amount: parseFloat(data.amount),
        gigId: data.gigId || null,
      });

      if (response.ok) {
        console.log("Expense form submission successful, forcing refetch");
        // Force immediate refetch to ensure new expense appears
        await refetch();
        queryClient.invalidateQueries({ queryKey: ["/api/stats"], refetchType: 'active' });

        toast({
          title: "Success!",
          description: "Expense added successfully.",
        });

        setIsAddExpenseModalOpen(false);
        form.reset();
      }
    } catch (error) {
      console.error("Expense form submission error:", error);
      toast({
        title: "Error",
        description: "Failed to add expense. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Handle mobile form submission - with direct refetch for immediate UI updates
  const handleMobileSubmit = async (data: any) => {
    try {
      console.log("Submitting mobile expense form:", data);
      // Map receiptUrl to receipt for API compatibility
      const expenseData = {
        ...data,
        receipt: data.receiptUrl || null, // Map receiptUrl to receipt
        gigId: data.gigId || null,
      };
      // Remove receiptUrl since we mapped it to receipt
      delete expenseData.receiptUrl;
      
      console.log("Mapped expense data for API:", expenseData);
      const response = await apiRequest("POST", "/api/expenses", expenseData);

      if (response.ok) {
        console.log("Mobile expense form submission successful, forcing refetch");
        // Force immediate refetch to ensure new expense appears
        await refetch();
        queryClient.invalidateQueries({ queryKey: ["/api/stats"], refetchType: 'active' });

        toast({
          title: "Success!",
          description: "Expense added successfully.",
        });

        setIsAddExpenseModalOpen(false);
        setIsQuickAddOpen(false);
      }
    } catch (error) {
      console.error("Mobile expense form submission error:", error);
      toast({
        title: "Error",
        description: "Failed to add expense. Please try again.",
        variant: "destructive",
      });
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
    setExpenseToDelete(expenseId);
    setIsDeleteDialogOpen(true);
  };

  // Confirm deletion in the dialog
  const confirmExpenseDelete = () => {
    if (expenseToDelete) {
      deleteExpenseMutation.mutate(expenseToDelete);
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
  })?.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());



  // Calculate total expenses
  const totalExpenses = filteredExpenses?.reduce((sum, expense) => sum + Number(expense.amount), 0) || 0;

  const [activeTab, setActiveTab] = useState("expenses");

  return (
    <DashboardLayout title="Expenses">
      {/* Tab Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-0">
        <TabsList className="mb-4 w-full sm:w-auto">
          <TabsTrigger value="expenses" className="flex items-center gap-1.5">
            <Receipt className="h-4 w-4" />
            Expenses
          </TabsTrigger>
          <TabsTrigger value="mileage" className="flex items-center gap-1.5">
            <Car className="h-4 w-4" />
            Mileage
          </TabsTrigger>
        </TabsList>

        <TabsContent value="mileage" className="mt-0">
          <MileageTab />
        </TabsContent>

        <TabsContent value="expenses" className="mt-0">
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
            <div className="text-center py-14 px-4">
              <div className="w-14 h-14 mx-auto mb-4 bg-amber-50 rounded-full flex items-center justify-center">
                <Receipt className="h-7 w-7 text-amber-500" />
              </div>
              <h3 className="text-lg font-semibold mb-2 text-foreground">
                {searchQuery || filterCategory !== "all" || filterDate !== "all"
                  ? "No matching expenses"
                  : "No expenses logged yet"}
              </h3>
              <p className="text-muted-foreground mb-5 text-sm max-w-xs mx-auto leading-relaxed">
                {searchQuery || filterCategory !== "all" || filterDate !== "all"
                  ? "Try adjusting your filters or search to find what you're looking for."
                  : "Every cost you track now means less stress at tax time. Add your first expense to get started."}
              </p>
              {!searchQuery && filterCategory === "all" && filterDate === "all" && (
                <Button className="rounded-full px-6" onClick={() => setIsQuickAddOpen(true)}>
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
                      <Link href={`/expenses/${expense.id}`}>
                        <p className="font-medium text-sm truncate hover:text-primary cursor-pointer transition-colors text-[#337ab7] font-semibold">{expense.title}</p>
                      </Link>
                      <div className="flex items-center text-xs text-muted-foreground mt-1">
                        <span className="capitalize">{category}</span>
                        <span className="mx-1">•</span>
                        <span>{expenseDate}</span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <div className="text-right mr-2">
                        <span className="font-semibold text-destructive text-sm block">{amount}</span>
                        {expense.taxDeductible && (
                          <span className="text-xs text-emerald-600 flex items-center justify-end gap-1">
                            <BadgeCheck className="h-3 w-3" />
                            Tax OK
                          </span>
                        )}
                      </div>
                      <Switch
                        checked={!!expense.taxDeductible}
                        onCheckedChange={(checked) => {
                          toggleTaxDeductibleMutation.mutate({ 
                            id: expense.id, 
                            taxDeductible: checked 
                          });
                        }}
                        disabled={toggleTaxDeductibleMutation.isPending}
                        data-testid={`switch-tax-deductible-${expense.id}`}
                        className="data-[state=checked]:bg-emerald-600"
                      />
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8"
                        onClick={() => handleEditExpense(expense)}
                        data-testid={`button-edit-expense-${expense.id}`}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-red-600 hover:text-red-800"
                        onClick={() => handleDeleteExpense(expense.id)}
                        data-testid={`button-delete-expense-${expense.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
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
                          £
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

      {/* Add/Edit Expense Modal */}
      <MobileExpenseForm 
        open={isAddExpenseModalOpen || Boolean(editingExpense)} 
        onOpenChange={(open) => {
          if (!open) {
            setIsAddExpenseModalOpen(false);
            setEditingExpense(null);
          }
        }}
        onSubmit={handleMobileSubmit}
        defaultValues={editingExpense ? {
          title: editingExpense.title,
          amount: editingExpense.amount.toString(),
          category: editingExpense.category as any,
          date: new Date(editingExpense.date),
          gigId: editingExpense.gigId || undefined,
          notes: editingExpense.notes || "",
          receiptUrl: editingExpense.receipt || "",
        } : undefined}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this expense. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setExpenseToDelete(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmExpenseDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
}