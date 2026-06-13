"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DataTable, type Column } from "@/components/DataTable";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { StatusBadge } from "@/components/StatusBadge";
import { getInitials, formatDate } from "@/lib/utils";
import { toast } from "sonner";
import {
  Plus,
  Edit,
  Trash2,
  Users,
  Ban,
  CheckCircle,
  Loader2,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const userSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Valid email required"),
  username: z.string().optional(),
  role: z.string().min(1, "Role is required"),
  password: z.string().min(6, "Min 6 characters").optional().or(z.literal("")),
});

type UserForm = z.infer<typeof userSchema>;

export default function UsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const form = useForm<UserForm>({
    resolver: zodResolver(userSchema),
  });

  const { register, handleSubmit, setValue, reset, formState: { errors } } = form;

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<any>("/users");
      setUsers(data.users || data.data || []);
    } catch {
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const openCreate = () => {
    setEditingUser(null);
    reset({ name: "", email: "", username: "", role: "author", password: "" });
    setDialogOpen(true);
  };

  const openEdit = (user: any) => {
    setEditingUser(user);
    reset({
      name: user.name || "",
      email: user.email || "",
      username: user.username || "",
      role: user.role || "author",
      password: "",
    });
    setDialogOpen(true);
  };

  const onSubmit = async (data: UserForm) => {
    setSaving(true);
    try {
      const payload = { ...data };
      if (!payload.password) delete payload.password;

      if (editingUser) {
        await api.put(`/users/${editingUser.id}`, payload);
        toast.success("User updated");
      } else {
        await api.post("/users", payload);
        toast.success("User created");
      }
      setDialogOpen(false);
      fetchUsers();
    } catch (err: any) {
      toast.error(err.message || "Failed to save user");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (user: any) => {
    try {
      const newStatus = user.status === "active" ? "suspended" : "active";
      await api.patch(`/users/${user.id}`, { status: newStatus });
      toast.success(`User ${newStatus}`);
      fetchUsers();
    } catch (err: any) {
      toast.error(err.message || "Failed to update user");
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/users/${deleteId}`);
      toast.success("User deleted");
      setDeleteId(null);
      fetchUsers();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete");
    }
  };

  const columns: Column<any>[] = [
    {
      key: "avatar",
      header: "",
      className: "w-[50px]",
      render: (item: any) => (
        <Avatar className="h-8 w-8">
          <AvatarImage src={item.avatar} />
          <AvatarFallback className="text-xs">{getInitials(item.name)}</AvatarFallback>
        </Avatar>
      ),
    },
    { key: "name", header: "Name", className: "min-w-[150px]" },
    { key: "email", header: "Email" },
    { key: "username", header: "Username", render: (item: any) => item.username || "-" },
    {
      key: "role",
      header: "Role",
      render: (item: any) => <StatusBadge status={item.role} />,
    },
    {
      key: "status",
      header: "Status",
      render: (item: any) => (
        <span className={`inline-flex items-center gap-1 text-sm ${
          item.status === "active" ? "text-emerald-500" : "text-red-500"
        }`}>
          {item.status === "active" ? <CheckCircle className="h-3 w-3" /> : <Ban className="h-3 w-3" />}
          {item.status || "active"}
        </span>
      ),
    },
    { key: "_count", header: "Articles", render: (item: any) => item._count?.articles ?? item.articleCount ?? 0 },
    {
      key: "actions",
      header: "",
      className: "w-[120px]",
      render: (item: any) => (
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => toggleStatus(item)} title={item.status === "active" ? "Suspend" : "Activate"}>
            {item.status === "active" ? <Ban className="h-4 w-4 text-orange-500" /> : <CheckCircle className="h-4 w-4 text-emerald-500" />}
          </Button>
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
          <h2 className="text-2xl font-bold tracking-tight">Users</h2>
          <p className="text-sm text-muted-foreground">
            Manage user accounts and permissions
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" />
          New User
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={users}
        loading={loading}
        keyExtractor={(item: any) => item.id}
        emptyMessage="No users found"
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle>{editingUser ? "Edit User" : "Create User"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input {...register("name")} placeholder="Full name" />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input {...register("email")} type="email" placeholder="email@example.com" />
              {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Username</Label>
              <Input {...register("username")} placeholder="username" />
            </div>
            <div className="space-y-2">
              <Label>Role</Label>
              <Select
                defaultValue="author"
                onValueChange={(v) => setValue("role", v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="super_admin">Super Admin</SelectItem>
                  <SelectItem value="editor">Editor</SelectItem>
                  <SelectItem value="author">Author</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{editingUser ? "New Password (leave blank to keep)" : "Password"}</Label>
              <Input {...register("password")} type="password" placeholder="••••••••" />
              {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {editingUser ? "Update" : "Create"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={() => setDeleteId(null)}
        title="Delete User"
        description="Are you sure you want to delete this user account?"
        confirmLabel="Delete"
        onConfirm={handleDelete}
      />
    </div>
  );
}
