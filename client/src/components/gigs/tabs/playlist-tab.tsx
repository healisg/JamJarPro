import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { getQueryFn, apiRequest, queryClient } from '@/lib/queryClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Music, Edit2, Trash2, GripVertical } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { GigPlaylist, insertGigPlaylistSchema } from '@shared/schema';
import { z } from 'zod';

interface PlaylistTabProps {
  gigId: number;
}

interface PlaylistFormData {
  song: string;
  artist: string;
  duration: string;
  notes: string;
}

export function PlaylistTab({ gigId }: PlaylistTabProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPlaylistItem, setEditingPlaylistItem] = useState<GigPlaylist | null>(null);
  const [formData, setFormData] = useState<PlaylistFormData>({
    song: '',
    artist: '',
    duration: '',
    notes: '',
  });
  const { toast } = useToast();

  // Fetch gig playlist
  const { data: playlistItems = [], isLoading, error } = useQuery<GigPlaylist[]>({
    queryKey: [`/api/gigs/${gigId}/playlist`],
    queryFn: getQueryFn({ on401: 'throw' }),
    staleTime: 0, // Always consider data stale to ensure fresh fetches
    refetchOnMount: true,
    refetchOnWindowFocus: false,
  });

  // Ensure playlistItems is always an array
  const safePlaylistItems = Array.isArray(playlistItems) ? playlistItems : [];

  // Add playlist item mutation
  const addPlaylistItemMutation = useMutation({
    mutationFn: async (data: PlaylistFormData & { orderIndex: number }) => {
      const response = await apiRequest('POST', `/api/gigs/${gigId}/playlist`, data);
      if (!response.ok) {
        throw new Error('Failed to add song to playlist');
      }
      return response.json();
    },
    onSuccess: async (newItem) => {
      // Update the cache with the new playlist item
      queryClient.setQueryData([`/api/gigs/${gigId}/playlist`], (old: GigPlaylist[] | undefined) => {
        return old ? [...old, newItem] : [newItem];
      });
      
      // Force refetch to ensure UI updates immediately
      await queryClient.refetchQueries({ queryKey: [`/api/gigs/${gigId}/playlist`] });
      
      // Close form and reset
      setIsFormOpen(false);
      resetForm();
      toast({ title: 'Song added to playlist' });
    },
    onError: (error) => {
      console.error('Error adding song to playlist:', error);
      toast({ title: 'Error adding song to playlist', variant: 'destructive' });
    },
  });

  // Update playlist item mutation
  const updatePlaylistItemMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: PlaylistFormData & { orderIndex: number } }) => {
      const res = await apiRequest('PUT', `/api/gigs/${gigId}/playlist/${id}`, data);
      if (!res.ok) throw new Error('Failed to update song');
      return res.json();
    },
    onSuccess: async (updatedItem) => {
      // Update the cache with the updated playlist item
      queryClient.setQueryData([`/api/gigs/${gigId}/playlist`], (old: GigPlaylist[] | undefined) => {
        return old ? old.map(item => item.id === updatedItem.id ? updatedItem : item) : [updatedItem];
      });
      
      // Force refetch to ensure UI updates immediately
      await queryClient.refetchQueries({ queryKey: [`/api/gigs/${gigId}/playlist`] });
      
      setEditingPlaylistItem(null);
      resetForm();
      toast({ title: 'Song updated successfully' });
    },
    onError: (error) => {
      console.error('Error updating song:', error);
      toast({ title: 'Error updating song', variant: 'destructive' });
    },
  });

  // Delete playlist item mutation
  const deletePlaylistItemMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest('DELETE', `/api/gigs/${gigId}/playlist/${id}`);
      if (!response.ok) {
        throw new Error('Failed to remove song from playlist');
      }
      return id;
    },
    onSuccess: async (deletedId) => {
      // Update the cache by removing the deleted item
      queryClient.setQueryData([`/api/gigs/${gigId}/playlist`], (old: GigPlaylist[] | undefined) => {
        return old ? old.filter(item => item.id !== deletedId) : [];
      });
      
      // Force refetch to ensure UI updates immediately
      await queryClient.refetchQueries({ queryKey: [`/api/gigs/${gigId}/playlist`] });
      
      toast({ title: 'Song removed from playlist' });
    },
    onError: (error) => {
      console.error('Error removing song:', error);
      toast({ title: 'Error removing song', variant: 'destructive' });
    },
  });

  const resetForm = () => {
    setFormData({
      song: '',
      artist: '',
      duration: '',
      notes: '',
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const orderIndex = editingPlaylistItem ? editingPlaylistItem.orderIndex : safePlaylistItems.length;
      const dataToSubmit = { ...formData, orderIndex };
      
      // Validate the complete data that will be sent
      insertGigPlaylistSchema.parse(dataToSubmit);
      
      if (editingPlaylistItem) {
        updatePlaylistItemMutation.mutate({ 
          id: editingPlaylistItem.id, 
          data: dataToSubmit 
        });
      } else {
        addPlaylistItemMutation.mutate(dataToSubmit);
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

  const handleEdit = (item: GigPlaylist) => {
    setEditingPlaylistItem(item);
    setFormData({
      song: item.song,
      artist: item.artist || '',
      duration: item.duration || '',
      notes: item.notes || '',
    });
    setIsFormOpen(true);
  };

  const formatDuration = (duration: string) => {
    if (!duration) return null;
    // Simple format validation/display
    return duration;
  };

  const getTotalDuration = () => {
    const total = safePlaylistItems.reduce((acc, item) => {
      if (item.duration) {
        // Parse MM:SS format
        const parts = item.duration.split(':');
        if (parts.length === 2) {
          const minutes = parseInt(parts[0]) || 0;
          const seconds = parseInt(parts[1]) || 0;
          return acc + minutes * 60 + seconds;
        }
      }
      return acc;
    }, 0);

    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  // Sort playlist by order index
  const sortedPlaylist = [...safePlaylistItems].sort((a, b) => a.orderIndex - b.orderIndex);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Playlist</h2>
          <p className="text-muted-foreground">
            Plan your setlist for this gig
          </p>
        </div>
        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => { resetForm(); setEditingPlaylistItem(null); }}>
              <Plus className="h-4 w-4 mr-2" />
              Add Song
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingPlaylistItem ? 'Edit Song' : 'Add Song to Playlist'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="song">Song Title</Label>
                <Input
                  id="song"
                  value={formData.song}
                  onChange={(e) => setFormData({ ...formData, song: e.target.value })}
                  placeholder="Song title"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="artist">Artist</Label>
                <Input
                  id="artist"
                  value={formData.artist}
                  onChange={(e) => setFormData({ ...formData, artist: e.target.value })}
                  placeholder="Artist or original performer"
                />
              </div>
              
              <div>
                <Label htmlFor="duration">Duration</Label>
                <Input
                  id="duration"
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                  placeholder="e.g., 3:45"
                />
              </div>
              
              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Special arrangements, key changes, etc."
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
                <Button type="submit" disabled={addPlaylistItemMutation.isPending || updatePlaylistItemMutation.isPending}>
                  {editingPlaylistItem ? 'Update' : 'Add'} Song
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Playlist Stats */}
      {sortedPlaylist.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold">{sortedPlaylist.length}</p>
                <p className="text-sm text-muted-foreground">Songs</p>
              </div>
              <div>
                <p className="text-2xl font-bold">{getTotalDuration()}</p>
                <p className="text-sm text-muted-foreground">Total Duration</p>
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {sortedPlaylist.filter(item => item.notes).length}
                </p>
                <p className="text-sm text-muted-foreground">With Notes</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Playlist Items */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Music className="h-5 w-5 mr-2" />
            Setlist
          </CardTitle>
        </CardHeader>
        <CardContent>
          {sortedPlaylist.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Music className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No songs in playlist</h3>
              <p className="text-muted-foreground text-center mb-4">
                Add songs to create your setlist for this gig
              </p>
              <Button onClick={() => setIsFormOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Song
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {sortedPlaylist.map((item, index) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50"
                >
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center text-muted-foreground">
                      <GripVertical className="h-4 w-4 mr-2" />
                      <span className="text-sm font-medium w-8">
                        {index + 1}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium">{item.song}</p>
                      <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                        {item.artist && <span>{item.artist}</span>}
                        {item.duration && (
                          <>
                            {item.artist && <span>•</span>}
                            <span>{formatDuration(item.duration)}</span>
                          </>
                        )}
                      </div>
                      {item.notes && (
                        <p className="text-sm text-muted-foreground mt-1">
                          {item.notes}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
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
                      onClick={() => deletePlaylistItemMutation.mutate(item.id)}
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
    </div>
  );
}