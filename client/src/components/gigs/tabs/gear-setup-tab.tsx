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
import { Plus, Music, Edit2, Trash2, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { GigGear, insertGigGearSchema } from '@shared/schema';
import { z } from 'zod';

interface GearSetupTabProps {
  gigId: number;
}

interface GearFormData {
  item: string;
  category: string;
  status: 'needed' | 'confirmed' | 'brought' | 'hired';
  notes: string;
}

const gearCategories = [
  'Instruments',
  'Audio Equipment',
  'Lighting',
  'Cables & Accessories',
  'Transport',
  'Setup Equipment',
  'Recording Equipment',
  'Other'
];

export function GearSetupTab({ gigId }: GearSetupTabProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingGear, setEditingGear] = useState<GigGear | null>(null);
  const [formData, setFormData] = useState<GearFormData>({
    item: '',
    category: 'Instruments',
    status: 'needed',
    notes: '',
  });
  const { toast } = useToast();

  // Fetch gig gear
  const { data: gearItems = [], isLoading } = useQuery<GigGear[]>({
    queryKey: ['/api/gigs', gigId, 'gear'],
    queryFn: getQueryFn({ on401: 'throw' }),
  });

  // Add gear mutation
  const addGearMutation = useMutation({
    mutationFn: async (data: GearFormData) => {
      return apiRequest('POST', `/api/gigs/${gigId}/gear`, data);
    },
    onSuccess: () => {
      // Invalidate and refetch the gear data
      queryClient.invalidateQueries({ queryKey: ['/api/gigs', gigId, 'gear'] });
      queryClient.refetchQueries({ queryKey: ['/api/gigs', gigId, 'gear'] });
      setIsFormOpen(false);
      resetForm();
      toast({ title: 'Gear item added successfully' });
    },
    onError: () => {
      toast({ title: 'Error adding gear item', variant: 'destructive' });
    },
  });

  // Update gear mutation
  const updateGearMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: GearFormData }) => {
      return apiRequest('PUT', `/api/gigs/${gigId}/gear/${id}`, data);
    },
    onSuccess: () => {
      // Invalidate and refetch the gear data
      queryClient.invalidateQueries({ queryKey: ['/api/gigs', gigId, 'gear'] });
      queryClient.refetchQueries({ queryKey: ['/api/gigs', gigId, 'gear'] });
      setEditingGear(null);
      resetForm();
      toast({ title: 'Gear item updated successfully' });
    },
    onError: () => {
      toast({ title: 'Error updating gear item', variant: 'destructive' });
    },
  });

  // Delete gear mutation
  const deleteGearMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest('DELETE', `/api/gigs/${gigId}/gear/${id}`);
    },
    onSuccess: () => {
      // Invalidate and refetch the gear data
      queryClient.invalidateQueries({ queryKey: ['/api/gigs', gigId, 'gear'] });
      queryClient.refetchQueries({ queryKey: ['/api/gigs', gigId, 'gear'] });
      toast({ title: 'Gear item removed successfully' });
    },
    onError: () => {
      toast({ title: 'Error removing gear item', variant: 'destructive' });
    },
  });

  const resetForm = () => {
    setFormData({
      item: '',
      category: 'Instruments',
      status: 'needed',
      notes: '',
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      insertGigGearSchema.parse(formData);
      
      if (editingGear) {
        updateGearMutation.mutate({ id: editingGear.id, data: formData });
      } else {
        addGearMutation.mutate(formData);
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

  const handleEdit = (gear: GigGear) => {
    setEditingGear(gear);
    setFormData({
      item: gear.item,
      category: gear.category,
      status: gear.status as any,
      notes: gear.notes || '',
    });
    setIsFormOpen(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'needed':
        return 'bg-red-100 text-red-800';
      case 'confirmed':
        return 'bg-yellow-100 text-yellow-800';
      case 'brought':
        return 'bg-green-100 text-green-800';
      case 'hired':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'needed':
        return <AlertCircle className="h-4 w-4" />;
      case 'confirmed':
        return <Clock className="h-4 w-4" />;
      case 'brought':
        return <CheckCircle className="h-4 w-4" />;
      case 'hired':
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  // Group gear by category
  const gearByCategory = Array.isArray(gearItems) ? gearItems.reduce((acc, item) => {
    if (!acc[item.category]) {
      acc[item.category] = [];
    }
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, GigGear[]>) : {};

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Gear & Setup</h2>
          <p className="text-muted-foreground">
            Plan and track all equipment needed for this gig
          </p>
        </div>
        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => { resetForm(); setEditingGear(null); }}>
              <Plus className="h-4 w-4 mr-2" />
              Add Gear
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingGear ? 'Edit Gear Item' : 'Add Gear Item'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="item">Item</Label>
                <Input
                  id="item"
                  value={formData.item}
                  onChange={(e) => setFormData({ ...formData, item: e.target.value })}
                  placeholder="e.g., Electric Guitar, Microphone, Lighting Rig"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="category">Category</Label>
                <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {gearCategories.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="status">Status</Label>
                <Select value={formData.status} onValueChange={(value: any) => setFormData({ ...formData, status: value })}>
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
                  placeholder="Additional details, specifications, or requirements"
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
                <Button type="submit" disabled={addGearMutation.isPending || updateGearMutation.isPending}>
                  {editingGear ? 'Update' : 'Add'} Item
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Gear List by Category */}
      <div className="space-y-6">
        {Object.entries(gearByCategory).map(([category, items]) => (
          <Card key={category}>
            <CardHeader>
              <CardTitle className="text-lg flex items-center">
                <Music className="h-5 w-5 mr-2" />
                {category}
                <Badge variant="outline" className="ml-2">
                  {items.length}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      {getStatusIcon(item.status)}
                      <div>
                        <p className="font-medium">{item.item}</p>
                        {item.notes && (
                          <p className="text-sm text-muted-foreground">{item.notes}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge className={getStatusColor(item.status)}>
                        {item.status}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(item)}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteGearMutation.mutate(item.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {(!gearItems || gearItems.length === 0) && !isLoading && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Music className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No gear items added</h3>
            <p className="text-muted-foreground text-center mb-4">
              Add gear and equipment to plan your setup for this gig
            </p>
            <Button onClick={() => setIsFormOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Your First Item
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}