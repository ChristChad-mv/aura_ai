import { useEffect } from "react";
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
  AlertCircle,
  Loader2
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useIntegrations } from "@/hooks/useIntegrations";

// Map des icônes par service
const serviceIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  "gmail": Mail,
  "google-calendar": Calendar,
  "google-photos": ImageIcon,
  "google-drive": FileText,
  "spotify": Music,
  "google-maps": MapPin,
};

export default function Integrations() {
  const { toast } = useToast();
  const {
    services,
    integrations, // Utiliser 'integrations' au lieu de 'activeIntegrations'
    isLoading,
    error,
    toggleIntegration,
    isServiceConnected
  } = useIntegrations();

  // Gestion des erreurs
  useEffect(() => {
    if (error) {
      toast({
        title: "Error",
        description: error,
        variant: "destructive",
      });
    }
  }, [error, toast]);

  const handleToggleConnection = async (serviceId: string) => {
    try {
      const integration = integrations.find(i => i.service_id === serviceId);
      const serviceName = services.find(s => s.id === serviceId)?.name;
      
      if (integration) {
        // Si l'intégration existe, on peut la désactiver/activer
        await toggleIntegration(integration.id, !integration.is_active);
        
        toast({
          title: integration.is_active ? "Service Disconnected" : "Service Connected",
          description: `Successfully ${integration.is_active ? 'disconnected from' : 'connected to'} ${serviceName}`,
        });
      } else {
        // Si pas d'intégration, on devrait rediriger vers OAuth (à implémenter plus tard)
        toast({
          title: "OAuth Integration",
          description: `OAuth connection for ${serviceName} will be implemented soon`,
          variant: "default",
        });
      }
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to toggle service connection",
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
      default:
        return "bg-gray-100 text-gray-700 dark:bg-gray-900 dark:text-gray-300";
    }
  };

  // Grouper les services par catégorie
  const groupedServices = services.reduce((acc, service) => {
    if (!acc[service.category]) {
      acc[service.category] = [];
    }
    acc[service.category].push(service);
    return acc;
  }, {} as Record<string, typeof services>);

  if (isLoading) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // Filtrer les intégrations actives pour les stats
  const activeIntegrations = integrations.filter(integration => integration.is_active);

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
                    <p className="text-2xl font-bold">{activeIntegrations.length}</p>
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
                    <p className="text-2xl font-bold">{services.length}</p>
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
          {Object.entries(groupedServices).map(([category, categoryServices]) => (
            <div key={category} className="mb-8">
              <h2 className="text-xl font-semibold mb-4 capitalize">{category}</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {categoryServices.map((service) => {
                  const IconComponent = serviceIcons[service.id] || Shield;
                  return (
                    <Card key={service.id} className="integration-card">
                      <CardHeader className="pb-4">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center">
                              <IconComponent className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                              <CardTitle className="text-lg">{service.name}</CardTitle>
                              <Badge className={getCategoryBadgeColor(service.category)}>
                                {service.category}
                              </Badge>
                            </div>
                          </div>
                          <Switch
                            checked={isServiceConnected(service.id)}
                            onCheckedChange={() => handleToggleConnection(service.id)}
                          />
                        </div>
                      </CardHeader>
                      
                      <CardContent>
                        <CardDescription className="mb-4">
                          {service.description}
                        </CardDescription>
                        
                        <div className="space-y-2">
                          <p className="text-sm font-medium text-muted-foreground">Permissions:</p>
                          <ul className="text-xs text-muted-foreground space-y-1">
                            {service.default_scopes.map((scope, index) => (
                              <li key={index} className="flex items-center gap-2">
                                <div className="w-1 h-1 bg-primary rounded-full" />
                                {scope}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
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