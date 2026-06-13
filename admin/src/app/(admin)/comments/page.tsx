"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DataTable, type Column } from "@/components/DataTable";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDate, truncate } from "@/lib/utils";
import { toast } from "sonner";
import {
  Check,
  X,
  AlertTriangle,
  Trash2,
  MessageSquare,
  RefreshCw,
} from "lucide-react";

export default function CommentsPage() {
  const [comments, setComments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState("all");
  const [selectedComment, setSelectedComment] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchComments = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<any>("/comments", {
        params: {
          status: statusTab !== "all" ? statusTab : undefined,
        },
      });
      setComments(data.comments || data.data || []);
    } catch {
      toast.error("Failed to load comments");
    } finally {
      setLoading(false);
    }
  }, [statusTab]);

  useEffect(() => { fetchComments(); }, [fetchComments]);

  const updateStatus = async (id: string, status: string) => {
    setActionLoading(true);
    try {
      await api.patch(`/comments/${id}`, { status });
      toast.success(`Comment ${status}`);
      fetchComments();
    } catch (err: any) {
      toast.error(err.message || "Failed to update comment");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/comments/${deleteId}`);
      toast.success("Comment deleted");
      setDeleteId(null);
      fetchComments();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete");
    }
  };

  const columns: Column<any>[] = [
    {
      key: "content",
      header: "Comment",
      className: "min-w-[250px]",
      render: (item: any) => (
        <button
          className="text-left hover:text-primary transition-colors"
          onClick={() => setSelectedComment(item)}
        >
          {truncate(item.content, 100)}
        </button>
      ),
    },
    { key: "author", header: "Author", render: (item: any) => item.author?.name || item.authorName || "-" },
    {
      key: "article",
      header: "Article",
      render: (item: any) => item.article?.title || item.articleTitle || "-",
    },
    { key: "createdAt", header: "Date", render: (item: any) => formatDate(item.createdAt) },
    {
      key: "status",
      header: "Status",
      render: (item: any) => <StatusBadge status={item.status} />,
    },
    {
      key: "actions",
      header: "",
      className: "w-[120px]",
      render: (item: any) => (
        <div className="flex items-center gap-1">
          {item.status === "pending" && (
            <>
              <Button variant="ghost" size="icon" onClick={() => updateStatus(item.id, "approved")} title="Approve">
                <Check className="h-4 w-4 text-emerald-500" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => updateStatus(item.id, "rejected")} title="Reject">
                <X className="h-4 w-4 text-red-500" />
              </Button>
            </>
          )}
          <Button variant="ghost" size="icon" onClick={() => updateStatus(item.id, "spam")} title="Mark Spam">
            <AlertTriangle className="h-4 w-4 text-orange-500" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleteId(item.id)} title="Delete">
            <Trash2 className="h-4 w-4 text-red-500" />
          </Button>
        </div>
      ),
    },
  ];

  const counts = {
    all: comments.length,
    pending: comments.filter((c) => c.status === "pending").length,
    approved: comments.filter((c) => c.status === "approved").length,
    rejected: comments.filter((c) => c.status === "rejected").length,
    spam: comments.filter((c) => c.status === "spam").length,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Comments</h2>
          <p className="text-sm text-muted-foreground">
            Moderate reader comments
          </p>
        </div>
        <Button variant="outline" onClick={fetchComments}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      <Tabs value={statusTab} onValueChange={setStatusTab}>
        <TabsList>
          <TabsTrigger value="all">
            All <Badge variant="secondary" className="ml-1">{counts.all}</Badge>
          </TabsTrigger>
          <TabsTrigger value="pending">
            Pending <Badge variant="secondary" className="ml-1">{counts.pending}</Badge>
          </TabsTrigger>
          <TabsTrigger value="approved">
            Approved <Badge variant="secondary" className="ml-1">{counts.approved}</Badge>
          </TabsTrigger>
          <TabsTrigger value="rejected">
            Rejected <Badge variant="secondary" className="ml-1">{counts.rejected}</Badge>
          </TabsTrigger>
          <TabsTrigger value="spam">
            Spam <Badge variant="secondary" className="ml-1">{counts.spam}</Badge>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <DataTable
        columns={columns}
        data={comments}
        loading={loading}
        keyExtractor={(item: any) => item.id}
        emptyMessage="No comments found"
        emptyDescription="Comments from readers will appear here"
      />

      <Dialog open={!!selectedComment} onOpenChange={(o) => !o && setSelectedComment(null)}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Comment Detail</DialogTitle>
          </DialogHeader>
          {selectedComment && (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="rounded-full bg-muted w-10 h-10 flex items-center justify-center">
                  <MessageSquare className="h-5 w-5 text-muted-foreground" />
                </div>
                <div className="flex-1">
                  <p className="font-medium">{selectedComment.author?.name || selectedComment.authorName}</p>
                  <p className="text-xs text-muted-foreground">{selectedComment.author?.email || selectedComment.authorEmail}</p>
                </div>
                <StatusBadge status={selectedComment.status} />
              </div>
              <p className="text-sm whitespace-pre-wrap">{selectedComment.content}</p>
              <p className="text-xs text-muted-foreground">
                On: {selectedComment.article?.title || selectedComment.articleTitle} •
                {formatDate(selectedComment.createdAt)}
              </p>
              {selectedComment.status === "pending" && (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => { updateStatus(selectedComment.id, "approved"); setSelectedComment(null); }} disabled={actionLoading}>
                    <Check className="mr-2 h-4 w-4" /> Approve
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => { updateStatus(selectedComment.id, "rejected"); setSelectedComment(null); }} disabled={actionLoading}>
                    <X className="mr-2 h-4 w-4" /> Reject
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => { updateStatus(selectedComment.id, "spam"); setSelectedComment(null); }} disabled={actionLoading}>
                    <AlertTriangle className="mr-2 h-4 w-4" /> Spam
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={() => setDeleteId(null)}
        title="Delete Comment"
        description="Are you sure you want to delete this comment?"
        confirmLabel="Delete"
        onConfirm={handleDelete}
      />
    </div>
  );
}
