
"use client";

import { buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Check, Star } from "lucide-react";
import { useState, useRef } from "react";
import confetti from "canvas-confetti";
import NumberFlow from "@number-flow/react";

interface PricingPlan {
  name: string;
  price: string;
  yearlyPrice: string;
  period: string;
  features: string[];
  description: string;
  buttonText: string;
  href?: string;
  onClick?: (isMonthly: boolean) => void;
  isPopular: boolean;
  disabled?: boolean;
}

interface PricingProps {
  plans: PricingPlan[];
  title?: string;
  description?: string;
  isMonthly?: boolean;
  onBillingPeriodChange?: (isMonthly: boolean) => void;
}

export function Pricing({
  plans,
  title = "Simple, Transparent Pricing",
  description = "Choose the plan that works for you\nAll plans include access to our platform, lead generation tools, and dedicated support.",
  isMonthly: controlledIsMonthly,
  onBillingPeriodChange,
}: PricingProps) {
  const [internalIsMonthly, setInternalIsMonthly] = useState(true);
  const isMobile = useIsMobile();
  const switchRef = useRef<HTMLButtonElement>(null);

  // Use controlled state if provided, otherwise use internal state
  const isMonthly = controlledIsMonthly !== undefined ? controlledIsMonthly : internalIsMonthly;

  const handleToggle = (checked: boolean) => {
    const newIsMonthly = !checked;
    
    // Update internal state if not controlled
    if (controlledIsMonthly === undefined) {
      setInternalIsMonthly(newIsMonthly);
    }
    
    // Notify parent if callback provided
    if (onBillingPeriodChange) {
      onBillingPeriodChange(newIsMonthly);
    }
    
    if (checked && switchRef.current) {
      const rect = switchRef.current.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;

      confetti({
        particleCount: 50,
        spread: 60,
        origin: {
          x: x / window.innerWidth,
          y: y / window.innerHeight,
        },
        colors: [
          "hsl(var(--primary))",
          "hsl(var(--accent))",
          "hsl(var(--secondary))",
          "hsl(var(--muted))",
        ],
        ticks: 200,
        gravity: 1.2,
        decay: 0.94,
        startVelocity: 30,
        shapes: ["circle"],
      });
    }
  };

  const handlePlanClick = (plan: PricingPlan) => {
    if (plan.onClick) {
      plan.onClick(isMonthly);
    } else if (plan.href) {
      window.location.href = plan.href;
    }
  };

  return (
    <div className="container py-10 md:py-20">
      <div className="text-center space-y-4 mb-8 md:mb-12">
        <h2 className="text-3xl md:text-4xl font-bold tracking-tight lg:text-5xl">
          {title}
        </h2>
        <p className="text-muted-foreground text-base md:text-lg whitespace-pre-line max-w-3xl mx-auto">
          {description}
        </p>
      </div>
      <div className="flex justify-center mb-8 md:mb-10">
        <div className="flex items-center space-x-3">
          <span className="text-sm font-medium">Monthly</span>
          <Label className="relative inline-flex items-center cursor-pointer">
            <Switch
              ref={switchRef as any}
              checked={!isMonthly}
              onCheckedChange={handleToggle}
              className="relative"
            />
          </Label>
          <span className="text-sm font-medium">
            Annual <span className="text-primary font-semibold">(Save 20%)</span>
          </span>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
        {plans.map((plan, index) => (
          <motion.div
            key={index}
            initial={{ y: 50, opacity: 0 }}
            whileInView={
              !isMobile
                ? {
                    y: plan.isPopular ? -20 : 0,
                    opacity: 1,
                    x: index === 2 ? -15 : index === 0 ? 15 : 0,
                    scale: index === 0 || index === 2 ? 0.97 : 1.0,
                  }
                : { y: 0, opacity: 1 }
            }
            viewport={{ once: true }}
            transition={{
              duration: 1.2,
              type: "spring",
              stiffness: 100,
              damping: 30,
              delay: 0.2 + index * 0.1,
              opacity: { duration: 0.5 },
            }}
            className={cn(
              `rounded-2xl border p-6 bg-background text-center relative flex flex-col`,
              plan.isPopular ? "border-primary border-2 shadow-lg" : "border-border",
              !plan.isPopular && !isMobile && "mt-5",
              !isMobile && (index === 0 || index === 2) && "z-0",
              !isMobile && index === 1 && "z-10",
            )}
          >
            {plan.isPopular && (
              <div className="absolute top-0 right-0 bg-primary py-1 px-3 rounded-bl-xl rounded-tr-xl flex items-center">
                <Star className="text-primary-foreground h-4 w-4 fill-current" />
                <span className="text-primary-foreground ml-1 font-semibold text-sm">
                  Popular
                </span>
              </div>
            )}
            
            <div className="flex-1 flex flex-col">
              <p className="text-base font-semibold text-muted-foreground uppercase tracking-wide mt-[7px] mb-[7px]">
                {plan.name}
              </p>
              
              <div className="mt-6 flex items-center justify-center gap-x-2">
                <span className="text-4xl md:text-5xl font-bold tracking-tight text-foreground">
                  <NumberFlow
                    value={
                      isMonthly ? Number(plan.price) : Number(plan.yearlyPrice)
                    }
                    format={{
                      style: "currency",
                      currency: "GBP",
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 2,
                    }}
                    transformTiming={{
                      duration: 500,
                      easing: "ease-out",
                    }}
                    willChange
                    className="tabular-nums mt-[-8px] mb-[-8px]"
                  />
                </span>
                {plan.period !== "Next 3 months" && plan.price !== "0" && isMonthly && (
                  <span className="text-sm font-semibold leading-6 tracking-wide text-muted-foreground">
                    / {plan.period}
                  </span>
                )}
              </div>

              <p className="text-xs leading-5 text-muted-foreground mt-1">
                {isMonthly ? "billed monthly" : "billed annually"}
              </p>

              <ul className="mt-6 gap-3 flex flex-col text-left">
                {plan.features.map((feature, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <Check className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                    <span className="text-sm">{feature}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8">
                <button
                  onClick={() => handlePlanClick(plan)}
                  disabled={plan.disabled}
                  className={cn(
                    buttonVariants({
                      variant: plan.isPopular ? "default" : "outline",
                    }),
                    "w-full text-sm font-semibold tracking-tight",
                    "transform-gpu ring-offset-current transition-all duration-300 ease-out hover:ring-2 hover:ring-primary hover:ring-offset-1",
                    plan.isPopular && "hover:bg-primary/90",
                    !plan.isPopular && "hover:bg-primary hover:text-primary-foreground hover:border-primary",
                    plan.disabled && "opacity-50 cursor-not-allowed"
                  )}
                >
                  {plan.buttonText}
                </button>
              </div>
              
              <p className="mt-4 text-xs leading-5 text-muted-foreground">
                {plan.description}
              </p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
