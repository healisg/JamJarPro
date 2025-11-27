import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle,
  DialogTrigger 
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { PaymentMethod } from "@shared/schema";
import { 
  Plus, 
  Trash2, 
  Edit, 
  CreditCard, 
  Building2, 
  Globe, 
  Loader2,
  Star,
  StarOff,
  Zap
} from "lucide-react";

const paymentMethodSchema = z.object({
  type: z.enum(["uk_bank", "iban", "paypal", "stripe"]),
  label: z.string().min(1, "Please enter a label for this payment method"),
  isDefault: z.boolean().default(false),
  accountName: z.string().optional().or(z.literal("")),
  sortCode: z.string().optional().or(z.literal("")),
  accountNumber: z.string().optional().or(z.literal("")),
  iban: z.string().optional().or(z.literal("")),
  bic: z.string().optional().or(z.literal("")),
  paypalEmail: z.string().email("Please enter a valid email").optional().or(z.literal("")),
  stripeAccountId: z.string().optional().or(z.literal("")),
}).refine((data) => {
  if (data.type === "uk_bank") {
    return data.sortCode && data.sortCode.length > 0 && data.accountNumber && data.accountNumber.length > 0;
  }
  if (data.type === "iban") {
    return data.iban && data.iban.length > 0;
  }
  if (data.type === "paypal") {
    return data.paypalEmail && data.paypalEmail.length > 0;
  }
  if (data.type === "stripe") {
    return data.stripeAccountId && data.stripeAccountId.length > 0;
  }
  return true;
}, {
  message: "Please fill in all required fields for this payment type",
  path: ["type"],
});

type PaymentMethodFormData = z.infer<typeof paymentMethodSchema>;

