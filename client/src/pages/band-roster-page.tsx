import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Users, Plus, Trash2, Pencil, Mail, Phone, DollarSign, Percent } from 'lucide-react';
import type { BandMember } from '@shared/schema';
import { DashboardLayout } from '@/components/layout/dashboard-layout';

interface MemberForm {
  name: string;
  role: string;
  defaultFee: string;
  feeType: 'fixed' | 'percentage';
  email: string;
  phone: string;
  notes: string;
}

const EMPTY_FORM: MemberForm = {
  name: '',
  role: '',
  defaultFee: '',
  feeType: 'fixed',
  email: '',
  phone: '',
  notes: '',
};

const COMMON_ROLES = [
  'Drummer', 'Bassist', 'Guitarist', 'Keyboard Player', 'Vocalist',
  'Trumpet', 'Saxophone', 'Violin', 'Cello', 'DJ', 'Percussionist', 'Other'
];

export default function BandRosterPage() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<MemberForm>(EMPTY_FORM);

  const { data: members = [], isLoading, isError } = useQuery<BandMember[]>({
    queryKey: ['/api/band-members'],
    queryFn: async () => {
      const res = await fetch('/api/band-members', { credentials: 'include' });
      if (!res.ok) throw new Error(`Failed to load band members: ${res.status}`);
      return res.json();
    },
    staleTime: 0,
  });

  const refreshMembers = () => queryClient.invalidateQueries({ queryKey: ['/api/band-members'] });

  const createMutation = useMutation({
    mutationFn: async (data: object) => {
      const res = await apiRequest('POST', '/api/band-members', data);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body as { error?: string }).error || `Error ${res.status}`);
      }
      return res.json();
    },
    onSuccess: () => {
      refreshMembers();
      setIsDialogOpen(false);
      setForm(EMPTY_FORM);
      toast({ title: 'Member added', description: 'Band member saved to your roster.' });
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: object }) => {
      const res = await apiRequest('PATCH', `/api/band-members/${id}`, data);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body as { error?: string }).error || `Error ${res.status}`);
      }
      return res.json();
    },
    onSuccess: () => {
      refreshMembers();
      setIsDialogOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      toast({ title: 'Updated', description: 'Band member details saved.' });
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Remove ${name} from your roster? This won't affect past gig records.`)) return;
    try {
      const res = await apiRequest('DELETE', `/api/band-members/${id}`);
      if (!res.ok) throw new Error(`Error ${res.status}`);
      refreshMembers();
      toast({ title: 'Removed', description: `${name} removed from roster.` });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Unknown error';
      toast({ title: 'Error', description: msg, variant: 'destructive' });
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setIsDialogOpen(true);
  };

  const openEdit = (m: BandMember) => {
    setEditingId(m.id);
    setForm({
      name: m.name,
      role: m.role,
      defaultFee: m.defaultFee ? String(m.defaultFee) : '',
      feeType: (m.feeType as 'fixed' | 'percentage') ?? 'fixed',
      email: m.email ?? '',
      phone: m.phone ?? '',
      notes: m.notes ?? '',
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = () => {
    const fee = parseFloat(form.defaultFee) || null;
    const data = {
      name: form.name.trim(),
      role: form.role.trim(),
      defaultFee: fee,
      feeType: form.feeType,
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
      notes: form.notes.trim() || null,
    };
    if (!data.name || !data.role) {
      toast({ title: 'Validation error', description: 'Name and role are required.', variant: 'destructive' });
      return;
    }
    if (editingId) {
      updateMutation.mutate({ id: editingId, data });
    } else {
      createMutation.mutate(data);
    }
  };

  return (
    <DashboardLayout title="Band Roster">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Band Roster</h1>
            <p className="text-muted-foreground mt-1">
              Save your regular band members so you can quickly add them to any gig.
            </p>
          </div>
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4 mr-2" />
            Add Member
          </Button>
        </div>

        {isLoading ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 bg-gray-200 rounded-lg" />
            ))}
          </div>
        ) : isError ? (
          <Card>
            <CardContent className="py-16 text-center">
              <p className="text-muted-foreground mb-4">Couldn't load band members. Please try again.</p>
              <Button variant="outline" onClick={() => refreshMembers()}>Retry</Button>
            </CardContent>
          </Card>
        ) : members.length === 0 ? (
          <Card>
            <CardContent className="py-20 text-center">
              <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-5">
                <Users className="h-10 w-10 text-blue-400" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Your roster is empty</h3>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                Add your regular band members here so you can quickly assign them to gigs
                without re-entering their details every time.
              </p>
              <Button onClick={openAdd}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Member
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {members.map((m) => (
              <Card key={m.id} className="hover:shadow-sm transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-lg">{m.name}</span>
                        <Badge variant="secondary">{m.role}</Badge>
                        {m.defaultFee && (
                          <Badge variant="outline" className="text-xs">
                            {m.feeType === 'percentage'
                              ? `${m.defaultFee}% default`
                              : `${formatCurrency(Number(m.defaultFee))} default`}
                          </Badge>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-4 mt-2 text-sm text-muted-foreground">
                        {m.email && (
                          <span className="flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {m.email}
                          </span>
                        )}
                        {m.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {m.phone}
                          </span>
                        )}
                        {m.notes && <span className="italic">{m.notes}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 hover:text-blue-600"
                        onClick={() => openEdit(m)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 hover:text-red-600"
                        onClick={() => handleDelete(m.id, m.name)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
            <div className="text-sm text-muted-foreground text-center pt-2">
              {members.length} member{members.length === 1 ? '' : 's'} in your roster
            </div>
          </div>
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={(o) => { setIsDialogOpen(o); if (!o) { setEditingId(null); setForm(EMPTY_FORM); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Band Member' : 'Add Band Member'}</DialogTitle>
          </DialogHeader>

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
                <Select
                  value={form.role || '__custom'}
                  onValueChange={(v) => {
                    if (v !== '__custom') setForm({ ...form, role: v });
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    {COMMON_ROLES.map((r) => (
                      <SelectItem key={r} value={r}>{r}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {/* Custom input shown when not a preset role */}
                {!COMMON_ROLES.includes(form.role) && (
                  <Input
                    className="mt-1"
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    placeholder="Custom role"
                  />
                )}
              </div>
            </div>

            <Separator />
            <div className="text-sm font-medium text-muted-foreground">Default Fee (used when adding to gigs)</div>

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
              <Label>{form.feeType === 'percentage' ? 'Default Percentage (%)' : 'Default Amount (£)'} — optional</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                  {form.feeType === 'percentage' ? '%' : '£'}
                </span>
                <Input
                  className="pl-7"
                  type="number"
                  min="0"
                  step={form.feeType === 'percentage' ? '1' : '0.01'}
                  value={form.defaultFee}
                  onChange={(e) => setForm({ ...form, defaultFee: e.target.value })}
                  placeholder={form.feeType === 'percentage' ? '20' : '150.00'}
                />
              </div>
            </div>

            <Separator />
            <div className="text-sm font-medium text-muted-foreground">Contact (optional)</div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Email</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="email@example.com"
                />
              </div>
              <div>
                <Label>Phone</Label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+44 7700 900000"
                />
              </div>
            </div>

            <div>
              <Label>Notes (optional)</Label>
              <Input
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="e.g. brings own backline"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsDialogOpen(false); setEditingId(null); setForm(EMPTY_FORM); }}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {editingId ? 'Save Changes' : 'Add to Roster'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
