import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Brain, Save, User, Clock, Globe, Briefcase, Heart, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useKnowledgeBase } from "@/hooks/useKnowledgeBase";

export default function KnowledgeBase() {
  const { toast } = useToast();
  const { knowledgeBase, loading, saveKnowledgeBase, refreshKnowledgeBase } = useKnowledgeBase();
  const [isSaving, setIsSaving] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    preferred_name: "",
    full_name: "",
    timezone: "Europe/Paris",
    language: "fr",
    occupation: "",
    company: "",
    bio: "",
    interests: "",
    communication_style: "balanced" as "concise" | "balanced" | "detailed",
    email_summary_preference: "important_only" as "all" | "important_only" | "unread_only",
  });

  // Load existing data when knowledgeBase is fetched
  useEffect(() => {
    if (knowledgeBase) {
      setFormData({
        preferred_name: knowledgeBase.preferred_name || "",
        full_name: knowledgeBase.full_name || "",
        timezone: knowledgeBase.timezone || "Europe/Paris",
        language: knowledgeBase.language || "fr",
        occupation: knowledgeBase.occupation || "",
        company: knowledgeBase.company || "",
        bio: knowledgeBase.bio || "",
        interests: knowledgeBase.interests || "",
        communication_style: knowledgeBase.communication_style || "balanced",
        email_summary_preference: knowledgeBase.email_summary_preference || "important_only",
      });
    }
  }, [knowledgeBase]);

  const handleInputChange = (
    field: string,
    value: string
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      await saveKnowledgeBase(formData);

      toast({
        title: "✅ Information saved",
        description: "Aura now knows your preferences better!",
      });
    } catch (error) {
      toast({
        title: "❌ Error",
        description: "Unable to save your information.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    if (knowledgeBase) {
      setFormData({
        preferred_name: knowledgeBase.preferred_name || "",
        full_name: knowledgeBase.full_name || "",
        timezone: knowledgeBase.timezone || "Europe/Paris",
        language: knowledgeBase.language || "fr",
        occupation: knowledgeBase.occupation || "",
        company: knowledgeBase.company || "",
        bio: knowledgeBase.bio || "",
        interests: knowledgeBase.interests || "",
        communication_style: knowledgeBase.communication_style || "balanced",
        email_summary_preference: knowledgeBase.email_summary_preference || "important_only",
      });
      toast({
        title: "🔄 Reloaded",
        description: "Data reloaded from database",
      });
    } else {
      refreshKnowledgeBase();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading your information...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
          <Brain className="h-8 w-8 text-purple-600 dark:text-purple-400" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Knowledge Basee</h1>
          <p className="text-muted-foreground">
            Help Aura get to know you better for more personalized interactions
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Personal Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Personal Information
            </CardTitle>
            <CardDescription>
              How would you like Aura to address you?
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="preferred_name">
                  Preferred Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="preferred_name"
                  placeholder="e.g., Alex, Dr. Martin, etc."
                  value={formData.preferred_name}
                  onChange={(e) => handleInputChange("preferred_name", e.target.value)}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  The name Aura will use in conversations
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="full_name">Full Name</Label>
                <Input
                  id="full_name"
                  placeholder="e.g., Alexandre Martin"
                  value={formData.full_name}
                  onChange={(e) => handleInputChange("full_name", e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Professional Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="h-5 w-5" />
              Professional Information
            </CardTitle>
            <CardDescription>
              Help Aura understand your professional context
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="occupation">Occupation</Label>
                <Input
                  id="occupation"
                  placeholder="e.g., Developer, CEO, Student"
                  value={formData.occupation}
                  onChange={(e) => handleInputChange("occupation", e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="company">Company/Organization</Label>
                <Input
                  id="company"
                  placeholder="e.g., Google, Freelance"
                  value={formData.company}
                  onChange={(e) => handleInputChange("company", e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Preferences */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5" />
              Preferences
            </CardTitle>
            <CardDescription>
              Customize your experience according to your needs
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="timezone" className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Timezone
                </Label>
                <Select
                  value={formData.timezone}
                  onValueChange={(value) => handleInputChange("timezone", value)}
                >
                  <SelectTrigger id="timezone">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Europe/Paris">Europe/Paris (CET)</SelectItem>
                    <SelectItem value="America/New_York">America/New_York (EST)</SelectItem>
                    <SelectItem value="America/Los_Angeles">America/Los_Angeles (PST)</SelectItem>
                    <SelectItem value="Asia/Tokyo">Asia/Tokyo (JST)</SelectItem>
                    <SelectItem value="Asia/Dubai">Asia/Dubai (GST)</SelectItem>
                    <SelectItem value="Australia/Sydney">Australia/Sydney (AEDT)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="language">Preferred Language</Label>
                <Select
                  value={formData.language}
                  onValueChange={(value) => handleInputChange("language", value)}
                >
                  <SelectTrigger id="language">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fr">🇫🇷 Français</SelectItem>
                    <SelectItem value="en">🇬🇧 English</SelectItem>
                    <SelectItem value="es">🇪🇸 Español</SelectItem>
                    <SelectItem value="de">🇩🇪 Deutsch</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="communication_style">Communication Style</Label>
              <Select
                value={formData.communication_style}
                onValueChange={(value) => handleInputChange("communication_style", value)}
              >
                <SelectTrigger id="communication_style">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="concise">Concise (short and direct responses)</SelectItem>
                  <SelectItem value="balanced">Balanced (mix of details and brevity)</SelectItem>
                  <SelectItem value="detailed">Detailed (complete explanations)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email_summary_preference">Email Summary Preference</Label>
              <Select
                value={formData.email_summary_preference}
                onValueChange={(value) => handleInputChange("email_summary_preference", value)}
              >
                <SelectTrigger id="email_summary_preference">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All emails</SelectItem>
                  <SelectItem value="important_only">Important emails only</SelectItem>
                  <SelectItem value="unread_only">Unread only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* About You */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Heart className="h-5 w-5" />
              About You
            </CardTitle>
            <CardDescription>
              Share more about yourself for more natural interactions
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="bio">Bio / Description</Label>
              <Textarea
                id="bio"
                placeholder="Tell us about yourself, your background, your goals..."
                value={formData.bio}
                onChange={(e) => handleInputChange("bio", e.target.value)}
                rows={4}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="interests">Interests</Label>
              <Textarea
                id="interests"
                placeholder="e.g., Tech, travel, music, sports, reading..."
                value={formData.interests}
                onChange={(e) => handleInputChange("interests", e.target.value)}
                rows={3}
              />
              <p className="text-xs text-muted-foreground">
                This helps Aura better understand the context of your requests
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Submit Button */}
        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
            disabled={isSaving}
          >
            Reset
          </Button>
          <Button type="submit" disabled={isSaving || !formData.preferred_name} className="min-w-[150px]">
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
