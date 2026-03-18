import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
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
import { Textarea } from "@/components/ui/textarea";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { User, PaymentMethod, insertPaymentMethodSchema } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Loader2, Plus, Trash2, Star, Building2, Globe, Mail } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

// Profile schema
const profileSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email"),
  phone: z.string().optional(),
  bio: z.string().max(500, "Bio must be less than 500 characters").optional(),
  genre: z.string().optional(),
  website: z.string()
    .optional()
    .transform((val) => {
      if (!val || val === "") return "";
      // Add https:// if no protocol is present
      if (!/^https?:\/\//.test(val)) {
        return `https://${val}`;
      }
      return val;
    })
    .refine((val) => {
      if (!val || val === "") return true;
      try {
        new URL(val);
        return true;
      } catch {
        return false;
      }
    }, "Please enter a valid URL")
    .or(z.literal("")),
  accountType: z.enum(["individual", "band", "manager"]),
  taxId: z.string().optional(),
  paymentEmail: z.string().email("Please enter a valid email for payments").optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zip: z.string().optional(),
  country: z.string().optional(),
});

// Notification schema
const notificationSchema = z.object({
  emailNotifications: z.boolean().default(true),
  smsNotifications: z.boolean().default(false),
  newGigAlerts: z.boolean().default(true),
  paymentAlerts: z.boolean().default(true),
  marketingEmails: z.boolean().default(false),
});

type ProfileFormValues = z.infer<typeof profileSchema>;
type NotificationFormValues = z.infer<typeof notificationSchema>;

const addPaymentMethodSchema = insertPaymentMethodSchema.extend({
  type: z.enum(["uk_bank", "iban", "paypal"]),
  label: z.string().min(1, "Label is required"),
  accountName: z.string().optional(),
  sortCode: z.string().optional(),
  accountNumber: z.string().optional(),
  iban: z.string().optional(),
  bic: z.string().optional(),
  paypalEmail: z.string().optional(),
}).superRefine((data, ctx) => {
  if (data.type === "uk_bank") {
    if (!data.sortCode) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Sort code is required", path: ["sortCode"] });
    if (!data.accountNumber) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Account number is required", path: ["accountNumber"] });
  }
  if (data.type === "iban") {
    if (!data.iban) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "IBAN is required", path: ["iban"] });
  }
  if (data.type === "paypal") {
    if (!data.paypalEmail) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "PayPal email is required", path: ["paypalEmail"] });
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.paypalEmail)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Please enter a valid email", path: ["paypalEmail"] });
  }
});

type AddPaymentMethodValues = z.infer<typeof addPaymentMethodSchema>;

