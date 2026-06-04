/**
 * WaitlistDashboard — generic admin analytics page for waitlist-driven products.
 *
 * REUSE GUIDE (future clients):
 * 1. Copy this file into the new project.
 * 2. Update `DASHBOARD_CONFIG` at the top — brand name, accent colour, role labels.
 * 3. Ensure the backend exposes:
 *    GET /api/admin/waitlist/analytics  → WaitlistAnalytics shape
 *    GET /api/admin/waitlist/export     → CSV download
 * 4. Register the route in App.tsx behind a ProtectedRoute.
 * 5. Done — all charts, tables, and export work out of the box.
 */

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import {
  Users,
  TrendingUp,
  TrendingDown,
  Calendar,
  Download,
  Search,
  Star,
  Activity,
  UserCheck,
  Minus,
} from "lucide-react";

// ─── Config (swap per client) ────────────────────────────────────────────────
const DASHBOARD_CONFIG = {
  productName: "JamJar Pro",
  accentColor: "#f59e0b",
  accentMuted: "rgba(245,158,11,0.15)",
  chartPalette: ["#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#f97316", "#06b6d4", "#ec4899"],
  roleLabels: {
    Artist: "Artist",
    Band: "Band",
    Manager: "Manager",
    Producer: "Producer",
    Other: "Other",
  } as Record<string, string>,
};

// ─── Types ────────────────────────────────────────────────────────────────────
interface Summary {
  total: number;
  todayCount: number;
  weekCount: number;
  monthCount: number;
  last30: number;
  prior30: number;
  growthPct: number;
}

