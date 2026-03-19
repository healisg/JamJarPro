import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Users, 
  Calendar, 
  DollarSign, 
  TrendingUp, 
  MessageCircle, 
  CheckSquare,
  FileText,
  Clock,
  BarChart3,
  PieChart,
  Settings,
  Plus,
  Eye,
  Edit,
  Filter,
  Mail,
  UserPlus,
  Trash2,
  Loader2,
  AlertCircle,
  Percent
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { format } from "date-fns";

interface ManagedArtist {
  id: number;
  managerId: number;
  artistId: number | null;
  invitedEmail: string;
  permissions: 'view' | 'edit' | 'admin';
  commissionRate: string;
  invitationStatus: 'pending' | 'accepted' | 'declined';
  invitedAt: string;
  acceptedAt: string | null;
  isActive: boolean;
  isManualEntry: boolean;
  manualArtistName: string | null;
  manualArtistGenre: string | null;
  manualArtistNotes: string | null;
  artist: {
    id: number;
    fullName: string;
    email: string;
    profileImage: string | null;
    genre: string | null;
  } | null;
  stats: {
    totalGigs: number;
    upcomingGigs: number;
    monthlyRevenue: number;
  };
}

interface ManagerStats {
  managedArtistsCount: number;
  pendingInvitations: number;
  totalGigs: number;
  upcomingGigs: number;
  monthlyRevenue: number;
  totalCommission: number;
  pendingPayouts: number;
}

interface ManagerGig {
  id: number;
  title: string;
  date: string;
  venueName: string;
  city: string | null;
  amount: string;
  status: string;
  paymentStatus: string;
  artistId: number;
  artistName: string;
  commissionRate: string;
}

interface ManagerInvoice {
  id: number;
  invoiceNumber: string;
  clientName: string;
  amount: string;
  status: string;
  issueDate: string;
  dueDate: string;
  artistId: number;
  artistName: string;
  commissionRate: string;
}

