import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { 
  Mail, 
  Calendar, 
  Image as ImageIcon, 
  FileText, 
  Music,
  MapPin,
  Shield,
  CheckCircle,
  AlertCircle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Integration {
  id: string;
  name: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  isConnected: boolean;
  category: "productivity" | "media" | "lifestyle";
  permissions: string[];
}

const integrations: Integration[] = [
  {
    id: "gmail",
    name: "Gmail",
    description: "Read, send, and manage your emails seamlessly",
    icon: Mail,
    isConnected: false,
    category: "productivity",
    permissions: ["Read emails", "Send emails", "Manage folders"]
  },
  {
    id: "calendar",
    name: "Google Calendar",
    description: "Schedule meetings and manage your calendar",
    icon: Calendar,
    isConnected: false,
    category: "productivity", 
    permissions: ["View events", "Create events", "Update events"]
  },
  {
    id: "photos",
    name: "Google Photos",
    description: "Access and organize your photo library",
    icon: ImageIcon,
    isConnected: false,
    category: "media",
    permissions: ["View photos", "Upload photos", "Create albums"]
  },
  {
    id: "drive",
    name: "Google Drive",
    description: "Manage files and documents in your drive",
    icon: FileText,
    isConnected: false,
    category: "productivity",
    permissions: ["Read files", "Create files", "Share files"]
  },
  {
    id: "spotify",
    name: "Spotify",
    description: "Control music playback and manage playlists",
    icon: Music,
    isConnected: false,
    category: "media",
    permissions: ["Control playback", "View playlists", "Create playlists"]
  },
  {
    id: "maps",
    name: "Google Maps",
    description: "Get directions and location information",
    icon: MapPin,
    isConnected: false,
    category: "lifestyle",
    permissions: ["Location access", "Search places", "Get directions"]
  }
];

export default function Integrations() {
  const [connectedServices, setConnectedServices] = useState<Set<string>>(new Set());
  const { toast } = useToast();

  const handleToggleConnection = (serviceId: string) => {
    setConnectedServices(prev => {
      const newSet = new Set(prev);
      if (newSet.has(serviceId)) {
        newSet.delete(serviceId);
        toast({
          title: "Service Disconnected",
          description: `Successfully disconnected from ${integrations.find(i => i.id === serviceId)?.name}`,
        });
      } else {
        newSet.add(serviceId);
        toast({
          title: "Service Connected",
          description: `Successfully connected to ${integrations.find(i => i.id === serviceId)?.name}`,
        });
      }
      return newSet;
    });
  };

  const getCategoryBadgeColor = (category: string) => {
    switch (category) {
      case "productivity":
        return "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300";
      case "media":
        return "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300";
      case "lifestyle":
        return "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300";
      default:
        return "bg-gray-100 text-gray-700 dark:bg-gray-900 dark:text-gray-300";
    }
  };

  const groupedIntegrations = integrations.reduce((acc, integration) => {
    if (!acc[integration.category]) {
      acc[integration.category] = [];
    }
    acc[integration.category].push(integration);
    return acc;
  }, {} as Record<string, Integration[]>);

  return (
    <div className="w-full h-full">
      {/* Header section - Fixed at top */}
      <div className="p-6 pb-4 bg-background/80 backdrop-blur sticky top-0 z-10">
        <h1 className="text-3xl font-bold mb-2">Integrations</h1>
        <p className="text-muted-foreground text-lg">
          Connect your favorite services to unlock Aura's full potential. 
          Manage your digital life seamlessly with secure OAuth 2.0 connections.
        </p>
      </div>

      {/* Scrollable content */}
      <div className="p-6 pt-2">
        <div className="max-w-6xl mx-auto pb-6">
          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <CheckCircle className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{connectedServices.size}</p>
                    <p className="text-sm text-muted-foreground">Connected</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center">
                    <Shield className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{integrations.length}</p>
                    <p className="text-sm text-muted-foreground">Available</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-warning/10 flex items-center justify-center">
                    <AlertCircle className="w-5 h-5 text-warning" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">OAuth 2.0</p>
                    <p className="text-sm text-muted-foreground">Secure</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Integration Categories */}
          {Object.entries(groupedIntegrations).map(([category, categoryIntegrations]) => (
            <div key={category} className="mb-8">
              <h2 className="text-xl font-semibold mb-4 capitalize">{category}</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {categoryIntegrations.map((integration) => (
                  <Card key={integration.id} className="integration-card">
                    <CardHeader className="pb-4">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center">
                            <integration.icon className="w-5 h-5 text-primary" />
                          </div>
                          <div>
                            <CardTitle className="text-lg">{integration.name}</CardTitle>
                            <Badge className={getCategoryBadgeColor(integration.category)}>
                              {integration.category}
                            </Badge>
                          </div>
                        </div>
                        <Switch
                          checked={connectedServices.has(integration.id)}
                          onCheckedChange={() => handleToggleConnection(integration.id)}
                        />
                      </div>
                    </CardHeader>
                    
                    <CardContent>
                      <CardDescription className="mb-4">
                        {integration.description}
                      </CardDescription>
                      
                      <div className="space-y-2">
                        <p className="text-sm font-medium text-muted-foreground">Permissions:</p>
                        <ul className="text-xs text-muted-foreground space-y-1">
                          {integration.permissions.map((permission, index) => (
                            <li key={index} className="flex items-center gap-2">
                              <div className="w-1 h-1 bg-primary rounded-full" />
                              {permission}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}

          {/* Security Notice */}
          <Card className="bg-muted/50 border-muted">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <Shield className="w-6 h-6 text-primary mt-1" />
                <div>
                  <h3 className="font-semibold mb-2">Security & Privacy</h3>
                  <p className="text-sm text-muted-foreground">
                    All integrations use OAuth 2.0 for secure authentication. Aura never stores your passwords 
                    and can only access the specific permissions you grant. You can revoke access at any time 
                    through your connected service's account settings.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}