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
  DialogTrigger,
} from "@/components/ui/dialog";
import { DataTable, type Column } from "@/components/DataTable";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState } from "@/components/EmptyState";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";
import {
  Plus,
  Trash2,
  Video,
  Play,
  Youtube,
  Loader2,
  ExternalLink,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const videoSchema = z.object({
  youtubeUrl: z.string().url("Enter a valid YouTube URL").includes("youtube.com/watch", { message: "Must be a YouTube URL" }),
});

type VideoForm = z.infer<typeof videoSchema>;

export default function VideosPage() {
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [previewVideo, setPreviewVideo] = useState<string | null>(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<VideoForm>({
    resolver: zodResolver(videoSchema),
  });

  const fetchVideos = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<any>("/videos");
      setVideos(data.videos || data.data || []);
    } catch {
      toast.error("Failed to load videos");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchVideos(); }, [fetchVideos]);

  const onSubmit = async (data: VideoForm) => {
    setSaving(true);
    try {
      const videoId = extractYoutubeId(data.youtubeUrl);
      await api.post("/videos", { youtubeId: videoId, url: data.youtubeUrl });
      toast.success("Video added");
      setDialogOpen(false);
      reset({ youtubeUrl: "" });
      fetchVideos();
    } catch (err: any) {
      toast.error(err.message || "Failed to add video");
    } finally {
      setSaving(false);
    }
  };

  const extractYoutubeId = (url: string) => {
    const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/);
    return match?.[1] || "";
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/videos/${deleteId}`);
      toast.success("Video removed");
      setDeleteId(null);
      fetchVideos();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete");
    }
  };

  const columns: Column<any>[] = [
    {
      key: "thumbnail",
      header: "",
      className: "w-[120px]",
      render: (item: any) => (
        <img
          src={item.thumbnail || `https://img.youtube.com/vi/${item.youtubeId}/mqdefault.jpg`}
          alt={item.title}
          className="w-24 h-16 rounded object-cover cursor-pointer"
          onClick={() => setPreviewVideo(item.youtubeId)}
        />
      ),
    },
    { key: "title", header: "Title", className: "min-w-[200px]" },
    { key: "youtubeId", header: "YouTube ID" },
    { key: "createdAt", header: "Added", render: (item: any) => formatDate(item.createdAt) },
    {
      key: "actions",
      header: "",
      className: "w-[80px]",
      render: (item: any) => (
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => window.open(`https://youtube.com/watch?v=${item.youtubeId}`, "_blank")}>
            <ExternalLink className="h-4 w-4" />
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
          <h2 className="text-2xl font-bold tracking-tight">YouTube Videos</h2>
          <p className="text-sm text-muted-foreground">
            Manage embedded YouTube videos
          </p>
        </div>
        <Button onClick={() => { reset({ youtubeUrl: "" }); setDialogOpen(true); }}>
          <Plus className="mr-2 h-4 w-4" />
          Add Video
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={videos}
        loading={loading}
        keyExtractor={(item: any) => item.id}
        emptyMessage="No videos added yet"
        emptyDescription="Add your first YouTube video"
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle>Add YouTube Video</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>YouTube URL</Label>
              <Input
                {...register("youtubeUrl")}
                placeholder="https://youtube.com/watch?v=..."
              />
              {errors.youtubeUrl && (
                <p className="text-xs text-destructive">{errors.youtubeUrl.message}</p>
              )}
              <p className="text-xs text-muted-foreground">
                The title and thumbnail will be auto-fetched
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Youtube className="mr-2 h-4 w-4" />}
                Add Video
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!previewVideo} onOpenChange={(o) => !o && setPreviewVideo(null)}>
        <DialogContent className="sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle>Video Preview</DialogTitle>
          </DialogHeader>
          {previewVideo && (
            <div className="aspect-video rounded-lg overflow-hidden">
              <iframe
                src={`https://www.youtube.com/embed/${previewVideo}`}
                className="w-full h-full"
                allowFullScreen
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={() => setDeleteId(null)}
        title="Remove Video"
        description="Are you sure you want to remove this video?"
        confirmLabel="Remove"
        onConfirm={handleDelete}
      />
    </div>
  );
}
