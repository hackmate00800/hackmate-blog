"use client";

import { useState } from "react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import {
  Save,
  Globe,
  Share2,
  Palette,
  Sun,
  Moon,
  Loader2,
} from "lucide-react";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [saving, setSaving] = useState<string | null>(null);

  const [general, setGeneral] = useState({
    siteName: "HackMate",
    siteDescription: "Tech blog for developers",
    footerText: "© 2024 HackMate. All rights reserved.",
    contactEmail: "hello@hackmate.com",
    logo: "",
    favicon: "",
  });

  const [social, setSocial] = useState({
    facebook: "",
    instagram: "",
    linkedin: "https://linkedin.com/company/hackmate",
    twitter: "https://twitter.com/hackmate",
    youtube: "",
    github: "https://github.com/hackmate",
  });

  const saveSection = async (section: string) => {
    setSaving(section);
    try {
      await new Promise((r) => setTimeout(r, 800));
      toast.success(`${section} settings saved`);
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Settings</h2>
        <p className="text-sm text-muted-foreground">
          Manage your site configuration
        </p>
      </div>

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList>
          <TabsTrigger value="general">
            <Globe className="mr-2 h-4 w-4" />
            General
          </TabsTrigger>
          <TabsTrigger value="social">
            <Share2 className="mr-2 h-4 w-4" />
            Social Media
          </TabsTrigger>
          <TabsTrigger value="appearance">
            <Palette className="mr-2 h-4 w-4" />
            Appearance
          </TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>General Settings</CardTitle>
              <CardDescription>
                Basic site information and branding
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Site Name</Label>
                <Input
                  value={general.siteName}
                  onChange={(e) =>
                    setGeneral({ ...general, siteName: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Site Description</Label>
                <Textarea
                  value={general.siteDescription}
                  onChange={(e) =>
                    setGeneral({ ...general, siteDescription: e.target.value })
                  }
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label>Footer Text</Label>
                <Input
                  value={general.footerText}
                  onChange={(e) =>
                    setGeneral({ ...general, footerText: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Contact Email</Label>
                <Input
                  type="email"
                  value={general.contactEmail}
                  onChange={(e) =>
                    setGeneral({ ...general, contactEmail: e.target.value })
                  }
                />
              </div>
              <Separator />
              <div className="space-y-2">
                <Label>Logo URL</Label>
                <Input
                  value={general.logo}
                  onChange={(e) =>
                    setGeneral({ ...general, logo: e.target.value })
                  }
                  placeholder="https://..."
                />
              </div>
              <div className="space-y-2">
                <Label>Favicon URL</Label>
                <Input
                  value={general.favicon}
                  onChange={(e) =>
                    setGeneral({ ...general, favicon: e.target.value })
                  }
                  placeholder="https://..."
                />
              </div>
              <Button onClick={() => saveSection("General")} disabled={saving === "General"}>
                {saving === "General" ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Save General Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="social" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Social Media Links</CardTitle>
              <CardDescription>
                Connect your social media profiles
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {Object.entries(social).map(([key, value]) => (
                <div key={key} className="space-y-2">
                  <Label className="capitalize">
                    {key === "twitter" ? "X (Twitter)" : key}
                  </Label>
                  <Input
                    value={value}
                    onChange={(e) =>
                      setSocial({ ...social, [key]: e.target.value })
                    }
                    placeholder={`https://${key}.com/...`}
                  />
                </div>
              ))}
              <Button onClick={() => saveSection("Social media")} disabled={saving === "Social media"}>
                {saving === "Social media" ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Save Social Links
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="appearance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>
                Customize the look and feel of your admin panel
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Dark Mode</Label>
                  <p className="text-sm text-muted-foreground">
                    Toggle between light and dark theme
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Sun className="h-4 w-4 text-muted-foreground" />
                  <Switch
                    checked={theme === "dark"}
                    onCheckedChange={(c) => setTheme(c ? "dark" : "light")}
                  />
                  <Moon className="h-4 w-4 text-muted-foreground" />
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label>Accent Color</Label>
                <p className="text-sm text-muted-foreground">
                  Choose your primary accent color
                </p>
                <div className="flex gap-3">
                  {["#00b4d8", "#6366f1", "#8b5cf6", "#ec4899", "#f43f5e", "#f97316", "#84cc16", "#10b981"].map(
                    (color) => (
                      <button
                        key={color}
                        className="h-8 w-8 rounded-full border-2 border-transparent hover:scale-110 transition-transform"
                        style={{ backgroundColor: color }}
                        title={color}
                      />
                    )
                  )}
                </div>
              </div>

              <Button onClick={() => saveSection("Appearance")} disabled={saving === "Appearance"}>
                {saving === "Appearance" ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Save Appearance
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
