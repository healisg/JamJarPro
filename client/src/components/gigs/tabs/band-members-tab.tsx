import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { getQueryFn, apiRequest, queryClient } from '@/lib/queryClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Plus, UserPlus, Edit2, Trash2, Phone, Mail } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { GigMember, insertGigMemberSchema } from '@shared/schema';
import { z } from 'zod';

interface BandMembersTabProps {
  gigId: number;
}

interface MemberFormData {
  name: string;
  role: string;
  contact: string;
  status: 'confirmed' | 'pending' | 'declined';
  notes: string;
}

export function BandMembersTab({ gigId }: BandMembersTabProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<GigMember | null>(null);
  const [formData, setFormData] = useState<MemberFormData>({
    name: '',
    role: '',
    contact: '',
    status: 'confirmed',
    notes: '',
  });
  const { toast } = useToast();

  // Fetch gig members
  const { data: members = [], isLoading } = useQuery<GigMember[]>({
    queryKey: ['/api/gigs', gigId, 'members'],
    queryFn: getQueryFn({ on401: 'throw' }),
  });

  // Add member mutation
  const addMemberMutation = useMutation({
    mutationFn: async (data: MemberFormData) => {
      return apiRequest('POST', `/api/gigs/${gigId}/members`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/gigs', gigId, 'members'] });
      setIsFormOpen(false);
      resetForm();
      toast({ title: 'Member added successfully' });
    },
    onError: () => {
      toast({ title: 'Error adding member', variant: 'destructive' });
    },
  });

  // Update member mutation
  const updateMemberMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: MemberFormData }) => {
      return apiRequest('PUT', `/api/gigs/${gigId}/members/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/gigs', gigId, 'members'] });
      setEditingMember(null);
      resetForm();
      toast({ title: 'Member updated successfully' });
    },
    onError: () => {
      toast({ title: 'Error updating member', variant: 'destructive' });
    },
  });

  // Delete member mutation
  const deleteMemberMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest('DELETE', `/api/gigs/${gigId}/members/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/gigs', gigId, 'members'] });
      toast({ title: 'Member removed successfully' });
    },
    onError: () => {
      toast({ title: 'Error removing member', variant: 'destructive' });
    },
  });

  const resetForm = () => {
    setFormData({
      name: '',
      role: '',
      contact: '',
      status: 'confirmed',
      notes: '',
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      insertGigMemberSchema.parse(formData);
      
      if (editingMember) {
        updateMemberMutation.mutate({ id: editingMember.id, data: formData });
      } else {
        addMemberMutation.mutate(formData);
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({
          title: 'Validation Error',
          description: error.errors[0]?.message || 'Please check your input',
          variant: 'destructive',
        });
      }
    }
  };

  const handleEdit = (member: GigMember) => {
    setEditingMember(member);
    setFormData({
      name: member.name,
      role: member.role,
      contact: member.contact || '',
      status: member.status as any,
      notes: member.notes || '',
    });
    setIsFormOpen(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'declined':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getContactType = (contact: string) => {
    if (contact.includes('@')) return 'email';
    if (/^\+?[\d\s\-\(\)]+$/.test(contact)) return 'phone';
    return 'other';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Band Members</h2>
          <p className="text-muted-foreground">
            Manage who's playing for this gig
          </p>
        </div>
        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => { resetForm(); setEditingMember(null); }}>
              <UserPlus className="h-4 w-4 mr-2" />
              Add Member
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingMember ? 'Edit Member' : 'Add Band Member'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Member name"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="role">Role/Instrument</Label>
                <Input
                  id="role"
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  placeholder="e.g., Lead Guitar, Vocals, Drums"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="contact">Contact</Label>
                <Input
                  id="contact"
                  value={formData.contact}
                  onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                  placeholder="Phone number or email"
                />
              </div>
              
              <div>
                <Label htmlFor="status">Status</Label>
                <Select value={formData.status} onValueChange={(value: any) => setFormData({ ...formData, status: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="confirmed">Confirmed</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="declined">Declined</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Additional notes about this member"
                />
              </div>
              
              <div className="flex justify-end space-x-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsFormOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={addMemberMutation.isPending || updateMemberMutation.isPending}>
                  {editingMember ? 'Update' : 'Add'} Member
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Members List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {members.map((member) => (
          <Card key={member.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">{member.name}</CardTitle>
                  <p className="text-sm text-muted-foreground">{member.role}</p>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge className={getStatusColor(member.status)}>
                    {member.status}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEdit(member)}
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteMemberMutation.mutate(member.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            {(member.contact || member.notes) && (
              <CardContent className="pt-0">
                {member.contact && (
                  <div className="flex items-center text-sm text-muted-foreground mb-2">
                    {getContactType(member.contact) === 'email' ? (
                      <Mail className="h-4 w-4 mr-2" />
                    ) : (
                      <Phone className="h-4 w-4 mr-2" />
                    )}
                    {member.contact}
                  </div>
                )}
                {member.notes && (
                  <p className="text-sm text-muted-foreground">
                    {member.notes}
                  </p>
                )}
              </CardContent>
            )}
          </Card>
        ))}
      </div>

      {members.length === 0 && !isLoading && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <UserPlus className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No band members added</h3>
            <p className="text-muted-foreground text-center mb-4">
              Add band members to keep track of who's playing for this gig
            </p>
            <Button onClick={() => setIsFormOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Your First Member
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}