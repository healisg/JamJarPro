import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, isToday, isTomorrow, isYesterday, formatDistanceToNow } from 'date-fns';
import React from 'react';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: 2
  }).format(amount);
}

export function formatDate(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  if (isToday(dateObj)) {
    return `Today, ${format(dateObj, 'h:mm a')}`;
  } else if (isTomorrow(dateObj)) {
    return `Tomorrow, ${format(dateObj, 'h:mm a')}`;
  } else if (isYesterday(dateObj)) {
    return `Yesterday, ${format(dateObj, 'h:mm a')}`;
  } else {
    return format(dateObj, 'MMM d, yyyy • h:mm a');
  }
}

export function formatDateShort(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return format(dateObj, 'MMM d, yyyy');
}

export function formatTimeAgo(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return formatDistanceToNow(dateObj, { addSuffix: true });
}

export function getStatusColor(status: string): string {
  switch (status.toLowerCase()) {
    case 'confirmed':
      return 'text-secondary bg-secondary/20';
    case 'pending':
      return 'text-amber-500 bg-amber-500/20';
    case 'cancelled':
      return 'text-destructive bg-destructive/20';
    case 'free_trial':
      return 'text-primary bg-primary/20';
    case 'active':
      return 'text-secondary bg-secondary/20';
    case 'past_due':
      return 'text-amber-500 bg-amber-500/20';
    default:
      return 'text-muted-foreground bg-muted';
  }
}

export function getPaymentStatusColor(status: string): string {
  switch (status.toLowerCase()) {
    case 'fully_paid':
      return 'text-secondary bg-secondary/20';
    case 'deposit_paid':
      return 'text-amber-500 bg-amber-500/20';
    case 'not_paid':
      return 'text-destructive bg-destructive/20';
    default:
      return 'text-muted-foreground bg-muted';
  }
}

export function getCategoryIcon(category: string): string {
  switch (category.toLowerCase()) {
    case 'travel':
      return 'plane-departure';
    case 'equipment':
      return 'guitar';
    case 'lodging':
      return 'hotel';
    case 'food':
      return 'utensils';
    case 'other':
      return 'ellipsis-h';
    default:
      return 'tag';
  }
}

export function getInitials(name: string): string {
  if (!name) return '';
  
  return name
    .split(' ')
    .map(part => part.charAt(0))
    .join('')
    .toUpperCase()
    .substring(0, 2);
}

export function validateEmail(email: string): boolean {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

interface ThemeProviderProps {
  children: React.ReactNode;
  defaultTheme?: string;
  storageKey?: string;
  [key: string]: any;
}

export const ThemeProvider = ({ 
  children, 
  defaultTheme = "system", 
  storageKey = "vite-ui-theme", 
  ...props 
}: ThemeProviderProps) => {
  return children;
};
