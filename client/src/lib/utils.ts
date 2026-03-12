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
    case 'enquiry':
      return 'bg-gray-100 text-gray-700 border-gray-300 hover:bg-gray-200';
    case 'offer_made':
      return 'bg-orange-100 text-orange-700 border-orange-300 hover:bg-orange-200';
    case 'offer_accepted':
      return 'bg-blue-100 text-blue-700 border-blue-300 hover:bg-blue-200';
    case 'pending_confirmation':
      return 'bg-yellow-100 text-yellow-700 border-yellow-300 hover:bg-yellow-200';
    case 'pending_members':
      return 'bg-purple-100 text-purple-700 border-purple-300 hover:bg-purple-200';
    case 'awaiting_confirmation':
      return 'bg-amber-100 text-amber-700 border-amber-300 hover:bg-amber-200';
    case 'confirmed':
      return 'bg-green-100 text-green-700 border-green-300 hover:bg-green-200';
    case 'cancelled':
      return 'bg-red-100 text-red-700 border-red-300 hover:bg-red-200';
    default:
      return 'bg-gray-100 text-gray-700 border-gray-300 hover:bg-gray-200';
  }
}

export function getPaymentStatusColor(status: string): string {
  switch (status.toLowerCase()) {
    case 'fully_paid':
      return 'bg-green-100 text-green-700 border-green-300 hover:bg-green-200';
    case 'deposit_paid':
      return 'bg-blue-100 text-blue-700 border-blue-300 hover:bg-blue-200';
    case 'not_paid':
      return 'bg-red-100 text-red-700 border-red-300 hover:bg-red-200';
    default:
      return 'bg-gray-100 text-gray-700 border-gray-300 hover:bg-gray-200';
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
