import { Badge } from "@/components/ui/badge";

type StatusType =
  | "draft"
  | "published"
  | "scheduled"
  | "archived"
  | "pending"
  | "approved"
  | "rejected"
  | "spam"
  | "active"
  | "suspended"
  | "super_admin"
  | "editor"
  | "author"
  | "subscribed"
  | "unsubscribed"
  | string;

const statusVariantMap: Record<string, "draft" | "published" | "scheduled" | "archived" | "pending" | "approved" | "rejected" | "spam" | "success" | "warning" | "info" | "destructive" | "secondary" | "default"> = {
  draft: "draft",
  published: "published",
  scheduled: "scheduled",
  archived: "archived",
  pending: "pending",
  approved: "approved",
  rejected: "rejected",
  spam: "spam",
  active: "success",
  suspended: "destructive",
  subscribed: "success",
  unsubscribed: "secondary",
  super_admin: "destructive",
  editor: "info",
  author: "secondary",
};

interface StatusBadgeProps {
  status: StatusType;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const variant = statusVariantMap[status.toLowerCase()] || "default";
  const label = status
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>
  );
}
