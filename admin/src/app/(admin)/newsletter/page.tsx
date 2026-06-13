"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { StatsCard } from "@/components/StatsCard";
import { DataTable, type Column } from "@/components/DataTable";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";
import {
  Mail,
  Users,
  Download,
  Trash2,
  Plus,
  Loader2,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const subscriberSchema = z.object({
  email: z.string().email("Valid email required"),
  name: z.string().optional(),
});

type SubscriberForm = z.infer<typeof subscriberSchema>;

export default function NewsletterPage() {
  const [subscribers, setSubscribers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showAdd, setShowAdd] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<SubscriberForm>({
    resolver: zodResolver(subscriberSchema),
  });

  const fetchSubscribers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<any>("/newsletter/subscribers");
      setSubscribers(data.subscribers || data.data || []);
    } catch {
      toast.error("Failed to load subscribers");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchSubscribers(); }, [fetchSubscribers]);

  const addSubscriber = async (data: SubscriberForm) => {
    setSaving(true);
    try {
      await api.post("/newsletter/subscribers", data);
      toast.success("Subscriber added");
      setShowAdd(false);
      reset({ email: "", name: "" });
      fetchSubscribers();
    } catch (err: any) {
      toast.error(err.message || "Failed to add subscriber");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/newsletter/subscribers/${deleteId}`);
      toast.success("Subscriber removed");
      setDeleteId(null);
      fetchSubscribers();
    } catch (err: any) {
      toast.error(err.message || "Failed to remove");
    }
  };

  const exportCSV = () => {
    const headers = ["Email,Name,Status,Date"];
    const rows = subscribers.map(
      (s) => `${s.email},${s.name || ""},${s.status || "subscribed"},${s.createdAt || ""}`
    );
    const csv = [...headers, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `newsletter-subscribers-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV exported");
  };

  const columns: Column<any>[] = [
    { key: "email", header: "Email", className: "min-w-[200px]" },
    { key: "name", header: "Name", render: (item: any) => item.name || "-" },
    { key: "createdAt", header: "Subscribed", render: (item: any) => formatDate(item.createdAt) },
    {
      key: "status",
      header: "Status",
      render: (item: any) => (
        <span className={`text-sm font-medium ${
          item.status === "subscribed" ? "text-emerald-500" : "text-muted-foreground"
        }`}>
          {item.status || "subscribed"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      className: "w-[60px]",
      render: (item: any) => (
        <Button variant="ghost" size="icon" onClick={() => setDeleteId(item.id)}>
          <Trash2 className="h-4 w-4 text-red-500" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Newsletter</h2>
          <p className="text-sm text-muted-foreground">
            Manage your email subscribers
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportCSV}>
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
          <Button onClick={() => { reset({ email: "", name: "" }); setShowAdd(true); }}>
            <Plus className="mr-2 h-4 w-4" />
            Add Subscriber
          </Button>
        </div>
      </div>

      <StatsCard
        title="Total Subscribers"
        value={subscribers.length}
        icon={Users}
        className="max-w-xs"
      />

      {showAdd && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Add New Subscriber</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(addSubscriber)} className="flex items-end gap-3">
              <div className="flex-1 space-y-1">
                <Label>Email</Label>
                <Input {...register("email")} placeholder="email@example.com" />
                {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
              </div>
              <div className="flex-1 space-y-1">
                <Label>Name (optional)</Label>
                <Input {...register("name")} placeholder="John Doe" />
              </div>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add"}
              </Button>
              <Button type="button" variant="outline" onClick={() => setShowAdd(false)}>
                Cancel
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <DataTable
        columns={columns}
        data={subscribers}
        loading={loading}
        keyExtractor={(item: any) => item.id}
        emptyMessage="No subscribers yet"
        emptyDescription="Start building your newsletter audience"
      />

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={() => setDeleteId(null)}
        title="Remove Subscriber"
        description="Are you sure you want to remove this subscriber?"
        confirmLabel="Remove"
        onConfirm={handleDelete}
      />
    </div>
  );
}
