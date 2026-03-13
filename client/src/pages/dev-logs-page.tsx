import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Calendar, Tag, Eye, Edit, Trash2, BookOpen, Code, Bug, Zap } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { formatDate } from "@/lib/utils";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const devLogFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  category: z.enum(["feature", "bugfix", "improvement", "performance", "ui", "api", "database", "security", "other"]),
  version: z.string().optional(),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  tags: z.string().optional(),
});

type DevLogFormData = z.infer<typeof devLogFormSchema>;

interface DevLog {
  id: number;
  title: string;
  description: string;
  category: string;
  version?: string;
  status: string;
  tags?: string;
  authorId: number;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export default function DevLogsPage() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<DevLog | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch dev logs
  const { data: devLogs, isLoading } = useQuery<DevLog[]>({
    queryKey: ['/api/dev-logs'],
    queryFn: async () => {
      const response = await fetch('/api/dev-logs', {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch dev logs');
      return response.json();
    },
  });

  // Form setup
  const form = useForm<DevLogFormData>({
    resolver: zodResolver(devLogFormSchema),
    defaultValues: {
      title: '',
      description: '',
      category: 'feature',
      version: '',
      status: 'draft',
      tags: '',
    },
  });

  // Create dev log mutation
  const createDevLogMutation = useMutation({
    mutationFn: async (data: DevLogFormData) => {
      return await apiRequest('POST', '/api/dev-logs', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/dev-logs'] });
      setIsFormOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Dev log created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create dev log",
        variant: "destructive",
      });
    },
  });

  // Update dev log mutation
  const updateDevLogMutation = useMutation({
    mutationFn: async (data: { id: number; updates: Partial<DevLogFormData> }) => {
      return await apiRequest('PUT', `/api/dev-logs/${data.id}`, data.updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/dev-logs'] });
      setEditingLog(null);
      setIsFormOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Dev log updated successfully",
      });
    },
  });

