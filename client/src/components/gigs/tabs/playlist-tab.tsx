import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { getQueryFn, apiRequest, queryClient } from '@/lib/queryClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Music, Edit2, Trash2, GripVertical, Link as LinkIcon, ExternalLink, X, FileText, Save, Upload, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { GigPlaylist, insertGigPlaylistSchema, Gig } from '@shared/schema';
import { z } from 'zod';

interface PlaylistTabProps {
  gigId: number;
}

interface ReferenceLink {
  title: string;
  url: string;
}

interface PlaylistFormData {
  song: string;
  artist: string;
  duration: string;
  key: string;
  tags: string[];
  referenceLinks: ReferenceLink[];
  notes: string;
}

function isSupabaseKey(url: string): boolean {
  return url.startsWith('setlists/') || url.startsWith('invoices/') || url.startsWith('receipts/') || url.startsWith('submissions/');
}

function SetlistFileLink({ gigId, link }: { gigId: number; link: ReferenceLink }) {
  const [loading, setLoading] = useState(false);

  const handleOpen = async (e: React.MouseEvent) => {
    if (!isSupabaseKey(link.url)) return;
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`/api/gigs/${gigId}/setlist-files/url`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ key: link.url }),
      });
      if (!res.ok) throw new Error('Failed to get file URL');
      const { url } = await res.json();
      window.open(url, '_blank');
    } catch {
    } finally {
      setLoading(false);
    }
  };

  if (isSupabaseKey(link.url)) {
    return (
      <button
        onClick={handleOpen}
        disabled={loading}
        className="text-blue-600 hover:underline inline-flex items-center gap-1 disabled:opacity-50"
      >
        {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <ExternalLink className="h-3 w-3" />}
        {link.title}
      </button>
    );
  }

  return (
    <a
      href={link.url}
      target="_blank"
      rel="noopener noreferrer"
      className="text-blue-600 hover:underline inline-flex items-center gap-1"
    >
      {link.title}
      <ExternalLink className="h-3 w-3" />
    </a>
  );
}

const MUSICAL_KEYS = [
  'C Major', 'C minor', 'C# Major', 'C# minor',
  'D Major', 'D minor', 'D# Major', 'D# minor',
  'E Major', 'E minor',
  'F Major', 'F minor', 'F# Major', 'F# minor',
  'G Major', 'G minor', 'G# Major', 'G# minor',
  'A Major', 'A minor', 'A# Major', 'A# minor',
  'B Major', 'B minor'
];

const PRESET_TAGS = [
  'First Dance', 'Last Dance', 'Encore', 'Request', 'Opener', 'Closer',
  'Father/Daughter', 'Mother/Son', 'Cake Cutting', 'Bouquet Toss'
];

