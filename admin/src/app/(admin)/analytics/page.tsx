"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatsCard } from "@/components/StatsCard";
import { DataTable, type Column } from "@/components/DataTable";
import { ChartSkeleton } from "@/components/LoadingSkeleton";
import {
  TrendingUp,
  Users,
  Eye,
  Activity,
  Globe,
  Monitor,
  Smartphone,
  Tablet,
} from "lucide-react";

const mockData = {
  overview: {
    totalVisitors: 45231,
    uniqueVisitors: 28340,
    pageViews: 124567,
    bounceRate: "32.5%",
  },
  dailyVisitors: Array.from({ length: 30 }, (_, i) => ({
    date: new Date(Date.now() - (29 - i) * 86400000).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    visitors: Math.floor(Math.random() * 5000) + 1000,
  })),
  topArticles: [
    { title: "Getting Started with Next.js 14", views: 4523, author: "John Doe" },
    { title: "React Server Components Explained", views: 3890, author: "Jane Smith" },
    { title: "TypeScript Best Practices 2024", views: 3210, author: "Mike Johnson" },
    { title: "Building APIs with Node.js", views: 2876, author: "Sarah Wilson" },
    { title: "CSS Grid vs Flexbox", views: 2543, author: "Alex Brown" },
  ],
  trafficSources: [
    { source: "Organic Search", percentage: 45 },
    { source: "Direct", percentage: 25 },
    { source: "Social Media", percentage: 15 },
    { source: "Referral", percentage: 10 },
    { source: "Email", percentage: 5 },
  ],
  devices: [
    { type: "Desktop", percentage: 55 },
    { type: "Mobile", percentage: 35 },
    { type: "Tablet", percentage: 10 },
  ],
  countries: [
    { country: "United States", visitors: 15230 },
    { country: "India", visitors: 8920 },
    { country: "United Kingdom", visitors: 4567 },
    { country: "Germany", visitors: 3456 },
    { country: "Canada", visitors: 2890 },
  ],
};

export default function AnalyticsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Analytics</h2>
        <p className="text-sm text-muted-foreground">
          Track your site performance and visitor insights
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Visitors"
          value={mockData.overview.totalVisitors.toLocaleString()}
          icon={Users}
          trend={{ value: "12.5%", positive: true }}
        />
        <StatsCard
          title="Unique Visitors"
          value={mockData.overview.uniqueVisitors.toLocaleString()}
          icon={Activity}
          trend={{ value: "8.3%", positive: true }}
        />
        <StatsCard
          title="Page Views"
          value={mockData.overview.pageViews.toLocaleString()}
          icon={Eye}
          trend={{ value: "18.7%", positive: true }}
        />
        <StatsCard
          title="Bounce Rate"
          value={mockData.overview.bounceRate}
          icon={TrendingUp}
          trend={{ value: "2.1%", positive: false }}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Visitors (Last 30 Days)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[300px] flex items-end gap-1">
            {mockData.dailyVisitors.map((d, i) => {
              const max = Math.max(...mockData.dailyVisitors.map((x) => x.visitors));
              const height = (d.visitors / max) * 100;
              return (
                <div key={i} className="flex-1 flex flex-col items-center group relative">
                  <div className="absolute bottom-full mb-1 hidden group-hover:block bg-foreground text-background text-xs rounded px-2 py-1 whitespace-nowrap">
                    {d.date}: {d.visitors}
                  </div>
                  <div
                    className="w-full rounded-t bg-gradient-to-t from-primary/60 to-primary transition-all hover:from-primary hover:to-primary/80"
                    style={{ height: `${height}%` }}
                  />
                  {i % 5 === 0 && (
                    <span className="text-[10px] text-muted-foreground mt-1 -rotate-45 origin-left">
                      {d.date}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Most Viewed Articles</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {mockData.topArticles.map((article, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-sm font-bold text-muted-foreground w-6">
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{article.title}</p>
                    <p className="text-xs text-muted-foreground">{article.author}</p>
                  </div>
                  <span className="text-sm font-medium">{article.views.toLocaleString()}</span>
                  <div className="w-24 h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{
                        width: `${(article.views / Math.max(...mockData.topArticles.map((a) => a.views))) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Traffic Sources</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {mockData.trafficSources.map((source, i) => (
                <div key={i}>
                  <div className="flex justify-between text-sm mb-1">
                    <span>{source.source}</span>
                    <span className="font-medium">{source.percentage}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${source.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Monitor className="h-4 w-4" />
              Device Types
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {mockData.devices.map((device, i) => {
                const icons = [Monitor, Smartphone, Tablet];
                const Icon = icons[i];
                return (
                  <div key={i} className="flex items-center gap-3">
                    <div className="rounded-full bg-muted p-2">
                      <Icon className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between text-sm mb-1">
                        <span>{device.type}</span>
                        <span className="font-medium">{device.percentage}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-cyan-500"
                          style={{ width: `${device.percentage}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Globe className="h-4 w-4" />
              Top Countries
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {mockData.countries.map((c, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-sm font-bold text-muted-foreground w-6">
                    {i + 1}
                  </span>
                  <span className="flex-1 text-sm">{c.country}</span>
                  <span className="text-sm font-medium">{c.visitors.toLocaleString()}</span>
                  <div className="w-24 h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{
                        width: `${(c.visitors / Math.max(...mockData.countries.map((x) => x.visitors))) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
