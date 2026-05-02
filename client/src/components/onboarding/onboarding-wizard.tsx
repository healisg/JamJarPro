import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  CheckCircle2,
  Circle,
  X,
  ChevronRight,
  ChevronLeft,
  User,
  Music,
  Receipt,
  CreditCard,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import type { Gig, Expense, PaymentMethod } from "@shared/schema";

type StepId = "profile" | "gig" | "expense" | "payment";

interface CoachAnchor {
  selector: string;
  label: string;
  sublabel?: string;
  side?: "right" | "left" | "bottom";
}

interface WizardStep {
  id: StepId;
  label: string;
  shortDescription: string;
  icon: React.ReactNode;
  done: boolean;
  actionLabel: string;
  instructions: string[];
  coachAnchors: CoachAnchor[];
  onAction: () => void;
}

interface OnboardingWizardProps {
  onAddGig?: () => void;
}

export function OnboardingWizard({ onAddGig }: OnboardingWizardProps) {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [isListOpen, setIsListOpen] = useState(false);
  const [activeStepId, setActiveStepId] = useState<StepId | null>(null);

  const { data: gigs = [] } = useQuery<Gig[]>({
    queryKey: ["/api/gigs"],
    enabled: !!user,
  });
  const { data: expenses = [] } = useQuery<Expense[]>({
    queryKey: ["/api/expenses"],
    enabled: !!user,
  });
  const { data: paymentMethods = [] } = useQuery<PaymentMethod[]>({
    queryKey: ["/api/payment-methods"],
    enabled: !!user,
  });

  const dismissMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("PUT", "/api/user", { onboardingDismissed: true });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
    },
  });

  const isProfileComplete = !!(user?.genre && user?.bio && user?.phone && user?.fullName);
  const hasGig = gigs.length > 0;
  const hasExpense = expenses.length > 0;
  const hasPaymentMethod = paymentMethods.length > 0;

  const steps: WizardStep[] = useMemo(
    () => [
      {
        id: "profile",
        label: "Complete your profile",
        shortDescription: "Add your genre, bio, and contact details.",
        icon: <User className="h-4 w-4" />,
        done: isProfileComplete,
        actionLabel: "Open Profile",
        instructions: [
          "Open the Profile page from the sidebar (bottom-left) or your avatar in the top-right.",
          "Fill in your full name, phone number, genre, and bio.",
          "Add a profile photo so venues can recognise you.",
          "Hit Save Changes — that's it.",
        ],
        coachAnchors: [
          { selector: "[data-tour='sidebar-profile']", label: "Open from here", sublabel: "Sidebar · profile card", side: "right" },
          { selector: "[data-tour='header-user-menu']", label: "…or from here", sublabel: "Top-right · avatar menu", side: "bottom" },
        ],
        onAction: () => setLocation("/profile"),
      },
      {
        id: "gig",
        label: "Add your first gig",
        shortDescription: "Log a booking to start tracking schedule and earnings.",
        icon: <Music className="h-4 w-4" />,
        done: hasGig,
        actionLabel: "Add a gig",
        instructions: [
          "Click the Add New Gig button on the Dashboard hero — or open Gigs from the sidebar.",
          "Enter the venue name, date, time, and fee.",
          "Add any travel or notes if relevant.",
          "Save — JamJar will track your schedule and earnings from there.",
        ],
        coachAnchors: [
          { selector: "[data-tour='hero-add-gig']", label: "Click here", sublabel: "Quickest path · hero button", side: "bottom" },
          { selector: "[data-tour='sidebar-nav-gigs']", label: "Or open Gigs", sublabel: "Sidebar · Gigs", side: "right" },
        ],
        onAction: () => {
          if (onAddGig) {
            onAddGig();
          } else if (typeof window !== "undefined") {
            // Allow any host page (e.g. HomePage) to listen and pop its hero gig form
            const handled = window.dispatchEvent(
              new CustomEvent("jjp:open-add-gig", { cancelable: true }),
            );
            if (!handled) setLocation("/gigs");
          } else {
            setLocation("/gigs");
          }
        },
      },
      {
        id: "expense",
        label: "Log your first expense",
        shortDescription: "Track travel, equipment, and other costs for tax time.",
        icon: <Receipt className="h-4 w-4" />,
        done: hasExpense,
        actionLabel: "Open Expenses",
        instructions: [
          "Open Expenses from the sidebar.",
          "Click Add Expense.",
          "Enter the amount, category, and date.",
          "Snap or upload a receipt photo if you have one — handy for tax season.",
        ],
        coachAnchors: [
          { selector: "[data-tour='sidebar-nav-expenses']", label: "Open from here", sublabel: "Sidebar · Expenses", side: "right" },
        ],
        onAction: () => setLocation("/expenses"),
      },
      {
        id: "payment",
        label: "Set up a payment method",
        shortDescription: "Add bank details so clients can pay you via invoices.",
        icon: <CreditCard className="h-4 w-4" />,
        done: hasPaymentMethod,
        actionLabel: "Open Profile · Payments",
        instructions: [
          "Open Profile from the sidebar or your avatar menu.",
          "Switch to the Payment Details tab.",
          "Add your bank account or PayPal address.",
          "Save — invoices will now show your payment details automatically.",
        ],
        coachAnchors: [
          { selector: "[data-tour='sidebar-profile']", label: "Open from here", sublabel: "Sidebar · profile card", side: "right" },
          { selector: "[data-tour='header-user-menu']", label: "…or from here", sublabel: "Top-right · avatar menu", side: "bottom" },
        ],
        onAction: () => setLocation("/profile"),
      },
    ],
    [isProfileComplete, hasGig, hasExpense, hasPaymentMethod, onAddGig, setLocation],
  );

  const completedCount = steps.filter((s) => s.done).length;
  const allDone = completedCount === steps.length;
  const progressPercent = (completedCount / steps.length) * 100;

  const activeStep = activeStepId ? steps.find((s) => s.id === activeStepId) ?? null : null;


  if (!user || user.onboardingDismissed || allDone) return null;

  const openStepDetail = (id: StepId) => {
    setActiveStepId(id);
    setIsListOpen(false);
  };

  const backToList = () => {
    setActiveStepId(null);
    setIsListOpen(true);
  };

  const handleAction = () => {
    activeStep?.onAction();
    setActiveStepId(null);
  };

  return (
    <>
      {/* === Floating launcher (bottom-right) === */}
      {!isListOpen && !activeStep && (
        <button
          type="button"
          onClick={() => setIsListOpen(true)}
          className="fixed bottom-6 right-6 z-40 group flex items-center gap-2.5 rounded-full bg-primary text-primary-foreground pl-3 pr-4 py-2.5 shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 transition-all"
          data-testid="onboarding-launcher"
        >
          <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-primary-foreground/15">
            <Sparkles className="h-3.5 w-3.5" />
            <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-300 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-amber-400 ring-2 ring-primary" />
            </span>
          </span>
          <div className="text-left leading-tight">
            <p className="text-[10px] font-mono uppercase tracking-widest opacity-80">Getting started</p>
            <p className="text-sm font-semibold">{completedCount}/{steps.length} steps</p>
          </div>
        </button>
      )}

      {/* === Step list dialog === */}
      <Dialog open={isListOpen} onOpenChange={setIsListOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden">
          <DialogHeader className="px-6 pt-6 pb-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <DialogTitle className="text-lg font-semibold">Getting started</DialogTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  {completedCount} of {steps.length} steps complete — pick one to begin.
                </p>
                <Progress value={progressPercent} className="h-1.5 mt-3" />
              </div>
            </div>
          </DialogHeader>

          <div className="px-6 pb-5 space-y-2">
            {steps.map((step) => (
              <button
                type="button"
                key={step.id}
                onClick={() => openStepDetail(step.id)}
                className={cn(
                  "w-full flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer",
                  step.done
                    ? "border-border bg-muted/40 hover:bg-muted/60"
                    : "border-border bg-card hover:border-primary/40 hover:bg-primary/5",
                )}
              >
                <div className={cn("mt-0.5 shrink-0", step.done ? "text-emerald-500" : "text-primary")}>
                  {step.done ? <CheckCircle2 className="h-5 w-5" /> : <Circle className="h-5 w-5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={cn("text-sm font-medium", step.done ? "line-through text-muted-foreground" : "text-foreground")}>
                    {step.label}
                  </p>
                  <p className={cn("text-xs mt-0.5 leading-relaxed", step.done ? "text-muted-foreground/70" : "text-muted-foreground")}>
                    {step.done ? "Completed — tap to review" : step.shortDescription}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />
              </button>
            ))}
          </div>

          <div className="px-6 py-3 border-t border-border bg-muted/30 flex items-center justify-between">
            <p className="text-xs text-muted-foreground">You can dismiss this any time.</p>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs text-muted-foreground hover:text-destructive"
              onClick={() => {
                dismissMutation.mutate();
                setIsListOpen(false);
              }}
              disabled={dismissMutation.isPending}
            >
              <X className="h-3 w-3 mr-1" />
              Dismiss
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* === Step detail panel + coach marks === */}
      {activeStep && (
        <>
          <DockedStepPanel
            step={activeStep}
            stepIndex={steps.findIndex((s) => s.id === activeStep.id) + 1}
            stepCount={steps.length}
            onAction={handleAction}
            onBack={backToList}
            onClose={() => setActiveStepId(null)}
          />
          {activeStep.coachAnchors.map((anchor, i) => (
            <CoachMark key={`${activeStep.id}-${i}`} {...anchor} />
          ))}
        </>
      )}
    </>
  );
}

