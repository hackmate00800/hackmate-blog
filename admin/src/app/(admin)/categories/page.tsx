"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { DataTable, type Column } from "@/components/DataTable";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDate, slugify } from "@/lib/utils";
import { toast } from "sonner";
import {
  Plus,
  Edit,
  Trash2,
  FolderTree,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const categorySchema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z.string().min(1, "Slug is required"),
  description: z.string().optional(),
  icon: z.string().optional(),
  parentId: z.string().optional(),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
});

type CategoryForm = z.infer<typeof categorySchema>;

export default function CategoriesPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expandedSEO, setExpandedSEO] = useState(false);

  const form = useForm<CategoryForm>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: "", slug: "", description: "", icon: "", parentId: "none" },
  });

  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = form;
  const catName = watch("name");

  useEffect(() => {
    if (catName && !editingCategory) {
      setValue("slug", slugify(catName));
    }
  }, [catName, setValue, editingCategory]);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<any>("/categories");
      setCategories(data.categories || data.data || []);
    } catch {
      toast.error("Failed to load categories");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  const openCreate = () => {
    setEditingCategory(null);
    reset({ name: "", slug: "", description: "", icon: "", parentId: "none" });
    setExpandedSEO(false);
    setDialogOpen(true);
  };

  const openEdit = (cat: any) => {
    setEditingCategory(cat);
    reset({
      name: cat.name || "",
      slug: cat.slug || "",
      description: cat.description || "",
      icon: cat.icon || "",
      parentId: cat.parentId || "none",
      metaTitle: cat.metaTitle || "",
      metaDescription: cat.metaDescription || "",
    });
    setDialogOpen(true);
  };

  const onSubmit = async (data: CategoryForm) => {
    setSaving(true);
    try {
      const payload = { ...data, parentId: data.parentId === "none" ? undefined : data.parentId };
      if (editingCategory) {
        await api.put(`/categories/${editingCategory.id}`, payload);
        toast.success("Category updated");
      } else {
        await api.post("/categories", payload);
        toast.success("Category created");
      }
      setDialogOpen(false);
      fetchCategories();
    } catch (err: any) {
      toast.error(err.message || "Failed to save category");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await api.delete(`/categories/${deleteId}`);
      toast.success("Category deleted");
      setDeleteId(null);
      fetchCategories();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete");
    } finally {
      setDeleting(false);
    }
  };

  const columns: Column<any>[] = [
    { key: "name", header: "Name", className: "min-w-[150px]" },
    { key: "slug", header: "Slug" },
    { key: "description", header: "Description", className: "min-w-[200px]", render: (item: any) => item.description || "-" },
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
          <h2 className="text-2xl font-bold tracking-tight">Categories</h2>
          <p className="text-sm text-muted-foreground">
            Organize your content with categories
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" />
          New Category
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={categories}
        loading={loading}
        keyExtractor={(item: any) => item.id}
        emptyMessage="No categories found"
        emptyDescription="Create your first category to organize content"
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              {editingCategory ? "Edit Category" : "Create Category"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input {...register("name")} placeholder="Category name" />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Slug</Label>
              <Input {...register("slug")} placeholder="category-slug" />
              {errors.slug && <p className="text-xs text-destructive">{errors.slug.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea {...register("description")} placeholder="Brief description" rows={2} />
            </div>
            <div className="space-y-2">
              <Label>Icon</Label>
              <Input {...register("icon")} placeholder="Icon name or URL" />
            </div>
            <div className="space-y-2">
              <Label>Parent Category</Label>
              <Select defaultValue="none" onValueChange={(v) => setValue("parentId", v)}>
                <SelectTrigger>
                  <SelectValue placeholder="None (top level)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None (top level)</SelectItem>
                  {categories
                    .filter((c) => c.id !== editingCategory?.id)
                    .map((cat: any) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <button
              type="button"
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
              onClick={() => setExpandedSEO(!expandedSEO)}
            >
              {expandedSEO ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              SEO Settings
            </button>

            {expandedSEO && (
              <div className="space-y-4 pl-4 border-l-2">
                <div className="space-y-2">
                  <Label>Meta Title</Label>
                  <Input {...register("metaTitle")} placeholder="SEO title" />
                </div>
                <div className="space-y-2">
                  <Label>Meta Description</Label>
                  <Textarea {...register("metaDescription")} placeholder="SEO description" rows={2} />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : editingCategory ? "Update" : "Create"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={() => setDeleteId(null)}
        title="Delete Category"
        description="Are you sure? This will not delete articles in this category."
        confirmLabel="Delete"
        onConfirm={handleDelete}
        loading={deleting}
      />
    </div>
  );
}
