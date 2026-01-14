import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Mail, 
  Calendar, 
  Image as ImageIcon, 
  FileText, 
  Music,
  MapPin,
  Shield,
  Search,
  Filter,
  Loader2,
  ExternalLink,
  CheckCircle,
  AlertCircle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useIntegrations } from "@/hooks/useIntegrations";
import { useAuth } from "@/context/AuthContext";
import { Link } from "react-router-dom";
import { config } from "@/lib/config";

const CLIENT_IDS: Record<string, string> = {
  gmail: config.oauth.googleClientId,
  google_calendar: config.oauth.googleClientId,
  google_health: config.oauth.googleClientId,
  google_drive: config.oauth.googleClientId,
  spotify: config.oauth.spotifyClientId,
  outlook: config.oauth.microsoftClientId,
  notion: config.oauth.notionClientId,
};

// Helper to check if OAuth is configured for a service
const isOAuthConfigured = (serviceId: string): boolean => {
  const clientId = CLIENT_IDS[serviceId];
  return !!(clientId && clientId !== '');
};

// Map des logos par service
const serviceLogos: Record<string, string> = {
  "gmail": "/gmail.png",
  "google-calendar": "/calendar.png",
  "google_calendar": "/calendar.png",
  "google-drive": "/drive.png",
  "google_drive": "/drive.png",
  "google_health": "/go_health.png",
  "spotify": "/spotify.png",
  "microsoft_outlook": "/outlook.png",
  "onedrive": "/one_drive.png",
  "one_drive": "/one_drive.png",
  "notion": "/notion.png",
  "slack": "/slack.png",
  "todoist": "/todoist.png",
  "youtube": "/youtube_logo.png",
  "dropbox": "/dropbox.jpg",
  "microsoft-365": "/m365.png",
  "m365": "/m365.png",
  "google-health": "/go_health.png",
};

// Map des icônes par service (fallback si pas de logo)
const serviceIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  "gmail": Mail,
  "google-calendar": Calendar,
  "google_calendar": Calendar,
  "google-photos": ImageIcon,
  "google-drive": FileText,
  "google_drive": FileText,
  "spotify": Music,
  "google-maps": MapPin,
};

