import { useState, useMemo } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import {
  Users, Plus, Trash2, Check, Clock, BookUser, ChevronDown, ChevronUp, Pencil, DollarSign, Percent
} from 'lucide-react';
import type { Gig, BandMember, GigMemberPayment } from '@shared/schema';

interface BandMembersTabProps {
  gig: Gig;
  gigId: number;
}

interface AddMemberForm {
  name: string;
  role: string;
  agreedFee: string;
  feeType: 'fixed' | 'percentage';
  bandMemberId: number | null;
  notes: string;
}

const EMPTY_FORM: AddMemberForm = {
  name: '',
  role: '',
  agreedFee: '',
  feeType: 'fixed',
  bandMemberId: null,
  notes: '',
};

export function BandMembersTab({ gig, gigId }: BandMembersTabProps) {
  const { toast } = useToast();
  const gigFee = Number(gig.amount) || 0;

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<AddMemberForm>(EMPTY_FORM);
  const [showRosterPicker, setShowRosterPicker] = useState(false);

  // Fetch gig member payments
  const { data: payments = [], isLoading, refetch: refetchPayments } = useQuery<GigMemberPayment[]>({
    queryKey: ['/api/gigs', gigId, 'member-payments'],
    queryFn: async () => {
      const res = await fetch(`/api/gigs/${gigId}/member-payments`, { credentials: 'include' });
      if (!res.ok) throw new Error(`Failed to load member payments: ${res.status}`);
      return res.json();
    },
    staleTime: 0,
  });

  // Fetch band roster for quick-add
  const { data: roster = [] } = useQuery<BandMember[]>({
    queryKey: ['/api/band-members'],
    queryFn: async () => {
      const res = await fetch('/api/band-members', { credentials: 'include' });
      if (!res.ok) throw new Error(`Failed to load roster: ${res.status}`);
      return res.json();
    },
  });

  // Compute totals
  const { totalFixed, totalPercentage, totalPayout, outstanding } = useMemo(() => {
    let totalFixed = 0;
    let totalPercentage = 0;
    let outstanding = 0;
    payments.forEach((p) => {
      const fee = p.feeType === 'percentage'
        ? (gigFee * Number(p.agreedFee)) / 100
        : Number(p.agreedFee);
      if (p.feeType === 'percentage') totalPercentage += fee;
      else totalFixed += fee;
      if (!p.isPaid) outstanding += fee;
    });
    return { totalFixed, totalPercentage, totalPayout: totalFixed + totalPercentage, outstanding };
  }, [payments, gigFee]);

  const netLeader = gigFee - totalPayout;

  const refreshPayments = () => {
    queryClient.invalidateQueries({ queryKey: ['/api/gigs', gigId, 'member-payments'] });
    refetchPayments();
  };

  // Mutations
  const addMutation = useMutation({
    mutationFn: async (data: object) => {
      const res = await apiRequest('POST', `/api/gigs/${gigId}/member-payments`, data);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body as { error?: string }).error || `Error ${res.status}`);
      }
      return res.json();
    },
    onSuccess: () => {
      refreshPayments();
      setIsAddOpen(false);
      setForm(EMPTY_FORM);
      toast({ title: 'Member added', description: 'Band member has been added to this gig.' });
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: object }) => {
      const res = await apiRequest('PATCH', `/api/gigs/${gigId}/member-payments/${id}`, data);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body as { error?: string }).error || `Error ${res.status}`);
      }
      return res.json();
    },
    onSuccess: () => {
      refreshPayments();
      setEditingId(null);
      setIsAddOpen(false);
      setForm(EMPTY_FORM);
      toast({ title: 'Updated', description: 'Member payment updated.' });
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest('DELETE', `/api/gigs/${gigId}/member-payments/${id}`);
      if (!res.ok) throw new Error(`Error ${res.status}`);
    },
    onSuccess: () => {
      refreshPayments();
      toast({ title: 'Removed', description: 'Member removed from this gig.' });
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const togglePaidMutation = useMutation({
    mutationFn: async ({ id, isPaid }: { id: number; isPaid: boolean }) => {
      const res = await apiRequest('PATCH', `/api/gigs/${gigId}/member-payments/${id}`, {
        isPaid, paidDate: isPaid ? new Date().toISOString() : null,
      });
      if (!res.ok) throw new Error(`Error ${res.status}`);
    },
    onSuccess: () => { refreshPayments(); },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const resolvedFee = (p: GigMemberPayment) =>
    p.feeType === 'percentage' ? (gigFee * Number(p.agreedFee)) / 100 : Number(p.agreedFee);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setIsAddOpen(true);
  };

  const openEdit = (p: GigMemberPayment) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      role: p.role,
      agreedFee: String(p.agreedFee),
      feeType: p.feeType as 'fixed' | 'percentage',
      bandMemberId: p.bandMemberId ?? null,
      notes: p.notes ?? '',
    });
    setIsAddOpen(true);
  };

  const pickFromRoster = (member: BandMember) => {
    setForm({
      name: member.name,
      role: member.role,
      agreedFee: member.defaultFee ? String(member.defaultFee) : '',
      feeType: (member.feeType as 'fixed' | 'percentage') ?? 'fixed',
      bandMemberId: member.id,
      notes: '',
    });
    setShowRosterPicker(false);
  };

  const handleSubmit = () => {
    const fee = parseFloat(form.agreedFee) || 0;
    const data = {
      name: form.name.trim(),
      role: form.role.trim(),
      agreedFee: fee,
      feeType: form.feeType,
      bandMemberId: form.bandMemberId,
      notes: form.notes.trim() || null,
    };
    if (!data.name || !data.role) {
      toast({ title: 'Validation error', description: 'Name and role are required.', variant: 'destructive' });
      return;
    }
    if (editingId) {
      updateMutation.mutate({ id: editingId, data });
    } else {
      addMutation.mutate(data);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-1/3" />
        <div className="h-24 bg-gray-200 rounded" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Band Members</h2>
          <p className="text-muted-foreground">Manage who's playing and track their pay</p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4 mr-2" />
          Add Member
        </Button>
      </div>

      {/* Pay summary card */}
      {gigFee > 0 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-6 text-sm">
              <div>
                <div className="text-muted-foreground mb-1">Gig Fee</div>
                <div className="text-xl font-bold">{formatCurrency(gigFee)}</div>
              </div>
              <div>
                <div className="text-muted-foreground mb-1">Total Payout</div>
                <div className="text-xl font-bold text-orange-600">{formatCurrency(totalPayout)}</div>
              </div>
              <div>
                <div className="text-muted-foreground mb-1">Your Take-Home</div>
                <div className={`text-xl font-bold ${netLeader >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(netLeader)}
                </div>
              </div>
              {outstanding > 0 && (
                <div>
                  <div className="text-muted-foreground mb-1">Outstanding</div>
                  <div className="text-xl font-bold text-amber-600">{formatCurrency(outstanding)}</div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Members list */}
      {payments.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-blue-50 rounded-full flex items-center justify-center">
              <Users className="h-8 w-8 text-blue-500" />
            </div>
            <h3 className="font-semibold text-lg mb-1">No members added yet</h3>
            <p className="text-muted-foreground mb-4">
              Add band members to this gig to track their pay splits.
            </p>
            <Button onClick={openAdd} variant="outline">
              <Plus className="h-4 w-4 mr-2" />
              Add First Member
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-4 w-4" />
              Members ({payments.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y">
              {payments.map((p) => {
                const fee = resolvedFee(p);
                return (
                  <div key={p.id} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/40">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium">{p.name}</span>
                        <Badge variant="secondary" className="text-xs">{p.role}</Badge>
                        {p.isPaid ? (
                          <Badge variant="outline" className="text-xs text-green-700 bg-green-50 border-green-200">Paid</Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs text-amber-700 bg-amber-50 border-amber-200">Unpaid</Badge>
                        )}
                      </div>
                      <div className="text-sm text-muted-foreground mt-0.5">
                        {p.feeType === 'percentage'
                          ? `${p.agreedFee}% of fee = ${formatCurrency(fee)}`
                          : formatCurrency(fee)}
                        {p.notes && <span className="ml-2">· {p.notes}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        className={`h-8 w-8 p-0 ${p.isPaid ? 'text-green-600 hover:text-green-700' : 'text-muted-foreground hover:text-green-600'}`}
                        title={p.isPaid ? 'Mark unpaid' : 'Mark paid'}
                        onClick={() => togglePaidMutation.mutate({ id: p.id, isPaid: !p.isPaid })}
                        disabled={togglePaidMutation.isPending}
                      >
                        {p.isPaid ? <Check className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 hover:text-blue-600"
                        onClick={() => openEdit(p)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 hover:text-red-600"
                        onClick={() => {
                          if (confirm(`Remove ${p.name} from this gig?`)) deleteMutation.mutate(p.id);
                        }}
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pay breakdown summary (if members exist) */}
      {payments.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Payment Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {payments.map((p) => (
              <div key={p.id} className="flex justify-between">
                <span className={p.isPaid ? 'line-through text-muted-foreground' : ''}>{p.name}</span>
                <span className={p.isPaid ? 'text-muted-foreground' : 'font-medium'}>
                  {formatCurrency(resolvedFee(p))}
                </span>
              </div>
            ))}
            <Separator />
            <div className="flex justify-between font-medium">
              <span>Total band payout</span>
              <span className="text-orange-600">{formatCurrency(totalPayout)}</span>
            </div>
            {gigFee > 0 && (
              <div className="flex justify-between font-medium">
                <span>Your net</span>
                <span className={netLeader >= 0 ? 'text-green-600' : 'text-red-600'}>
                  {formatCurrency(netLeader)}
                </span>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Add / Edit dialog */}
      <Dialog open={isAddOpen} onOpenChange={(o) => { setIsAddOpen(o); if (!o) { setEditingId(null); setForm(EMPTY_FORM); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Member' : 'Add Band Member'}</DialogTitle>
          </DialogHeader>

          {/* Quick-add from roster (only when adding new) */}
          {!editingId && roster.length > 0 && (
            <div>
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-between mb-3"
                onClick={() => setShowRosterPicker(!showRosterPicker)}
              >
                <span className="flex items-center gap-2">
                  <BookUser className="h-4 w-4" />
                  Pick from your roster
                </span>
                {showRosterPicker ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
              {showRosterPicker && (
                <div className="border rounded-lg divide-y mb-4 max-h-48 overflow-y-auto">
                  {roster.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => pickFromRoster(m)}
                      className="w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-muted/60 text-left"
                    >
                      <div>
                        <span className="font-medium">{m.name}</span>
                        <span className="text-muted-foreground ml-2">{m.role}</span>
                      </div>
                      {m.defaultFee && (
                        <span className="text-muted-foreground text-xs">
                          {m.feeType === 'percentage' ? `${m.defaultFee}%` : formatCurrency(Number(m.defaultFee))}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Name *</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Sarah Jones"
                />
              </div>
              <div>
                <Label>Role *</Label>
                <Input
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  placeholder="e.g. Drummer"
                />
              </div>
            </div>

            <div>
              <Label>Fee Type</Label>
              <Select value={form.feeType} onValueChange={(v) => setForm({ ...form, feeType: v as 'fixed' | 'percentage' })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fixed">
                    <span className="flex items-center gap-2"><DollarSign className="h-3 w-3" /> Fixed Amount</span>
                  </SelectItem>
                  <SelectItem value="percentage">
                    <span className="flex items-center gap-2"><Percent className="h-3 w-3" /> Percentage of Gig Fee</span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>{form.feeType === 'percentage' ? 'Percentage (%)' : 'Amount (£)'}</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                  {form.feeType === 'percentage' ? '%' : '£'}
                </span>
                <Input
                  className="pl-7"
                  type="number"
                  min="0"
                  step={form.feeType === 'percentage' ? '1' : '0.01'}
                  value={form.agreedFee}
                  onChange={(e) => setForm({ ...form, agreedFee: e.target.value })}
                  placeholder={form.feeType === 'percentage' ? '20' : '150.00'}
                />
              </div>
              {form.feeType === 'percentage' && gigFee > 0 && form.agreedFee && (
                <p className="text-xs text-muted-foreground mt-1">
                  = {formatCurrency((gigFee * parseFloat(form.agreedFee || '0')) / 100)} of {formatCurrency(gigFee)}
                </p>
              )}
            </div>

            <div>
              <Label>Notes (optional)</Label>
              <Input
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="e.g. includes equipment hire"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsAddOpen(false); setEditingId(null); setForm(EMPTY_FORM); }}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={addMutation.isPending || updateMutation.isPending}>
              {editingId ? 'Save Changes' : 'Add Member'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
