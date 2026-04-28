import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Music,
  FileMusic,
  FileText,
  Link2,
  Download,
  Send,
  Copy,
  RefreshCw,
  Inbox,
  Lock,
  Loader2,
  type LucideIcon,
} from "lucide-react";
import { format } from "date-fns";
import type { ContentSubmission } from "@shared/schema";

interface SubmissionLink {
  token: string;
  url: string;
}

type SubmissionType = 'song' | 'score' | 'lyrics';
type SubmissionStatus = 'pending' | 'reviewed' | 'approved';

const TYPE_META: Record<SubmissionType, { label: string; icon: LucideIcon; color: string }> = {
  song: { label: "Song", icon: Music, color: "bg-blue-100 text-blue-700" },
  score: { label: "Score", icon: FileMusic, color: "bg-purple-100 text-purple-700" },
  lyrics: { label: "Lyrics", icon: FileText, color: "bg-amber-100 text-amber-700" },
};

const STATUS_META: Record<SubmissionStatus, { label: string; variant: "default" | "secondary" | "outline" }> = {
  pending: { label: "Pending", variant: "secondary" },
  reviewed: { label: "Reviewed", variant: "outline" },
  approved: { label: "Approved", variant: "default" },
};

export default function ManagerSubmissionsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const isManager = user?.subscriptionTier === 'manager';

  const [selected, setSelected] = useState<ContentSubmission | null>(null);
  const [notesDraft, setNotesDraft] = useState("");
  const [statusDraft, setStatusDraft] = useState<string>("pending");

  const [filterType, setFilterType] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterSubmitter, setFilterSubmitter] = useState<string>("");

  const { data: link } = useQuery<SubmissionLink>({
    queryKey: ['/api/manager/submission-link'],
    enabled: isManager,
  });

  const { data: submissions = [], isLoading } = useQuery<ContentSubmission[]>({
    queryKey: ['/api/manager/submissions'],
    enabled: isManager,
  });

  const regenerateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/manager/submission-link/regenerate');
      if (!res.ok) throw new Error('Failed to regenerate link');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/manager/submission-link'] });
      toast({ title: "Link regenerated", description: "Old links no longer work." });
    },
    onError: (e: Error) => toast({ title: "Failed", description: e.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: { status?: 'pending' | 'reviewed' | 'approved'; managerNotes?: string } }) => {
      const res = await apiRequest('PATCH', `/api/manager/submissions/${id}`, data);
      if (!res.ok) throw new Error('Failed to update submission');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/manager/submissions'] });
      toast({ title: "Submission updated" });
      setSelected(null);
    },
    onError: (e: Error) => toast({ title: "Failed", description: e.message, variant: "destructive" }),
  });

  const distributeMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest('POST', `/api/manager/submissions/${id}/distribute`);
      if (!res.ok) throw new Error('Failed to distribute');
      return res.json();
    },
    onSuccess: (data: { notified: number }) => {
      queryClient.invalidateQueries({ queryKey: ['/api/manager/submissions'] });
      toast({
        title: "Shared with roster",
        description: `Notified ${data.notified} artist${data.notified === 1 ? '' : 's'}.`,
      });
    },
    onError: (e: Error) => toast({ title: "Failed", description: e.message, variant: "destructive" }),
  });

  const copyLink = () => {
    if (!link?.url) return;
    navigator.clipboard.writeText(link.url);
    toast({ title: "Copied", description: "Submission link copied to clipboard." });
  };

  const openDetail = (s: ContentSubmission) => {
    setSelected(s);
    setNotesDraft(s.managerNotes ?? "");
    setStatusDraft(s.status);
  };

  if (!isManager) {
    return (
      <DashboardLayout title="Submissions">
        <div className="max-w-2xl mx-auto py-12">
          <Card>
            <CardHeader className="text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <Lock className="h-6 w-6 text-muted-foreground" />
              </div>
              <CardTitle>Manager subscription required</CardTitle>
              <CardDescription>
                Submissions Hub is part of the Manager plan. Upgrade to start collecting work from artists.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <Button asChild>
                <a href="/subscription">View plans</a>
              </Button>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Submissions">
      <div className="max-w-6xl mx-auto py-6 px-4 sm:px-6 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight" data-testid="text-page-title">Submissions Hub</h1>
          <p className="text-muted-foreground mt-1">
            Collect songs, scores, and lyrics from artists, then distribute the picks to your roster.
          </p>
        </div>

        {/* Submission link card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Link2 className="h-5 w-5" /> Your submission link
            </CardTitle>
            <CardDescription>
              Share this URL anywhere — anyone with the link can submit, no account required.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                readOnly
                value={link?.url ?? "Loading…"}
                className="font-mono text-sm"
                data-testid="input-submission-link"
              />
              <div className="flex gap-2">
                <Button onClick={copyLink} variant="outline" disabled={!link} data-testid="button-copy-link">
                  <Copy className="h-4 w-4 mr-2" /> Copy
                </Button>
                <Button
                  onClick={() => regenerateMutation.mutate()}
                  variant="outline"
                  disabled={regenerateMutation.isPending}
                  data-testid="button-regenerate-link"
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${regenerateMutation.isPending ? 'animate-spin' : ''}`} />
                  Regenerate
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Submissions list */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-3">
            <h2 className="text-lg font-semibold">All submissions</h2>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                value={filterSubmitter}
                onChange={(e) => setFilterSubmitter(e.target.value)}
                placeholder="Filter by submitter"
                className="sm:w-56"
                data-testid="input-filter-submitter"
              />
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="sm:w-36" data-testid="select-filter-type">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All types</SelectItem>
                  <SelectItem value="song">Songs</SelectItem>
                  <SelectItem value="score">Scores</SelectItem>
                  <SelectItem value="lyrics">Lyrics</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="sm:w-36" data-testid="select-filter-status">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="reviewed">Reviewed</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : submissions.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Inbox className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="font-medium">No submissions yet</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Share your link above and submissions will appear here.
                </p>
              </CardContent>
            </Card>
          ) : (() => {
            const filtered = submissions.filter((s) => {
              if (filterType !== 'all' && s.type !== filterType) return false;
              if (filterStatus !== 'all' && s.status !== filterStatus) return false;
              if (filterSubmitter.trim()) {
                const q = filterSubmitter.trim().toLowerCase();
                const haystack = `${s.submitterName} ${s.submitterEmail}`.toLowerCase();
                if (!haystack.includes(q)) return false;
              }
              return true;
            });
            if (filtered.length === 0) {
              return (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Inbox className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                    <p className="font-medium">No submissions match your filters</p>
                    <p className="text-sm text-muted-foreground mt-1">Try clearing them to see everything.</p>
                  </CardContent>
                </Card>
              );
            }
            return (
            <div className="grid gap-3">
              {filtered.map((s) => {
                const meta = TYPE_META[s.type] ?? TYPE_META.song;
                const Icon = meta.icon;
                const status = STATUS_META[s.status] ?? STATUS_META.pending;
                return (
                  <Card key={s.id} className="hover:shadow-md transition-shadow" data-testid={`card-submission-${s.id}`}>
                    <CardContent className="p-4">
                      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                        <div className={`flex-shrink-0 h-11 w-11 rounded-lg flex items-center justify-center ${meta.color}`}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <h3 className="font-semibold truncate" data-testid={`text-title-${s.id}`}>{s.title}</h3>
                            <Badge variant={status.variant} data-testid={`badge-status-${s.id}`}>{status.label}</Badge>
                            {s.isDistributed && <Badge variant="outline" className="border-green-500 text-green-700">Shared</Badge>}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {meta.label} · From <span className="font-medium text-foreground">{s.submitterName}</span> ({s.submitterEmail})
                          </p>
                          {s.description && (
                            <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{s.description}</p>
                          )}
                          <p className="text-xs text-muted-foreground mt-2">
                            {s.createdAt ? format(new Date(s.createdAt), 'PPp') : ''}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2 sm:flex-col sm:items-stretch">
                          {s.fileUrl && (
                            <Button
                              variant="outline"
                              size="sm"
                              data-testid={`button-download-${s.id}`}
                              onClick={async () => {
                                try {
                                  const res = await fetch(`/api/manager/submissions/${s.id}/file`, { credentials: 'include' });
                                  if (!res.ok) throw new Error('Could not retrieve file');
                                  const { url } = await res.json();
                                  window.open(url, '_blank');
                                } catch (e: any) {
                                  alert(e.message || 'Failed to open file');
                                }
                              }}
                            >
                              <Download className="h-4 w-4 mr-2" /> File
                            </Button>
                          )}
                          {s.linkUrl && (
                            <Button asChild variant="outline" size="sm" data-testid={`button-link-${s.id}`}>
                              <a href={s.linkUrl} target="_blank" rel="noopener noreferrer">
                                <Link2 className="h-4 w-4 mr-2" /> Link
                              </a>
                            </Button>
                          )}
                          <Button size="sm" variant="secondary" onClick={() => openDetail(s)} data-testid={`button-review-${s.id}`}>
                            Review
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => distributeMutation.mutate(s.id)}
                            disabled={distributeMutation.isPending || s.isDistributed}
                            data-testid={`button-distribute-${s.id}`}
                          >
                            <Send className="h-4 w-4 mr-2" />
                            {s.isDistributed ? 'Shared' : 'Share to roster'}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
            );
          })()}
        </div>
      </div>

      {/* Review dialog */}
      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Review submission</DialogTitle>
            <DialogDescription>
              Update status and add private notes for this submission.
            </DialogDescription>
          </DialogHeader>
          {selected && (
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium">{selected.title}</p>
                <p className="text-xs text-muted-foreground">From {selected.submitterName}</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select value={statusDraft} onValueChange={setStatusDraft}>
                  <SelectTrigger id="status" data-testid="select-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="reviewed">Reviewed</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Private notes</Label>
                <Textarea
                  id="notes"
                  rows={4}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="Only visible to you."
                  data-testid="input-notes"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelected(null)}>Cancel</Button>
            <Button
              onClick={() => selected && updateMutation.mutate({
                id: selected.id,
                data: { status: statusDraft as 'pending' | 'reviewed' | 'approved', managerNotes: notesDraft },
              })}
              disabled={updateMutation.isPending}
              data-testid="button-save-review"
            >
              {updateMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
