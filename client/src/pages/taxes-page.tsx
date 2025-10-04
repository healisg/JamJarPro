import { useEffect } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  AlertCircle, 
  TrendingUp, 
  TrendingDown, 
  FileText, 
  Calculator,
  CheckCircle,
  DollarSign,
  PieChart as PieChartIcon
} from "lucide-react";
import { formatCurrency } from "@/lib/utils/currency-utils";
import { analytics } from "@/lib/analytics";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";

interface TaxSummary {
  year: number;
  totalIncome: number;
  deductibleExpenses: number;
  netIncome: number;
  taxableIncome: number;
  expensesByCategory: Record<string, number>;
  expenseCount: number;
}

interface QuarterlyEstimate {
  yearToDateIncome: number;
  yearToDateExpenses: number;
  netIncome: number;
  estimatedTaxRate: number;
  estimatedQuarterlyTax: number;
  estimatedAnnualTax: number;
}

// Category colors matching expense categories
const CATEGORY_COLORS: Record<string, string> = {
  travel: '#3b82f6',
  equipment: '#f59e0b',
  lodging: '#8b5cf6',
  transportation: '#10b981',
  food: '#f97316',
  marketing: '#ec4899',
  merchandise: '#6366f1',
  other: '#6b7280'
};

const CATEGORY_LABELS: Record<string, string> = {
  travel: 'Travel',
  equipment: 'Equipment',
  lodging: 'Lodging',
  transportation: 'Transportation',
  food: 'Food & Meals',
  marketing: 'Marketing',
  merchandise: 'Merchandise',
  other: 'Other'
};