export function PlaylistTab({ gigId }: PlaylistTabProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPlaylistItem, setEditingPlaylistItem] = useState<GigPlaylist | null>(null);
  const [formData, setFormData] = useState<PlaylistFormData>({
    song: '',
    artist: '',
    duration: '',
    key: '',
    tags: [],
    referenceLinks: [],
    notes: '',
  });
  const [newTag, setNewTag] = useState('');
  const [newLinkTitle, setNewLinkTitle] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [setlistNotesText, setSetlistNotesText] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // Fetch gig data for setlist notes
  const { data: gig } = useQuery<Gig>({
    queryKey: [`/api/gigs/${gigId}`],
    queryFn: getQueryFn({ on401: 'throw' }),
  });

  // Sync setlistNotesText with gig data when it loads
  useEffect(() => {
    if (gig?.setlistNotes !== undefined && !isEditingNotes) {
      setSetlistNotesText(gig.setlistNotes || '');
    }
  }, [gig?.setlistNotes, isEditingNotes]);

  // Fetch gig playlist
  const { data: playlistItems = [], isLoading, error, refetch } = useQuery<GigPlaylist[]>({
    queryKey: [`/api/gigs/${gigId}/playlist`],
    queryFn: getQueryFn({ on401: 'throw' }),
    staleTime: 0,
    refetchOnMount: true,
    refetchOnWindowFocus: false,
  });

  // Ensure playlistItems is always an array
  const safePlaylistItems = Array.isArray(playlistItems) ? playlistItems : [];

  // Update setlist notes mutation
  const updateSetlistNotesMutation = useMutation({
    mutationFn: async (notes: string) => {
      const response = await apiRequest('PATCH', `/api/gigs/${gigId}`, { setlistNotes: notes });
      if (!response.ok) throw new Error('Failed to update setlist notes');
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/gigs/${gigId}`] });
      setIsEditingNotes(false);
      toast({ title: 'Setlist notes saved' });
    },
    onError: () => {
      toast({ title: 'Error saving notes', variant: 'destructive' });
    },
  });

  // Add playlist item mutation
  const addPlaylistItemMutation = useMutation({
    mutationFn: async (data: PlaylistFormData & { orderIndex: number }) => {
      const payload = {
        ...data,
        referenceLinks: JSON.stringify(data.referenceLinks),
      };
      const response = await apiRequest('POST', `/api/gigs/${gigId}/playlist`, payload);
      if (!response.ok) {
        throw new Error('Failed to add song to playlist');
      }
      return await response.json();
    },
    onSuccess: async () => {
      await refetch();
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
      const payload = {
        ...data,
        referenceLinks: JSON.stringify(data.referenceLinks),
      };
      const res = await apiRequest('PUT', `/api/gigs/${gigId}/playlist/${id}`, payload);
      if (!res.ok) throw new Error('Failed to update song');
      return await res.json();
    },
    onSuccess: async () => {
      await refetch();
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
    onSuccess: async () => {
      await refetch();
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
      key: '',
      tags: [],
      referenceLinks: [],
      notes: '',
    });
    setNewTag('');
    setNewLinkTitle('');
    setNewLinkUrl('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const orderIndex = editingPlaylistItem ? editingPlaylistItem.orderIndex : safePlaylistItems.length;
      const dataToSubmit = { ...formData, orderIndex };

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
    let parsedLinks: ReferenceLink[] = [];
    try {
      if (item.referenceLinks) {
        parsedLinks = JSON.parse(item.referenceLinks);
      }
    } catch (e) {
      parsedLinks = [];
    }
    setFormData({
      song: item.song,
      artist: item.artist || '',
      duration: item.duration || '',
      key: item.key || '',
      tags: item.tags || [],
      referenceLinks: parsedLinks,
      notes: item.notes || '',
    });
    setIsFormOpen(true);
  };

  const addTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData({ ...formData, tags: [...formData.tags, newTag.trim()] });
      setNewTag('');
    }
  };

  const removeTag = (tag: string) => {
    setFormData({ ...formData, tags: formData.tags.filter(t => t !== tag) });
  };

  const addPresetTag = (tag: string) => {
    if (!formData.tags.includes(tag)) {
      setFormData({ ...formData, tags: [...formData.tags, tag] });
    }
  };

  const addReferenceLink = () => {
    if (newLinkTitle.trim() && newLinkUrl.trim()) {
      setFormData({
        ...formData,
        referenceLinks: [...formData.referenceLinks, { title: newLinkTitle.trim(), url: newLinkUrl.trim() }]
      });
      setNewLinkTitle('');
      setNewLinkUrl('');
    }
  };

  const removeReferenceLink = (index: number) => {
    setFormData({
      ...formData,
      referenceLinks: formData.referenceLinks.filter((_, i) => i !== index)
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const formDataUpload = new FormData();
      formDataUpload.append('file', file);
      formDataUpload.append('title', file.name);

      const response = await fetch(`/api/gigs/${gigId}/setlist-files`, {
        method: 'POST',
        body: formDataUpload,
        credentials: 'include',
      });

      if (!response.ok) throw new Error('Upload failed');

      const result = await response.json();
      // Persist storage key (not signed URL) so link stays valid indefinitely
      setFormData({
        ...formData,
        referenceLinks: [...formData.referenceLinks, { title: result.title, url: result.key }]
      });
      toast({ title: 'File uploaded successfully' });
    } catch (error) {
      console.error('Upload error:', error);
      toast({ title: 'Failed to upload file', variant: 'destructive' });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const formatDuration = (duration: string) => {
    if (!duration) return null;
    return duration;
  };

  const getTotalDuration = () => {
    const total = safePlaylistItems.reduce((acc, item) => {
      if (item.duration) {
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

  const parseReferenceLinks = (linksStr: string | null): ReferenceLink[] => {
    if (!linksStr) return [];
    try {
      return JSON.parse(linksStr);
    } catch {
      return [];
    }
  };

  // Sort playlist by order index
  const sortedPlaylist = [...safePlaylistItems].sort((a, b) => a.orderIndex - b.orderIndex);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Setlist</h2>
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
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingPlaylistItem ? 'Edit Song' : 'Add Song to Setlist'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Label htmlFor="song">Song Title *</Label>
                  <Input
                    id="song"
                    value={formData.song}
                    onChange={(e) => setFormData({ ...formData, song: e.target.value })}
                    placeholder="Song title"
                    required
                  />
                </div>

                <div className="col-span-2">
                  <Label htmlFor="artist">Artist</Label>
                  <Input
                    id="artist"
                    value={formData.artist}
                    onChange={(e) => setFormData({ ...formData, artist: e.target.value })}
                    placeholder="Original artist"
                  />
                </div>

                <div>
                  <Label htmlFor="key">Key</Label>
                  <Select value={formData.key} onValueChange={(val) => setFormData({ ...formData, key: val })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select key" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No key</SelectItem>
                      {MUSICAL_KEYS.map(key => (
                        <SelectItem key={key} value={key}>{key}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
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
              </div>

              {/* Tags Section */}
              <div>
                <Label>Tags</Label>
                <div className="flex flex-wrap gap-1 mb-2">
                  {formData.tags.map(tag => (
                    <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                      {tag}
                      <X className="h-3 w-3 cursor-pointer" onClick={() => removeTag(tag)} />
                    </Badge>
                  ))}
                </div>
                <div className="flex gap-2 mb-2">
                  <Input
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    placeholder="Add custom tag"
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                  />
                  <Button type="button" variant="outline" size="sm" onClick={addTag}>Add</Button>
                </div>
                <div className="flex flex-wrap gap-1">
                  {PRESET_TAGS.filter(t => !formData.tags.includes(t)).slice(0, 5).map(tag => (
                    <Badge 
                      key={tag} 
                      variant="outline" 
                      className="cursor-pointer hover:bg-muted"
                      onClick={() => addPresetTag(tag)}
                    >
                      + {tag}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Reference Links & Files Section */}
              <div>
                <Label>Reference Links & Files (Lyrics, Videos, Charts, Sheet Music)</Label>
                {formData.referenceLinks.length > 0 && (
                  <div className="space-y-2 mb-2">
                    {formData.referenceLinks.map((link, idx) => (
                      <div key={idx} className="flex items-center gap-2 p-2 bg-muted rounded text-sm">
                        <LinkIcon className="h-4 w-4 text-muted-foreground" />
                        <span className="flex-1 truncate">{link.title}</span>
                        <X className="h-4 w-4 cursor-pointer text-muted-foreground hover:text-foreground" onClick={() => removeReferenceLink(idx)} />
                      </div>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-5 gap-2 mb-2">
                  <Input
                    className="col-span-2"
                    value={newLinkTitle}
                    onChange={(e) => setNewLinkTitle(e.target.value)}
                    placeholder="Link title"
                  />
                  <Input
                    className="col-span-2"
                    value={newLinkUrl}
                    onChange={(e) => setNewLinkUrl(e.target.value)}
                    placeholder="URL"
                  />
                  <Button type="button" variant="outline" size="sm" onClick={addReferenceLink}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    accept=".pdf,.jpg,.jpeg,.png,.gif,.doc,.docx,.txt"
                    className="hidden"
                  />
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                  >
                    {isUploading ? (
                      <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Uploading...</>
                    ) : (
                      <><Upload className="h-4 w-4 mr-2" />Upload File</>
                    )}
                  </Button>
                  <span className="text-xs text-muted-foreground">PDF, images, or documents (max 10MB)</span>
                </div>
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

      {/* Two-column layout: Setlist and Notes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Setlist Items */}
        <Card className="lg:col-span-2">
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
                <h3 className="text-lg font-medium mb-2">No songs in setlist</h3>
                <p className="text-muted-foreground text-center mb-4">
                  Add songs to create your setlist for this gig
                </p>
                <Button onClick={() => setIsFormOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Song
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {sortedPlaylist.map((item, index) => {
                  const links = parseReferenceLinks(item.referenceLinks);
                  return (
                    <div
                      key={item.id}
                      className="p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start space-x-4 flex-1">
                          <div className="flex items-center text-muted-foreground pt-1">
                            <GripVertical className="h-4 w-4 mr-2" />
                            <span className="text-sm font-medium w-6">
                              {index + 1}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-semibold">{item.song}</p>
                              {item.artist && (
                                <span className="text-muted-foreground">({item.artist})</span>
                              )}
                              {item.tags && item.tags.length > 0 && item.tags.map(tag => (
                                <Badge key={tag} variant="default" className="bg-violet-100 text-violet-800 text-xs">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                            <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                              {item.key && item.key !== 'none' && (
                                <span>Key: {item.key}</span>
                              )}
                              {item.duration && (
                                <>
                                  {item.key && item.key !== 'none' && <span>•</span>}
                                  <span>Length: {formatDuration(item.duration)}</span>
                                </>
                              )}
                            </div>
                            {item.notes && (
                              <p className="text-sm text-muted-foreground mt-2 italic">
                                Song Notes: {item.notes}
                              </p>
                            )}
                            {links.length > 0 && (
                              <div className="mt-2">
                                <p className="text-xs text-muted-foreground mb-1">Song Files:</p>
                                <ul className="list-disc list-inside text-sm">
                                  {links.map((link, idx) => (
                                    <li key={idx}>
                                      <SetlistFileLink gigId={gigId} link={link} />
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center space-x-1 ml-2">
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
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Setlist Notes Panel */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="flex items-center text-base">
              <FileText className="h-5 w-5 mr-2" />
              Setlist Notes
            </CardTitle>
            {!isEditingNotes ? (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => {
                  setSetlistNotesText(gig?.setlistNotes || '');
                  setIsEditingNotes(true);
                }}
              >
                Edit
              </Button>
            ) : (
              <Button 
                size="sm"
                onClick={() => updateSetlistNotesMutation.mutate(setlistNotesText)}
                disabled={updateSetlistNotesMutation.isPending}
              >
                <Save className="h-4 w-4 mr-1" />
                Save
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {isEditingNotes ? (
              <Textarea
                value={setlistNotesText}
                onChange={(e) => setSetlistNotesText(e.target.value)}
                placeholder="Add notes for your setlist...&#10;&#10;Possible Extras:&#10;1. Song Name&#10;2. Another Song&#10;&#10;Client requests, backup songs, etc."
                className="min-h-[200px] resize-none"
              />
            ) : (
              <div className="min-h-[200px]">
                {gig?.setlistNotes ? (
                  <div className="whitespace-pre-wrap text-sm">
                    {gig.setlistNotes}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm italic">
                    Click "Edit" to add setlist notes, possible extras, backup songs, or client requests.
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}