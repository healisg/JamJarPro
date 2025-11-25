
import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { getQueryFn, apiRequest, queryClient } from '@/lib/queryClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { GigGear, insertGigGearSchema } from '@shared/schema';
import { z } from 'zod';

interface GearSetupTabProps {
  gigId: number;
}

export function GearSetupTab({ gigId }: GearSetupTabProps) {
  const { toast } = useToast();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingGear, setEditingGear] = useState<GigGear | null>(null);
  const [formData, setFormData] = useState({
    item: '',
    category: '',
    status: 'needed' as const,
    notes: ''
  });

  // Fetch gear items
  const { data: gearItems, isLoading } = useQuery<GigGear[]>({
    queryKey: ['/api/gigs', gigId, 'gear'],
    queryFn: getQueryFn({ on401: 'throw' }),
    enabled: !!gigId,
  });

  // Add gear mutation
  const addGearMutation = useMutation({
    mutationFn: async (data: z.infer<typeof insertGigGearSchema>) => {
      const res = await apiRequest('POST', `/api/gigs/${gigId}/gear`, data);
      if (!res.ok) throw new Error('Failed to add gear');
      return await res.json();
    },
    onSuccess: async (newGear) => {
      // Update the cache with the new gear item
      queryClient.setQueryData(['/api/gigs', gigId, 'gear'], (old: GigGear[] | undefined) => {
        return old ? [...old, newGear] : [newGear];
      });
      
      // Force refetch to ensure UI updates immediately
      await queryClient.refetchQueries({ queryKey: ['/api/gigs', gigId, 'gear'] });
      
      setIsFormOpen(false);
      resetForm();
      toast({ title: 'Gear item added successfully' });
    },
    onError: () => {
      toast({ title: 'Failed to add gear item', variant: 'destructive' });
    },
  });

  // Update gear mutation
  const updateGearMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: z.infer<typeof insertGigGearSchema> }) => {
      const res = await apiRequest('PUT', `/api/gigs/${gigId}/gear/${id}`, data);
      if (!res.ok) throw new Error('Failed to update gear');
      return await res.json();
    },
    onSuccess: async (updatedGear) => {
      // Update the cache with the updated gear item
      queryClient.setQueryData(['/api/gigs', gigId, 'gear'], (old: GigGear[] | undefined) => {
        return old ? old.map(item => item.id === updatedGear.id ? updatedGear : item) : [updatedGear];
      });
      
      // Force refetch to ensure UI updates immediately
      await queryClient.refetchQueries({ queryKey: ['/api/gigs', gigId, 'gear'] });
      
      setEditingGear(null);
      resetForm();
      toast({ title: 'Gear item updated successfully' });
    },
    onError: () => {
      toast({ title: 'Failed to update gear item', variant: 'destructive' });
    },
  });

  // Delete gear mutation
  const deleteGearMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest('DELETE', `/api/gigs/${gigId}/gear/${id}`);
      if (!res.ok) {
        throw new Error('Failed to delete gear item');
      }
      return id;
    },
    onSuccess: async (deletedId) => {
      // Update the cache by removing the deleted item
      queryClient.setQueryData(['/api/gigs', gigId, 'gear'], (old: GigGear[] | undefined) => {
        return old ? old.filter(item => item.id !== deletedId) : [];
      });
      
      // Force refetch to ensure UI updates immediately
      await queryClient.refetchQueries({ queryKey: ['/api/gigs', gigId, 'gear'] });
      
      toast({ title: 'Gear item removed successfully' });
    },
    onError: () => {
      toast({ title: 'Failed to remove gear item', variant: 'destructive' });
    },
  });

  const resetForm = () => {
    setFormData({
      item: '',
      category: '',
      status: 'needed' as const,
      notes: ''
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const validatedData = insertGigGearSchema.parse(formData);
      
      if (editingGear) {
        updateGearMutation.mutate({ id: editingGear.id, data: validatedData });
      } else {
        addGearMutation.mutate(validatedData);
      }
    } catch (error) {
      toast({ title: 'Please check your input', variant: 'destructive' });
    }
  };

  const handleEdit = (gear: GigGear) => {
    setEditingGear(gear);
    setFormData({
      item: gear.item,
      category: gear.category,
      status: gear.status as 'needed' | 'confirmed' | 'brought' | 'hired',
      notes: gear.notes || ''
    });
    setIsFormOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm('Are you sure you want to remove this gear item?')) {
      deleteGearMutation.mutate(id);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const getStatusBadge = (status: string) => {
    const statusColors = {
      needed: 'bg-yellow-100 text-yellow-800',
      confirmed: 'bg-blue-100 text-blue-800',
      brought: 'bg-green-100 text-green-800',
      hired: 'bg-purple-100 text-purple-800'
    };
    
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[status as keyof typeof statusColors] || 'bg-gray-100 text-gray-800'}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl">Equipment</CardTitle>
          </div>
          <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
            <DialogTrigger asChild>
              <Button className="bg-green-600 hover:bg-green-700 text-white">
                <Plus className="h-4 w-4 mr-2" />
                Add Equipment
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingGear ? 'Edit Equipment' : 'Add Equipment'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="item">Equipment Name</Label>
                  <Input
                    id="item"
                    value={formData.item}
                    onChange={(e) => setFormData({ ...formData, item: e.target.value })}
                    placeholder="e.g., Guitar Amp"
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="category">Category</Label>
                  <Select 
                    value={formData.category} 
                    onValueChange={(value) => setFormData({ ...formData, category: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="instruments">Instruments</SelectItem>
                      <SelectItem value="audio">Audio Equipment</SelectItem>
                      <SelectItem value="lighting">Lighting</SelectItem>
                      <SelectItem value="transport">Transport</SelectItem>
                      <SelectItem value="accessories">Accessories</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="status">Status</Label>
                  <Select 
                    value={formData.status} 
                    onValueChange={(value) => setFormData({ ...formData, status: value as 'needed' | 'confirmed' | 'brought' | 'hired' })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="needed">Needed</SelectItem>
                      <SelectItem value="confirmed">Confirmed</SelectItem>
                      <SelectItem value="brought">Brought</SelectItem>
                      <SelectItem value="hired">Hired</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Additional notes..."
                    rows={3}
                  />
                </div>

                <div className="flex justify-end space-x-2">
                  <Button 
                    type="button" 
                    variant="outline"
                    onClick={() => {
                      setIsFormOpen(false);
                      setEditingGear(null);
                      resetForm();
                    }}
                  >
                    Cancel
                  </Button>
                  <Button type="submit">
                    {editingGear ? 'Update' : 'Add'} Equipment
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8">Loading equipment...</div>
        ) : !Array.isArray(gearItems) || gearItems.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p>No equipment assigned.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Equipment</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Current Status</TableHead>
                <TableHead>Date Added</TableHead>
                <TableHead className="w-[100px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {gearItems.map((gear) => (
                <TableRow key={gear.id}>
                  <TableCell className="font-medium">{gear.item}</TableCell>
                  <TableCell className="text-gray-600">
                    {gear.notes || '-'}
                  </TableCell>
                  <TableCell>
                    {getStatusBadge(gear.status)}
                  </TableCell>
                  <TableCell className="text-gray-600">
                    {formatDate(gear.createdAt)}
                  </TableCell>
                  <TableCell>
                    <div className="flex space-x-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(gear)}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(gear.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
