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
  CheckCircle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useIntegrations } from "@/hooks/useIntegrations";
import { useAuth } from "@/context/AuthContext";

const CLIENT_IDS: Record<string, string> = {
  gmail: import.meta.env.VITE_GOOGLE_CLIENT_ID,
  google_calendar: import.meta.env.VITE_GOOGLE_CLIENT_ID,
  google_drive: import.meta.env.VITE_GOOGLE_CLIENT_ID,
  spotify: import.meta.env.VITE_SPOTIFY_CLIENT_ID,
  outlook: import.meta.env.VITE_MICROSOFT_CLIENT_ID,
  notion: import.meta.env.VITE_NOTION_CLIENT_ID,
};

// Map des icônes par service
const serviceIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  "gmail": Mail,
  "google-calendar": Calendar,
  "google-photos": ImageIcon,
  "google-drive": FileText,
  "spotify": Music,
  "google-maps": MapPin,
};

export default function Marketplace() {
  const { toast } = useToast();
  const {
    services,
    isLoading,
    error,
    isServiceConnected
  } = useIntegrations();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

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
      const clientId = CLIENT_IDS[serviceId]
      if (!clientId) throw new Error(`Missing client_id for ${serviceId}`);
      
      const state = user.id;
      const redirect = `${import.meta.env.VITE_API_BASE_URL}/api/v1/oauth/callback/${serviceId}`;
  
      // Scopes par défaut
      let scope = defaultScopes.join(" ");
  
      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirect,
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
      }
      
      if (serviceId === "google_drive") {
        params.set("scope", "https://www.googleapis.com/auth/drive");
        params.append("access_type", "offline");
        params.append("prompt", "consent");
      }
      
  
      console.log(serviceId, authUrl, params.toString());
  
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

  // Filtrer les services selon la recherche et la catégorie
  const filteredServices = services.filter(service => {
    const matchesSearch = service.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         service.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || service.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Grouper les services par catégorie
  const groupedServices = filteredServices.reduce((acc, service) => {
    if (!acc[service.category]) {
      acc[service.category] = [];
    }
    acc[service.category].push(service);
    return acc;
  }, {} as Record<string, typeof services>);

  // Obtenir les catégories uniques
  const categories = [...new Set(services.map(s => s.category))];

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
              Découvrez et connectez de nouveaux services pour enrichir les capacités de votre assistant IA.
            </p>
          </div>

          {/* Search and Filter */}
          <div className="flex flex-col sm:flex-row gap-4 max-w-2xl">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher un service..."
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
                <option value="all">Toutes les catégories</option>
                {categories.map(category => (
                  <option key={category} value={category}>
                    {category.charAt(0).toUpperCase() + category.slice(1)}
                  </option>
                ))}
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
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Shield className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{services.length}</p>
                    <p className="text-sm text-muted-foreground">Services disponibles</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center">
                    <CheckCircle className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{services.filter(s => isServiceConnected(s.id)).length}</p>
                    <p className="text-sm text-muted-foreground">Déjà connectés</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                    <ExternalLink className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">OAuth 2.0</p>
                    <p className="text-sm text-muted-foreground">Sécurisé</p>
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
                  const isConnected = isServiceConnected(service.id);
                  
                  return (
                    <Card key={service.id} className="service-card hover:shadow-lg transition-shadow">
                      <CardHeader className="pb-4">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center">
                              <IconComponent className="w-6 h-6 text-primary" />
                            </div>
                            <div>
                              <CardTitle className="text-lg flex items-center gap-2">
                                {service.name}
                                {isConnected && (
                                  <CheckCircle className="w-4 h-4 text-green-500" />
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
                            <p className="text-sm font-medium text-muted-foreground mb-2">Permissions par défaut:</p>
                            <ul className="text-xs text-muted-foreground space-y-1">
                              {service.default_scopes.slice(0, 3).map((scope, index) => (
                                <li key={index} className="flex items-center gap-2">
                                  <div className="w-1 h-1 bg-primary rounded-full" />
                                  {scope}
                                </li>
                              ))}
                              {service.default_scopes.length > 3 && (
                                <li className="text-xs text-muted-foreground">
                                  +{service.default_scopes.length - 3} autres permissions
                                </li>
                              )}
                            </ul>
                          </div>

                          <Button
                            onClick={() => handleConnectService(service.id, service.auth_url, service.default_scopes)}
                            disabled={isConnected}
                            className="w-full"
                            variant={isConnected ? "outline" : "default"}
                          >
                            {isConnected ? (
                              <>
                                <CheckCircle className="w-4 h-4 mr-2" />
                                Connecté
                              </>
                            ) : (
                              <>
                                <ExternalLink className="w-4 h-4 mr-2" />
                                Connecter
                              </>
                            )}
                          </Button>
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
                <h3 className="text-lg font-semibold mb-2">Aucun service trouvé</h3>
                <p className="text-muted-foreground">
                  Essayez de modifier vos critères de recherche ou parcourez toutes les catégories.
                </p>
              </CardContent>
            </Card>
          )}

          {/* Security Notice */}
          <Card className="bg-muted/50 border-muted mt-8">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <Shield className="w-6 h-6 text-primary mt-1" />
                <div>
                  <h3 className="font-semibold mb-2">Sécurité & Confidentialité</h3>
                  <p className="text-sm text-muted-foreground">
                    Toutes les connexions utilisent OAuth 2.0 pour une authentification sécurisée. 
                    Aura ne stocke jamais vos mots de passe et ne peut accéder qu'aux permissions 
                    spécifiques que vous accordez. Vous pouvez révoquer l'accès à tout moment.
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