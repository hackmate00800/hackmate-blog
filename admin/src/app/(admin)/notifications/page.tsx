"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/EmptyState";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";
import {
  Bell,
  CheckCheck,
  Check,
  FileText,
  MessageSquare,
  Users,
  Settings as SettingsIcon,
  Trash2,
  Info,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";

const mockNotifications = [
  {
    id: "1",
    type: "comment",
    title: "New comment on your article",
    message: "John Doe commented on 'Getting Started with Next.js'",
    read: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 30),
    link: "/comments",
  },
  {
    id: "2",
    type: "article",
    title: "Article published",
    message: "Your article 'React Best Practices' has been published",
    read: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2),
    link: "/articles",
  },
  {
    id: "3",
    type: "user",
    title: "New user registered",
    message: "Sarah Williams has created an account",
    read: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
    link: "/users",
  },
  {
    id: "4",
    type: "system",
    title: "System update",
    message: "Your site has been updated to version 2.1.0",
    read: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48),
    link: "/settings",
  },
];

const typeIcons: Record<string, any> = {
  comment: MessageSquare,
  article: FileText,
  user: Users,
  system: SettingsIcon,
};

const typeColors: Record<string, string> = {
  comment: "text-blue-500 bg-blue-500/10",
  article: "text-emerald-500 bg-emerald-500/10",
  user: "text-purple-500 bg-purple-500/10",
  system: "text-orange-500 bg-orange-500/10",
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState(mockNotifications);

  const markAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    toast.success("Marked as read");
  };

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    toast.success("All notifications marked as read");
  };

  const deleteNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    toast.success("Notification removed");
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Notifications</h2>
          <p className="text-sm text-muted-foreground">
            {unreadCount > 0
              ? `You have ${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}`
              : "No unread notifications"}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" onClick={markAllAsRead}>
            <CheckCheck className="mr-2 h-4 w-4" />
            Mark All Read
          </Button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications"
          description="You're all caught up"
        />
      ) : (
        <div className="space-y-2">
          {notifications.map((notif) => {
            const Icon = typeIcons[notif.type] || Info;
            const colorClass = typeColors[notif.type] || "text-muted-foreground bg-muted";

            return (
              <Card
                key={notif.id}
                className={`transition-colors ${
                  !notif.read ? "border-primary/30 bg-primary/5" : ""
                }`}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <div className={`rounded-full p-2 ${colorClass}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className={`text-sm font-medium ${!notif.read ? "text-foreground" : "text-muted-foreground"}`}>
                            {notif.title}
                          </p>
                          <p className="text-sm text-muted-foreground mt-0.5">
                            {notif.message}
                          </p>
                        </div>
                        <span className="text-xs text-muted-foreground whitespace-nowrap ml-4">
                          {formatDate(notif.createdAt)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-3">
                        {!notif.read && (
                          <Button variant="ghost" size="sm" onClick={() => markAsRead(notif.id)}>
                            <Check className="mr-1 h-3 w-3" />
                            Mark read
                          </Button>
                        )}
                        {notif.link && (
                          <Button variant="ghost" size="sm" asChild>
                            <a href={notif.link}>
                              <ExternalLink className="mr-1 h-3 w-3" />
                              View
                            </a>
                          </Button>
                        )}
                        <Button variant="ghost" size="sm" onClick={() => deleteNotification(notif.id)}>
                          <Trash2 className="h-3 w-3 text-muted-foreground" />
                        </Button>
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
  );
}