export function PaymentMethodsManager() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingMethod, setEditingMethod] = useState<PaymentMethod | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);

  const { data: paymentMethods = [], isLoading, refetch } = useQuery<PaymentMethod[]>({
    queryKey: ["/api/payment-methods"],
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: async () => {
      const res = await fetch("/api/payment-methods", {
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error(`Failed to fetch payment methods: ${res.status}`);
      }
      return await res.json();
    },
  });

  const form = useForm<PaymentMethodFormData>({
    resolver: zodResolver(paymentMethodSchema),
    defaultValues: {
      type: "uk_bank",
      label: "",
      isDefault: false,
      accountName: "",
      sortCode: "",
      accountNumber: "",
      iban: "",
      bic: "",
      paypalEmail: "",
      stripeAccountId: "",
    },
  });

  const watchType = form.watch("type");

  const createMutation = useMutation({
    mutationFn: async (data: PaymentMethodFormData) => {
      const res = await apiRequest("POST", "/api/payment-methods", data);
      return await res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/payment-methods"] });
      await refetch();
      toast({
        title: "Payment method added",
        description: "Your payment method has been saved successfully.",
      });
      setIsDialogOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to add payment method",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<PaymentMethodFormData> }) => {
      const res = await apiRequest("PATCH", `/api/payment-methods/${id}`, data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payment-methods"] });
      toast({
        title: "Payment method updated",
        description: "Your payment method has been updated successfully.",
      });
      setIsDialogOpen(false);
      setEditingMethod(null);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to update payment method",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/payment-methods/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payment-methods"] });
      toast({
        title: "Payment method deleted",
        description: "Your payment method has been removed.",
      });
      setDeleteConfirmId(null);
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to delete payment method",
      });
    },
  });

  const setDefaultMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("POST", `/api/payment-methods/${id}/default`);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payment-methods"] });
      toast({
        title: "Default updated",
        description: "Default payment method has been updated.",
      });
    },
  });

  const onSubmit = (data: PaymentMethodFormData) => {
    if (editingMethod) {
      updateMutation.mutate({ id: editingMethod.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (method: PaymentMethod) => {
    setEditingMethod(method);
    form.reset({
      type: method.type,
      label: method.label,
      isDefault: method.isDefault || false,
      accountName: method.accountName || "",
      sortCode: method.sortCode || "",
      accountNumber: method.accountNumber || "",
      iban: method.iban || "",
      bic: method.bic || "",
      paypalEmail: method.paypalEmail || "",
      stripeAccountId: method.stripeAccountId || "",
    });
    setIsDialogOpen(true);
  };

  const handleAddNew = () => {
    setEditingMethod(null);
    form.reset({
      type: "uk_bank",
      label: "",
      isDefault: paymentMethods.length === 0,
      accountName: "",
      sortCode: "",
      accountNumber: "",
      iban: "",
      bic: "",
      paypalEmail: "",
    });
    setIsDialogOpen(true);
  };

  const getPaymentIcon = (type: string) => {
    switch (type) {
      case "uk_bank":
        return <Building2 className="h-5 w-5" />;
      case "iban":
        return <Globe className="h-5 w-5" />;
      case "paypal":
        return <CreditCard className="h-5 w-5" />;
      case "stripe":
        return <Zap className="h-5 w-5" />;
      default:
        return <CreditCard className="h-5 w-5" />;
    }
  };

  const getPaymentTypeLabel = (type: string) => {
    switch (type) {
      case "uk_bank":
        return "UK Bank Transfer";
      case "iban":
        return "IBAN Transfer";
      case "paypal":
        return "PayPal";
      case "stripe":
        return "Stripe";
      default:
        return type;
    }
  };

  const getMaskedDetails = (method: PaymentMethod) => {
    switch (method.type) {
      case "uk_bank":
        return `Sort: ${method.sortCode} | Acc: ****${method.accountNumber?.slice(-4)}`;
      case "iban":
        return `IBAN: ****${method.iban?.slice(-4)}`;
      case "paypal":
        return method.paypalEmail;
      case "stripe":
        return `Account ID: ****${method.stripeAccountId?.slice(-8)}`;
      default:
        return "";
    }
  };

  return (
    <Card className="mt-6">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Payment Methods</CardTitle>
            <CardDescription>
              Add your bank details for receiving payments. These will appear on your invoices.
            </CardDescription>
          </div>
          <Button onClick={handleAddNew} data-testid="button-add-payment-method">
            <Plus className="h-4 w-4 mr-2" />
            Add Method
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : paymentMethods.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <CreditCard className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No payment methods added yet.</p>
            <p className="text-sm">Add your bank details to include them on invoices.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {paymentMethods.map((method) => (
              <div 
                key={method.id} 
                className="flex items-center justify-between p-4 border rounded-lg"
                data-testid={`payment-method-${method.id}`}
              >
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-muted rounded-lg">
                    {getPaymentIcon(method.type)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{method.label}</span>
                      {method.isDefault && (
                        <Badge variant="secondary">Default</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {getPaymentTypeLabel(method.type)} - {getMaskedDetails(method)}
                    </p>
                    {method.accountName && (
                      <p className="text-sm text-muted-foreground">
                        Account: {method.accountName}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {!method.isDefault && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDefaultMutation.mutate(method.id)}
                      disabled={setDefaultMutation.isPending}
                      data-testid={`button-set-default-${method.id}`}
                    >
                      <StarOff className="h-4 w-4 mr-1" />
                      Set Default
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleEdit(method)}
                    data-testid={`button-edit-payment-${method.id}`}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  {deleteConfirmId === method.id ? (
                    <div className="flex items-center gap-2">
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => deleteMutation.mutate(method.id)}
                        disabled={deleteMutation.isPending}
                        data-testid={`button-confirm-delete-${method.id}`}
                      >
                        Confirm
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteConfirmId(null)}
                        data-testid={`button-cancel-delete-${method.id}`}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteConfirmId(method.id)}
                      data-testid={`button-delete-payment-${method.id}`}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingMethod ? "Edit Payment Method" : "Add Payment Method"}
              </DialogTitle>
              <DialogDescription>
                Add your bank details to receive payments. These details will be securely stored and displayed on invoices.
              </DialogDescription>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Payment Type</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-payment-type">
                            <SelectValue placeholder="Select payment type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="uk_bank">UK Bank Transfer</SelectItem>
                          <SelectItem value="iban">IBAN Transfer</SelectItem>
                          <SelectItem value="paypal">PayPal</SelectItem>
                          <SelectItem value="stripe">Stripe</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="label"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Label</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="e.g., Main Business Account" 
                          {...field} 
                          data-testid="input-payment-label"
                        />
                      </FormControl>
                      <FormDescription>
                        A name to identify this payment method
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {watchType === "uk_bank" && (
                  <>
                    <FormField
                      control={form.control}
                      name="accountName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Account Holder Name</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="John Smith" 
                              {...field} 
                              data-testid="input-account-name"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="sortCode"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Sort Code</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="00-00-00" 
                                {...field} 
                                data-testid="input-sort-code"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="accountNumber"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Account Number</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="12345678" 
                                {...field} 
                                data-testid="input-account-number"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </>
                )}

                {watchType === "iban" && (
                  <>
                    <FormField
                      control={form.control}
                      name="accountName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Account Holder Name</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="John Smith" 
                              {...field}
                              data-testid="input-account-name"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="iban"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>IBAN</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="GB00 XXXX 0000 0000 0000 00" 
                              {...field}
                              data-testid="input-iban"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="bic"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>BIC/SWIFT (Optional)</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="XXXXXXXX" 
                              {...field}
                              data-testid="input-bic"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </>
                )}

                {watchType === "paypal" && (
                  <FormField
                    control={form.control}
                    name="paypalEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>PayPal Email</FormLabel>
                        <FormControl>
                          <Input 
                            type="email"
                            placeholder="you@example.com" 
                            {...field}
                            data-testid="input-paypal-email"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                {watchType === "stripe" && (
                  <FormField
                    control={form.control}
                    name="stripeAccountId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Stripe Account ID</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="acct_xxxxxxxxxxxxxxxx" 
                            {...field}
                            data-testid="input-stripe-account-id"
                          />
                        </FormControl>
                        <FormDescription>
                          Your Stripe connected account ID
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <FormField
                  control={form.control}
                  name="isDefault"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                      <div className="space-y-0.5">
                        <FormLabel>Set as Default</FormLabel>
                        <FormDescription>
                          Use this payment method by default on new invoices
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="switch-default-payment"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <DialogFooter>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setIsDialogOpen(false)}
                    data-testid="button-cancel-payment"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={createMutation.isPending || updateMutation.isPending}
                    data-testid="button-save-payment"
                  >
                    {(createMutation.isPending || updateMutation.isPending) && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    {editingMethod ? "Update" : "Add"} Payment Method
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
