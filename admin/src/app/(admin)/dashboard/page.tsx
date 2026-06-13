"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { StatsCard } from "@/components/StatsCard";
import { DataTable, type Column } from "@/components/DataTable";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBadge } from "@/components/StatusBadge";
import { CardGridSkeleton, ChartSkeleton, TableSkeleton } from "@/components/LoadingSkeleton";
import {
  FileText,
  Users,
  FolderTree,
  MessageSquare,
  Video,
  Eye,
  TrendingUp,
  Clock,
} from "lucide-react";

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>({});

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await api.get<any>("/dashboard/stats");
        setStats(data);
      } catch (err) {
        console.error("Failed to fetch dashboard stats:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <CardGridSkeleton count={8} cols={4} />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartSkeleton />
          <ChartSkeleton />
        </div>
        <TableSkeleton rows={4} cols={4} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Articles"
          value={stats.totalArticles ?? 0}
          icon={FileText}
          trend={{ value: "12%", positive: true }}
        />
        <StatsCard
          title="Published"
          value={stats.published ?? 0}
          icon={FileText}
          trend={{ value: "8%", positive: true }}
        />
        <StatsCard
          title="Drafts"
          value={stats.drafts ?? 0}
          icon={Clock}
          trend={{ value: "2%", positive: false }}
        />
        <StatsCard
          title="Total Views"
          value={stats.totalViews ?? 0}
          icon={Eye}
          trend={{ value: "24%", positive: true }}
        />
        <StatsCard
          title="Users"
          value={stats.totalUsers ?? 0}
          icon={Users}
          trend={{ value: "5%", positive: true }}
        />
        <StatsCard
          title="Categories"
          value={stats.totalCategories ?? 0}
          icon={FolderTree}
        />
        <StatsCard
          title="Comments"
          value={stats.totalComments ?? 0}
          icon={MessageSquare}
          trend={{ value: "18%", positive: true }}
        />
        <StatsCard
          title="Videos"
          value={stats.totalVideos ?? 0}
          icon={Video}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Daily Visitors (Last 7 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] flex items-end gap-2">
              {stats.dailyVisitors?.map((d: any, i: number) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-2">
                  <span className="text-xs text-muted-foreground">{d.count}</span>
                  <div
                    className="w-full rounded-t bg-primary/80 transition-all hover:bg-primary"
                    style={{ height: `${(d.count / Math.max(...stats.dailyVisitors.map((x: any) => x.count))) * 100}%` }}
                  />
                  <span className="text-xs text-muted-foreground">{d.day?.slice(0, 3)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Monthly Visitors (Last 6 Months)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] flex items-end gap-2">
              {stats.monthlyVisitors?.map((m: any, i: number) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-2">
                  <span className="text-xs text-muted-foreground">{m.count}</span>
                  <div
                    className="w-full rounded-t bg-cyan-500/80 transition-all hover:bg-cyan-500"
                    style={{ height: `${(m.count / Math.max(...stats.monthlyVisitors.map((x: any) => x.count))) * 100}%` }}
                  />
                  <span className="text-xs text-muted-foreground">{m.month?.slice(0, 3)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top Categories</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.topCategories?.map((cat: any, i: number) => (
                <div key={i} className="flex items-center gap-3">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: ["#00b4d8", "#0077b6", "#023e8a", "#90e0ef", "#48cae4"][i % 5] }}
                  />
                  <span className="flex-1 text-sm">{cat.name}</span>
                  <span className="text-sm font-medium">{cat.count}</span>
                  <div className="w-24 h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{
                        width: `${(cat.count / Math.max(...stats.topCategories.map((x: any) => x.count))) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
              {(!stats.topCategories || stats.topCategories.length === 0) && (
                <p className="text-sm text-muted-foreground text-center py-8">No categories yet</p>
              )}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Most Viewed Posts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.mostViewedPosts?.map((post: any, i: number) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-sm font-medium text-muted-foreground w-6">
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{post.title}</p>
                    <p className="text-xs text-muted-foreground">{post.views} views</p>
                  </div>
                  <div className="w-24 h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{
                        width: `${(post.views / Math.max(...stats.mostViewedPosts.map((x: any) => x.views))) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
              {(!stats.mostViewedPosts || stats.mostViewedPosts.length === 0) && (
                <p className="text-sm text-muted-foreground text-center py-8">No posts yet</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="posts" className="space-y-4">
        <TabsList>
          <TabsTrigger value="posts">Recent Posts</TabsTrigger>
          <TabsTrigger value="comments">Latest Comments</TabsTrigger>
          <TabsTrigger value="uploads">Recent Uploads</TabsTrigger>
        </TabsList>
        <TabsContent value="posts">
          <Card>
            <CardContent className="p-0">
              <DataTable
                columns={[
                  { key: "title", header: "Title", className: "min-w-[200px]" },
                  { key: "status", header: "Status", render: (item: any) => <StatusBadge status={item.status} /> },
                  { key: "date", header: "Date" },
                ]}
                data={stats.recentPosts || []}
                keyExtractor={(item: any) => item.id}
                emptyMessage="No recent posts"
              />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="comments">
          <Card>
            <CardContent className="p-0">
              <DataTable
                columns={[
                  { key: "content", header: "Comment", className: "min-w-[200px]" },
                  { key: "author", header: "Author" },
                  { key: "status", header: "Status", render: (item: any) => <StatusBadge status={item.status} /> },
                ]}
                data={stats.latestComments || []}
                keyExtractor={(item: any) => item.id}
                emptyMessage="No recent comments"
              />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="uploads">
          <Card>
            <CardContent className="p-0">
              <DataTable
                columns={[
                  { key: "filename", header: "File", className: "min-w-[200px]" },
                  { key: "size", header: "Size" },
                  { key: "date", header: "Date" },
                ]}
                data={stats.recentUploads || []}
                keyExtractor={(item: any) => item.id}
                emptyMessage="No recent uploads"
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
