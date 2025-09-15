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
import { MessageSquare } from 'lucide-react';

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
  const { data: messages = [], isLoading, error } = useQuery<GigMessage[]>({
    queryKey: ['/api/gigs', gigId, 'messages'],
    queryFn: getQueryFn({ on401: 'throw' }),
  });

  // Ensure messages is always an array
  const safeMessages = Array.isArray(messages) ? messages : [];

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
  const sortedMessages = [...safeMessages].sort((a, b) => 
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
          <h2 className="text-2xl font-bold">Messages</h2>
          <p className="text-muted-foreground">
            Communicate with clients and band members
          </p>
        </div>
      </div>

      {/* Coming Soon Notification */}
      <Card className="border-dashed border-2 border-gray-200 bg-gray-50">
        <CardContent className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-20 h-20 bg-gray-200 rounded-full flex items-center justify-center mb-6">
            <MessageSquare className="h-10 w-10 text-gray-400" />
          </div>
          <h3 className="text-xl font-semibold text-gray-700 mb-3">
            Messages feature coming soon
          </h3>
          <p className="text-gray-500 max-w-lg leading-relaxed">
            We're working on this feature to help you communicate with clients and band members. Stay tuned for updates!
          </p>
        </CardContent>
      </Card>
    </div>
  );
}