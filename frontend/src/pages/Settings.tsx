import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  User, 
  Bell, 
  Shield, 
  Palette, 
  Volume2,
  Download,
  Trash2
} from "lucide-react";
import { useTheme } from "next-themes";
import { useToast } from "@/hooks/use-toast";
import { useUserInfo } from "@/hooks/useUserInfo";

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const { userInfo, isLoading, updateUserInfo } = useUserInfo();
  
  const [settings, setSettings] = useState({
    displayName: "",
    email: "",
    firstName: "",
    lastName: "",
    phoneNumber: "",
    voiceEnabled: true,
    notifications: true,
    language: "en",
    voiceSpeed: "normal",
    autoSave: true,
    analytics: false,
  });

  // Charger les données utilisateur quand disponibles
  useEffect(() => {
    if (userInfo) {
      setSettings(prev => ({
        ...prev,
        displayName: userInfo.display_name || "",
        email: userInfo.email || "",
        firstName: userInfo.first_name || "",
        lastName: userInfo.last_name || "",
        phoneNumber: userInfo.phone_number || "",
        notifications: userInfo.preferences?.notifications ?? true,
        language: userInfo.preferences?.language || "en",
      }));
    }
  }, [userInfo]);

  const handleSettingChange = async (key: string, value: unknown) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    
    // Si c'est une préférence, on met à jour directement dans Supabase
    const preferenceKeys = ['notifications', 'language', 'voiceEnabled', 'voiceSpeed', 'autoSave', 'analytics'];
    
    if (preferenceKeys.includes(key)) {
      try {
        await updateUserInfo({
          preferences: {
            ...userInfo?.preferences,
            [key]: value
          }
        });
        
        toast({
          title: "Setting Updated",
          description: "Your preferences have been saved.",
        });
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to save your preferences. Please try again.",
          variant: "destructive",
        });
      }
    }
  };

  const handleProfileUpdate = async () => {
    try {
      await updateUserInfo({
        display_name: settings.displayName,
        first_name: settings.firstName,
        last_name: settings.lastName,
        phone_number: settings.phoneNumber,
      });
      
      toast({
        title: "Profile Updated",
        description: "Your profile information has been saved.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update your profile. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleExportData = () => {
    toast({
      title: "Data Export Started",
      description: "Your data will be downloaded as a JSON file.",
    });
  };

  const handleDeleteAccount = () => {
    toast({
      title: "Account Deletion",
      description: "This action would permanently delete your account and all data.",
      variant: "destructive",
    });
  };

  return (
    <div className="w-full h-full">
      {/* Header section - Fixed at top */}
      <div className="p-6 pb-4 bg-background/80 backdrop-blur sticky top-0 z-10">
        <h1 className="text-3xl font-bold mb-2">Settings</h1>
        <p className="text-muted-foreground text-lg">
          Personalize your Aura experience and manage your account preferences.
        </p>
      </div>

      {/* Scrollable content */}
      <div className="p-6 pt-2">
        <div className="space-y-6 max-w-4xl mx-auto pb-8">
          {/* Profile Settings */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <User className="w-5 h-5" />
                <div>
                  <CardTitle>Profile</CardTitle>
                  <CardDescription>Manage your personal information</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  value={settings.firstName}
                  onChange={(e) => handleSettingChange("firstName", e.target.value)}
                  placeholder="Enter your first name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  value={settings.lastName}
                  onChange={(e) => handleSettingChange("lastName", e.target.value)}
                  placeholder="Enter your last name"
                />
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  value={settings.email}
                  onChange={(e) => handleSettingChange("email", e.target.value)}
                  placeholder="Enter your email"
                />
              </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="phoneNumber">Phone Number</Label>
                <Input
                  id="phoneNumber"
                  value={settings.phoneNumber}
                  onChange={(e) => handleSettingChange("phoneNumber", e.target.value)}
                  placeholder="Enter your phone number"
                />
              </div>
              <Button onClick={handleProfileUpdate}>Save Profile</Button>
            </CardContent>
          </Card>

          {/* Appearance */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <Palette className="w-5 h-5" />
                <div>
                  <CardTitle>Appearance</CardTitle>
                  <CardDescription>Customize the look and feel of Aura</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Theme</Label>
                <Select value={theme} onValueChange={setTheme}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select theme" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="light">Light</SelectItem>
                    <SelectItem value="dark">Dark</SelectItem>
                    <SelectItem value="system">System</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Language</Label>
                <Select value={settings.language} onValueChange={(value) => handleSettingChange("language", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select language" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="es">Spanish</SelectItem>
                    <SelectItem value="fr">French</SelectItem>
                    <SelectItem value="de">German</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Voice & Audio */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <Volume2 className="w-5 h-5" />
                <div>
                  <CardTitle>Voice & Audio</CardTitle>
                  <CardDescription>Configure voice interaction settings</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Voice Input</Label>
                  <p className="text-sm text-muted-foreground">
                    Enable voice commands and speech recognition
                  </p>
                </div>
                <Switch
                  checked={settings.voiceEnabled}
                  onCheckedChange={(checked) => handleSettingChange("voiceEnabled", checked)}
                />
              </div>
              <div className="space-y-2">
                <Label>Voice Speed</Label>
                <Select value={settings.voiceSpeed} onValueChange={(value) => handleSettingChange("voiceSpeed", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select voice speed" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="slow">Slow</SelectItem>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="fast">Fast</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Notifications */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5" />
                <div>
                  <CardTitle>Notifications</CardTitle>
                  <CardDescription>Manage when and how you receive notifications</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Push Notifications</Label>
                  <p className="text-sm text-muted-foreground">
                    Receive notifications about important updates
                  </p>
                </div>
                <Switch
                  checked={settings.notifications}
                  onCheckedChange={(checked) => handleSettingChange("notifications", checked)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Privacy & Security */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <Shield className="w-5 h-5" />
                <div>
                  <CardTitle>Privacy & Security</CardTitle>
                  <CardDescription>Control your data and privacy settings</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Auto-Save Conversations</Label>
                  <p className="text-sm text-muted-foreground">
                    Automatically save your chat history
                  </p>
                </div>
                <Switch
                  checked={settings.autoSave}
                  onCheckedChange={(checked) => handleSettingChange("autoSave", checked)}
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Analytics & Insights</Label>
                  <p className="text-sm text-muted-foreground">
                    Help improve Aura by sharing anonymous usage data
                  </p>
                </div>
                <Switch
                  checked={settings.analytics}
                  onCheckedChange={(checked) => handleSettingChange("analytics", checked)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Data Management */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <Download className="w-5 h-5" />
                <div>
                  <CardTitle>Data Management</CardTitle>
                  <CardDescription>Export or delete your account data</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-4">
                <Button onClick={handleExportData} variant="outline" className="flex-1">
                  <Download className="w-4 h-4 mr-2" />
                  Export Data
                </Button>
                <Button onClick={handleDeleteAccount} variant="destructive" className="flex-1">
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Account
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Version Info */}
          <Card className="bg-muted/50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">Aura AI Companion</h3>
                  <p className="text-sm text-muted-foreground">Version 1.0.0</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Built with ❤️ by the Aura team</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}