export default function ProfilePage() {
  const { toast } = useToast();
  const urlParams = new URLSearchParams(window.location.search);
  const tabFromUrl = urlParams.get("tab");
  const [activeTab, setActiveTab] = useState(tabFromUrl || "personal");
  const [showAddPaymentMethod, setShowAddPaymentMethod] = useState(false);
  
  // Fetch current user data
  const { data: user, isLoading: userLoading, isError: userError } = useQuery<User>({
    queryKey: ["/api/user"],
  });
  
  // Set up profile form
  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      bio: "",
      genre: "",
      website: "",
      accountType: "individual",
      taxId: "",
      paymentEmail: "",
      address: "",
      city: "",
      state: "",
      zip: "",
      country: "",
    },
  });
  
  // Set up notifications form
  const notificationForm = useForm<NotificationFormValues>({
    resolver: zodResolver(notificationSchema),
    defaultValues: {
      emailNotifications: true,
      smsNotifications: false,
      newGigAlerts: true,
      paymentAlerts: true,
      marketingEmails: false,
    },
  });
  
  // Update form values when user data is loaded
  useEffect(() => {
    if (user) {
      profileForm.reset({
        name: user.username || "",
        email: user.email || "",
        phone: user.phone || "",
        bio: user.bio || "",
        genre: user.genre || "",
        website: user.website || "",
        accountType: (user.accountType as any) || "individual",
        taxId: user.taxId || "",
        paymentEmail: user.paymentEmail || user.email || "",
        address: user.address || "",
        city: user.city || "",
        state: user.state || "",
        zip: user.zip || "",
        country: user.country || "",
      });
      
      if (user.notificationPreferences) {
        try {
          const prefs = JSON.parse(user.notificationPreferences);
          notificationForm.reset({
            emailNotifications: prefs.emailNotifications ?? true,
            smsNotifications: prefs.smsNotifications ?? false,
            newGigAlerts: prefs.newGigAlerts ?? true,
            paymentAlerts: prefs.paymentAlerts ?? true,
            marketingEmails: prefs.marketingEmails ?? false,
          });
        } catch (e) {
          console.error("Failed to parse notification preferences", e);
        }
      }
    }
  }, [user, profileForm, notificationForm]);
  
  // Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (data: Partial<User>) => {
      const res = await apiRequest("PUT", "/api/user", data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    },
  });
  
  // Handle profile form submission
  const onProfileSubmit = (data: ProfileFormValues) => {
    updateProfileMutation.mutate({
      username: data.name,
      email: data.email,
      phone: data.phone || null,
      bio: data.bio || null,
      genre: data.genre || null,
      website: data.website || null,
      accountType: data.accountType,
      taxId: data.taxId || null,
      paymentEmail: data.paymentEmail || null,
      address: data.address || null,
      city: data.city || null,
      state: data.state || null,
      zip: data.zip || null,
      country: data.country || null,
    });
  };
  
  // Handle notification form submission
  const onNotificationSubmit = (data: NotificationFormValues) => {
    updateProfileMutation.mutate({
      notificationPreferences: JSON.stringify(data),
    });
  };

  // Payment methods
  const { data: paymentMethods, isLoading: paymentMethodsLoading } = useQuery<PaymentMethod[]>({
    queryKey: ["/api/payment-methods"],
    queryFn: async () => {
      const res = await fetch("/api/payment-methods", { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const addPaymentMethodForm = useForm<AddPaymentMethodValues>({
    resolver: zodResolver(addPaymentMethodSchema),
    defaultValues: {
      type: "uk_bank",
      label: "",
      accountName: "",
      sortCode: "",
      accountNumber: "",
      iban: "",
      bic: "",
      paypalEmail: "",
      isDefault: false,
    },
  });

  const selectedPaymentType = addPaymentMethodForm.watch("type");

  const addPaymentMethodMutation = useMutation({
    mutationFn: async (data: AddPaymentMethodValues) => {
      const res = await apiRequest("POST", "/api/payment-methods", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payment-methods"] });
      addPaymentMethodForm.reset({
        type: "uk_bank",
        label: "",
        accountName: "",
        sortCode: "",
        accountNumber: "",
        iban: "",
        bic: "",
        paypalEmail: "",
        isDefault: false,
      });
      setShowAddPaymentMethod(false);
      toast({ title: "Payment method added", description: "Your payment method has been saved." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message || "Failed to add payment method.", variant: "destructive" });
    },
  });

  const deletePaymentMethodMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("DELETE", `/api/payment-methods/${id}`);
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payment-methods"] });
      toast({ title: "Payment method deleted" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message || "Failed to delete payment method.", variant: "destructive" });
    },
  });

  const setDefaultPaymentMethodMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("PATCH", `/api/payment-methods/${id}`, { isDefault: true });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payment-methods"] });
      toast({ title: "Default payment method updated" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message || "Failed to update default.", variant: "destructive" });
    },
  });

  const onAddPaymentMethod = (data: AddPaymentMethodValues) => {
    addPaymentMethodMutation.mutate(data);
  };
  
  // Loading state
  if (userLoading) {
    return (
      <DashboardLayout title="Profile">
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }
  
  // Error state
  if (userError) {
    return (
      <DashboardLayout title="Profile">
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            Failed to load user profile. Please try refreshing the page.
          </AlertDescription>
        </Alert>
      </DashboardLayout>
    );
  }
  
  return (
    <DashboardLayout title="Profile">
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold">Profile Settings</h1>
          <p className="text-muted-foreground">
            Manage your account information and preferences
          </p>
        </div>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 mb-4">
            <TabsTrigger value="personal">Personal Info</TabsTrigger>
            <TabsTrigger value="professional">Professional Info</TabsTrigger>
            <TabsTrigger value="payments">Payment Details</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
          </TabsList>
          
          {/* Personal Info Tab */}
          <TabsContent value="personal">
            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
                <CardDescription>
                  Update your personal details and contact information
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...profileForm}>
                  <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField
                        control={profileForm.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Name</FormLabel>
                            <FormControl>
                              <Input className="h-11" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={profileForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Email</FormLabel>
                            <FormControl>
                              <Input className="h-11" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={profileForm.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Phone</FormLabel>
                            <FormControl>
                              <Input className="h-11" {...field} />
                            </FormControl>
                            <FormDescription>
                              Used for important notifications and booking contacts
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={profileForm.control}
                        name="accountType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Account Type</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger className="h-11">
                                  <SelectValue placeholder="Select account type" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="individual">Individual Musician</SelectItem>
                                <SelectItem value="band">Band</SelectItem>
                                <SelectItem value="manager">Manager</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <FormField
                      control={profileForm.control}
                      name="bio"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Bio</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Tell venues and promoters about yourself or your band" 
                              className="resize-none min-h-[120px]" 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                          <FormDescription className="text-right">
                            {field.value?.length || 0}/500
                          </FormDescription>
                        </FormItem>
                      )}
                    />
                    
                    <Button 
                      type="submit"
                      disabled={updateProfileMutation.isPending}
                      className="w-full h-12 text-sm font-semibold"
                    >
                      {updateProfileMutation.isPending && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Save Changes
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Professional Info Tab */}
          <TabsContent value="professional">
            <Card>
              <CardHeader>
                <CardTitle>Professional Information</CardTitle>
                <CardDescription>
                  Tell venues about your music and professional details
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...profileForm}>
                  <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField
                        control={profileForm.control}
                        name="genre"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Music Genre</FormLabel>
                            <Select 
                              onValueChange={field.onChange} 
                              defaultValue={field.value || undefined}
                            >
                              <FormControl>
                                <SelectTrigger className="h-11">
                                  <SelectValue placeholder="Select a genre" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="rock">Rock</SelectItem>
                                <SelectItem value="pop">Pop</SelectItem>
                                <SelectItem value="jazz">Jazz</SelectItem>
                                <SelectItem value="classical">Classical</SelectItem>
                                <SelectItem value="electronic">Electronic</SelectItem>
                                <SelectItem value="hiphop">Hip Hop</SelectItem>
                                <SelectItem value="rnb">R&B</SelectItem>
                                <SelectItem value="folk">Folk</SelectItem>
                                <SelectItem value="country">Country</SelectItem>
                                <SelectItem value="metal">Metal</SelectItem>
                                <SelectItem value="blues">Blues</SelectItem>
                                <SelectItem value="gospel">Gospel</SelectItem>
                                <SelectItem value="other">Other</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={profileForm.control}
                        name="website"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Website</FormLabel>
                            <FormControl>
                              <Input placeholder="https://yourwebsite.com" className="h-11" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <Button 
                      type="submit"
                      disabled={updateProfileMutation.isPending}
                      className="w-full h-12 text-sm font-semibold"
                    >
                      {updateProfileMutation.isPending && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Save Changes
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Payment Details Tab */}
          <TabsContent value="payments">
            <Card>
              <CardHeader>
                <CardTitle>Payment Information</CardTitle>
                <CardDescription>
                  Set up how you receive payments from venues and events
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...profileForm}>
                  <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField
                        control={profileForm.control}
                        name="paymentEmail"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Payment Email</FormLabel>
                            <FormControl>
                              <Input className="h-11" {...field} />
                            </FormControl>
                            <FormDescription>
                              Email used for receiving payments (PayPal, etc.)
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={profileForm.control}
                        name="taxId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Tax ID / VAT Number</FormLabel>
                            <FormControl>
                              <Input className="h-11" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField
                        control={profileForm.control}
                        name="address"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Address</FormLabel>
                            <FormControl>
                              <Input className="h-11" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={profileForm.control}
                        name="city"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">City</FormLabel>
                            <FormControl>
                              <Input className="h-11" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={profileForm.control}
                        name="state"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">State/Province</FormLabel>
                            <FormControl>
                              <Input className="h-11" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={profileForm.control}
                        name="zip"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Postal/ZIP Code</FormLabel>
                            <FormControl>
                              <Input className="h-11" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={profileForm.control}
                        name="country"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Country</FormLabel>
                            <Select 
                              onValueChange={field.onChange} 
                              defaultValue={field.value || undefined}
                            >
                              <FormControl>
                                <SelectTrigger className="h-11">
                                  <SelectValue placeholder="Select a country" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="US">United States</SelectItem>
                                <SelectItem value="GB">United Kingdom</SelectItem>
                                <SelectItem value="CA">Canada</SelectItem>
                                <SelectItem value="AU">Australia</SelectItem>
                                <SelectItem value="DE">Germany</SelectItem>
                                <SelectItem value="FR">France</SelectItem>
                                <SelectItem value="ES">Spain</SelectItem>
                                <SelectItem value="IT">Italy</SelectItem>
                                <SelectItem value="JP">Japan</SelectItem>
                                <SelectItem value="other">Other</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <Button 
                      type="submit"
                      disabled={updateProfileMutation.isPending}
                      className="w-full h-12 text-sm font-semibold"
                    >
                      {updateProfileMutation.isPending && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Save Changes
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>

            {/* Payment Methods Manager */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Your Payment Methods</CardTitle>
                    <CardDescription>
                      Saved methods for receiving payments on invoices
                    </CardDescription>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => setShowAddPaymentMethod(!showAddPaymentMethod)}
                    variant={showAddPaymentMethod ? "outline" : "default"}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    {showAddPaymentMethod ? "Cancel" : "Add Method"}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Add payment method form */}
                {showAddPaymentMethod && (
                  <div className="border rounded-lg p-4 space-y-4 bg-muted/30">
                    <Form {...addPaymentMethodForm}>
                      <form onSubmit={addPaymentMethodForm.handleSubmit(onAddPaymentMethod)} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <FormField
                            control={addPaymentMethodForm.control}
                            name="type"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Type</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select type" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="uk_bank">UK Bank Transfer</SelectItem>
                                    <SelectItem value="iban">IBAN</SelectItem>
                                    <SelectItem value="paypal">PayPal</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={addPaymentMethodForm.control}
                            name="label"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Label</FormLabel>
                                <FormControl>
                                  <Input placeholder="e.g. Main Account" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        {selectedPaymentType === "uk_bank" && (
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <FormField
                              control={addPaymentMethodForm.control}
                              name="accountName"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Account Name</FormLabel>
                                  <FormControl>
                                    <Input placeholder="Full name" {...field} value={field.value || ""} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={addPaymentMethodForm.control}
                              name="sortCode"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Sort Code</FormLabel>
                                  <FormControl>
                                    <Input placeholder="00-00-00" {...field} value={field.value || ""} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={addPaymentMethodForm.control}
                              name="accountNumber"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Account Number</FormLabel>
                                  <FormControl>
                                    <Input placeholder="12345678" {...field} value={field.value || ""} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                        )}

                        {selectedPaymentType === "iban" && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                              control={addPaymentMethodForm.control}
                              name="iban"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>IBAN</FormLabel>
                                  <FormControl>
                                    <Input placeholder="GB00XXXX..." {...field} value={field.value || ""} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={addPaymentMethodForm.control}
                              name="bic"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>BIC / SWIFT</FormLabel>
                                  <FormControl>
                                    <Input placeholder="XXXXGB2L" {...field} value={field.value || ""} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                        )}

                        {selectedPaymentType === "paypal" && (
                          <FormField
                            control={addPaymentMethodForm.control}
                            name="paypalEmail"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>PayPal Email</FormLabel>
                                <FormControl>
                                  <Input type="email" placeholder="paypal@example.com" {...field} value={field.value || ""} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        )}

                        <div className="flex items-center gap-2">
                          <FormField
                            control={addPaymentMethodForm.control}
                            name="isDefault"
                            render={({ field }) => (
                              <FormItem className="flex items-center gap-2 space-y-0">
                                <FormControl>
                                  <Switch checked={!!field.value} onCheckedChange={field.onChange} />
                                </FormControl>
                                <FormLabel className="font-normal">Set as default</FormLabel>
                              </FormItem>
                            )}
                          />
                        </div>

                        <Button type="submit" disabled={addPaymentMethodMutation.isPending} size="sm">
                          {addPaymentMethodMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Save Payment Method
                        </Button>
                      </form>
                    </Form>
                  </div>
                )}

                {/* List of saved payment methods */}
                {paymentMethodsLoading ? (
                  <div className="flex items-center justify-center py-6">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                ) : !paymentMethods || paymentMethods.length === 0 ? (
                  <div className="text-center py-6 text-sm text-muted-foreground">
                    No payment methods saved yet. Add one above to have it appear on your invoices.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {paymentMethods.map((pm) => (
                      <div key={pm.id} className="flex items-center justify-between p-3 rounded-lg border bg-background">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex-shrink-0 text-muted-foreground">
                            {pm.type === "uk_bank" && <Building2 className="h-4 w-4" />}
                            {pm.type === "iban" && <Globe className="h-4 w-4" />}
                            {pm.type === "paypal" && <Mail className="h-4 w-4" />}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium truncate">{pm.label}</span>
                              {pm.isDefault && (
                                <Badge variant="secondary" className="text-xs flex-shrink-0">
                                  <Star className="h-3 w-3 mr-1" />
                                  Default
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground truncate">
                              {pm.type === "uk_bank" && `${pm.accountName || ""} · Sort: ${pm.sortCode || ""} · Acc: ${pm.accountNumber || ""}`}
                              {pm.type === "iban" && `IBAN: ${pm.iban || ""} · BIC: ${pm.bic || ""}`}
                              {pm.type === "paypal" && `PayPal: ${pm.paypalEmail || ""}`}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {!pm.isDefault && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDefaultPaymentMethodMutation.mutate(pm.id)}
                              disabled={setDefaultPaymentMethodMutation.isPending}
                              title="Set as default"
                            >
                              <Star className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deletePaymentMethodMutation.mutate(pm.id)}
                            disabled={deletePaymentMethodMutation.isPending}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Notifications Tab */}
          <TabsContent value="notifications">
            <Card>
              <CardHeader>
                <CardTitle>Notification Preferences</CardTitle>
                <CardDescription>
                  Control how and when you receive notifications
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...notificationForm}>
                  <form onSubmit={notificationForm.handleSubmit(onNotificationSubmit)} className="space-y-6">
                    <div className="space-y-4">
                      <FormField
                        control={notificationForm.control}
                        name="emailNotifications"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between">
                            <div className="space-y-0.5">
                              <FormLabel>Email Notifications</FormLabel>
                              <FormDescription>
                                Receive notifications via email
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={notificationForm.control}
                        name="smsNotifications"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between">
                            <div className="space-y-0.5">
                              <FormLabel>SMS Notifications</FormLabel>
                              <FormDescription>
                                Receive notifications via text message
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={notificationForm.control}
                        name="newGigAlerts"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between">
                            <div className="space-y-0.5">
                              <FormLabel>New Gig Alerts</FormLabel>
                              <FormDescription>
                                Get notified about new booking opportunities
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={notificationForm.control}
                        name="paymentAlerts"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between">
                            <div className="space-y-0.5">
                              <FormLabel>Payment Alerts</FormLabel>
                              <FormDescription>
                                Get notified about payments and invoices
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={notificationForm.control}
                        name="marketingEmails"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between">
                            <div className="space-y-0.5">
                              <FormLabel>Marketing Emails</FormLabel>
                              <FormDescription>
                                Receive product updates and marketing offers
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <div className="flex justify-end">
                      <Button 
                        type="submit"
                        disabled={updateProfileMutation.isPending}
                      >
                        {updateProfileMutation.isPending && (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        Save Preferences
                      </Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}