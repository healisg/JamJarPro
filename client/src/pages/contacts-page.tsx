import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertClientSchema, type Client, type Gig, type Invoice } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import {
  Users, Plus, Search, Mail, Phone, MapPin, FileText, Calendar,
  Pencil, Trash2, ChevronRight, ArrowLeft, StickyNote, TrendingUp,
} from "lucide-react";
import type { z } from "zod";

type ClientFormData = z.infer<typeof insertClientSchema>;

type ClientHistory = {
  client: Client;
  gigs: Gig[];
  invoices: Invoice[];
};

export default function ContactsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [selectedClientId, setSelectedClientId] = useState<number | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  const { data: clients = [], isLoading } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
    queryFn: async () => {
      const res = await fetch('/api/clients', { credentials: 'include' });
      if (!res.ok) throw new Error(`Failed to load clients: ${res.status}`);
      return res.json();
    },
  });

  const { data: history, isLoading: historyLoading } = useQuery<ClientHistory>({
    queryKey: ["/api/clients", selectedClientId, "history"],
    enabled: !!selectedClientId,
    queryFn: async () => {
      const res = await fetch(`/api/clients/${selectedClientId}/history`);
      if (!res.ok) throw new Error("Failed to fetch client history");
      return res.json();
    },
  });

  const { data: allGigs = [] } = useQuery<Gig[]>({
    queryKey: ["/api/gigs"],
    queryFn: async () => {
      const res = await fetch('/api/gigs', { credentials: 'include' });
      if (!res.ok) throw new Error(`Failed to load gigs: ${res.status}`);
      return res.json();
    },
  });
  const { data: allInvoices = [] } = useQuery<Invoice[]>({
    queryKey: ["/api/invoices"],
    queryFn: async () => {
      const res = await fetch('/api/invoices', { credentials: 'include' });
      if (!res.ok) throw new Error(`Failed to load invoices: ${res.status}`);
      return res.json();
    },
  });

  const form = useForm<ClientFormData>({
    resolver: zodResolver(insertClientSchema),
    defaultValues: { name: "", email: "", phone: "", address: "", notes: "" },
  });

  const createMutation = useMutation({
    mutationFn: (data: ClientFormData) => apiRequest("POST", "/api/clients", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ title: "Contact saved" });
      closeForm();
    },
    onError: (e: any) => toast({ variant: "destructive", title: "Error", description: e.message }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<ClientFormData> }) =>
      apiRequest("PUT", `/api/clients/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      if (selectedClientId) queryClient.invalidateQueries({ queryKey: ["/api/clients", selectedClientId, "history"] });
      toast({ title: "Contact updated" });
      closeForm();
    },
    onError: (e: any) => toast({ variant: "destructive", title: "Error", description: e.message }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/clients/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      if (selectedClientId) setSelectedClientId(null);
      toast({ title: "Contact deleted" });
    },
    onError: (e: any) => toast({ variant: "destructive", title: "Error", description: e.message }),
  });

  function openCreate() {
    setEditingClient(null);
    form.reset({ name: "", email: "", phone: "", address: "", notes: "" });
    setIsFormOpen(true);
  }

  function openEdit(client: Client) {
    setEditingClient(client);
    form.reset({
      name: client.name,
      email: client.email ?? "",
      phone: client.phone ?? "",
      address: client.address ?? "",
      notes: client.notes ?? "",
    });
    setIsFormOpen(true);
  }

  function closeForm() {
    setIsFormOpen(false);
    setEditingClient(null);
  }

  function onSubmit(data: ClientFormData) {
    if (editingClient) {
      updateMutation.mutate({ id: editingClient.id, data });
    } else {
      createMutation.mutate(data);
    }
  }

  function getClientStats(client: Client) {
    const clientGigs = allGigs.filter(g => g.clientId === client.id);
    const clientInvoices = allInvoices.filter(inv => inv.clientId === client.id);
    const revenue = clientInvoices.reduce((sum, inv) => sum + Number(inv.totalAmount || inv.amount || 0), 0);
    const lastGig = clientGigs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
    return { gigCount: clientGigs.length, invoiceCount: clientInvoices.length, revenue, lastGig };
  }

  const filtered = clients.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.email ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const selectedClient = clients.find(c => c.id === selectedClientId);

  return (
    <DashboardLayout>
      <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Users className="h-6 w-6 text-primary" />
              Contacts
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {clients.length} {clients.length === 1 ? "client" : "clients"} on file
            </p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4 mr-2" />
            Add Contact
          </Button>
        </div>

        {selectedClientId && selectedClient ? (
          /* ── Detail view ── */
          <div className="space-y-4">
            <Button variant="ghost" size="sm" onClick={() => setSelectedClientId(null)}>
              <ArrowLeft className="h-4 w-4 mr-1" />
              Back to contacts
            </Button>

            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-xl">{selectedClient.name}</CardTitle>
                    <div className="flex flex-wrap gap-3 mt-2 text-sm text-muted-foreground">
                      {selectedClient.email && (
                        <span className="flex items-center gap-1">
                          <Mail className="h-3.5 w-3.5" />{selectedClient.email}
                        </span>
                      )}
                      {selectedClient.phone && (
                        <span className="flex items-center gap-1">
                          <Phone className="h-3.5 w-3.5" />{selectedClient.phone}
                        </span>
                      )}
                      {selectedClient.address && (
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />{selectedClient.address}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => openEdit(selectedClient)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-red-500 hover:text-red-600"
                      onClick={() => { if (confirm("Delete this contact?")) deleteMutation.mutate(selectedClient.id); }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                {selectedClient.notes && (
                  <div className="mt-3 p-3 bg-yellow-50 rounded-lg text-sm text-foreground flex gap-2">
                    <StickyNote className="h-4 w-4 text-yellow-500 flex-shrink-0 mt-0.5" />
                    {selectedClient.notes}
                  </div>
                )}
              </CardHeader>
            </Card>

            {historyLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading history…</div>
            ) : history ? (
              <div className="grid gap-4 md:grid-cols-3">
                <Card>
                  <CardContent className="p-4 text-center">
                    <Calendar className="h-8 w-8 text-primary mx-auto mb-2" />
                    <div className="text-2xl font-bold">{history.gigs.length}</div>
                    <div className="text-sm text-muted-foreground">Gigs</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4 text-center">
                    <FileText className="h-8 w-8 text-blue-500 mx-auto mb-2" />
                    <div className="text-2xl font-bold">{history.invoices.length}</div>
                    <div className="text-sm text-muted-foreground">Invoices</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4 text-center">
                    <TrendingUp className="h-8 w-8 text-green-500 mx-auto mb-2" />
                    <div className="text-2xl font-bold">
                      £{history.invoices.reduce((s, i) => s + Number(i.totalAmount || i.amount || 0), 0).toFixed(0)}
                    </div>
                    <div className="text-sm text-muted-foreground">Revenue</div>
                  </CardContent>
                </Card>
              </div>
            ) : null}

            {history && history.gigs.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Gig History</CardTitle>
                </CardHeader>
                <CardContent className="divide-y divide-border">
                  {history.gigs
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .map(gig => (
                      <div key={gig.id} className="py-3 flex items-center justify-between">
                        <div>
                          <p className="font-medium text-sm">{gig.title}</p>
                          <p className="text-xs text-muted-foreground">{gig.venueName} · {format(new Date(gig.date), "dd MMM yyyy")}</p>
                        </div>
                        <div className="text-right">
                          {gig.amount && <p className="text-sm font-medium">£{Number(gig.amount).toFixed(0)}</p>}
                          <Badge variant="outline" className="text-xs">{gig.status?.replace(/_/g, " ")}</Badge>
                        </div>
                      </div>
                    ))}
                </CardContent>
              </Card>
            )}

            {history && history.invoices.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Invoice History</CardTitle>
                </CardHeader>
                <CardContent className="divide-y divide-border">
                  {history.invoices
                    .sort((a, b) => new Date(b.issueDate).getTime() - new Date(a.issueDate).getTime())
                    .map(inv => (
                      <div key={inv.id} className="py-3 flex items-center justify-between">
                        <div>
                          <p className="font-medium text-sm">{inv.invoiceNumber}</p>
                          <p className="text-xs text-muted-foreground">{format(new Date(inv.issueDate), "dd MMM yyyy")}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium">£{Number(inv.totalAmount || inv.amount || 0).toFixed(2)}</p>
                          <Badge
                            variant="outline"
                            className={`text-xs ${inv.status === "paid" ? "text-green-600 border-green-200" : inv.status === "overdue" ? "text-red-600 border-red-200" : ""}`}
                          >
                            {inv.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                </CardContent>
              </Card>
            )}
          </div>
        ) : (
          /* ── List view ── */
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name or email…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            {isLoading ? (
              <div className="text-center py-12 text-muted-foreground">Loading…</div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-14 px-4">
                <div className="w-14 h-14 mx-auto mb-4 bg-blue-50 rounded-full flex items-center justify-center">
                  <Users className="h-7 w-7 text-blue-500" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  {search ? "No matching contacts" : "No contacts yet"}
                </h3>
                <p className="text-sm text-muted-foreground mb-5 max-w-xs mx-auto leading-relaxed">
                  {search
                    ? "Try a different name or email to find who you're looking for."
                    : "Save venues, promoters, and clients here so you always have their details when you need them."}
                </p>
                {!search && (
                  <Button className="rounded-full px-6" onClick={openCreate}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Your First Contact
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map(client => {
                  const stats = getClientStats(client);
                  return (
                    <Card
                      key={client.id}
                      className="cursor-pointer hover:border-primary/40 hover:shadow-sm transition-all group"
                      onClick={() => setSelectedClientId(client.id)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="min-w-0">
                            <h3 className="font-semibold text-sm truncate group-hover:text-primary transition-colors">
                              {client.name}
                            </h3>
                            {client.email && (
                              <p className="text-xs text-muted-foreground truncate mt-0.5 flex items-center gap-1">
                                <Mail className="h-3 w-3 flex-shrink-0" />{client.email}
                              </p>
                            )}
                            {client.phone && (
                              <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                                <Phone className="h-3 w-3 flex-shrink-0" />{client.phone}
                              </p>
                            )}
                          </div>
                          <ChevronRight className="h-4 w-4 text-muted-foreground/60 group-hover:text-primary flex-shrink-0 mt-0.5" />
                        </div>
                        <div className="mt-3 pt-3 border-t border-border flex gap-4 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />{stats.gigCount} gigs
                          </span>
                          <span className="flex items-center gap-1">
                            <TrendingUp className="h-3 w-3" />£{stats.revenue.toFixed(0)}
                          </span>
                          {stats.lastGig && (
                            <span className="ml-auto">
                              {format(new Date(stats.lastGig.date), "MMM yyyy")}
                            </span>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add / Edit dialog */}
      <Dialog open={isFormOpen} onOpenChange={v => { if (!v) closeForm(); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingClient ? "Edit Contact" : "Add Contact"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem>
                  <FormLabel>Name *</FormLabel>
                  <FormControl><Input placeholder="e.g. The Blue Note Bar" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="grid grid-cols-2 gap-3">
                <FormField control={form.control} name="email" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl><Input type="email" placeholder="bookings@venue.com" {...field} value={field.value ?? ""} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="phone" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone</FormLabel>
                    <FormControl><Input placeholder="+44…" {...field} value={field.value ?? ""} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <FormField control={form.control} name="address" render={({ field }) => (
                <FormItem>
                  <FormLabel>Address</FormLabel>
                  <FormControl><Input placeholder="123 High Street, London" {...field} value={field.value ?? ""} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="notes" render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="e.g. Prefers 30-day payment terms, books in January for summer festivals"
                      rows={3}
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={closeForm}>Cancel</Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {createMutation.isPending || updateMutation.isPending ? "Saving…" : editingClient ? "Save Changes" : "Add Contact"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