interface TimePoint { date: string; count: number; cumulative: number; }
interface RoleCount { role: string; count: number; }
interface SourceCount { source: string; count: number; }
interface Referrer {
  id: number;
  maskedEmail: string;
  role: string;
  referralCode: string | null;
  referralCount: number | null;
  joinedAt: string;
}
interface Entry {
  id: number;
  email: string;
  maskedEmail: string;
  role: string;
  source: string;
  referralCode: string | null;
  referralCount: number;
  joinedAt: string;
}
interface WaitlistAnalytics {
  summary: Summary;
  signupsOverTime: TimePoint[];
  byRole: RoleCount[];
  bySource: SourceCount[];
  topReferrers: Referrer[];
  recentEntries: Entry[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const TIME_WINDOWS = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
];

function fmt(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

function fmtFull(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function GrowthBadge({ pct }: { pct: number }) {
  if (pct === 0) return <span className="flex items-center gap-1 text-muted-foreground text-sm"><Minus className="h-3 w-3" /> 0%</span>;
  const up = pct > 0;
  return (
    <span className={`flex items-center gap-1 text-sm font-medium ${up ? "text-emerald-500" : "text-red-500"}`}>
      {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
      {up ? "+" : ""}{pct}% vs prev 30d
    </span>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  sub,
}: {
  label: string;
  value: number | string;
  icon: React.ComponentType<{ className?: string }>;
  sub?: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="text-3xl font-bold mt-1">{value}</p>
            {sub && <div className="mt-1">{sub}</div>}
          </div>
          <div
            className="h-10 w-10 rounded-full flex items-center justify-center"
            style={{ background: DASHBOARD_CONFIG.accentMuted }}
          >
            <Icon className="h-5 w-5" style={{ color: DASHBOARD_CONFIG.accentColor }} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function AdminWaitlistPage() {
  const [timeWindow, setTimeWindow] = useState("30");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const { data, isLoading, error } = useQuery<WaitlistAnalytics>({
    queryKey: ["/api/admin/waitlist/analytics"],
    queryFn: async () => {
      const res = await fetch("/api/admin/waitlist/analytics", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load analytics");
      return res.json();
    },
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  // Slice time series to selected window
  const chartData = useMemo(() => {
    if (!data) return [];
    const days = parseInt(timeWindow, 10);
    return data.signupsOverTime.slice(-days);
  }, [data, timeWindow]);

  // Filter entries for the table
  const filteredEntries = useMemo(() => {
    if (!data) return [];
    return data.recentEntries.filter(e => {
      const matchRole = roleFilter === "all" || e.role.toLowerCase() === roleFilter.toLowerCase();
      const matchSearch = search.trim() === "" ||
        e.maskedEmail.toLowerCase().includes(search.toLowerCase()) ||
        e.role.toLowerCase().includes(search.toLowerCase()) ||
        e.source.toLowerCase().includes(search.toLowerCase());
      return matchRole && matchSearch;
    });
  }, [data, search, roleFilter]);

  const roles = useMemo(() => {
    if (!data) return [];
    return [...new Set(data.recentEntries.map(e => e.role))];
  }, [data]);

  function handleExport() {
    window.open("/api/admin/waitlist/export", "_blank");
  }

  if (error) {
    return (
      <DashboardLayout title="Waitlist">
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3 text-muted-foreground">
          <Activity className="h-10 w-10" />
          <p className="font-medium">Could not load waitlist data.</p>
          <p className="text-sm">{String(error)}</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Waitlist">
      <div className="space-y-6 max-w-7xl">

        {/* Header row */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Waitlist Dashboard</h1>
            <p className="text-muted-foreground text-sm mt-0.5">
              {DASHBOARD_CONFIG.productName} early-access signups
            </p>
          </div>
          <Button onClick={handleExport} variant="outline" className="gap-2 self-start sm:self-auto">
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>

        {/* ── KPI Cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}><CardContent className="pt-6"><Skeleton className="h-16 w-full" /></CardContent></Card>
            ))
          ) : (
            <>
              <StatCard
                label="Total Signups"
                value={data!.summary.total}
                icon={Users}
                sub={<GrowthBadge pct={data!.summary.growthPct} />}
              />
              <StatCard
                label="Today"
                value={data!.summary.todayCount}
                icon={Calendar}
              />
              <StatCard
                label="This Week"
                value={data!.summary.weekCount}
                icon={TrendingUp}
              />
              <StatCard
                label="This Month"
                value={data!.summary.monthCount}
                icon={UserCheck}
              />
            </>
          )}
        </div>

        {/* ── Charts row ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

          {/* Signups over time — 2/3 width */}
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between pb-2 gap-3">
              <div>
                <CardTitle className="text-base">Signups Over Time</CardTitle>
                <CardDescription>Daily new signups + cumulative total</CardDescription>
              </div>
              <Select value={timeWindow} onValueChange={setTimeWindow}>
                <SelectTrigger className="w-28 h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIME_WINDOWS.map(w => (
                    <SelectItem key={w.value} value={w.value}>{w.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardHeader>
            <CardContent className="pb-4">
              {isLoading ? (
                <Skeleton className="h-[260px] w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="wl-daily" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={DASHBOARD_CONFIG.accentColor} stopOpacity={0.25} />
                        <stop offset="95%" stopColor={DASHBOARD_CONFIG.accentColor} stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="wl-cumulative" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis
                      dataKey="date"
                      tickFormatter={v => {
                        const d = new Date(v);
                        return d.getDate() === 1 || parseInt(timeWindow) <= 7
                          ? fmt(v)
                          : d.getDate() % (parseInt(timeWindow) <= 30 ? 7 : 14) === 0
                          ? fmt(v)
                          : "";
                      }}
                      tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      yAxisId="daily"
                      tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <YAxis
                      yAxisId="cumulative"
                      orientation="right"
                      tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                      labelFormatter={v => fmt(v)}
                      formatter={(val: number, name: string) => [val, name === "count" ? "New today" : "Cumulative"]}
                    />
                    <Legend
                      formatter={v => (v === "count" ? "New signups" : "Cumulative total")}
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{ fontSize: 12 }}
                    />
                    <Area
                      yAxisId="daily"
                      type="monotone"
                      dataKey="count"
                      stroke={DASHBOARD_CONFIG.accentColor}
                      fill="url(#wl-daily)"
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 4 }}
                    />
                    <Area
                      yAxisId="cumulative"
                      type="monotone"
                      dataKey="cumulative"
                      stroke="#3b82f6"
                      fill="url(#wl-cumulative)"
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 4 }}
                      strokeDasharray="4 2"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Role breakdown — 1/3 width */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">By Role</CardTitle>
              <CardDescription>Who's signing up</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-[220px] w-full" />
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={180}>
                    <PieChart>
                      <Pie
                        data={data!.byRole}
                        dataKey="count"
                        nameKey="role"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={78}
                        paddingAngle={3}
                      >
                        {data!.byRole.map((_, i) => (
                          <Cell
                            key={i}
                            fill={DASHBOARD_CONFIG.chartPalette[i % DASHBOARD_CONFIG.chartPalette.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: 8,
                          fontSize: 12,
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="grid grid-cols-1 gap-1.5 mt-2">
                    {data!.byRole.map((r, i) => (
                      <div key={r.role} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full flex-shrink-0"
                            style={{ background: DASHBOARD_CONFIG.chartPalette[i % DASHBOARD_CONFIG.chartPalette.length] }}
                          />
                          <span className="text-sm">{r.role}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold">{r.count}</span>
                          <span className="text-xs text-muted-foreground w-8 text-right">
                            {Math.round((r.count / data!.summary.total) * 100)}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ── Source + Referrers row ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

          {/* Source breakdown */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">By Traffic Source</CardTitle>
              <CardDescription>Where signups are coming from</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-[180px] w-full" />
              ) : data!.bySource.length === 0 ? (
                <p className="text-sm text-muted-foreground py-8 text-center">No source data yet</p>
              ) : (
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart
                    data={data!.bySource}
                    layout="vertical"
                    margin={{ top: 0, right: 8, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis
                      type="category"
                      dataKey="source"
                      width={90}
                      tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="count" fill={DASHBOARD_CONFIG.accentColor} radius={[0, 4, 4, 0]}>
                      {data!.bySource.map((_, i) => (
                        <Cell
                          key={i}
                          fill={DASHBOARD_CONFIG.chartPalette[i % DASHBOARD_CONFIG.chartPalette.length]}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Referral leaderboard */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Star className="h-4 w-4" style={{ color: DASHBOARD_CONFIG.accentColor }} />
                Referral Leaderboard
              </CardTitle>
              <CardDescription>Top people bringing others in</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-[180px] w-full" />
              ) : data!.topReferrers.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground gap-2">
                  <Star className="h-8 w-8 opacity-30" />
                  <p className="text-sm">No referrals yet</p>
                  <p className="text-xs">Share referral links to see leaders here</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {data!.topReferrers.map((r, i) => (
                    <div key={r.id} className="flex items-center gap-3 py-1">
                      <span
                        className="text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                        style={{
                          background: i < 3 ? DASHBOARD_CONFIG.accentMuted : "hsl(var(--muted))",
                          color: i < 3 ? DASHBOARD_CONFIG.accentColor : "hsl(var(--muted-foreground))",
                        }}
                      >
                        {i + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{r.maskedEmail}</p>
                        <p className="text-xs text-muted-foreground">{r.role} · {r.referralCode}</p>
                      </div>
                      <Badge variant="secondary" className="flex-shrink-0">
                        {r.referralCount} referral{(r.referralCount ?? 0) !== 1 ? "s" : ""}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ── Full entries table ── */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <CardTitle className="text-base">All Signups</CardTitle>
                <CardDescription>
                  {isLoading ? "Loading…" : `${filteredEntries.length} of ${data!.summary.total} entries`}
                </CardDescription>
              </div>
              <div className="flex gap-2 flex-wrap">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Search…"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="pl-8 h-8 w-48 text-sm"
                  />
                </div>
                <Select value={roleFilter} onValueChange={setRoleFilter}>
                  <SelectTrigger className="h-8 w-32 text-sm">
                    <SelectValue placeholder="All roles" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All roles</SelectItem>
                    {roles.map(r => (
                      <SelectItem key={r} value={r}>{r}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">
                {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : filteredEntries.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
                <Users className="h-8 w-8 opacity-30" />
                <p className="text-sm">No entries match your filters</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">#</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Source</TableHead>
                      <TableHead>Referral Code</TableHead>
                      <TableHead className="text-center">Referrals</TableHead>
                      <TableHead>Joined</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredEntries.map((entry, i) => (
                      <TableRow key={entry.id}>
                        <TableCell className="text-muted-foreground text-xs">{i + 1}</TableCell>
                        <TableCell className="font-mono text-sm">{entry.maskedEmail}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {entry.role}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground capitalize">
                          {entry.source.replace(/_/g, " ")}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {entry.referralCode || "—"}
                        </TableCell>
                        <TableCell className="text-center">
                          {entry.referralCount > 0 ? (
                            <Badge
                              className="text-xs"
                              style={{
                                background: DASHBOARD_CONFIG.accentMuted,
                                color: DASHBOARD_CONFIG.accentColor,
                                border: "none",
                              }}
                            >
                              {entry.referralCount}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {fmtFull(entry.joinedAt)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

      </div>
    </DashboardLayout>
  );
}
