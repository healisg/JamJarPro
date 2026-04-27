import { useState, useEffect } from "react";
import { useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Music, FileMusic, FileText, CheckCircle2, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type SubmissionType = 'song' | 'score' | 'lyrics';

export default function SubmitPage() {
  const params = useParams<{ token: string }>();
  const token = params.token;
  const { toast } = useToast();

  const [managerName, setManagerName] = useState<string>("");
  const [linkValid, setLinkValid] = useState<boolean | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [submitterName, setSubmitterName] = useState("");
  const [submitterEmail, setSubmitterEmail] = useState("");
  const [type, setType] = useState<SubmissionType>("song");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<'file' | 'link'>('file');

  useEffect(() => {
    if (!token) return;
    fetch(`/api/public/submit/${token}`)
      .then(async (res) => {
        if (!res.ok) {
          setLinkValid(false);
          return;
        }
        const data = await res.json();
        setManagerName(data.managerName);
        setLinkValid(true);
      })
      .catch(() => setLinkValid(false));
  }, [token]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitterName.trim() || !submitterEmail.trim() || !title.trim()) {
      toast({ title: "Missing fields", description: "Please fill in your name, email, and a title.", variant: "destructive" });
      return;
    }
    if (mode === 'file' && !file) {
      toast({ title: "No file selected", description: "Pick a file to upload, or switch to the URL tab.", variant: "destructive" });
      return;
    }
    if (mode === 'link' && !linkUrl.trim()) {
      toast({ title: "No URL provided", description: "Paste a URL to your content, or switch to upload.", variant: "destructive" });
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('submitterName', submitterName);
      fd.append('submitterEmail', submitterEmail);
      fd.append('type', type);
      fd.append('title', title);
      if (description) fd.append('description', description);
      if (mode === 'link') fd.append('linkUrl', linkUrl);
      if (mode === 'file' && file) fd.append('file', file);

      const res = await fetch(`/api/public/submit/${token}`, {
        method: 'POST',
        body: fd,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Submission failed' }));
        throw new Error(err.error || 'Submission failed');
      }
      setDone(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Please try again.";
      toast({ title: "Submission failed", description: message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  if (linkValid === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 to-purple-50">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (linkValid === false) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 to-purple-50 p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle>Submission link not found</CardTitle>
            <CardDescription>This submission link is invalid or has been deactivated. Please contact the manager for a new link.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (done) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 to-purple-50 p-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
              <CheckCircle2 className="h-8 w-8 text-green-600" />
            </div>
            <CardTitle>Thanks for your submission!</CardTitle>
            <CardDescription>
              Your {type} "{title}" has been sent to {managerName}. You'll hear back if it's a fit.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Button
              variant="outline"
              onClick={() => {
                setDone(false);
                setSubmitterName(""); setSubmitterEmail("");
                setTitle(""); setDescription("");
                setLinkUrl(""); setFile(null);
              }}
              data-testid="button-submit-another"
            >
              Submit another
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 to-purple-50 py-10 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 mb-4">
            <Music className="h-7 w-7 text-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Submit to {managerName}</h1>
          <p className="text-muted-foreground mt-2">
            Share a song, score, or set of lyrics. Upload a file or paste a link.
          </p>
        </div>

        <Card>
          <CardContent className="pt-6">
            <form onSubmit={submit} className="space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="submitter-name">Your name</Label>
                  <Input
                    id="submitter-name"
                    value={submitterName}
                    onChange={(e) => setSubmitterName(e.target.value)}
                    placeholder="Jane Doe"
                    required
                    data-testid="input-submitter-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="submitter-email">Email</Label>
                  <Input
                    id="submitter-email"
                    type="email"
                    value={submitterEmail}
                    onChange={(e) => setSubmitterEmail(e.target.value)}
                    placeholder="jane@example.com"
                    required
                    data-testid="input-submitter-email"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-[180px_1fr] gap-4">
                <div className="space-y-2">
                  <Label htmlFor="type">Type</Label>
                  <Select value={type} onValueChange={(v) => setType(v as SubmissionType)}>
                    <SelectTrigger id="type" data-testid="select-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="song">
                        <div className="flex items-center gap-2"><Music className="h-4 w-4" /> Song</div>
                      </SelectItem>
                      <SelectItem value="score">
                        <div className="flex items-center gap-2"><FileMusic className="h-4 w-4" /> Score</div>
                      </SelectItem>
                      <SelectItem value="lyrics">
                        <div className="flex items-center gap-2"><FileText className="h-4 w-4" /> Lyrics</div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="What's it called?"
                    required
                    data-testid="input-title"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description (optional)</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Tell them about the piece, vibe, references…"
                  rows={3}
                  data-testid="input-description"
                />
              </div>

              <Tabs value={mode} onValueChange={(v) => setMode(v as 'file' | 'link')}>
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="file" data-testid="tab-file">Upload file</TabsTrigger>
                  <TabsTrigger value="link" data-testid="tab-link">Paste URL</TabsTrigger>
                </TabsList>
                <TabsContent value="file" className="space-y-2 pt-3">
                  <Label htmlFor="file">File (audio, PDF, DOCX, TXT — up to 20 MB)</Label>
                  <Input
                    id="file"
                    type="file"
                    accept=".mp3,.wav,.m4a,.aac,.ogg,.flac,.pdf,.docx,.doc,.txt"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                    data-testid="input-file"
                  />
                  {file && (
                    <p className="text-xs text-muted-foreground">
                      {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                    </p>
                  )}
                </TabsContent>
                <TabsContent value="link" className="space-y-2 pt-3">
                  <Label htmlFor="link-url">Content URL</Label>
                  <Input
                    id="link-url"
                    type="url"
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="https://soundcloud.com/your-track"
                    data-testid="input-link-url"
                  />
                </TabsContent>
              </Tabs>

              <Button type="submit" className="w-full" disabled={submitting} data-testid="button-submit">
                {submitting ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Sending…</>
                ) : (
                  'Send submission'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Powered by JamJar Pro
        </p>
      </div>
    </div>
  );
}
