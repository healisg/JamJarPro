import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { CheckCircle2, Circle, X, User, Music, Receipt, CreditCard, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Gig, Expense, PaymentMethod, User as UserType } from "@shared/schema";

interface ChecklistStep {
  id: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  done: boolean;
  actionLabel: string;
  onAction: () => void;
}

interface GettingStartedChecklistProps {
  onGigFormOpen?: () => void;
  onExpenseFormOpen?: () => void;
}

export function GettingStartedChecklist({ onGigFormOpen, onExpenseFormOpen }: GettingStartedChecklistProps) {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const { data: gigs = [] } = useQuery<Gig[]>({ queryKey: ["/api/gigs"] });
  const { data: expenses = [] } = useQuery<Expense[]>({ queryKey: ["/api/expenses"] });
  const { data: paymentMethods = [] } = useQuery<PaymentMethod[]>({ queryKey: ["/api/payment-methods"] });

  const dismissMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("PUT", "/api/user", { onboardingDismissed: true });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
    },
  });

  if (!user) return null;

  const isProfileComplete = !!(user.genre && user.bio && user.phone && user.fullName);
  const hasGig = gigs.length > 0;
  const hasExpense = expenses.length > 0;
  const hasPaymentMethod = paymentMethods.length > 0;

  const steps: ChecklistStep[] = [
    {
      id: "profile",
      label: "Complete your profile",
      description: "Add your genre, bio, and contact details so venues can find you.",
      icon: <User className="h-5 w-5" />,
      done: isProfileComplete,
      actionLabel: "Go to profile",
      onAction: () => setLocation("/profile"),
    },
    {
      id: "gig",
      label: "Add your first gig",
      description: "Log a booking to start tracking your schedule and earnings.",
      icon: <Music className="h-5 w-5" />,
      done: hasGig,
      actionLabel: "Add a gig",
      onAction: () => onGigFormOpen ? onGigFormOpen() : setLocation("/gigs"),
    },
    {
      id: "expense",
      label: "Log your first expense",
      description: "Track travel, equipment, and other costs for tax time.",
      icon: <Receipt className="h-5 w-5" />,
      done: hasExpense,
      actionLabel: "Add an expense",
      onAction: () => onExpenseFormOpen ? onExpenseFormOpen() : setLocation("/expenses"),
    },
    {
      id: "payment",
      label: "Set up a payment method",
      description: "Add bank details or PayPal so clients can pay you via invoices.",
      icon: <CreditCard className="h-5 w-5" />,
      done: hasPaymentMethod,
      actionLabel: "Add payment method",
      onAction: () => setLocation("/profile"),
    },
  ];

  const completedCount = steps.filter(s => s.done).length;
  const allDone = completedCount === steps.length;
  const progressPercent = (completedCount / steps.length) * 100;

  if (user.onboardingDismissed || allDone) return null;

  return (
    <Card className="border border-purple-100 bg-gradient-to-br from-purple-50/60 to-indigo-50/40 shadow-md">
      <CardHeader className="pb-3 pt-5 px-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-semibold text-foreground">Getting started</h3>
            <p className="text-sm text-muted-foreground mt-0.5">
              {completedCount} of {steps.length} steps complete — you're on your way!
            </p>
            <div className="mt-3">
              <Progress value={progressPercent} className="h-2 bg-purple-100" />
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-muted-foreground shrink-0 mt-0.5"
            onClick={() => dismissMutation.mutate()}
            disabled={dismissMutation.isPending}
            title="Dismiss checklist"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="px-6 pb-5">
        <div className="space-y-3">
          {steps.map((step) => (
            <div
              key={step.id}
              className={`flex items-start gap-3 rounded-xl px-4 py-3 transition-colors ${
                step.done
                  ? "bg-white/60 opacity-60"
                  : "bg-white/80 hover:bg-card cursor-pointer group"
              }`}
              onClick={!step.done ? step.onAction : undefined}
            >
              <div className={`mt-0.5 shrink-0 rounded-full p-1 ${step.done ? "text-green-500" : "text-purple-400 group-hover:text-purple-600"}`}>
                {step.done ? (
                  <CheckCircle2 className="h-5 w-5" />
                ) : (
                  <Circle className="h-5 w-5" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium ${step.done ? "line-through text-muted-foreground" : "text-foreground"}`}>
                  {step.label}
                </p>
                {!step.done && (
                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{step.description}</p>
                )}
              </div>
              {!step.done && (
                <div className="shrink-0 flex items-center gap-1 text-xs font-medium text-purple-600 group-hover:text-purple-700 mt-0.5">
                  <span className="hidden sm:inline">{step.actionLabel}</span>
                  <ChevronRight className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