export default function Marketplace() {
  const { toast } = useToast();
  const {
    services,
    isLoading,
    error
  } = useIntegrations();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [connectedFilter, setConnectedFilter] = useState<string>("all"); // 'all', 'connected', 'not-connected'

  const { user } = useAuth();

  useEffect(() => {
    if (error) {
      toast({
        title: "Error",
        description: error,
        variant: "destructive",
      });
    }
  }, [error, toast]);

  const handleConnectService = async (
    serviceId: string, 
    authUrl: string, 
    defaultScopes: string[]
  ) => {
    try {
      const clientId = CLIENT_IDS[serviceId];
      
      if (!clientId || clientId === '') {
        // Show helpful error message about missing OAuth configuration
        const serviceNameMap: Record<string, string> = {
          gmail: 'Google',
          google_calendar: 'Google',
          google_drive: 'Google',
          spotify: 'Spotify',
          outlook: 'Microsoft',
          notion: 'Notion',
        };
        
        const envVarMap: Record<string, string> = {
          gmail: 'VITE_GOOGLE_CLIENT_ID',
          google_calendar: 'VITE_GOOGLE_CLIENT_ID',
          google_drive: 'VITE_GOOGLE_CLIENT_ID',
          google_health: 'VITE_GOOGLE_CLIENT_ID',
          spotify: 'VITE_SPOTIFY_CLIENT_ID',
          outlook: 'VITE_MICROSOFT_CLIENT_ID',
          notion: 'VITE_NOTION_CLIENT_ID',
        };
        
        toast({
          title: "OAuth Configuration Missing",
          description: `Please configure ${envVarMap[serviceId]} in your .env file to connect to ${serviceNameMap[serviceId]} services.`,
          variant: "destructive",
        });
        return;
      }
      
      const state = user.id;
      const redirect = `${config.apiBaseUrl}/api/v1/oauth/callback/${serviceId}`;
      
      // Spotify requires 127.0.0.1 instead of localhost for security
      const finalRedirect = serviceId === "spotify" 
        ? redirect.replace("localhost", "127.0.0.1")
        : redirect;
  
      // Scopes par défaut
      const scope = defaultScopes.join(" ");
  
      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: finalRedirect,
        scope: scope,
        response_type: "code",
      });

      if (serviceId === "gmail") {
        params.set("scope", "https://www.googleapis.com/auth/gmail.modify");
        params.append("access_type", "offline");
        params.append("prompt", "consent");
        params.append("state", `${state}`)
      }
      
      if (serviceId === "google_calendar") {
        params.set("scope", "https://www.googleapis.com/auth/calendar");
        params.append("access_type", "offline");
        params.append("prompt", "consent");
        params.append("state", state);
      }
      
      if (serviceId === "google_drive") {
        params.set("scope", "https://www.googleapis.com/auth/drive");
        params.append("access_type", "offline");
        params.append("prompt", "consent");
        params.append("state", state);
      }
      
      if (serviceId === "spotify") {
        // Spotify OAuth parameters
        params.append("state", state);
        params.append("show_dialog", "true"); // Force account selection
      } else if (!serviceId.startsWith("google") && serviceId !== "gmail") {
        // For other non-Google services, add state parameter
        params.append("state", state);
      }
      
      window.location.href = `${authUrl}?${params.toString()}`;
  
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to initiate connection",
        variant: "destructive",
      });
    }
  };
  

  const getCategoryBadgeColor = (category: string) => {
    switch (category) {
      case "productivity":
        return "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300";
      case "media":
        return "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300";
      case "lifestyle":
        return "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300";
      case "communication":
        return "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300";
      case "storage":
        return "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300";
      default:
        return "bg-gray-100 text-gray-700 dark:bg-gray-900 dark:text-gray-300";
    }
  };

  // Filter services based on search, category and connection status
  const filteredServices = services.filter(service => {
    const matchesSearch = service.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         service.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || service.category === selectedCategory;
    
    const matchesConnectedFilter = 
      connectedFilter === "all" || 
      (connectedFilter === "connected" && service.integration_status !== null) ||
      (connectedFilter === "not-connected" && service.integration_status === null);
    
    return matchesSearch && matchesCategory && matchesConnectedFilter;
  });

  // Grouper les services par catégorie
  const groupedServices = filteredServices.reduce((acc, service) => {
    if (!acc[service.category]) {
      acc[service.category] = [];
    }
    acc[service.category].push(service);
    return acc;
  }, {} as Record<string, typeof services>);

  // Get unique categories
  const categories = [...new Set(services.map(s => s.category))];

  // Count connected and inactive services
  const connectedServicesCount = services.filter(s => s.integration_status === 'active').length;
  const inactiveServicesCount = services.filter(s => s.integration_status === 'inactive').length;
  const totalConnectedCount = connectedServicesCount + inactiveServicesCount;

  if (isLoading) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="w-full h-full">
      {/* Header section - Fixed at top */}
      <div className="p-6 pb-4 bg-background/80 backdrop-blur sticky top-0 z-10">
        <div className="flex flex-col gap-4">
          <div>
            <h1 className="text-3xl font-bold mb-2">Service Marketplace</h1>
            <p className="text-muted-foreground text-lg">
              Discover and connect new services to enhance your AI assistant's capabilities.
            </p>
          </div>

          {/* Search and Filter */}
          <div className="flex flex-wrap gap-4 items-center">
            <div className="relative flex-1 min-w-[250px]">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search for a service..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-muted-foreground" />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-2 border rounded-md bg-background text-foreground"
              >
                <option value="all">All categories</option>
                {categories.map(category => (
                  <option key={category} value={category}>
                    {category.charAt(0).toUpperCase() + category.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-muted-foreground" />
              <select
                value={connectedFilter}
                onChange={(e) => setConnectedFilter(e.target.value)}
                className="px-3 py-2 border rounded-md bg-background text-foreground"
              >
                <option value="all">All statuses</option>
                <option value="connected">Connected</option>
                <option value="not-connected">Not connected</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable content */}
      <div className="p-6 pt-2">
        <div className="max-w-6xl mx-auto pb-6">
          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{connectedServicesCount}</p>
                    <p className="text-sm text-muted-foreground">Active services</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-yellow-100 flex items-center justify-center">
                    <AlertCircle className="w-5 h-5 text-yellow-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{inactiveServicesCount}</p>
                    <p className="text-sm text-muted-foreground">Inactive services</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Shield className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{services.length}</p>
                    <p className="text-sm text-muted-foreground">Available services</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Service Categories */}
          {Object.entries(groupedServices).map(([category, categoryServices]) => (
            <div key={category} className="mb-8">
              <h2 className="text-xl font-semibold mb-4 capitalize flex items-center gap-2">
                {category}
                <Badge variant="secondary">{categoryServices.length}</Badge>
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {categoryServices.map((service) => {
                  const IconComponent = serviceIcons[service.id] || Shield;
                  const logoUrl = serviceLogos[service.id];
                  const isActive = service.integration_status === 'active';
                  const isInactive = service.integration_status === 'inactive';
                  const isConnected = isActive || isInactive;
                  
                  // Appliquer des styles différents selon le statut
                  const cardClassName = `service-card hover:shadow-lg transition-shadow ${isInactive ? 'opacity-70' : ''}`;
                  
                  return (
                    <Card key={service.id} className={cardClassName}>
                      <CardHeader className="pb-4">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            {logoUrl ? (
                              <div className={`w-12 h-12 rounded-lg overflow-hidden bg-white flex items-center justify-center shadow-sm ${isInactive ? 'opacity-50' : ''}`}>
                                <img 
                                  src={logoUrl} 
                                  alt={service.name}
                                  className="w-10 h-10 object-contain"
                                />
                              </div>
                            ) : (
                              <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${isInactive ? 'bg-gradient-to-br from-gray-100 to-gray-200' : 'bg-gradient-to-br from-primary/10 to-accent/10'}`}>
                                <IconComponent className={`w-6 h-6 ${isInactive ? 'text-gray-500' : 'text-primary'}`} />
                              </div>
                            )}
                            <div>
                              <CardTitle className="text-lg flex items-center gap-2">
                                {service.name}
                                {isActive && (
                                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                )}
                                {isInactive && (
                                  <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                                )}
                              </CardTitle>
                              <Badge className={getCategoryBadgeColor(service.category)}>
                                {service.category}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </CardHeader>
                      
                      <CardContent>
                        <CardDescription className="mb-4">
                          {service.description}
                        </CardDescription>
                        
                        <div className="space-y-4">
                          <div>
                            <p className="text-sm font-medium text-muted-foreground mb-2">Default permissions:</p>
                            <ul className="text-xs text-muted-foreground space-y-1">
                              {service.default_scopes.slice(0, 3).map((scope, index) => (
                                <li key={index} className="flex items-center gap-2">
                                  <div className="w-1 h-1 bg-primary rounded-full" />
                                  {scope}
                                </li>
                              ))}
                              {service.default_scopes.length > 3 && (
                                <li className="text-xs text-muted-foreground">
                                  +{service.default_scopes.length - 3} more permissions
                                </li>
                              )}
                            </ul>
                          </div>

                          {!isConnected ? (
                            // Not connected service - Connection button
                            <div className="space-y-2">
                              <Button
                                onClick={() => handleConnectService(service.id, service.auth_url, service.default_scopes)}
                                className="w-full"
                                variant="default"
                                disabled={!isOAuthConfigured(service.id)}
                              >
                                <ExternalLink className="w-4 h-4 mr-2" />
                                Connect
                              </Button>
                              {!isOAuthConfigured(service.id) && (
                                <p className="text-xs text-muted-foreground text-center">
                                  ⚠️ OAuth configuration required
                                </p>
                              )}
                            </div>
                          ) : isActive ? (
                            // Active service - Show Settings button
                            <div className="flex gap-2">
                              <Link to="/integrations" className="w-full">
                                <Button
                                  variant="outline"
                                  className="w-full"
                                >
                                  <CheckCircle className="w-4 h-4 mr-2" />
                                  Already connected
                                </Button>
                              </Link>
                            </div>
                          ) : (
                            // Inactive service - Show Reactivate button
                            <Link to="/integrations" className="w-full">
                              <Button
                                variant="secondary"
                                className="w-full"
                              >
                                <AlertCircle className="w-4 h-4 mr-2" />
                                Inactive
                              </Button>
                            </Link>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          ))}

          {/* No results */}
          {filteredServices.length === 0 && (
            <Card className="p-8 text-center">
              <CardContent>
                <Search className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No services found</h3>
                <p className="text-muted-foreground">
                  Try changing your search criteria or browse all categories.
                </p>
              </CardContent>
            </Card>
          )}

          {/* Manage Connections Banner */}
          {totalConnectedCount > 0 && (
            <div className="bg-primary/5 rounded-lg p-6 mb-8 flex flex-col sm:flex-row justify-between items-center gap-4">
              <div>
                <h3 className="font-semibold text-lg">You have {totalConnectedCount} connected service{totalConnectedCount > 1 ? 's' : ''}</h3>
                <p className="text-sm text-muted-foreground">
                  Manage your existing connections, activate or deactivate services as needed.
                </p>
              </div>
              <Link to="/integrations">
                <Button variant="default">
                  Manage my integrations
                </Button>
              </Link>
            </div>
          )}

          {/* Security Notice */}
          <Card className="bg-muted/50 border-muted mt-8">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <Shield className="w-6 h-6 text-primary mt-1" />
                <div>
                  <h3 className="font-semibold mb-2">Security & Privacy</h3>
                  <p className="text-sm text-muted-foreground">
                    All connections use OAuth 2.0 for secure authentication. 
                    Aura never stores your passwords and can only access the specific permissions 
                    you grant. You can revoke access at any time.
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