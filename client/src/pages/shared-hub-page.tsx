import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Music,
  FileMusic,
  FileText,
  Link2,
  Download,
  Inbox,
  Loader2,
  Share2,
  Plus,
  type LucideIcon,
} from "lucide-react";
import { format } from "date-fns";
import type { ContentSubmission } from "@shared/schema";

type SubmissionType = 'song' | 'score' | 'lyrics';

const TYPE_META: Record<SubmissionType, { label: string; icon: LucideIcon; color: string }> = {
  song: { label: "Song", icon: Music, color: "bg-blue-100 text-blue-700" },
  score: { label: "Score", icon: FileMusic, color: "bg-purple-100 text-purple-700" },
  lyrics: { label: "Lyrics", icon: FileText, color: "bg-amber-100 text-amber-700" },
};

interface RosterManager {
  managerId: number;
  name: string;
}

export default function SharedHubPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const { data: status } = useQuery<{ hasManager: boolean }>({
    queryKey: ['/api/shared-hub/status'],
    enabled: !!user,
  });

  const { data: submissions = [], isLoading } = useQuery<ContentSubmission[]>({
    queryKey: ['/api/shared-hub/submissions'],
    enabled: !!user && !!status?.hasManager,
  });

  const { data: managers = [] } = useQuery<RosterManager[]>({
    queryKey: ['/api/shared-hub/managers'],
    enabled: !!user && !!status?.hasManager,
  });

  // Submit dialog state
  const [open, setOpen] = useState(false);
  const [managerId, setManagerId] = useState<string>("");
  const [type, setType] = useState<SubmissionType>('song');
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<'file' | 'link'>('file');
  const [submitterName, setSubmitterName] = useState("");
  const [submitterEmail, setSubmitterEmail] = useState("");

  const submitMutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append('managerId', managerId);
      fd.append('type', type);
      fd.append('title', title);
      fd.append('submitterName', submitterName);
      fd.append('submitterEmail', submitterEmail);
      if (description) fd.append('description', description);
      if (mode === 'link') fd.append('linkUrl', linkUrl);
      if (mode === 'file' && file) fd.append('file', file);
      const res = await fetch('/api/shared-hub/submissions', {
        method: 'POST',
        credentials: 'include',
        body: fd,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Submission failed' }));
        throw new Error(err.error || 'Submission failed');
      }
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Submission sent", description: "Your manager has been notified." });
      setOpen(false);
      setTitle(""); setDescription(""); setLinkUrl(""); setFile(null);
      queryClient.invalidateQueries({ queryKey: ['/api/shared-hub/submissions'] });
    },
    onError: (e: Error) => toast({ title: "Failed", description: e.message, variant: "destructive" }),
  });

  const openSubmitDialog = () => {
    if (managers.length > 0 && !managerId) setManagerId(String(managers[0].managerId));
    if (!submitterName) setSubmitterName(user?.fullName || user?.username || "");
    if (!submitterEmail) setSubmitterEmail(user?.email || "");
    setOpen(true);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!managerId || !title.trim() || !type || !submitterName.trim() || !submitterEmail.trim()) {
      toast({ title: "Missing fields", description: "Name, email, manager, type, and title are required.", variant: "destructive" });
      return;
    }
    if (mode === 'file' && !file) {
      toast({ title: "No file selected", description: "Pick a file or switch to URL.", variant: "destructive" });
      return;
    }
    if (mode === 'link' && !linkUrl.trim()) {
      toast({ title: "No URL", description: "Paste a URL or switch to upload.", variant: "destructive" });
      return;
    }
    submitMutation.mutate();
  };

  if (status && !status.hasManager) {
    return (
      <DashboardLayout title="Shared Hub">
        <div className="max-w-2xl mx-auto py-12 px-4">
          <Card>
            <CardHeader className="text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <Share2 className="h-6 w-6 text-muted-foreground" />
              </div>
              <CardTitle>No manager linked yet</CardTitle>
              <CardDescription>
                The Shared Hub shows creative content distributed by your manager. Once a manager invites you and you accept, their picks will appear here.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Shared Hub">
      <div className="max-w-5xl mx-auto py-6 px-4 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight" data-testid="text-page-title">Shared Hub</h1>
            <p className="text-muted-foreground mt-1">
              Songs, scores, and lyrics shared with the roster — and where you submit your own.
            </p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button onClick={openSubmitDialog} data-testid="button-open-submit">
                <Plus className="h-4 w-4 mr-2" /> Submit content
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Submit to your manager</DialogTitle>
                <DialogDescription>
                  Send a song, score, or lyrics to your manager. They'll be notified instantly.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={submit} className="space-y-4">
                {managers.length > 1 && (
                  <div className="space-y-2">
                    <Label htmlFor="hub-manager">Send to</Label>
                    <Select value={managerId} onValueChange={setManagerId}>
                      <SelectTrigger id="hub-manager" data-testid="select-manager">
                        <SelectValue placeholder="Pick a manager" />
                      </SelectTrigger>
                      <SelectContent>
                        {managers.map(m => (
                          <SelectItem key={m.managerId} value={String(m.managerId)}>{m.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="hub-name">Your name</Label>
                    <Input
                      id="hub-name"
                      value={submitterName}
                      onChange={(e) => setSubmitterName(e.target.value)}
                      required
                      data-testid="input-hub-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="hub-email">Your email</Label>
                    <Input
                      id="hub-email"
                      type="email"
                      value={submitterEmail}
                      onChange={(e) => setSubmitterEmail(e.target.value)}
                      required
                      data-testid="input-hub-email"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="hub-type">Type</Label>
                    <Select value={type} onValueChange={(v) => setType(v as SubmissionType)}>
                      <SelectTrigger id="hub-type" data-testid="select-hub-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="song">Song</SelectItem>
                        <SelectItem value="score">Score</SelectItem>
                        <SelectItem value="lyrics">Lyrics</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="hub-title">Title</Label>
                    <Input id="hub-title" value={title} onChange={(e) => setTitle(e.target.value)} required data-testid="input-hub-title" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hub-description">Description (optional)</Label>
                  <Textarea id="hub-description" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} data-testid="input-hub-description" />
                </div>
                <Tabs value={mode} onValueChange={(v) => setMode(v as 'file' | 'link')}>
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="file" data-testid="tab-hub-file">Upload</TabsTrigger>
                    <TabsTrigger value="link" data-testid="tab-hub-link">Link</TabsTrigger>
                  </TabsList>
                  <TabsContent value="file" className="space-y-2 pt-3">
                    <Input
                      type="file"
                      accept=".mp3,.wav,.m4a,.aac,.ogg,.flac,.pdf,.docx,.doc,.txt"
                      onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                      data-testid="input-hub-file"
                    />
                    {file && (
                      <p className="text-xs text-muted-foreground">
                        {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                      </p>
                    )}
                  </TabsContent>
                  <TabsContent value="link" className="space-y-2 pt-3">
                    <Input
                      type="url"
                      placeholder="https://soundcloud.com/your-track"
                      value={linkUrl}
                      onChange={(e) => setLinkUrl(e.target.value)}
                      data-testid="input-hub-link"
                    />
                  </TabsContent>
                </Tabs>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={submitMutation.isPending} data-testid="button-hub-submit">
                    {submitMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Send submission
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : submissions.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Inbox className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="font-medium">Nothing shared yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                When your manager distributes content, it'll show up here.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {submissions.map((s) => {
              const meta = TYPE_META[s.type] ?? TYPE_META.song;
              const Icon = meta.icon;
              return (
                <Card key={s.id} className="hover:shadow-md transition-shadow" data-testid={`card-shared-${s.id}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className={`flex-shrink-0 h-11 w-11 rounded-lg flex items-center justify-center ${meta.color}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <h3 className="font-semibold truncate" data-testid={`text-shared-title-${s.id}`}>{s.title}</h3>
                          <Badge variant="outline">{meta.label}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          From <span className="font-medium text-foreground">{s.submitterName}</span>
                          {s.createdAt && (
                            <> · {format(new Date(s.createdAt), 'PP')}</>
                          )}
                        </p>
                        {s.description && (
                          <p className="text-sm text-muted-foreground mt-2 line-clamp-3">{s.description}</p>
                        )}
                        <div className="flex gap-2 mt-3">
                          {s.fileUrl && (
                            <Button
                              size="sm"
                              variant="outline"
                              data-testid={`button-shared-download-${s.id}`}
                              onClick={async () => {
                                try {
                                  const res = await fetch(`/api/shared-hub/submissions/${s.id}/file`, { credentials: 'include' });
                                  if (!res.ok) throw new Error('Could not retrieve file');
                                  const { url } = await res.json();
                                  window.open(url, '_blank');
                                } catch (e: any) {
                                  alert(e.message || 'Failed to open file');
                                }
                              }}
                            >
                              <Download className="h-4 w-4 mr-2" /> Download
                            </Button>
                          )}
                          {s.linkUrl && (
                            <Button asChild size="sm" variant="outline" data-testid={`button-shared-link-${s.id}`}>
                              <a href={s.linkUrl} target="_blank" rel="noopener noreferrer">
                                <Link2 className="h-4 w-4 mr-2" /> Open link
                              </a>
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
