import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/use-auth";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { format } from "date-fns";
import { 
  AlertCircle, 
  TrendingUp, 
  TrendingDown, 
  FileText, 
  Calculator,
  CheckCircle,
  DollarSign,
  PieChart as PieChartIcon,
  Calendar,
  Percent,
  Building2,
  Banknote
} from "lucide-react";
import { formatCurrency } from "@/lib/utils/currency-utils";
import { analytics } from "@/lib/analytics";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

interface TaxYearsResponse {
  currentTaxYear: string;
  availableTaxYears: string[];
}

interface TaxSummary {
  taxYear: string;
  taxYearStart: string;
  taxYearEnd: string;
  totalIncome: number;
  deductibleExpenses: number;
  netIncome: number;
  expensesByCategory: Record<string, number>;
  expenseCount: number;
  
  personalAllowance: number;
  personalAllowanceUsed: number;
  taxableIncome: number;
  
  basicRateAmount: number;
  basicRateTax: number;
  higherRateAmount: number;
  higherRateTax: number;
  additionalRateAmount: number;
  additionalRateTax: number;
  totalIncomeTax: number;
  
  class2NI: number;
  class4NI: number;
  totalNI: number;
  
  totalTaxLiability: number;
  effectiveTaxRate: number;
  takeHomePay: number;
  quarterlyPayment: number;
  
  taxRates?: {
    basicRate: number;
    higherRate: number;
    additionalRate: number;
    niMainRate: number;
    niAdditionalRate: number;
  };
}

interface QuarterlyEstimate {
  taxYear: string;
  yearToDateIncome: number;
  yearToDateExpenses: number;
  netIncome: number;
  
  projectedAnnualIncome: number;
  projectedAnnualExpenses: number;
  projectedNetIncome: number;
  
  personalAllowance: number;
  taxableIncome: number;
  
  basicRateTax: number;
  higherRateTax: number;
  additionalRateTax: number;
  totalIncomeTax: number;
  
  class2NI: number;
  class4NI: number;
  totalNI: number;
  
  estimatedAnnualTax: number;
  estimatedQuarterlyTax: number;
  effectiveTaxRate: number;
  takeHomePay: number;
  
  daysElapsed: number;
  daysInYear: number;
  yearProgress: number;
  
