import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { getQueryFn, apiRequest, queryClient } from '@/lib/queryClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { MessageSquareIcon, PlusIcon, ClockIcon, AlertCircleIcon, UserIcon, SettingsIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { GigMessage, insertGigMessageSchema } from '@shared/schema';
import { z } from 'zod';
import { formatDistanceToNow } from 'date-fns';

interface MessagesTabProps {
  gigId: number;
}

interface MessageFormData {
  message: string;
  sender: string;
  messageType: 'note' | 'reminder' | 'client_message' | 'system';
}

export function MessagesTab({ gigId }: MessagesTabProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formData, setFormData] = useState<MessageFormData>({
    message: '',
    sender: '',
    messageType: 'note',
  });
  const { toast } = useToast();

  // Fetch gig messages
  const { data: messages = [], isLoading } = useQuery<GigMessage[]>({
    queryKey: ['/api/gigs', gigId, 'messages'],
    queryFn: getQueryFn({ on401: 'throw' }),
  });

  // Add message mutation
  const addMessageMutation = useMutation({
    mutationFn: async (data: MessageFormData) => {
      return apiRequest('POST', `/api/gigs/${gigId}/messages`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/gigs', gigId, 'messages'] });
      setIsFormOpen(false);
      resetForm();
      toast({ title: 'Message added successfully' });
    },
    onError: () => {
      toast({ title: 'Error adding message', variant: 'destructive' });
    },
  });

  // Delete message mutation
  const deleteMessageMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest('DELETE', `/api/gigs/${gigId}/messages/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/gigs', gigId, 'messages'] });
      toast({ title: 'Message deleted successfully' });
    },
    onError: () => {
      toast({ title: 'Error deleting message', variant: 'destructive' });
    },
  });

  const resetForm = () => {
    setFormData({
      message: '',
      sender: '',
      messageType: 'note',
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      insertGigMessageSchema.parse(formData);
      addMessageMutation.mutate(formData);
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

  const getMessageTypeColor = (type: string) => {
    switch (type) {
      case 'note':
        return 'bg-blue-100 text-blue-800';
      case 'reminder':
        return 'bg-yellow-100 text-yellow-800';
      case 'client_message':
        return 'bg-green-100 text-green-800';
      case 'system':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getMessageTypeIcon = (type: string) => {
    switch (type) {
      case 'note':
        return <MessageSquareIcon className="h-4 w-4" />;
      case 'reminder':
        return <ClockIcon className="h-4 w-4" />;
      case 'client_message':
        return <UserIcon className="h-4 w-4" />;
      case 'system':
        return <SettingsIcon className="h-4 w-4" />;
      default:
        return <MessageSquareIcon className="h-4 w-4" />;
    }
  };

  // Sort messages by creation date (newest first)
  const sortedMessages = [...messages].sort((a, b) => 
    new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime()
  );

  // Group messages by type
  const messagesByType = sortedMessages.reduce((acc, message) => {
    if (!acc[message.messageType]) {
      acc[message.messageType] = [];
    }
    acc[message.messageType].push(message);
    return acc;
  }, {} as Record<string, GigMessage[]>);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Messages & Notes</h2>
          <p className="text-muted-foreground">
            Keep track of communications and important notes for this gig
          </p>
        </div>
        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <PlusIcon className="h-4 w-4 mr-2" />
              Add Message
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Message or Note</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="messageType">Message Type</Label>
                <Select value={formData.messageType} onValueChange={(value: any) => setFormData({ ...formData, messageType: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="note">Note</SelectItem>
                    <SelectItem value="reminder">Reminder</SelectItem>
                    <SelectItem value="client_message">Client Message</SelectItem>
                    <SelectItem value="system">System</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="sender">Sender/Author</Label>
                <input
                  id="sender"
                  type="text"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  value={formData.sender}
                  onChange={(e) => setFormData({ ...formData, sender: e.target.value })}
                  placeholder="Your name or message source"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="message">Message</Label>
                <Textarea
                  id="message"
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="Enter your message or note..."
                  rows={4}
                  required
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
                <Button type="submit" disabled={addMessageMutation.isPending}>
                  Add Message
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Messages Summary */}
      {sortedMessages.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold">{sortedMessages.length}</p>
                <p className="text-sm text-muted-foreground">Total Messages</p>
              </div>
              <div>
                <p className="text-2xl font-bold">{messagesByType.note?.length || 0}</p>
                <p className="text-sm text-muted-foreground">Notes</p>
              </div>
              <div>
                <p className="text-2xl font-bold">{messagesByType.reminder?.length || 0}</p>
                <p className="text-sm text-muted-foreground">Reminders</p>
              </div>
              <div>
                <p className="text-2xl font-bold">{messagesByType.client_message?.length || 0}</p>
                <p className="text-sm text-muted-foreground">Client Messages</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Messages List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <MessageSquareIcon className="h-5 w-5 mr-2" />
            All Messages
          </CardTitle>
        </CardHeader>
        <CardContent>
          {sortedMessages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <MessageSquareIcon className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No messages yet</h3>
              <p className="text-muted-foreground text-center mb-4">
                Add messages, notes, and reminders to keep track of important information
              </p>
              <Button onClick={() => setIsFormOpen(true)}>
                <PlusIcon className="h-4 w-4 mr-2" />
                Add Your First Message
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {sortedMessages.map((message) => (
                <div
                  key={message.id}
                  className="p-4 border rounded-lg hover:bg-muted/50"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <Badge className={getMessageTypeColor(message.messageType)}>
                        <span className="flex items-center space-x-1">
                          {getMessageTypeIcon(message.messageType)}
                          <span className="capitalize">{message.messageType.replace('_', ' ')}</span>
                        </span>
                      </Badge>
                      <span className="text-sm font-medium">{message.sender}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(message.createdAt!), { addSuffix: true })}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteMessageMutation.mutate(message.id)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        ×
                      </Button>
                    </div>
                  </div>
                  <p className="text-sm whitespace-pre-wrap">{message.message}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}