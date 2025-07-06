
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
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
  DollarSign,
  Calendar,
  ChevronRight,
  Star,
  Zap,
} from "lucide-react";

// Types for our budget data
interface BudgetGoal {
  id: number;
  name: string;
  targetAmount: number;
  currentAmount: number;
  category: string;
  endDate: string;
  priority: 'high' | 'medium' | 'low';
  color: string;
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
    priority: 'high',
    color: '#8B5CF6'
  },
  {
    id: 2,
    name: "Recording Session",
    targetAmount: 2000,
    currentAmount: 500,
    category: "Studio",
    endDate: "2025-07-20",
    priority: 'medium',
    color: '#06B6D4'
  },
  {
    id: 3,
    name: "Tour Van",
    targetAmount: 5000,
    currentAmount: 2800,
    category: "Transportation",
    endDate: "2026-01-10",
    priority: 'high',
    color: '#10B981'
  },
];

// Quick Goal Templates
const GOAL_TEMPLATES = [
  { name: "New Guitar", amount: 1200, category: "Equipment", icon: "🎸" },
  { name: "Studio Time", amount: 800, category: "Recording", icon: "🎵" },
  { name: "Tour Van", amount: 5000, category: "Transport", icon: "🚐" },
  { name: "Merch Inventory", amount: 2000, category: "Business", icon: "👕" },
  { name: "Equipment Upgrade", amount: 1500, category: "Equipment", icon: "🔧" },
  { name: "Marketing Campaign", amount: 1000, category: "Promotion", icon: "📢" },
];