export default function ManagerDashboardPage() {
  const { toast } = useToast();
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [invitePermissions, setInvitePermissions] = useState<string>("edit");
  const [inviteCommission, setInviteCommission] = useState("15");
  
  // Manual artist entry state
  const [manualDialogOpen, setManualDialogOpen] = useState(false);
  const [manualArtistName, setManualArtistName] = useState("");
  const [manualArtistEmail, setManualArtistEmail] = useState("");
  const [manualArtistGenre, setManualArtistGenre] = useState("");
  const [manualArtistNotes, setManualArtistNotes] = useState("");
  const [manualCommission, setManualCommission] = useState("15");

  const { data: managedArtists = [], isLoading: artistsLoading } = useQuery<ManagedArtist[]>({
    queryKey: ['/api/manager/artists'],
  });

  const { data: stats, isLoading: statsLoading } = useQuery<ManagerStats>({
    queryKey: ['/api/manager/stats'],
  });

  const { data: gigs = [], isLoading: gigsLoading } = useQuery<ManagerGig[]>({
    queryKey: ['/api/manager/gigs'],
  });

  const { data: invoices = [], isLoading: invoicesLoading } = useQuery<ManagerInvoice[]>({
    queryKey: ['/api/manager/invoices'],
  });

  const inviteMutation = useMutation({
    mutationFn: async (data: { email: string; permissions: string; commissionRate: string }) => {
      return apiRequest('POST', '/api/manager/artists/invite', data);
    },
    onSuccess: () => {
      toast({
        title: "Invitation Sent",
        description: `Invitation sent to ${inviteEmail}`,
      });
      setInviteDialogOpen(false);
      setInviteEmail("");
      setInvitePermissions("edit");
      setInviteCommission("15");
      queryClient.invalidateQueries({ queryKey: ['/api/manager/artists'] });
      queryClient.invalidateQueries({ queryKey: ['/api/manager/stats'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send invitation",
        variant: "destructive",
      });
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest('DELETE', `/api/manager/artists/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Artist Removed",
        description: "Artist has been removed from your roster",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/manager/artists'] });
      queryClient.invalidateQueries({ queryKey: ['/api/manager/stats'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to remove artist",
        variant: "destructive",
      });
    },
  });

  const manualAddMutation = useMutation({
    mutationFn: async (data: { artistName: string; email?: string; genre?: string; notes?: string; commissionRate: string }) => {
      return apiRequest('POST', '/api/manager/artists/manual', data);
    },
    onSuccess: () => {
      toast({
        title: "Artist Added",
        description: `${manualArtistName} has been added to your roster`,
      });
      setManualDialogOpen(false);
      setManualArtistName("");
      setManualArtistEmail("");
      setManualArtistGenre("");
      setManualArtistNotes("");
      setManualCommission("15");
      queryClient.invalidateQueries({ queryKey: ['/api/manager/artists'] });
      queryClient.invalidateQueries({ queryKey: ['/api/manager/stats'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add artist",
        variant: "destructive",
      });
    },
  });

  const handleManualAdd = () => {
    if (!manualArtistName) {
      toast({
        title: "Name Required",
        description: "Please enter the artist's name",
        variant: "destructive",
      });
      return;
    }
    manualAddMutation.mutate({
      artistName: manualArtistName,
      email: manualArtistEmail || undefined,
      genre: manualArtistGenre || undefined,
      notes: manualArtistNotes || undefined,
      commissionRate: manualCommission,
    });
  };

  const handleInvite = () => {
    if (!inviteEmail) {
      toast({
        title: "Email Required",
        description: "Please enter an email address",
        variant: "destructive",
      });
      return;
    }
    inviteMutation.mutate({
      email: inviteEmail,
      permissions: invitePermissions,
      commissionRate: inviteCommission,
    });
  };

  const acceptedArtists = managedArtists.filter(ma => ma.invitationStatus === 'accepted');
  const pendingInvitations = managedArtists.filter(ma => ma.invitationStatus === 'pending');

  const upcomingGigs = gigs.filter(g => new Date(g.date) >= new Date()).slice(0, 5);
  const pendingInvoices = invoices.filter(i => i.status === 'sent' || i.status === 'overdue').slice(0, 5);

  return (
    <DashboardLayout title="Manager Dashboard">
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight" data-testid="page-title">Manager Dashboard</h1>
            <p className="text-muted-foreground">
              Manage your artists and track their performance
            </p>
          </div>
          <div className="flex gap-2">
            <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2" data-testid="button-invite-artist">
                  <UserPlus className="h-4 w-4" />
                  Invite Artist
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Invite Artist</DialogTitle>
                  <DialogDescription>
                    Send an invitation to an artist to join your roster. They'll receive an email with instructions.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Artist Email</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="artist@example.com"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      data-testid="input-invite-email"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="permissions">Permissions</Label>
                    <Select value={invitePermissions} onValueChange={setInvitePermissions}>
                      <SelectTrigger data-testid="select-permissions">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="view">View Only</SelectItem>
                        <SelectItem value="edit">Edit (Recommended)</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      View: See gigs and finances. Edit: Also create gigs. Admin: Full access.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="commission">Commission Rate (%)</Label>
                    <Input
                      id="commission"
                      type="number"
                      min="0"
                      max="100"
                      placeholder="15"
                      value={inviteCommission}
                      onChange={(e) => setInviteCommission(e.target.value)}
                      data-testid="input-commission"
                    />
                    <p className="text-xs text-muted-foreground">
                      Your management fee as a percentage of gig revenue
                    </p>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setInviteDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleInvite} disabled={inviteMutation.isPending} data-testid="button-send-invite">
                    {inviteMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Send Invitation
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            
            <Dialog open={manualDialogOpen} onOpenChange={setManualDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2" data-testid="button-add-manual">
                  <Plus className="h-4 w-4" />
                  Add Manually
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Artist Manually</DialogTitle>
                  <DialogDescription>
                    Add an artist to your roster without sending an invitation. Useful for artists not on the platform.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="manual-name">Artist Name *</Label>
                    <Input
                      id="manual-name"
                      placeholder="Artist or band name"
                      value={manualArtistName}
                      onChange={(e) => setManualArtistName(e.target.value)}
                      data-testid="input-manual-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="manual-email">Email (Optional)</Label>
                    <Input
                      id="manual-email"
                      type="email"
                      placeholder="artist@example.com"
                      value={manualArtistEmail}
                      onChange={(e) => setManualArtistEmail(e.target.value)}
                      data-testid="input-manual-email"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="manual-genre">Genre (Optional)</Label>
                    <Input
                      id="manual-genre"
                      placeholder="e.g. Jazz, Rock, Classical"
                      value={manualArtistGenre}
                      onChange={(e) => setManualArtistGenre(e.target.value)}
                      data-testid="input-manual-genre"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="manual-commission">Commission Rate (%)</Label>
                    <Input
                      id="manual-commission"
                      type="number"
                      min="0"
                      max="100"
                      placeholder="15"
                      value={manualCommission}
                      onChange={(e) => setManualCommission(e.target.value)}
                      data-testid="input-manual-commission"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="manual-notes">Notes (Optional)</Label>
                    <Input
                      id="manual-notes"
                      placeholder="Any additional notes about this artist"
                      value={manualArtistNotes}
                      onChange={(e) => setManualArtistNotes(e.target.value)}
                      data-testid="input-manual-notes"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setManualDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleManualAdd} disabled={manualAddMutation.isPending} data-testid="button-add-artist">
                    {manualAddMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Add Artist
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Managed Artists</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <>
                  <div className="text-2xl font-bold" data-testid="stat-artists-count">
                    {stats?.managedArtistsCount || 0}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {stats?.pendingInvitations || 0} pending invitations
                  </p>
                </>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <>
                  <div className="text-2xl font-bold" data-testid="stat-revenue">
                    £{(stats?.monthlyRevenue || 0).toLocaleString()}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    £{(stats?.totalCommission || 0).toLocaleString()} commission
                  </p>
                </>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Gigs</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <>
                  <div className="text-2xl font-bold" data-testid="stat-gigs">
                    {stats?.totalGigs || 0}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {stats?.upcomingGigs || 0} upcoming
                  </p>
                </>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Payouts</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <>
                  <div className="text-2xl font-bold" data-testid="stat-payouts">
                    £{(stats?.pendingPayouts || 0).toLocaleString()}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    To be distributed
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="artists" className="space-y-4">
          <TabsList>
            <TabsTrigger value="artists" data-testid="tab-artists">
              Artists
              {pendingInvitations.length > 0 && (
                <Badge variant="secondary" className="ml-2">{pendingInvitations.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="calendar" data-testid="tab-calendar">Calendar</TabsTrigger>
            <TabsTrigger value="invoices" data-testid="tab-invoices">Invoices</TabsTrigger>
            <TabsTrigger value="payouts" data-testid="tab-payouts">Payouts</TabsTrigger>
          </TabsList>

          <TabsContent value="artists" className="space-y-4">
            {pendingInvitations.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-medium text-muted-foreground">Pending Invitations</h3>
                {pendingInvitations.map((invitation) => (
                  <Card key={invitation.id} className="border-dashed border-yellow-300 bg-yellow-50/50">
                    <CardContent className="pt-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <Avatar className="h-10 w-10">
                            <AvatarFallback className="bg-yellow-100 text-yellow-700">
                              <Mail className="h-4 w-4" />
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{invitation.invitedEmail}</p>
                            <p className="text-sm text-muted-foreground">
                              Invited {invitation.invitedAt ? format(new Date(invitation.invitedAt), 'MMM d, yyyy') : 'recently'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="bg-yellow-100 text-yellow-700 border-yellow-300">
                            Pending
                          </Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeMutation.mutate(invitation.id)}
                            disabled={removeMutation.isPending}
                            data-testid={`button-cancel-invite-${invitation.id}`}
                          >
                            <Trash2 className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                <Separator className="my-4" />
              </div>
            )}

            {artistsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Card key={i}>
                    <CardContent className="pt-6">
                      <div className="flex items-center gap-4">
                        <Skeleton className="h-12 w-12 rounded-full" />
                        <div className="space-y-2">
                          <Skeleton className="h-4 w-32" />
                          <Skeleton className="h-3 w-48" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : acceptedArtists.length === 0 ? (
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center py-8 text-muted-foreground">
                    <Users className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <p className="font-medium">No artists yet</p>
                    <p className="text-sm">Invite artists to start managing their gigs and finances</p>
                    <Button className="mt-4" onClick={() => setInviteDialogOpen(true)}>
                      <UserPlus className="h-4 w-4 mr-2" />
                      Invite Your First Artist
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {acceptedArtists.map((artist) => {
                  const displayName = artist.isManualEntry 
                    ? artist.manualArtistName 
                    : (artist.artist?.fullName || artist.invitedEmail);
                  const displayGenre = artist.isManualEntry
                    ? artist.manualArtistGenre
                    : artist.artist?.genre;
                  const initials = displayName?.split(' ').map(n => n[0]).join('') || '?';
                  
                  return (
                  <Card key={artist.id} className="hover:shadow-md transition-shadow" data-testid={`card-artist-${artist.id}`}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <Avatar>
                            <AvatarImage src={artist.artist?.profileImage || undefined} />
                            <AvatarFallback>
                              {initials}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <CardTitle className="text-lg">
                              {displayName}
                            </CardTitle>
                            <CardDescription>
                              {artist.isManualEntry ? (
                                <>
                                  {artist.manualArtistNotes || 'Manual entry'}
                                  {displayGenre && ` • ${displayGenre}`}
                                </>
                              ) : (
                                <>
                                  {artist.artist?.email || artist.invitedEmail}
                                  {displayGenre && ` • ${displayGenre}`}
                                </>
                              )}
                            </CardDescription>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {artist.isManualEntry && (
                            <Badge variant="secondary">Manual</Badge>
                          )}
                          <Badge variant={artist.isActive ? 'default' : 'secondary'}>
                            {artist.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                          <Badge variant="outline" className="gap-1">
                            <Percent className="h-3 w-3" />
                            {artist.commissionRate}%
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-3 gap-4 text-center">
                        <div>
                          <div className="text-2xl font-bold">{artist.stats?.totalGigs || 0}</div>
                          <p className="text-xs text-muted-foreground">Total Gigs</p>
                        </div>
                        <div>
                          <div className="text-2xl font-bold">{artist.stats?.upcomingGigs || 0}</div>
                          <p className="text-xs text-muted-foreground">Upcoming</p>
                        </div>
                        <div>
                          <div className="text-2xl font-bold">
                            £{(artist.stats?.monthlyRevenue || 0).toLocaleString()}
                          </div>
                          <p className="text-xs text-muted-foreground">This Month</p>
                        </div>
                      </div>
                      <div className="flex gap-2 mt-4">
                        <Button variant="outline" size="sm" className="gap-2">
                          <Eye className="h-3 w-3" />
                          View Details
                        </Button>
                        <Button variant="outline" size="sm" className="gap-2">
                          <Edit className="h-3 w-3" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="gap-2 text-destructive hover:text-destructive"
                          onClick={() => removeMutation.mutate(artist.id)}
                          disabled={removeMutation.isPending}
                          data-testid={`button-remove-artist-${artist.id}`}
                        >
                          <Trash2 className="h-3 w-3" />
                          Remove
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="calendar" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Upcoming Gigs</CardTitle>
                <CardDescription>
                  All upcoming gigs across your managed artists
                </CardDescription>
              </CardHeader>
              <CardContent>
                {gigsLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-16 w-full" />
                    ))}
                  </div>
                ) : upcomingGigs.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Calendar className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <p>No upcoming gigs</p>
                    <p className="text-sm">Your artists' gigs will appear here</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {upcomingGigs.map((gig) => (
                      <div key={gig.id} className="flex items-center justify-between p-4 border rounded-lg" data-testid={`gig-row-${gig.id}`}>
                        <div className="flex items-center gap-4">
                          <div className="text-center min-w-[60px]">
                            <div className="text-lg font-bold">
                              {format(new Date(gig.date), 'd')}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {format(new Date(gig.date), 'MMM')}
                            </div>
                          </div>
                          <Separator orientation="vertical" className="h-12" />
                          <div>
                            <p className="font-medium">{gig.title || gig.venueName}</p>
                            <p className="text-sm text-muted-foreground">
                              {gig.artistName} • {gig.venueName}{gig.city ? `, ${gig.city}` : ''}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">£{parseFloat(gig.amount || '0').toLocaleString()}</p>
                          <Badge variant={gig.status === 'confirmed' ? 'default' : 'secondary'}>
                            {gig.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="invoices" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Invoice Pipeline</CardTitle>
                <CardDescription>
                  Track invoices across all managed artists
                </CardDescription>
              </CardHeader>
              <CardContent>
                {invoicesLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-16 w-full" />
                    ))}
                  </div>
                ) : pendingInvoices.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <FileText className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <p>No pending invoices</p>
                    <p className="text-sm">Outstanding invoices from your artists will appear here</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pendingInvoices.map((invoice) => (
                      <div key={invoice.id} className="flex items-center justify-between p-4 border rounded-lg" data-testid={`invoice-row-${invoice.id}`}>
                        <div>
                          <p className="font-medium">{invoice.invoiceNumber}</p>
                          <p className="text-sm text-muted-foreground">
                            {invoice.artistName} • {invoice.clientName}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">£{parseFloat(invoice.amount || '0').toLocaleString()}</p>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">
                              Due {format(new Date(invoice.dueDate), 'MMM d')}
                            </span>
                            <Badge variant={invoice.status === 'overdue' ? 'destructive' : 'outline'}>
                              {invoice.status}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="payouts" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Payout Tracking</CardTitle>
                <CardDescription>
                  Manage commission payments and artist payouts
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  <DollarSign className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p>Payout tracking coming soon</p>
                  <p className="text-sm">Track commission splits and artist payments in one place</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
