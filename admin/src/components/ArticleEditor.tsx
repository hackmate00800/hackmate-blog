"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { slugify } from "@/lib/utils";
import { toast } from "sonner";
import {
  Save,
  Send,
  Clock,
  Eye,
  ArrowLeft,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  Quote,
  Code,
  Link,
  Image,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Undo,
  Redo,
  Loader2,
} from "lucide-react";

const articleSchema = z.object({
  title: z.string().min(1, "Title is required"),
  slug: z.string().min(1, "Slug is required"),
  content: z.string().optional(),
  excerpt: z.string().optional(),
  status: z.string().default("draft"),
  categoryId: z.string().optional(),
  tags: z.string().optional(),
  featuredImage: z.string().optional(),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
  focusKeyword: z.string().optional(),
  ogImage: z.string().optional(),
  canonicalUrl: z.string().optional(),
});

type ArticleForm = z.infer<typeof articleSchema>;

function ToolbarButton({
  children,
  onClick,
  title,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className="flex h-8 w-8 items-center justify-center rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
    >
      {children}
    </button>
  );
}

function TipTapEditor({
  content,
  onChange,
  placeholder,
}: {
  content: string;
  onChange: (html: string) => void;
  placeholder?: string;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [selectedHeading, setSelectedHeading] = useState("p");

  const exec = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const handleInput = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const insertLink = () => {
    const url = prompt("Enter URL:");
    if (url) exec("createLink", url);
  };

  const insertImage = () => {
    const url = prompt("Enter image URL:");
    if (url) exec("insertImage", url);
  };

  const insertCodeBlock = () => {
    const lang =
      prompt("Enter language (html, css, js, ts, python, etc.):") ||
      "plaintext";
    const code = prompt("Enter code:");
    if (code && editorRef.current) {
      const pre = document.createElement("pre");
      const codeEl = document.createElement("code");
      codeEl.className = `language-${lang}`;
      codeEl.textContent = code;
      pre.appendChild(codeEl);
      editorRef.current.appendChild(pre);
      onChange(editorRef.current.innerHTML);
    }
  };

  const handleHeadingChange = (value: string) => {
    setSelectedHeading(value);
    exec("formatBlock", value === "p" ? "<p>" : `<${value}>`);
  };

  useEffect(() => {
    if (editorRef.current && !editorRef.current.innerHTML) {
      editorRef.current.innerHTML = content || "";
    }
  }, []);

  return (
    <div className="rounded-md border">
      <div className="flex flex-wrap items-center gap-1 border-b bg-muted/50 p-2">
        <div className="flex items-center gap-1 border-r pr-2">
          <Select value={selectedHeading} onValueChange={handleHeadingChange}>
            <SelectTrigger className="h-8 w-[120px] text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="p">Paragraph</SelectItem>
              <SelectItem value="h1">Heading 1</SelectItem>
              <SelectItem value="h2">Heading 2</SelectItem>
              <SelectItem value="h3">Heading 3</SelectItem>
              <SelectItem value="h4">Heading 4</SelectItem>
              <SelectItem value="h5">Heading 5</SelectItem>
              <SelectItem value="h6">Heading 6</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-1 border-r pr-2">
          <ToolbarButton onClick={() => exec("bold")} title="Bold">
            <Bold className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton onClick={() => exec("italic")} title="Italic">
            <Italic className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton onClick={() => exec("underline")} title="Underline">
            <Underline className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => exec("strikeThrough")}
            title="Strikethrough"
          >
            <Strikethrough className="h-4 w-4" />
          </ToolbarButton>
        </div>
        <div className="flex items-center gap-1 border-r pr-2">
          <ToolbarButton
            onClick={() => exec("insertUnorderedList")}
            title="Bullet List"
          >
            <List className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => exec("insertOrderedList")}
            title="Ordered List"
          >
            <ListOrdered className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => exec("formatBlock", "<blockquote>")}
            title="Blockquote"
          >
            <Quote className="h-4 w-4" />
          </ToolbarButton>
        </div>
        <div className="flex items-center gap-1 border-r pr-2">
          <ToolbarButton onClick={insertCodeBlock} title="Code Block">
            <Code className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton onClick={insertLink} title="Insert Link">
            <Link className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton onClick={insertImage} title="Insert Image">
            <Image className="h-4 w-4" />
          </ToolbarButton>
        </div>
        <div className="flex items-center gap-1 border-r pr-2">
          <ToolbarButton
            onClick={() => exec("justifyLeft")}
            title="Align Left"
          >
            <AlignLeft className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => exec("justifyCenter")}
            title="Align Center"
          >
            <AlignCenter className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => exec("justifyRight")}
            title="Align Right"
          >
            <AlignRight className="h-4 w-4" />
          </ToolbarButton>
        </div>
        <div className="flex items-center gap-1">
          <ToolbarButton onClick={() => exec("undo")} title="Undo">
            <Undo className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton onClick={() => exec("redo")} title="Redo">
            <Redo className="h-4 w-4" />
          </ToolbarButton>
        </div>
      </div>
      <div
        ref={editorRef}
        className="min-h-[400px] p-4 focus:outline-none prose prose-sm max-w-none dark:prose-invert"
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        data-placeholder={placeholder || "Start writing..."}
        style={{ whiteSpace: "pre-wrap" }}
      />
      <style jsx>{`
        div[contenteditable]:empty:before {
          content: attr(data-placeholder);
          color: hsl(var(--muted-foreground));
          pointer-events: none;
        }
        div[contenteditable] pre {
          background: hsl(var(--muted));
          border-radius: 0.375rem;
          padding: 1rem;
          overflow-x: auto;
          margin: 0.5rem 0;
        }
        div[contenteditable] code {
          font-family: monospace;
          font-size: 0.875rem;
        }
        div[contenteditable] blockquote {
          border-left: 3px solid hsl(var(--primary));
          padding-left: 1rem;
          margin: 0.5rem 0;
          color: hsl(var(--muted-foreground));
        }
      `}</style>
    </div>
  );
}