// Mobile Goal Card Component
function MobileGoalCard({ goal }: { goal: BudgetGoal }) {
  const progress = Math.round((goal.currentAmount / goal.targetAmount) * 100);
  const remaining = goal.targetAmount - goal.currentAmount;
  const daysLeft = Math.max(0, Math.ceil((new Date(goal.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)));
  
  return (
    <Card className="border-l-4 hover:shadow-md transition-shadow" style={{ borderLeftColor: goal.color }}>
      <CardContent className="p-4">
        <div className="flex justify-between items-start mb-3">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold text-base">{goal.name}</h3>
              {goal.priority === 'high' && (
                <Badge variant="destructive" className="text-xs">High</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">{goal.category}</p>
          </div>
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <Pencil className="h-3 w-3" />
            </Button>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <Plus className="h-3 w-3" />
            </Button>
          </div>
        </div>
        
        <div className="space-y-3">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-medium">{formatCurrency(goal.currentAmount)}</span>
              <span className="text-muted-foreground">{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" style={{ background: `${goal.color}20` }} />
          </div>
          
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Target: {formatCurrency(goal.targetAmount)}</span>
            <span>{daysLeft} days left</span>
          </div>
          
          <div className="flex items-center justify-between pt-2 border-t">
            <div className="text-sm">
              <span className="text-muted-foreground">Need: </span>
              <span className="font-medium">{formatCurrency(remaining)}</span>
            </div>
            <Button size="sm" className="h-8" style={{ backgroundColor: goal.color }}>
              Add Funds
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Quick Add Goal Sheet Component
function QuickAddGoalSheet({ 
  open, 
  onOpenChange 
}: { 
  open: boolean, 
  onOpenChange: (open: boolean) => void 
}) {
  const [selectedTemplate, setSelectedTemplate] = useState<typeof GOAL_TEMPLATES[0] | null>(null);
  const [customGoal, setCustomGoal] = useState({
    name: '',
    amount: '',
    category: '',
    endDate: ''
  });

  const handleTemplateSelect = (template: typeof GOAL_TEMPLATES[0]) => {
    setSelectedTemplate(template);
    setCustomGoal({
      name: template.name,
      amount: template.amount.toString(),
      category: template.category,
      endDate: ''
    });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[85vh]">
        <SheetHeader>
          <SheetTitle>Add New Goal</SheetTitle>
          <SheetDescription>
            Choose a template or create a custom goal
          </SheetDescription>
        </SheetHeader>
        
        <div className="space-y-6 mt-6">
          <div>
            <h3 className="font-medium mb-3">Quick Templates</h3>
            <div className="grid grid-cols-2 gap-3">
              {GOAL_TEMPLATES.map((template, index) => (
                <Button
                  key={index}
                  variant={selectedTemplate?.name === template.name ? "default" : "outline"}
                  className="h-auto p-3 flex-col items-start"
                  onClick={() => handleTemplateSelect(template)}
                >
                  <div className="flex items-center gap-2 w-full">
                    <span className="text-lg">{template.icon}</span>
                    <div className="text-left flex-1">
                      <div className="font-medium text-sm">{template.name}</div>
                      <div className="text-xs opacity-70">{formatCurrency(template.amount)}</div>
                    </div>
                  </div>
                </Button>
              ))}
            </div>
          </div>
          
          <div className="space-y-4">
            <h3 className="font-medium">Goal Details</h3>
            
            <div className="space-y-3">
              <div>
                <Label htmlFor="goal-name">Goal Name</Label>
                <Input
                  id="goal-name"
                  value={customGoal.name}
                  onChange={(e) => setCustomGoal(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., New Guitar"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="goal-amount">Target Amount</Label>
                  <Input
                    id="goal-amount"
                    type="number"
                    value={customGoal.amount}
                    onChange={(e) => setCustomGoal(prev => ({ ...prev, amount: e.target.value }))}
                    placeholder="1200"
                  />
                </div>
                <div>
                  <Label htmlFor="goal-category">Category</Label>
                  <Input
                    id="goal-category"
                    value={customGoal.category}
                    onChange={(e) => setCustomGoal(prev => ({ ...prev, category: e.target.value }))}
                    placeholder="Equipment"
                  />
                </div>
              </div>
              
              <div>
                <Label htmlFor="goal-date">Target Date</Label>
                <Input
                  id="goal-date"
                  type="date"
                  value={customGoal.endDate}
                  onChange={(e) => setCustomGoal(prev => ({ ...prev, endDate: e.target.value }))}
                />
              </div>
            </div>
          </div>
          
          <div className="flex gap-3 pt-4">
            <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button className="flex-1">
              Create Goal
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

// Quick Add Funds Sheet Component
function QuickAddFundsSheet({ 
  open, 
  onOpenChange 
}: { 
  open: boolean, 
  onOpenChange: (open: boolean) => void 
}) {
  const [amount, setAmount] = useState('');
  const [selectedGoal, setSelectedGoal] = useState<BudgetGoal | null>(null);

  const quickAmounts = [10, 25, 50, 100, 200, 500];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[80vh]">
        <SheetHeader>
          <SheetTitle>Add Funds to Goal</SheetTitle>
          <SheetDescription>
            Select a goal and add money you've saved
          </SheetDescription>
        </SheetHeader>
        
        <div className="space-y-6 mt-6">
          <div>
            <h3 className="font-medium mb-3">Select Goal</h3>
            <div className="space-y-2">
              {MOCK_BUDGET_GOALS.map((goal) => (
                <Button
                  key={goal.id}
                  variant={selectedGoal?.id === goal.id ? "default" : "outline"}
                  className="w-full h-auto p-3 justify-start"
                  onClick={() => setSelectedGoal(goal)}
                >
                  <div className="flex items-center gap-3 w-full">
                    <div 
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: goal.color }}
                    />
                    <div className="text-left flex-1">
                      <div className="font-medium">{goal.name}</div>
                      <div className="text-sm text-muted-foreground">
                        {formatCurrency(goal.currentAmount)} / {formatCurrency(goal.targetAmount)}
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4" />
                  </div>
                </Button>
              ))}
            </div>
          </div>
          
          <div>
            <h3 className="font-medium mb-3">Amount to Add</h3>
            <div className="grid grid-cols-3 gap-2 mb-4">
              {quickAmounts.map((quickAmount) => (
                <Button
                  key={quickAmount}
                  variant="outline"
                  size="sm"
                  onClick={() => setAmount(quickAmount.toString())}
                  className="h-12"
                >
                  ${quickAmount}
                </Button>
              ))}
            </div>
            
            <div>
              <Label htmlFor="custom-amount">Custom Amount</Label>
              <Input
                id="custom-amount"
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Enter amount"
                className="text-lg h-12"
              />
            </div>
          </div>
          
          <div className="flex gap-3 pt-4">
            <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button className="flex-1" disabled={!selectedGoal || !amount}>
              Add ${amount}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

// Mobile Overview Component
function MobileOverview() {
  const totalTargetAmount = MOCK_BUDGET_GOALS.reduce((sum, goal) => sum + goal.targetAmount, 0);
  const totalCurrentAmount = MOCK_BUDGET_GOALS.reduce((sum, goal) => sum + goal.currentAmount, 0);
  const overallProgress = Math.round((totalCurrentAmount / totalTargetAmount) * 100);
  
  return (
    <Card className="bg-gradient-to-br from-purple-500 to-blue-600 text-white border-0">
      <CardContent className="p-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm">Total Goals Value</p>
              <p className="text-3xl font-bold">{formatCurrency(totalTargetAmount)}</p>
            </div>
            <div className="text-right">
              <p className="text-purple-100 text-sm">Saved So Far</p>
              <p className="text-xl font-semibold">{formatCurrency(totalCurrentAmount)}</p>
            </div>
          </div>
          
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Overall Progress</span>
              <span className="font-medium">{overallProgress}%</span>
            </div>
            <Progress value={overallProgress} className="h-2 bg-white/20" />
          </div>
          
          <div className="grid grid-cols-3 gap-4 pt-2">
            <div className="text-center">
              <p className="text-2xl font-bold">{MOCK_BUDGET_GOALS.length}</p>
              <p className="text-xs text-purple-100">Active Goals</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{MOCK_BUDGET_GOALS.filter(g => g.priority === 'high').length}</p>
              <p className="text-xs text-purple-100">High Priority</p>
            </div>
            <div className="text-center">
              <p className="font-bold text-[22px]">
                {formatCurrency(totalTargetAmount - totalCurrentAmount).replace('$', '$')}
              </p>
              <p className="text-xs text-purple-100">Remaining</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Quick Actions Component
function QuickActions({ onAddGoal, onAddFunds }: { onAddGoal: () => void, onAddFunds: () => void }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Button 
        onClick={onAddGoal}
        className="h-20 flex-col gap-2 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700"
      >
        <Target className="h-6 w-6" />
        <span className="text-sm font-medium">New Goal</span>
      </Button>
      
      <Button 
        onClick={onAddFunds}
        variant="outline"
        className="h-20 flex-col gap-2 border-purple-200 hover:bg-purple-50"
      >
        <DollarSign className="h-6 w-6 text-purple-600" />
        <span className="text-sm font-medium text-purple-600">Add Funds</span>
      </Button>
    </div>
  );
}

// Main Budget Page Component
export default function BudgetPage() {
  const [openAddGoal, setOpenAddGoal] = useState(false);
  const [openAddFunds, setOpenAddFunds] = useState(false);
  
  return (
    <DashboardLayout title="Budget & Goals">
      <div className="space-y-6 pb-20">
        {/* Mobile Header */}
        <div className="space-y-4">
          <div>
            <h1 className="text-2xl font-bold">Budget & Goals</h1>
            <p className="text-muted-foreground text-sm">
              Track your financial goals and save for what matters
            </p>
          </div>
          
          <MobileOverview />
        </div>
        
        {/* Quick Actions */}
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Quick Actions</h2>
          <QuickActions 
            onAddGoal={() => setOpenAddGoal(true)}
            onAddFunds={() => setOpenAddFunds(true)}
          />
        </div>
        
        {/* Active Goals */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Your Goals</h2>
            <Badge variant="secondary" className="text-xs">
              {MOCK_BUDGET_GOALS.length} active
            </Badge>
          </div>
          
          <div className="space-y-3">
            {MOCK_BUDGET_GOALS.map((goal) => (
              <MobileGoalCard key={goal.id} goal={goal} />
            ))}
          </div>
        </div>
        
        {/* Goal Tips */}
        <Card className="bg-gradient-to-r from-yellow-50 to-orange-50 border-yellow-200">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="bg-yellow-100 p-2 rounded-full">
                <Star className="h-4 w-4 text-yellow-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-medium text-yellow-800 mb-1">Pro Tip</h3>
                <p className="text-sm text-yellow-700">
                  Set aside a small amount each week. Even $25 weekly adds up to $1,300 per year!
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Add Goal Sheet */}
      <QuickAddGoalSheet
        open={openAddGoal}
        onOpenChange={setOpenAddGoal}
      />
      
      {/* Add Funds Sheet */}
      <QuickAddFundsSheet
        open={openAddFunds}
        onOpenChange={setOpenAddFunds}
      />
    </DashboardLayout>
  );
}