  taxRates?: {
    basicRate: number;
    higherRate: number;
    niMainRate: number;
  };
}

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
  const { user } = useAuth();
  const [selectedTaxYear, setSelectedTaxYear] = useState<string>("");

  useEffect(() => {
    analytics.pageView('taxes', 'JamJar Pro - Tax Dashboard');
  }, []);

  const { data: taxYears } = useQuery<TaxYearsResponse>({
    queryKey: ["/api/taxes/years"],
    queryFn: async () => {
      const res = await fetch("/api/taxes/years", { credentials: "include" });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      return res.json();
    },
  });

  useEffect(() => {
    if (taxYears?.currentTaxYear && !selectedTaxYear) {
      setSelectedTaxYear(taxYears.currentTaxYear);
    }
  }, [taxYears, selectedTaxYear]);

  const { data: taxSummary, isLoading: summaryLoading, isError: summaryError } = useQuery<TaxSummary>({
    queryKey: ["/api/taxes/summary", selectedTaxYear],
    queryFn: async () => {
      const res = await fetch(`/api/taxes/summary?taxYear=${selectedTaxYear}`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      return res.json();
    },
    enabled: !!selectedTaxYear,
  });

  const { data: quarterlyEstimate, isLoading: estimateLoading } = useQuery<QuarterlyEstimate>({
    queryKey: ["/api/taxes/quarterly-estimate", selectedTaxYear],
    queryFn: async () => {
      const res = await fetch(`/api/taxes/quarterly-estimate?taxYear=${selectedTaxYear}`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      return res.json();
    },
    enabled: !!selectedTaxYear,
  });

  const chartData = taxSummary ? Object.entries(taxSummary.expensesByCategory).map(([category, amount]) => ({
    name: CATEGORY_LABELS[category] || category,
    value: Number(amount),
    color: CATEGORY_COLORS[category] || '#6b7280'
  })) : [];

  const getTaxHealthScore = () => {
    if (!taxSummary) return 0;
    let score = 50;
    if (taxSummary.expenseCount > 0) score += 20;
    if (taxSummary.expenseCount > 10) score += 10;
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
      {user?.subscriptionTier !== 'pro' && (
        <Alert className="mb-6 border-border bg-card">
          <AlertCircle className="h-4 w-4 text-primary" />
          <AlertDescription className="text-foreground">
            💡 <strong>Pro Feature:</strong> Advanced tax calculations and multi-year tracking are available with JamJar Pro. <a href="/subscription" className="underline font-semibold">Upgrade now</a> to unlock all features.
          </AlertDescription>
        </Alert>
      )}
      <div className="mb-6 rounded-2xl border border-border bg-gradient-to-r from-card via-card to-muted p-6 text-foreground shadow-lg">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-2xl font-bold">UK Tax Dashboard</h1>
                <Badge className="border-border bg-primary/10 text-primary">Pro Feature</Badge>
              </div>
              <p className="text-muted-foreground">Self-employment tax calculations</p>
            </div>
            <Select value={selectedTaxYear} onValueChange={setSelectedTaxYear}>
              <SelectTrigger className="w-[140px] border-border bg-background text-foreground" data-testid="select-tax-year">
                <Calendar className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Tax Year" />
              </SelectTrigger>
              <SelectContent>
                {taxYears?.availableTaxYears.map((year) => (
                  <SelectItem key={year} value={year} data-testid={`tax-year-${year}`}>
                    {year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-4 px-6 py-4 rounded-2xl bg-card shadow-xl border border-border">
            <div className={`flex items-center justify-center h-20 w-20 rounded-full ${healthBg} ring-4 ${healthScore >= 80 ? 'ring-emerald-300' : healthScore >= 50 ? 'ring-amber-300' : 'ring-red-300'}`}>
              <div className="flex flex-col items-center">
                <span className={`text-2xl font-bold ${healthColor}`}>{healthScore}</span>
                <span className="text-xs font-semibold text-muted-foreground">/ 100</span>
              </div>
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Tax Health Score</p>
              <p className={`text-lg font-semibold ${healthColor} mt-1`}>
                {healthScore >= 80 ? '✓ Excellent' : healthScore >= 50 ? '⚠ Good' : '✗ Needs Attention'}
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                {healthScore >= 80 ? 'Great record-keeping and expense tracking!' : healthScore >= 50 ? 'Track more expenses to improve your score' : 'Start tracking expenses to optimize your tax position'}
              </p>
            </div>
          </div>
        </div>
        {taxSummary && (
          <div className="mt-4 flex items-center gap-2 text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <p className="text-sm font-medium">
              Tax year: {format(new Date(taxSummary.taxYearStart), 'd MMMM yyyy')} to {format(new Date(taxSummary.taxYearEnd), 'd MMMM yyyy')}
            </p>
          </div>
        )}
      </div>

      {summaryError && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            There was an error loading your tax data. Please try again later.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="rounded-2xl border border-border bg-card shadow-lg">
          <CardContent className="p-6">
            {summaryLoading ? (
              <>
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-32" />
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <TrendingUp className="h-4 w-4 text-primary" />
                  </div>
                  <p className="text-sm text-foreground font-medium">Total Income</p>
                </div>
                <p className="text-3xl font-bold text-foreground">{formatCurrency(taxSummary?.totalIncome || 0)}</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-border bg-card shadow-lg">
          <CardContent className="p-6">
            {summaryLoading ? (
              <>
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-32" />
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-2 bg-destructive/10 rounded-lg">
                    <TrendingDown className="h-4 w-4 text-destructive" />
                  </div>
                  <p className="text-sm text-foreground font-medium">Deductions</p>
                </div>
                <p className="text-3xl font-bold text-foreground">{formatCurrency(taxSummary?.deductibleExpenses || 0)}</p>
                <p className="text-xs text-muted-foreground mt-1">{taxSummary?.expenseCount || 0} tracked expenses</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-border bg-card shadow-lg">
          <CardContent className="p-6">
            {summaryLoading ? (
              <>
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-32" />
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <DollarSign className="h-4 w-4 text-primary" />
                  </div>
                  <p className="text-sm text-foreground font-medium">Net Profit</p>
                </div>
                <p className="text-3xl font-bold text-foreground">{formatCurrency(taxSummary?.netIncome || 0)}</p>
                <p className="text-xs text-muted-foreground mt-1">Before tax</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-border bg-card shadow-lg">
          <CardContent className="p-6">
            {summaryLoading ? (
              <>
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-32" />
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Calculator className="h-4 w-4 text-primary" />
                  </div>
                  <p className="text-sm text-foreground font-medium">Total Tax Due</p>
                </div>
                <p className="text-3xl font-bold text-foreground">{formatCurrency(taxSummary?.totalTaxLiability || 0)}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {taxSummary?.effectiveTaxRate?.toFixed(1) || 0}% effective rate
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <Card className="rounded-2xl border border-border bg-card shadow-lg">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Banknote className="h-5 w-5 text-primary" />
              </div>
              Income Tax Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            {summaryLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 bg-muted rounded-xl border border-border">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-foreground">Personal Allowance (tax-free)</span>
                    <span className="font-semibold text-foreground">{formatCurrency(taxSummary?.personalAllowanceUsed || 0)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">of {formatCurrency(taxSummary?.personalAllowance || 12570)} allowance</p>
                </div>
                
                {(taxSummary?.basicRateAmount || 0) > 0 && (
                  <div className="p-4 bg-muted rounded-xl border border-border">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-sm text-foreground">Basic Rate ({taxSummary?.taxRates?.basicRate || 20}%)</span>
                      <span className="font-semibold text-foreground">{formatCurrency(taxSummary?.basicRateTax || 0)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">on {formatCurrency(taxSummary?.basicRateAmount || 0)}</p>
                  </div>
                )}
                
                {(taxSummary?.higherRateAmount || 0) > 0 && (
                  <div className="p-4 bg-muted rounded-xl border border-border">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-sm text-foreground">Higher Rate ({taxSummary?.taxRates?.higherRate || 40}%)</span>
                      <span className="font-semibold text-foreground">{formatCurrency(taxSummary?.higherRateTax || 0)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">on {formatCurrency(taxSummary?.higherRateAmount || 0)}</p>
                  </div>
                )}
                
                {(taxSummary?.additionalRateAmount || 0) > 0 && (
                  <div className="p-4 bg-muted rounded-xl border border-border">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-sm text-foreground">Additional Rate ({taxSummary?.taxRates?.additionalRate || 45}%)</span>
                      <span className="font-semibold text-foreground">{formatCurrency(taxSummary?.additionalRateTax || 0)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">on {formatCurrency(taxSummary?.additionalRateAmount || 0)}</p>
                  </div>
                )}
                
                <div className="p-4 bg-muted rounded-xl border border-border">
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-foreground">Total Income Tax</span>
                    <span className="text-xl font-bold text-foreground">{formatCurrency(taxSummary?.totalIncomeTax || 0)}</span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-border bg-card shadow-lg">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Building2 className="h-5 w-5 text-primary" />
              </div>
              National Insurance
            </CardTitle>
          </CardHeader>
          <CardContent>
            {summaryLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 bg-muted rounded-xl border border-border">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-foreground">Class 2 NI</span>
                    <span className="font-semibold text-foreground">{formatCurrency(taxSummary?.class2NI || 0)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">Fixed weekly contribution</p>
                </div>
                
                <div className="p-4 bg-muted rounded-xl border border-border">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-foreground">Class 4 NI ({taxSummary?.taxRates?.niMainRate || 6}%)</span>
                    <span className="font-semibold text-foreground">{formatCurrency(taxSummary?.class4NI || 0)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">On profits above threshold</p>
                </div>
                
                <div className="p-4 bg-muted rounded-xl border border-border">
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-foreground">Total National Insurance</span>
                    <span className="text-xl font-bold text-foreground">{formatCurrency(taxSummary?.totalNI || 0)}</span>
                  </div>
                </div>

                <div className="p-4 bg-primary/10 rounded-xl border border-border mt-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-semibold text-foreground">Take-Home Pay</span>
                    <span className="text-2xl font-bold text-foreground">{formatCurrency(taxSummary?.takeHomePay || 0)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">After all taxes and NI</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <Card className="rounded-2xl border border-border bg-card shadow-lg">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Calculator className="h-5 w-5 text-primary" />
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
                {quarterlyEstimate && (
                  <div className="mb-4">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-muted-foreground">Tax Year Progress</span>
                      <span className="font-medium">{quarterlyEstimate.yearProgress}%</span>
                    </div>
                    <Progress value={quarterlyEstimate.yearProgress} className="h-2" />
                    <p className="text-xs text-muted-foreground mt-1">
                      {quarterlyEstimate.daysElapsed} of {quarterlyEstimate.daysInYear} days
                    </p>
                  </div>
                )}
                
                <div className="p-4 bg-card rounded-xl border border-border">
                  <p className="text-sm text-foreground mb-1">Estimated Quarterly Payment</p>
                  <p className="text-3xl font-bold text-foreground">{formatCurrency(quarterlyEstimate?.estimatedQuarterlyTax || 0)}</p>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-muted rounded-lg">
                    <p className="text-xs text-muted-foreground">YTD Income</p>
                    <p className="text-lg font-semibold text-foreground">{formatCurrency(quarterlyEstimate?.yearToDateIncome || 0)}</p>
                  </div>
                  <div className="p-3 bg-muted rounded-lg">
                    <p className="text-xs text-muted-foreground">YTD Expenses</p>
                    <p className="text-lg font-semibold text-foreground">{formatCurrency(quarterlyEstimate?.yearToDateExpenses || 0)}</p>
                  </div>
                </div>

                <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
                  <div className="flex items-center gap-2 mb-1">
                    <Percent className="h-4 w-4 text-amber-600" />
                    <p className="text-sm font-medium text-amber-800">Projected Annual Tax</p>
                  </div>
                  <p className="text-xl font-bold text-amber-900">{formatCurrency(quarterlyEstimate?.estimatedAnnualTax || 0)}</p>
                  <p className="text-xs text-amber-600">Based on current trajectory</p>
                </div>

                <Alert className="border-border bg-card">
                  <FileText className="h-4 w-4 text-primary" />
                  <AlertDescription className="text-sm text-foreground">
                    Estimates based on current year-to-date income projected to full year. Use HMRC guidelines for official payments.
                  </AlertDescription>
                </Alert>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-border bg-card shadow-lg">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <div className="p-2 bg-primary/10 rounded-lg">
                <PieChartIcon className="h-5 w-5 text-primary" />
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
              <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
                <FileText className="h-12 w-12 mb-2 text-muted-foreground" />
                <p className="text-sm">No expense data available</p>
                <p className="text-xs text-muted-foreground mt-1">Track expenses to see deductions breakdown</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

        <Card className="rounded-2xl border border-border bg-card shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <div className="p-2 bg-primary/10 rounded-lg">
              <CheckCircle className="h-5 w-5 text-primary" />
            </div>
            UK Self-Employment Tax Tips
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-muted rounded-xl border border-border">
              <h4 className="font-semibold text-foreground mb-2">Personal Allowance</h4>
              <p className="text-sm text-muted-foreground">The first £12,570 of your income is tax-free. Track all income accurately.</p>
            </div>
            <div className="p-4 bg-muted rounded-xl border border-border">
              <h4 className="font-semibold text-foreground mb-2">Payment on Account</h4>
              <p className="text-sm text-muted-foreground">HMRC may require advance payments (31 Jan & 31 Jul) if your tax bill exceeds £1,000.</p>
            </div>
            <div className="p-4 bg-muted rounded-xl border border-border">
              <h4 className="font-semibold text-foreground mb-2">Allowable Expenses</h4>
              <p className="text-sm text-muted-foreground">Claim travel, equipment, and music-related costs to reduce your tax bill.</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
