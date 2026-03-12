import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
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
  Filter
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Artist {
  id: number;
  name: string;
  email: string;
  avatar?: string;
  status: 'active' | 'inactive';
  totalGigs: number;
  upcomingGigs: number;
  monthlyRevenue: number;
  permissions: 'view' | 'edit' | 'admin';
}

interface Task {
  id: number;
  title: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed';
  priority: 'low' | 'medium' | 'high';
  assignedTo: string;
  artistName: string;
  dueDate: string;
}

interface Message {
  id: number;
  from: string;
  content: string;
  timestamp: string;
  read: boolean;
  artistName: string;
}

export default function ManagerDashboardPage() {
  const { toast } = useToast();
  const [selectedArtist, setSelectedArtist] = useState<number | null>(null);

  // Mock data for demonstration
  const managedArtists: Artist[] = [
    {
      id: 1,
      name: "Sarah Johnson",
      email: "sarah@example.com",
      status: 'active',
      totalGigs: 24,
      upcomingGigs: 8,
      monthlyRevenue: 12500,
      permissions: 'edit'
    },
    {
      id: 2,
      name: "Mike Rodriguez",
      email: "mike@example.com",
      status: 'active',
      totalGigs: 18,
      upcomingGigs: 5,
      monthlyRevenue: 8900,
      permissions: 'edit'
    },
    {
      id: 3,
      name: "Emily Chen",
      email: "emily@example.com",
      status: 'active',
      totalGigs: 31,
      upcomingGigs: 12,
      monthlyRevenue: 15200,
      permissions: 'admin'
    }
  ];

  const recentTasks: Task[] = [
    {
      id: 1,
      title: "Submit contract for venue booking",
      description: "Need signed venue contract for Madison Square performance",
      status: 'pending',
      priority: 'high',
      assignedTo: 'artist',
      artistName: 'Sarah Johnson',
      dueDate: '2024-01-15'
    },
    {
      id: 2,
      title: "Review sound check requirements",
      description: "Technical rider needs approval",
      status: 'in_progress',
      priority: 'medium',
      assignedTo: 'manager',
      artistName: 'Mike Rodriguez',
      dueDate: '2024-01-12'
    }
  ];

  const recentMessages: Message[] = [
    {
      id: 1,
      from: 'Sarah Johnson',
      content: 'Hey, the venue wants to discuss lighting setup for next week...',
      timestamp: '2 hours ago',
      read: false,
      artistName: 'Sarah Johnson'
    },
    {
      id: 2,
      from: 'Emily Chen',
      content: 'Contract signed and ready for review. Also, we need to discuss...',
      timestamp: '5 hours ago',
      read: true,
      artistName: 'Emily Chen'
    }
  ];

  const totalRevenue = managedArtists.reduce((sum, artist) => sum + artist.monthlyRevenue, 0);
  const totalGigs = managedArtists.reduce((sum, artist) => sum + artist.totalGigs, 0);
  const upcomingGigs = managedArtists.reduce((sum, artist) => sum + artist.upcomingGigs, 0);

  const handleAddArtist = () => {
    toast({
      title: "Add Artist",
      description: "Feature coming soon - invite artists to collaborate",
    });
  };

  const handleCreateTask = () => {
    toast({
      title: "Create Task",
      description: "Task creation feature coming soon",
    });
  };

  return (
    <DashboardLayout title="Manager Dashboard">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Manager Dashboard</h1>
            <p className="text-muted-foreground">
              Manage your artists and collaborate on their careers
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleAddArtist} className="gap-2">
              <Plus className="h-4 w-4" />
              Add Artist
            </Button>
            <Button variant="outline" className="gap-2">
              <Settings className="h-4 w-4" />
              Settings
            </Button>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Managed Artists</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{managedArtists.length}</div>
              <p className="text-xs text-muted-foreground">
                +2 from last month
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${totalRevenue.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">
                +20.1% from last month
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Gigs</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalGigs}</div>
              <p className="text-xs text-muted-foreground">
                {upcomingGigs} upcoming
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Tasks</CardTitle>
              <CheckSquare className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{recentTasks.length}</div>
              <p className="text-xs text-muted-foreground">
                3 due this week
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="artists" className="space-y-4">
          <TabsList>
            <TabsTrigger value="artists">Artists</TabsTrigger>
            <TabsTrigger value="calendar">Calendar</TabsTrigger>
            <TabsTrigger value="tasks">Tasks</TabsTrigger>
            <TabsTrigger value="messages">Messages</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          {/* Artists Tab */}
          <TabsContent value="artists" className="space-y-4">
            <div className="grid gap-4">
              {managedArtists.map((artist) => (
                <Card key={artist.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <Avatar>
                          <AvatarImage src={artist.avatar} />
                          <AvatarFallback>{artist.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                        </Avatar>
                        <div>
                          <CardTitle className="text-lg">{artist.name}</CardTitle>
                          <CardDescription>{artist.email}</CardDescription>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant={artist.status === 'active' ? 'default' : 'secondary'}>
                          {artist.status}
                        </Badge>
                        <Badge variant="outline">
                          {artist.permissions}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div>
                        <div className="text-2xl font-bold">{artist.totalGigs}</div>
                        <p className="text-xs text-muted-foreground">Total Gigs</p>
                      </div>
                      <div>
                        <div className="text-2xl font-bold">{artist.upcomingGigs}</div>
                        <p className="text-xs text-muted-foreground">Upcoming</p>
                      </div>
                      <div>
                        <div className="text-2xl font-bold">${artist.monthlyRevenue.toLocaleString()}</div>
                        <p className="text-xs text-muted-foreground">Monthly Revenue</p>
                      </div>
                    </div>
                    <div className="flex gap-2 mt-4">
                      <Button variant="outline" size="sm" className="gap-2">
                        <Eye className="h-3 w-3" />
                        View Details
                      </Button>
                      <Button variant="outline" size="sm" className="gap-2">
                        <Edit className="h-3 w-3" />
                        Edit Permissions
                      </Button>
                      <Button variant="outline" size="sm" className="gap-2">
                        <MessageCircle className="h-3 w-3" />
                        Message
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Calendar Tab */}
          <TabsContent value="calendar" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Collaborative Calendar</CardTitle>
                <CardDescription>
                  View and manage schedules across all managed artists
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  <Calendar className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p>Collaborative calendar feature coming soon</p>
                  <p className="text-sm">View conflicts, schedule meetings, and coordinate across artists</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tasks Tab */}
          <TabsContent value="tasks" className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold">Task Management</h3>
              <Button onClick={handleCreateTask} className="gap-2">
                <Plus className="h-4 w-4" />
                Create Task
              </Button>
            </div>
            <div className="space-y-3">
              {recentTasks.map((task) => (
                <Card key={task.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold">{task.title}</h4>
                          <Badge variant={
                            task.priority === 'high' ? 'destructive' : 
                            task.priority === 'medium' ? 'default' : 'secondary'
                          }>
                            {task.priority}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{task.description}</p>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span>Artist: {task.artistName}</span>
                          <span>Assigned to: {task.assignedTo}</span>
                          <span>Due: {task.dueDate}</span>
                        </div>
                      </div>
                      <Badge variant={
                        task.status === 'completed' ? 'default' : 
                        task.status === 'in_progress' ? 'secondary' : 'outline'
                      }>
                        {task.status.replace('_', ' ')}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Messages Tab */}
          <TabsContent value="messages" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Communication Hub</CardTitle>
                <CardDescription>
                  Messages and notifications from your artists
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentMessages.map((message) => (
                    <div key={message.id} className={`p-4 rounded-lg border ${!message.read ? 'bg-blue-50 border-blue-200' : 'bg-gray-50'}`}>
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold">{message.from}</span>
                            {!message.read && <div className="w-2 h-2 bg-blue-500 rounded-full" />}
                          </div>
                          <p className="text-sm">{message.content}</p>
                          <span className="text-xs text-muted-foreground">{message.timestamp}</span>
                        </div>
                        <Button variant="ghost" size="sm">
                          Reply
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Documents Tab */}
          <TabsContent value="documents" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Document Repository</CardTitle>
                <CardDescription>
                  Centralized storage for contracts, riders, and other documents
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p>Document repository feature coming soon</p>
                  <p className="text-sm">Secure sharing of contracts, riders, invoices, and more</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Advanced Analytics</CardTitle>
                <CardDescription>
                  Performance metrics and insights across all managed artists
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  <BarChart3 className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p>Advanced analytics feature coming soon</p>
                  <p className="text-sm">Revenue trends, performance metrics, and growth insights</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}