export function ArticleEditor({ articleId }: { articleId?: string }) {
  const router = useRouter();
  const isEditing = !!articleId;
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState("editor");

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<ArticleForm>({
    resolver: zodResolver(articleSchema),
    defaultValues: {
      title: "",
      slug: "",
      content: "",
      excerpt: "",
      status: "draft",
      tags: "",
    },
  });

  const title = watch("title");
  const content = watch("content");

  useEffect(() => {
    if (title && !isEditing) {
      setValue("slug", slugify(title));
    }
  }, [title, setValue, isEditing]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const catData = await api.get<any>("/categories");
        setCategories(catData.categories || catData.data || []);

        if (isEditing && articleId) {
          const articleData = await api.get<any>(`/articles/${articleId}`);
          const article = articleData.article || articleData.data || articleData;
          reset({
            title: article.title || "",
            slug: article.slug || "",
            content: article.content || "",
            excerpt: article.excerpt || "",
            status: article.status || "draft",
            categoryId: article.categoryId || article.category?.id || "",
            tags: Array.isArray(article.tags)
              ? article.tags
                  .map((t: any) => (typeof t === "string" ? t : t.name))
                  .join(", ")
              : article.tags || "",
            featuredImage: article.featuredImage || "",
            metaTitle: article.metaTitle || "",
            metaDescription: article.metaDescription || "",
            focusKeyword: article.focusKeyword || "",
            ogImage: article.ogImage || "",
            canonicalUrl: article.canonicalUrl || "",
          });
        }
      } catch (err: any) {
        toast.error(err.message || "Failed to load data");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [articleId, isEditing, reset]);

  const onSubmit = async (data: ArticleForm, publishStatus?: string) => {
    setSaving(true);
    try {
      const payload = {
        ...data,
        status: publishStatus || data.status,
        tags: data.tags
          ? data.tags.split(",").map((t) => t.trim()).filter(Boolean)
          : [],
      };

      if (isEditing) {
        await api.put(`/articles/${articleId}`, payload);
        toast.success("Article updated");
      } else {
        await api.post("/articles", payload);
        toast.success("Article created");
      }

      router.push("/articles");
    } catch (err: any) {
      toast.error(err.message || "Failed to save article");
    } finally {
      setSaving(false);
    }
  };

  const handleContentChange = useCallback(
    (html: string) => {
      setValue("content", html, { shouldDirty: true });
    },
    [setValue]
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              {isEditing ? "Edit Article" : "New Article"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isEditing ? "Update your article" : "Create a new article"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline">
            <Eye className="mr-2 h-4 w-4" />
            Preview
          </Button>
          <Button
            variant="outline"
            onClick={handleSubmit((d) => onSubmit(d, "draft"))}
            disabled={saving}
          >
            <Save className="mr-2 h-4 w-4" />
            Save Draft
          </Button>
          <Button
            onClick={handleSubmit((d) => onSubmit(d, "published"))}
            disabled={saving}
          >
            {saving ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Send className="mr-2 h-4 w-4" />
            )}
            Publish
          </Button>
          <Select
            onValueChange={(v) => handleSubmit((d) => onSubmit(d, v))()}
          >
            <SelectTrigger className="w-[130px]">
              <Clock className="mr-2 h-4 w-4" />
              <SelectValue placeholder="Schedule" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="scheduled">Schedule</SelectItem>
              <SelectItem value="draft">Save as Draft</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="editor">Editor</TabsTrigger>
          <TabsTrigger value="seo">SEO Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="editor" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  placeholder="Article title"
                  {...register("title")}
                />
                {errors.title && (
                  <p className="text-xs text-destructive">
                    {errors.title.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="slug">Slug</Label>
                <Input
                  id="slug"
                  placeholder="article-slug"
                  {...register("slug")}
                />
                {errors.slug && (
                  <p className="text-xs text-destructive">
                    {errors.slug.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label>Content</Label>
                <TipTapEditor
                  content={content || ""}
                  onChange={handleContentChange}
                  placeholder="Start writing your article..."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="excerpt">Excerpt</Label>
                <Textarea
                  id="excerpt"
                  placeholder="Brief description of the article"
                  rows={3}
                  {...register("excerpt")}
                />
              </div>
            </div>
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Article Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="status">Status</Label>
                    <Select
                      defaultValue="draft"
                      onValueChange={(v) => setValue("status", v)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="published">Published</SelectItem>
                        <SelectItem value="scheduled">Scheduled</SelectItem>
                        <SelectItem value="archived">Archived</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Category</Label>
                    <Select onValueChange={(v) => setValue("categoryId", v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((cat: any) => (
                          <SelectItem key={cat.id} value={cat.id}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tags">Tags</Label>
                    <Input
                      id="tags"
                      placeholder="tag1, tag2, tag3"
                      {...register("tags")}
                    />
                    <p className="text-xs text-muted-foreground">
                      Separate tags with commas
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="featuredImage">Featured Image URL</Label>
                    <Input
                      id="featuredImage"
                      placeholder="https://..."
                      {...register("featuredImage")}
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="seo" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">SEO Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="metaTitle">Meta Title</Label>
                <Input
                  id="metaTitle"
                  placeholder="SEO title (leave blank to use article title)"
                  {...register("metaTitle")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="metaDescription">Meta Description</Label>
                <Textarea
                  id="metaDescription"
                  placeholder="Brief description for search engines"
                  rows={3}
                  {...register("metaDescription")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="focusKeyword">Focus Keyword</Label>
                <Input
                  id="focusKeyword"
                  placeholder="Primary keyword for this article"
                  {...register("focusKeyword")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ogImage">OG Image URL</Label>
                <Input
                  id="ogImage"
                  placeholder="https://..."
                  {...register("ogImage")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="canonicalUrl">Canonical URL</Label>
                <Input
                  id="canonicalUrl"
                  placeholder="https://..."
                  {...register("canonicalUrl")}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