/* ──────────────────────────────────────────────────────────────────── */

function DockedStepPanel({
  step,
  stepIndex,
  stepCount,
  onAction,
  onBack,
  onClose,
}: {
  step: WizardStep;
  stepIndex: number;
  stepCount: number;
  onAction: () => void;
  onBack: () => void;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed bottom-6 right-6 z-40 w-[380px] max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-card shadow-2xl overflow-hidden"
      data-testid="onboarding-step-panel"
    >
      <div className="px-5 pt-4 pb-3 border-b border-border bg-primary/5">
        <div className="flex items-center justify-between gap-3 mb-2">
          <p className="text-[10px] font-mono uppercase tracking-widest text-primary">
            Step {stepIndex} of {stepCount}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary">
            {step.icon}
          </span>
          <h3 className="text-sm font-semibold text-foreground">{step.label}</h3>
        </div>
      </div>

      <div className="px-5 py-4">
        <ol className="space-y-2.5">
          {step.instructions.map((line, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm text-foreground">
              <span className="shrink-0 mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-muted text-[11px] font-semibold text-muted-foreground">
                {i + 1}
              </span>
              <span className="leading-relaxed">{line}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="px-5 pb-4 pt-2 flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={onBack} className="text-xs">
          <ChevronLeft className="h-3.5 w-3.5 mr-1" />
          Back
        </Button>
        <Button size="sm" onClick={onAction} className="text-xs">
          {step.actionLabel}
          <ArrowRight className="h-3.5 w-3.5 ml-1" />
        </Button>
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────────── */

function CoachMark({ selector, label, sublabel, side = "right" }: CoachAnchor) {
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      const el = document.querySelector(selector) as HTMLElement | null;
      if (el) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          setRect(r);
          return;
        }
      }
      setRect(null);
    };
    update();
    const interval = window.setInterval(update, 250);
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    window.addEventListener("resize", onScroll);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      clearInterval(interval);
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [selector]);

  if (!rect) return null;

  const GAP = 14;
  const style: React.CSSProperties = { position: "fixed", zIndex: 60 };
  let pointerStyle: React.CSSProperties = {};

  if (side === "right") {
    style.top = rect.top + rect.height / 2;
    style.left = rect.right + GAP;
    style.transform = "translateY(-50%)";
    pointerStyle = {
      position: "absolute",
      left: -6,
      top: "50%",
      transform: "translateY(-50%) rotate(45deg)",
      width: 10,
      height: 10,
    };
  } else if (side === "left") {
    style.top = rect.top + rect.height / 2;
    style.left = rect.left - GAP;
    style.transform = "translate(-100%, -50%)";
    pointerStyle = {
      position: "absolute",
      right: -6,
      top: "50%",
      transform: "translateY(-50%) rotate(45deg)",
      width: 10,
      height: 10,
    };
  } else {
    style.top = rect.bottom + GAP;
    style.left = rect.left + rect.width / 2;
    style.transform = "translateX(-50%)";
    pointerStyle = {
      position: "absolute",
      top: -6,
      left: "50%",
      transform: "translateX(-50%) rotate(45deg)",
      width: 10,
      height: 10,
    };
  }

  if (typeof document === "undefined") return null;

  return createPortal(
    <div style={style} className="pointer-events-none">
      <div className="relative animate-in fade-in zoom-in-95 duration-200">
        <div
          style={pointerStyle}
          className="bg-primary border-l border-t border-primary"
        />
        <div className="rounded-lg bg-primary text-primary-foreground shadow-xl px-3 py-2 max-w-[220px]">
          <p className="text-xs font-semibold leading-tight flex items-center gap-1.5">
            <Sparkles className="h-3 w-3 opacity-90" />
            {label}
          </p>
          {sublabel && (
            <p className="text-[10px] mt-0.5 opacity-80 leading-tight">{sublabel}</p>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
