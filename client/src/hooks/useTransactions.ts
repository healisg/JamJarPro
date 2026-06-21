import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { Transaction } from "@shared/schema";

export interface TransactionFilters {
  taxYear?: string;
  gigId?: number;
  kind?: string;
  category?: string;
  direction?: string;
  dateFrom?: string;
  dateTo?: string;
  includeVoided?: string;
}

export interface TransactionSummary {
  taxYear: string;
  income: Record<string, number> & { total: number };
  expenses: Record<string, number> & { total: number };
  net: number;
}

function buildQueryString(filters: TransactionFilters): string {
  const params = new URLSearchParams();
  if (filters.taxYear) params.set("taxYear", filters.taxYear);
  if (filters.gigId != null) params.set("gigId", String(filters.gigId));
  if (filters.kind) params.set("kind", filters.kind);
  if (filters.category) params.set("category", filters.category);
  if (filters.direction) params.set("direction", filters.direction);
  if (filters.dateFrom) params.set("dateFrom", filters.dateFrom);
  if (filters.dateTo) params.set("dateTo", filters.dateTo);
  if (filters.includeVoided) params.set("includeVoided", filters.includeVoided);
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function useTransactions(filters: TransactionFilters = {}) {
  const qs = buildQueryString(filters);
  return useQuery<Transaction[]>({
    queryKey: ["/api/transactions", filters],
    queryFn: async () => {
      const res = await fetch(`/api/transactions${qs}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch transactions");
      return res.json();
    },
  });
}

export function useTransactionSummary(taxYear: string) {
  return useQuery<TransactionSummary>({
    queryKey: ["/api/transactions/summary", taxYear],
    queryFn: async () => {
      const res = await fetch(`/api/transactions/summary?taxYear=${encodeURIComponent(taxYear)}`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch transaction summary");
      return res.json();
    },
    enabled: !!taxYear,
  });
}

export function useCreateTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      apiRequest("POST", "/api/transactions", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
    },
  });
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: number } & Record<string, unknown>) =>
      apiRequest("PATCH", `/api/transactions/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
    },
  });
}

export function useVoidTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      apiRequest("DELETE", `/api/transactions/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
    },
  });
}
