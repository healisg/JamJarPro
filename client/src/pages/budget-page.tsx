import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { formatCurrency } from "@/lib/utils";
import { 
  PiggyBank, 
  Plus, 
  Pencil, 
  Trash2, 
  Target, 
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

// Types for our budget data
interface BudgetGoal {
  id: number;
  name: string;
  targetAmount: number;
  currentAmount: number;
  category: string;
  endDate: string; // ISO date string
}

// Mock data for initial display
const MOCK_BUDGET_GOALS: BudgetGoal[] = [
  {
    id: 1,
    name: "New Guitar",
    targetAmount: 1200,
    currentAmount: 850,
    category: "Equipment",
    endDate: "2025-09-15",
  },
  {
    id: 2,
    name: "Recording Session",
    targetAmount: 2000,
    currentAmount: 500,
    category: "Studio",
    endDate: "2025-07-20",
  },
  {
    id: 3,
    name: "Tour Van",
    targetAmount: 5000,
    currentAmount: 2800,
    category: "Transportation",
    endDate: "2026-01-10",
  },
];

// Sample income/expense data
const FINANCIAL_DATA = [
  { name: "Jan", income: 3200, expenses: 2400 },
  { name: "Feb", income: 2800, expenses: 2100 },
  { name: "Mar", income: 3500, expenses: 2300 },
  { name: "Apr", income: 4100, expenses: 2600 },
  { name: "May", income: 3800, expenses: 2500 },
  { name: "Jun", income: 4500, expenses: 2800 },
];

// Sample spending breakdown
const EXPENSE_CATEGORIES = [
  { name: "Gear", value: 35 },
  { name: "Travel", value: 25 },
  { name: "Studio", value: 20 },
  { name: "Marketing", value: 10 },
  { name: "Other", value: 10 },
];

// Chart colors
const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#9e42f5'];

// Budget Goal Card Component
function BudgetGoalCard({ goal }: { goal: BudgetGoal }) {
  const progress = Math.round((goal.currentAmount / goal.targetAmount) * 100);
  const remaining = goal.targetAmount - goal.currentAmount;
  const formattedEndDate = new Date(goal.endDate).toLocaleDateString();
  
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-lg font-medium">{goal.name}</CardTitle>
            <CardDescription>{goal.category}</CardDescription>
          </div>
          <div className="flex space-x-1">
            <Button variant="outline" size="icon" className="h-8 w-8">
              <Pencil className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" className="h-8 w-8">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Progress</span>
              <span className="font-medium">{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
          
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Current</p>
              <p className="font-medium">{formatCurrency(goal.currentAmount)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Target</p>
              <p className="font-medium">{formatCurrency(goal.targetAmount)}</p>
            </div>
          </div>
          
          <div className="flex justify-between items-center text-sm">
            <div>
              <p className="text-muted-foreground">Remaining</p>
              <p className="font-medium">{formatCurrency(remaining)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Due date</p>
              <p className="font-medium">{formattedEndDate}</p>
            </div>
          </div>
          
          <Button className="w-full">Add Funds</Button>
        </div>
      </CardContent>
    </Card>
  );
}

// Create Budget Goal Dialog Component
function CreateBudgetGoalDialog({ 
  open, 
  onOpenChange 
}: { 
  open: boolean, 
  onOpenChange: (open: boolean) => void 
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Create Budget Goal</DialogTitle>
          <DialogDescription>
            Set a new financial goal to track your progress.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="name" className="text-right">
              Name
            </Label>
            <Input id="name" className="col-span-3" placeholder="New Guitar" />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="target" className="text-right">
              Target Amount
            </Label>
            <Input
              id="target"
              type="number"
              className="col-span-3"
              placeholder="1000"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="current" className="text-right">
              Current Amount
            </Label>
            <Input
              id="current"
              type="number"
              className="col-span-3"
              placeholder="0"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="category" className="text-right">
              Category
            </Label>
            <Input
              id="category"
              className="col-span-3"
              placeholder="Equipment"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="date" className="text-right">
              End Date
            </Label>
            <Input
              id="date"
              type="date"
              className="col-span-3"
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="submit">Create Goal</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Budget Overview Component
function BudgetOverview() {
  // Calculate total budget stats based on MOCK_BUDGET_GOALS
  const totalTargetAmount = MOCK_BUDGET_GOALS.reduce((sum, goal) => sum + goal.targetAmount, 0);
  const totalCurrentAmount = MOCK_BUDGET_GOALS.reduce((sum, goal) => sum + goal.currentAmount, 0);
  const totalRemaining = totalTargetAmount - totalCurrentAmount;
  const overallProgress = Math.round((totalCurrentAmount / totalTargetAmount) * 100);
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Budget Overview</CardTitle>
        <CardDescription>Your progress toward all financial goals</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Overall Progress</span>
              <span className="text-sm font-medium">{overallProgress}%</span>
            </div>
            <Progress value={overallProgress} className="h-2" />
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="bg-primary-50 border-primary-100">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-primary" />
                  <span className="text-sm font-medium">Total Goals</span>
                </div>
                <p className="text-2xl font-bold mt-2">{formatCurrency(totalTargetAmount)}</p>
              </CardContent>
            </Card>
            
            <Card className="bg-green-50 border-green-100">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-green-600" />
                  <span className="text-sm font-medium">Saved So Far</span>
                </div>
                <p className="text-2xl font-bold mt-2">{formatCurrency(totalCurrentAmount)}</p>
              </CardContent>
            </Card>
            
            <Card className="bg-blue-50 border-blue-100">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <PiggyBank className="h-5 w-5 text-blue-600" />
                  <span className="text-sm font-medium">Remaining</span>
                </div>
                <p className="text-2xl font-bold mt-2">{formatCurrency(totalRemaining)}</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Financial Charts Component
function FinancialCharts() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Income vs. Expenses</CardTitle>
          <CardDescription>Last 6 months financial trend</CardDescription>
        </CardHeader>
        <CardContent className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={FINANCIAL_DATA}
              margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="name" 
                tick={{ fontSize: 12 }}
              />
              <YAxis 
                tick={{ fontSize: 12 }}
                width={60}
                tickFormatter={(value) => `${value > 999 ? `${value/1000}k` : value}`}
              />
              <Tooltip 
                formatter={(value) => [`${formatCurrency(value as number)}`, '']}
                contentStyle={{ fontSize: '12px' }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="income" name="Income" fill="#4ade80" />
              <Bar dataKey="expenses" name="Expenses" fill="#f87171" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Expense Breakdown</CardTitle>
          <CardDescription>Where your money is going</CardDescription>
        </CardHeader>
        <CardContent className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={EXPENSE_CATEGORIES}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {EXPENSE_CATEGORIES.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => [`${value}%`, 'Percentage']} />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}

// Budget Summary Component
function BudgetSummary() {
  const totalIncome = FINANCIAL_DATA.reduce((sum, month) => sum + month.income, 0);
  const totalExpenses = FINANCIAL_DATA.reduce((sum, month) => sum + month.expenses, 0);
  const savings = totalIncome - totalExpenses;
  const savingsRate = Math.round((savings / totalIncome) * 100);
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Financial Summary</CardTitle>
        <CardDescription>Overview of your income and spending</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="flex flex-col space-y-1.5">
              <span className="text-sm font-medium flex items-center gap-1">
                <ArrowUpRight className="h-4 w-4 text-green-500" />
                Total Income
              </span>
              <span className="text-2xl font-bold">{formatCurrency(totalIncome)}</span>
              <span className="text-xs text-muted-foreground">Last 6 months</span>
            </div>
            
            <div className="flex flex-col space-y-1.5">
              <span className="text-sm font-medium flex items-center gap-1">
                <ArrowDownRight className="h-4 w-4 text-red-500" />
                Total Expenses
              </span>
              <span className="text-2xl font-bold">{formatCurrency(totalExpenses)}</span>
              <span className="text-xs text-muted-foreground">Last 6 months</span>
            </div>
            
            <div className="flex flex-col space-y-1.5">
              <span className="text-sm font-medium">Savings Rate</span>
              <span className="text-2xl font-bold">{savingsRate}%</span>
              <span className="text-xs text-muted-foreground">of total income</span>
            </div>
          </div>
          
          <Separator />
          
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Budget Health</span>
              <span className="text-sm font-medium">{savingsRate >= 20 ? 'Good' : savingsRate >= 10 ? 'Average' : 'Needs Improvement'}</span>
            </div>
            <Progress 
              value={savingsRate > 30 ? 100 : savingsRate * 3.3} 
              className="h-2" 
              color={savingsRate >= 20 ? 'bg-green-500' : savingsRate >= 10 ? 'bg-yellow-500' : 'bg-red-500'}
            />
            <p className="text-xs text-muted-foreground mt-2">
              {savingsRate >= 20 
                ? 'Great job! You\'re on track to meet your financial goals.' 
                : savingsRate >= 10 
                  ? 'You\'re making progress, but there\'s room for improvement.' 
                  : 'Consider reducing expenses or increasing income to improve your savings rate.'}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Main Budget Page Component
export default function BudgetPage() {
  const [openCreateDialog, setOpenCreateDialog] = useState(false);
  const [activeTab, setActiveTab] = useState("goals");
  
  return (
    <DashboardLayout title="Budget">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Budget & Goals</h1>
            <p className="text-muted-foreground">
              Track your financial goals and monitor your budget
            </p>
          </div>
          
          <Button onClick={() => setOpenCreateDialog(true)}>
            <Plus className="mr-2 h-4 w-4" /> New Goal
          </Button>
        </div>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList>
            <TabsTrigger value="goals">Goals</TabsTrigger>
            <TabsTrigger value="overview">Overview</TabsTrigger>
          </TabsList>
          
          <TabsContent value="goals" className="space-y-6">
            <BudgetOverview />
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {MOCK_BUDGET_GOALS.map((goal) => (
                <BudgetGoalCard key={goal.id} goal={goal} />
              ))}
            </div>
          </TabsContent>
          
          <TabsContent value="overview" className="space-y-6">
            <BudgetSummary />
            <FinancialCharts />
          </TabsContent>
        </Tabs>
      </div>
      
      <CreateBudgetGoalDialog
        open={openCreateDialog}
        onOpenChange={setOpenCreateDialog}
      />
    </DashboardLayout>
  );
}