"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState } from "@/components/EmptyState";
import { GridSkeleton } from "@/components/LoadingSkeleton";
import { formatDate, formatBytes } from "@/lib/utils";
import { toast } from "sonner";
import {
  Upload,
  Search,
  Image as ImageIcon,
  Trash2,
  Download,
  X,
  FileImage,
  Loader2,
} from "lucide-react";
import { useDropzone } from "react-dropzone";

export default function MediaPage() {
  const [media, setMedia] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [uploading, setUploading] = useState(false);
  const [previewItem, setPreviewItem] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [altText, setAltText] = useState("");
  const [caption, setCaption] = useState("");

  const fetchMedia = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<any>("/media", {
        params: { search: search || undefined },
      });
      setMedia(data.media || data.data || []);
    } catch (err) {
      console.error("Failed to fetch media:", err);
      toast.error("Failed to load media");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchMedia();
  }, [fetchMedia]);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      setUploading(true);
      try {
        const formData = new FormData();
        acceptedFiles.forEach((file) => {
          formData.append("files", file);
        });
        await api.post("/media/upload", formData);
        toast.success(`${acceptedFiles.length} file(s) uploaded`);
        fetchMedia();
      } catch (err: any) {
        toast.error(err.message || "Upload failed");
      } finally {
        setUploading(false);
      }
    },
    [fetchMedia]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg"] },
    multiple: true,
  });

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/media/${deleteId}`);
      toast.success("File deleted");
      setDeleteId(null);
      fetchMedia();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete");
    }
  };

  const handleSaveAltText = async () => {
    if (!previewItem) return;
    try {
      await api.patch(`/media/${previewItem.id}`, {
        altText,
        caption,
      });
      toast.success("Updated");
      fetchMedia();
    } catch (err: any) {
      toast.error(err.message || "Failed to update");
    }
  };

  const filtered = media.filter((m) =>
    m.filename?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Media Library</h2>
          <p className="text-sm text-muted-foreground">
            Manage your uploaded images and files
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by filename..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
          isDragActive
            ? "border-primary bg-primary/5"
            : "border-muted-foreground/25 hover:border-primary/50"
        }`}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-2">
          {uploading ? (
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          ) : (
            <Upload className="h-8 w-8 text-muted-foreground" />
          )}
          <p className="text-sm font-medium">
            {uploading
              ? "Uploading..."
              : isDragActive
              ? "Drop files here"
              : "Drag & drop files or click to browse"}
          </p>
          <p className="text-xs text-muted-foreground">
            PNG, JPG, GIF, WebP, SVG up to 10MB
          </p>
        </div>
      </div>

      {loading ? (
        <GridSkeleton count={8} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ImageIcon}
          title="No media found"
          description={search ? "Try a different search term" : "Upload your first image to get started"}
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="group relative rounded-lg border overflow-hidden cursor-pointer"
              onClick={() => {
                setPreviewItem(item);
                setAltText(item.altText || "");
                setCaption(item.caption || "");
              }}
            >
              <div className="aspect-square bg-muted">
                <img
                  src={item.url}
                  alt={item.altText || item.filename}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              </div>
              <div className="p-2">
                <p className="text-xs font-medium truncate">{item.filename}</p>
                <p className="text-xs text-muted-foreground">
                  {formatBytes(item.size)}
                </p>
              </div>
              <button
                className="absolute top-2 right-2 hidden group-hover:flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
                onClick={(e) => {
                  e.stopPropagation();
                  setDeleteId(item.id);
                }}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={!!previewItem}
        onOpenChange={(open) => !open && setPreviewItem(null)}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{previewItem?.filename}</DialogTitle>
          </DialogHeader>
          {previewItem && (
            <div className="space-y-4">
              <div className="rounded-lg overflow-hidden bg-muted">
                <img
                  src={previewItem.url}
                  alt={previewItem.altText || previewItem.filename}
                  className="max-h-[400px] w-full object-contain"
                />
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Filename</p>
                  <p className="font-medium">{previewItem.filename}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Size</p>
                  <p className="font-medium">{formatBytes(previewItem.size)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Dimensions</p>
                  <p className="font-medium">
                    {previewItem.width || "?"} x {previewItem.height || "?"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Date</p>
                  <p className="font-medium">
                    {formatDate(previewItem.createdAt)}
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="altText">Alt Text</Label>
                <Input
                  id="altText"
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="caption">Caption</Label>
                <Textarea
                  id="caption"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  rows={2}
                />
              </div>
              <div className="flex items-center gap-2">
                <Button onClick={handleSaveAltText}>Save</Button>
                <Button variant="outline" asChild>
                  <a href={previewItem.url} download>
                    <Download className="mr-2 h-4 w-4" />
                    Download
                  </a>
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={() => setDeleteId(null)}
        title="Delete File"
        description="Are you sure you want to delete this file? This action cannot be undone."
        confirmLabel="Delete"
        onConfirm={handleDelete}
      />
    </div>
  );
}
