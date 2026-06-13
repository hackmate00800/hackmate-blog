"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DataTable, type Column } from "@/components/DataTable";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { slugify } from "@/lib/utils";
import { toast } from "sonner";
import { Plus, Edit, Trash2, Tags } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const tagSchema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z.string().min(1, "Slug is required"),
});

type TagForm = z.infer<typeof tagSchema>;

export default function TagsPage() {
  const [tags, setTags] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTag, setEditingTag] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);

  const form = useForm<TagForm>({
    resolver: zodResolver(tagSchema),
    defaultValues: { name: "", slug: "" },
  });

  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = form;
  const tagName = watch("name");

  useEffect(() => {
    if (tagName && !editingTag) {
      setValue("slug", slugify(tagName));
    }
  }, [tagName, setValue, editingTag]);

  const fetchTags = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<any>("/tags");
      setTags(data.tags || data.data || []);
    } catch {
      toast.error("Failed to load tags");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTags(); }, [fetchTags]);

  const openCreate = () => {
    setEditingTag(null);
    reset({ name: "", slug: "" });
    setDialogOpen(true);
  };

  const openEdit = (tag: any) => {
    setEditingTag(tag);
    reset({ name: tag.name || "", slug: tag.slug || "" });
    setDialogOpen(true);
  };

  const onSubmit = async (data: TagForm) => {
    setSaving(true);
    try {
      if (editingTag) {
        await api.put(`/tags/${editingTag.id}`, data);
        toast.success("Tag updated");
      } else {
        await api.post("/tags", data);
        toast.success("Tag created");
      }
      setDialogOpen(false);
      fetchTags();
    } catch (err: any) {
      toast.error(err.message || "Failed to save tag");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await api.delete(`/tags/${deleteId}`);
      toast.success("Tag deleted");
      setDeleteId(null);
      fetchTags();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete");
    } finally {
      setDeleting(false);
    }
  };

  const columns: Column<any>[] = [
    { key: "name", header: "Name", className: "min-w-[150px]" },
    { key: "slug", header: "Slug" },
    { key: "_count", header: "Posts", render: (item: any) => item._count?.articles ?? item.articleCount ?? 0 },
    {
      key: "actions",
      header: "",
      className: "w-[80px]",
      render: (item: any) => (
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => openEdit(item)}>
            <Edit className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleteId(item.id)}>
            <Trash2 className="h-4 w-4 text-red-500" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Tags</h2>
          <p className="text-sm text-muted-foreground">
            Manage your article tags
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" />
          New Tag
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={tags}
        loading={loading}
        keyExtractor={(item: any) => item.id}
        emptyMessage="No tags found"
        emptyDescription="Create your first tag"
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>{editingTag ? "Edit Tag" : "Create Tag"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input {...register("name")} placeholder="Tag name" />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Slug</Label>
              <Input {...register("slug")} placeholder="tag-slug" />
              {errors.slug && <p className="text-xs text-destructive">{errors.slug.message}</p>}
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : editingTag ? "Update" : "Create"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={() => setDeleteId(null)}
        title="Delete Tag"
        description="Are you sure? This will not delete articles with this tag."
        confirmLabel="Delete"
        onConfirm={handleDelete}
        loading={deleting}
      />
    </div>
  );
}
