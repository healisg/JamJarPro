import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams } from "wouter";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Loader2, CheckCircle, XCircle, FileText, Calendar, AlertCircle, ThumbsUp, ThumbsDown } from "lucide-react";
import { format } from "date-fns";

interface PublicQuote {
  quoteNumber: string;
  title: string;
  clientName: string;
  lineItems: string;
  subtotal: string;
  taxAmount: string;
  totalAmount: string;
  notes: string | null;
  validUntil: string | null;
  status: string;
  sentDate: string | null;
  businessName: string;
}

interface LineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export default function ViewQuotePage() {
  const params = useParams();
  const token = params.token;
  const [responded, setResponded] = useState(false);
  const [responseAction, setResponseAction] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<"accepted" | "declined" | null>(null);

  const { data: quote, isLoading, error } = useQuery<PublicQuote>({
    queryKey: ["/api/public/quote", token],
    enabled: !!token,
    queryFn: async () => {
      const res = await fetch(`/api/public/quote/${token}`);
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Quote not found");
      }
      return res.json();
    },
  });

  const respondMutation = useMutation({
    mutationFn: async (action: "accepted" | "declined") => {
      const res = await fetch(`/api/public/quote/${token}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to respond");
      }
      return res.json();
    },
    onSuccess: (_, action) => {
      setResponseAction(action);
      setResponded(true);
      setPendingAction(null);
    },
    onError: () => {
      setPendingAction(null);
    },
  });

  const formatCurrency = (amount: string | number) =>
    new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(Number(amount));

  const formatDate = (dateString: string | null) => {
    if (!dateString) return null;
    try {
      return format(new Date(dateString), "dd MMM yyyy");
    } catch {
      return dateString;
    }
  };

  const getStatusBadge = (status: string) => {
    const map: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
      draft: { label: "Draft", variant: "secondary" },
      sent: { label: "Awaiting Response", variant: "default" },
      accepted: { label: "Accepted", variant: "default" },
      declined: { label: "Declined", variant: "destructive" },
      expired: { label: "Expired", variant: "outline" },
      converted: { label: "Converted to Invoice", variant: "secondary" },
    };
    return map[status] || { label: status, variant: "secondary" };
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-muted flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !quote) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-muted flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center">
              <AlertCircle className="h-6 w-6 text-destructive" />
            </div>
            <CardTitle>Quote Not Found</CardTitle>
            <CardDescription>
              This quote link may be invalid or expired. Please contact the sender.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (responded) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-muted flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className={`mx-auto mb-4 w-12 h-12 rounded-full flex items-center justify-center ${responseAction === "accepted" ? "bg-green-500/10" : "bg-red-500/10"}`}>
              {responseAction === "accepted"
                ? <CheckCircle className="h-6 w-6 text-green-500" />
                : <XCircle className="h-6 w-6 text-red-500" />}
            </div>
            <CardTitle className={responseAction === "accepted" ? "text-green-600" : "text-red-600"}>
              {responseAction === "accepted" ? "Quote Accepted!" : "Quote Declined"}
            </CardTitle>
            <CardDescription>
              {responseAction === "accepted"
                ? `Thank you! You've accepted quote ${quote.quoteNumber}. ${quote.businessName} has been notified and a draft invoice will be sent to you shortly.`
                : `You've declined quote ${quote.quoteNumber}. Feel free to reach out if you'd like to discuss further.`}
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const lineItems: LineItem[] = (() => {
    try { return JSON.parse(quote.lineItems || "[]"); } catch { return []; }
  })();

  const statusBadge = getStatusBadge(quote.status);
  const alreadyResponded = ["accepted", "declined", "expired", "converted"].includes(quote.status);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center border-b pb-6">
          <div className="mx-auto mb-2 w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
            <FileText className="h-6 w-6 text-primary" />
          </div>
          <CardTitle className="text-2xl">{quote.title}</CardTitle>
          <CardDescription className="text-base">
            {quote.quoteNumber} · From {quote.businessName}
          </CardDescription>
          <div className="mt-2">
            <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
          </div>
        </CardHeader>

        <CardContent className="pt-6 space-y-6">
          <div className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground">Prepared for:</span>
            <span className="font-medium">{quote.clientName}</span>
          </div>

          {quote.validUntil && (
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Valid until:
              </span>
              <span className="font-medium">{formatDate(quote.validUntil)}</span>
            </div>
          )}

          <Separator />

          {lineItems.length > 0 && (
            <div>
              <h3 className="font-semibold mb-3 text-sm text-muted-foreground uppercase tracking-wide">Line Items</h3>
              <div className="space-y-2">
                {lineItems.map((item, i) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b border-muted last:border-0">
                    <div className="flex-1">
                      <p className="font-medium text-sm">{item.description}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.quantity} × {formatCurrency(item.unitPrice)}
                      </p>
                    </div>
                    <span className="font-medium text-sm ml-4">{formatCurrency(item.total)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-muted/50 p-4 rounded-lg space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatCurrency(quote.subtotal)}</span>
            </div>
            {Number(quote.taxAmount) > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">VAT / Tax</span>
                <span>{formatCurrency(quote.taxAmount)}</span>
              </div>
            )}
            <Separator className="my-2" />
            <div className="flex justify-between items-center">
              <span className="font-semibold text-lg">Total</span>
              <span className="font-bold text-2xl text-primary">{formatCurrency(quote.totalAmount)}</span>
            </div>
          </div>

          {quote.notes && (
            <div className="bg-muted/30 p-4 rounded-lg">
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{quote.notes}</p>
            </div>
          )}
        </CardContent>

        {!alreadyResponded && (
          <CardFooter className="flex gap-3 border-t pt-6">
            <Button
              variant="outline"
              className="flex-1 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
              onClick={() => { setPendingAction("declined"); respondMutation.mutate("declined"); }}
              disabled={respondMutation.isPending}
            >
              {pendingAction === "declined" && respondMutation.isPending
                ? <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                : <ThumbsDown className="mr-2 h-4 w-4" />}
              Decline
            </Button>
            <Button
              className="flex-1"
              onClick={() => { setPendingAction("accepted"); respondMutation.mutate("accepted"); }}
              disabled={respondMutation.isPending}
            >
              {pendingAction === "accepted" && respondMutation.isPending
                ? <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                : <ThumbsUp className="mr-2 h-4 w-4" />}
              Accept Quote
            </Button>
          </CardFooter>
        )}

        {alreadyResponded && quote.status !== "sent" && (
          <CardFooter className="border-t pt-4">
            <p className="text-sm text-muted-foreground text-center w-full">
              {quote.status === "accepted" && "This quote has been accepted."}
              {quote.status === "declined" && "This quote has been declined."}
              {quote.status === "expired" && "This quote has expired."}
              {quote.status === "converted" && "This quote has been converted to an invoice."}
            </p>
          </CardFooter>
        )}
      </Card>
    </div>
  );
}