  // Publish dev log mutation
  const publishDevLogMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest('POST', `/api/dev-logs/${id}/publish`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/dev-logs'] });
      toast({
        title: "Success",
        description: "Dev log published successfully",
      });
    },
  });

  // Delete dev log mutation
  const deleteDevLogMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest('DELETE', `/api/dev-logs/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/dev-logs'] });
      toast({
        title: "Success",
        description: "Dev log deleted successfully",
      });
    },
  });

  const getCategoryIcon = (category: string) => {
    const icons = {
      feature: <Plus className="h-4 w-4" />,
      bugfix: <Bug className="h-4 w-4" />,
      improvement: <Zap className="h-4 w-4" />,
      performance: <Zap className="h-4 w-4" />,
      ui: <Eye className="h-4 w-4" />,
      api: <Code className="h-4 w-4" />,
      database: <BookOpen className="h-4 w-4" />,
      security: <BookOpen className="h-4 w-4" />,
      other: <BookOpen className="h-4 w-4" />,
    };
    return icons[category] || <BookOpen className="h-4 w-4" />;
  };

  const getCategoryColor = (category: string) => {
    const colors = {
      feature: "bg-green-100 text-green-800",
      bugfix: "bg-red-100 text-red-800",
      improvement: "bg-blue-100 text-blue-800",
      performance: "bg-yellow-100 text-yellow-800",
      ui: "bg-purple-100 text-purple-800",
      api: "bg-indigo-100 text-indigo-800",
      database: "bg-gray-100 text-gray-800",
      security: "bg-orange-100 text-orange-800",
      other: "bg-slate-100 text-slate-800",
    };
    return colors[category] || "bg-slate-100 text-slate-800";
  };

  const handleSubmit = async (data: DevLogFormData) => {
    if (editingLog) {
      updateDevLogMutation.mutate({ id: editingLog.id, updates: data });
    } else {
      createDevLogMutation.mutate(data);
    }
  };

  const handleEdit = (log: DevLog) => {
    setEditingLog(log);
    form.reset({
      title: log.title,
      description: log.description,
      category: log.category as any,
      version: log.version || '',
      status: log.status as any,
      tags: log.tags || '',
    });
    setIsFormOpen(true);
  };

  const handleClose = () => {
    setIsFormOpen(false);
    setEditingLog(null);
    form.reset();
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="grid gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Development Logs</h1>
          <p className="text-muted-foreground">
            Track development progress, updates, and changes to JamJar Pro
          </p>
        </div>
        <Button onClick={() => setIsFormOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Dev Log
        </Button>
      </div>

      <div className="grid gap-6">
        {!devLogs || devLogs.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <BookOpen className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No dev logs yet</h3>
              <p className="text-muted-foreground text-center max-w-md mb-6">
                Start documenting your development journey by creating your first dev log entry.
              </p>
              <Button onClick={() => setIsFormOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create First Dev Log
              </Button>
            </CardContent>
          </Card>
        ) : (
          devLogs.map((log) => (
            <Card key={log.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <h3 className="text-xl font-semibold">{log.title}</h3>
                      <Badge 
                        variant="secondary" 
                        className={getCategoryColor(log.category)}
                      >
                        <span className="mr-1">{getCategoryIcon(log.category)}</span>
                        {log.category.charAt(0).toUpperCase() + log.category.slice(1)}
                      </Badge>
                      {log.status === 'published' && (
                        <Badge variant="default" className="bg-green-500">
                          Published
                        </Badge>
                      )}
                      {log.status === 'draft' && (
                        <Badge variant="outline">
                          Draft
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        {log.status === 'published' && log.publishedAt 
                          ? formatDate(log.publishedAt)
                          : formatDate(log.createdAt)
                        }
                      </div>
                      {log.version && (
                        <div className="flex items-center gap-1">
                          <Tag className="h-4 w-4" />
                          v{log.version}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEdit(log)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    {log.status === 'draft' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => publishDevLogMutation.mutate(log.id)}
                        disabled={publishDevLogMutation.isPending}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteDevLogMutation.mutate(log.id)}
                      disabled={deleteDevLogMutation.isPending}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4 whitespace-pre-wrap">
                  {log.description}
                </p>
                {log.tags && (
                  <div className="flex flex-wrap gap-2">
                    {log.tags.split(',').map((tag, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {tag.trim()}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Dev Log Form Dialog */}
      <Dialog open={isFormOpen} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>
              {editingLog ? 'Edit Dev Log' : 'Create Dev Log'}
            </DialogTitle>
            <DialogDescription>
              {editingLog 
                ? 'Update your development log entry'
                : 'Document development progress, changes, and updates'
              }
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 gap-4">
              <div>
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  {...form.register('title')}
                  placeholder="Brief description of the change or feature"
                />
                {form.formState.errors.title && (
                  <p className="text-sm text-red-500 mt-1">
                    {form.formState.errors.title.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={form.watch('category')}
                    onValueChange={(value) => form.setValue('category', value as any)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="feature">Feature</SelectItem>
                      <SelectItem value="bugfix">Bug Fix</SelectItem>
                      <SelectItem value="improvement">Improvement</SelectItem>
                      <SelectItem value="performance">Performance</SelectItem>
                      <SelectItem value="ui">UI/UX</SelectItem>
                      <SelectItem value="api">API</SelectItem>
                      <SelectItem value="database">Database</SelectItem>
                      <SelectItem value="security">Security</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="version">Version (Optional)</Label>
                  <Input
                    id="version"
                    {...form.register('version')}
                    placeholder="e.g., 2.1.0"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  {...form.register('description')}
                  placeholder="Detailed description of what was changed, added, or fixed..."
                  rows={6}
                />
                {form.formState.errors.description && (
                  <p className="text-sm text-red-500 mt-1">
                    {form.formState.errors.description.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="tags">Tags (Optional)</Label>
                <Input
                  id="tags"
                  {...form.register('tags')}
                  placeholder="Comma-separated tags, e.g., authentication, mobile, dashboard"
                />
              </div>

              <div>
                <Label htmlFor="status">Status</Label>
                <Select
                  value={form.watch('status')}
                  onValueChange={(value) => form.setValue('status', value as any)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="published">Published</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button 
                type="submit"
                disabled={createDevLogMutation.isPending || updateDevLogMutation.isPending}
              >
                {editingLog ? 'Update' : 'Create'} Dev Log
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}