export default function TaxesPage() {
  const currentYear = new Date().getFullYear();

  // Track page view
  useEffect(() => {
    analytics.pageView('taxes', 'JamJar Pro - Tax Dashboard');
  }, []);

  // Fetch tax summary
  const { data: taxSummary, isLoading: summaryLoading, isError: summaryError } = useQuery<TaxSummary>({
    queryKey: ["/api/taxes/summary", currentYear],
    queryFn: async () => {
      const res = await fetch(`/api/taxes/summary?year=${currentYear}`, {
        credentials: "include",
      });
      
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      
      return res.json();
    },
  });

  // Fetch quarterly estimate
  const { data: quarterlyEstimate, isLoading: estimateLoading } = useQuery<QuarterlyEstimate>({
    queryKey: ["/api/taxes/quarterly-estimate"],
    queryFn: async () => {
      const res = await fetch("/api/taxes/quarterly-estimate", {
        credentials: "include",
      });
      
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      
      return res.json();
    },
  });

  // Transform expense data for pie chart
  const chartData = taxSummary ? Object.entries(taxSummary.expensesByCategory).map(([category, amount]) => ({
    name: CATEGORY_LABELS[category] || category,
    value: Number(amount),
    color: CATEGORY_COLORS[category] || '#6b7280'
  })) : [];

  // Calculate tax health score (0-100)
  const getTaxHealthScore = () => {
    if (!taxSummary) return 0;
    
    let score = 50; // Base score
    
    // Bonus for having expenses tracked
    if (taxSummary.expenseCount > 0) score += 20;
    if (taxSummary.expenseCount > 10) score += 10;
    
    // Bonus for expense-to-income ratio (good record keeping)
    const expenseRatio = taxSummary.totalIncome > 0 
      ? (taxSummary.deductibleExpenses / taxSummary.totalIncome) 
      : 0;
    if (expenseRatio > 0.1) score += 10;
    if (expenseRatio > 0.2) score += 10;
    
    return Math.min(score, 100);
  };

  const healthScore = getTaxHealthScore();
  const healthColor = healthScore >= 80 ? 'text-emerald-600' : healthScore >= 50 ? 'text-amber-600' : 'text-red-600';
  const healthBg = healthScore >= 80 ? 'bg-emerald-100' : healthScore >= 50 ? 'bg-amber-100' : 'bg-red-100';

  return (
    <DashboardLayout title="Tax Dashboard">
      {/* Header with Tax Health Indicator */}
      <div className="mb-6 bg-gradient-to-r from-violet-600 to-fuchsia-600 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold mb-1">Tax Year {currentYear}</h1>
            <p className="text-violet-100">Your tax preparation at a glance</p>
          </div>
          <div className={`flex items-center gap-3 px-4 py-3 rounded-xl ${healthBg} bg-opacity-20 backdrop-blur-sm`}>
            <div className={`${healthColor}`}>
              {healthScore >= 80 ? <CheckCircle className="h-8 w-8" /> : <AlertCircle className="h-8 w-8" />}
            </div>
            <div>
              <p className="text-sm text-violet-100">Tax Health</p>
              <p className={`text-2xl font-bold ${healthColor}`}>{healthScore}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Error State */}
      {summaryError && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            There was an error loading your tax data. Please try again later.
          </AlertDescription>
        </Alert>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {/* Total Income */}
        <Card className="rounded-2xl shadow-lg border-0 bg-gradient-to-br from-emerald-50 to-emerald-100">
          <CardContent className="p-6">
            {summaryLoading ? (
              <>
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-32" />
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-2 bg-emerald-200 rounded-lg">
                    <TrendingUp className="h-4 w-4 text-emerald-700" />
                  </div>
                  <p className="text-sm text-emerald-700 font-medium">Total Income</p>
                </div>
                <p className="text-3xl font-bold text-emerald-900">{formatCurrency(taxSummary?.totalIncome || 0)}</p>
              </>
            )}
          </CardContent>
        </Card>

        {/* Deductible Expenses */}
        <Card className="rounded-2xl shadow-lg border-0 bg-gradient-to-br from-red-50 to-red-100">
          <CardContent className="p-6">
            {summaryLoading ? (
              <>
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-32" />
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-2 bg-red-200 rounded-lg">
                    <TrendingDown className="h-4 w-4 text-red-700" />
                  </div>
                  <p className="text-sm text-red-700 font-medium">Deductions</p>
                </div>
                <p className="text-3xl font-bold text-red-900">{formatCurrency(taxSummary?.deductibleExpenses || 0)}</p>
                <p className="text-xs text-red-600 mt-1">{taxSummary?.expenseCount || 0} tracked expenses</p>
              </>
            )}
          </CardContent>
        </Card>

        {/* Net Income */}
        <Card className="rounded-2xl shadow-lg border-0 bg-gradient-to-br from-blue-50 to-blue-100">
          <CardContent className="p-6">
            {summaryLoading ? (
              <>
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-32" />
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-2 bg-blue-200 rounded-lg">
                    <DollarSign className="h-4 w-4 text-blue-700" />
                  </div>
                  <p className="text-sm text-blue-700 font-medium">Net Income</p>
                </div>
                <p className="text-3xl font-bold text-blue-900">{formatCurrency(taxSummary?.netIncome || 0)}</p>
                <p className="text-xs text-blue-600 mt-1">Taxable amount</p>
              </>
            )}
          </CardContent>
        </Card>

        {/* Estimated Tax */}
        <Card className="rounded-2xl shadow-lg border-0 bg-gradient-to-br from-purple-50 to-purple-100">
          <CardContent className="p-6">
            {estimateLoading ? (
              <>
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-32" />
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-2 bg-purple-200 rounded-lg">
                    <Calculator className="h-4 w-4 text-purple-700" />
                  </div>
                  <p className="text-sm text-purple-700 font-medium">Est. Annual Tax</p>
                </div>
                <p className="text-3xl font-bold text-purple-900">{formatCurrency(quarterlyEstimate?.estimatedAnnualTax || 0)}</p>
                <p className="text-xs text-purple-600 mt-1">@ {((quarterlyEstimate?.estimatedTaxRate || 0) * 100).toFixed(0)}% rate</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Quarterly Estimate */}
        <Card className="rounded-2xl shadow-lg border-0">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <div className="p-2 bg-violet-100 rounded-lg">
                <Calculator className="h-5 w-5 text-violet-600" />
              </div>
              Quarterly Tax Estimate
            </CardTitle>
          </CardHeader>
          <CardContent>
            {estimateLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 bg-violet-50 rounded-xl">
                  <p className="text-sm text-violet-700 mb-1">Estimated Quarterly Payment</p>
                  <p className="text-3xl font-bold text-violet-900">{formatCurrency(quarterlyEstimate?.estimatedQuarterlyTax || 0)}</p>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-600">YTD Income</p>
                    <p className="text-lg font-semibold text-gray-900">{formatCurrency(quarterlyEstimate?.yearToDateIncome || 0)}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-600">YTD Expenses</p>
                    <p className="text-lg font-semibold text-gray-900">{formatCurrency(quarterlyEstimate?.yearToDateExpenses || 0)}</p>
                  </div>
                </div>

                <Alert className="border-violet-200 bg-violet-50">
                  <FileText className="h-4 w-4 text-violet-600" />
                  <AlertDescription className="text-sm text-violet-800">
                    Based on current year-to-date income and expenses. Actual tax liability may vary.
                  </AlertDescription>
                </Alert>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Expense Breakdown */}
        <Card className="rounded-2xl shadow-lg border-0">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <div className="p-2 bg-fuchsia-100 rounded-lg">
                <PieChartIcon className="h-5 w-5 text-fuchsia-600" />
              </div>
              Deductions by Category
            </CardTitle>
          </CardHeader>
          <CardContent>
            {summaryLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-gray-500">
                <FileText className="h-12 w-12 mb-2 text-gray-400" />
                <p className="text-sm">No expense data available</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Tax Tips */}
      <Card className="rounded-2xl shadow-lg border-0 bg-gradient-to-br from-indigo-50 to-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <div className="p-2 bg-indigo-200 rounded-lg">
              <CheckCircle className="h-5 w-5 text-indigo-700" />
            </div>
            Tax Preparation Tips
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-white rounded-xl">
              <h4 className="font-semibold text-indigo-900 mb-2">Track Everything</h4>
              <p className="text-sm text-gray-600">Upload receipts for all business expenses to maximize deductions.</p>
            </div>
            <div className="p-4 bg-white rounded-xl">
              <h4 className="font-semibold text-indigo-900 mb-2">Quarterly Payments</h4>
              <p className="text-sm text-gray-600">Pay estimated taxes quarterly to avoid penalties at year-end.</p>
            </div>
            <div className="p-4 bg-white rounded-xl">
              <h4 className="font-semibold text-indigo-900 mb-2">Consult a Pro</h4>
              <p className="text-sm text-gray-600">Work with a tax professional for musician-specific deductions.</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
