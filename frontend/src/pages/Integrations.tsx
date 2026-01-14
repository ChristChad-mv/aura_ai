import { useEffect, useState } from "react";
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
  Loader2,
  Settings,
  Trash2,
  ExternalLink,
  Clock,
  Info
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useIntegrations } from "@/hooks/useIntegrations";
import { Link } from "react-router-dom";
import ActiveCard from "@/components/integration/ActiveCard";
import InactiveCard from "@/components/integration/InactiveCard";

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
    integrations,
    isLoading,
    error,
    toggleIntegration,
    deactivateIntegration,
    deleteIntegration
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

  const handleToggleConnection = async (integrationId: string, currentStatus: boolean) => {
    try {
      await toggleIntegration(integrationId, !currentStatus);
      
      toast({
        title: currentStatus ? "Service Désactivé" : "Service Activé",
        description: `La connexion a été ${currentStatus ? 'désactivée' : 'activée'} avec succès`,
      });
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Échec de la modification de la connexion",
        variant: "destructive",
      });
    }
  };

  const handleDeactivateIntegration = async (integrationId: string) => {
    try {
      await deactivateIntegration(integrationId);
      
      toast({
        title: "Service Désactivé",
        description: "Le service a été désactivé avec succès. Vous pouvez le réactiver à tout moment.",
      });
    } catch (err) {
      toast({
        title: "Erreur",
        description: err instanceof Error ? err.message : "Échec de la désactivation du service",
        variant: "destructive",
      });
    }
  };

  const handleDeleteIntegration = async (integrationId: string) => {
    try {
      await deleteIntegration(integrationId);
      
      toast({
        title: "Intégration Supprimée",
        description: "L'intégration a été supprimée avec succès. Vous devrez vous reconnecter pour utiliser ce service.",
      });
    } catch (err) {
      toast({
        title: "Erreur",
        description: err instanceof Error ? err.message : "Échec de la suppression de l'intégration",
        variant: "destructive",
      });
    }
  };

  const getServiceInfo = (serviceId: string) => {
    return services.find(s => s.id === serviceId);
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

  const getTokenStatus = (integration: any) => {
    if (!integration.token_expires_at) return { status: "valid", text: "Permanent" };
    
    const expiresAt = new Date(integration.token_expires_at);
    const now = new Date();
    const hoursUntilExpiry = (expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60);
    
    if (hoursUntilExpiry < 0) {
      return { status: "expired", text: "Expiré" };
    } else if (hoursUntilExpiry < 24) {
      return { status: "expiring", text: `Expire dans ${Math.round(hoursUntilExpiry)}h` };
    } else {
      return { status: "valid", text: `Expire le ${expiresAt.toLocaleDateString()}` };
    }
  };

  if (isLoading) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // Filtrer pour ne montrer que les intégrations actives
  const activeIntegrations = integrations.filter(integration => integration.is_active);
  const inactiveIntegrations = integrations.filter(integration => !integration.is_active);

  return (
    <div className="w-full h-full">
      {/* Header section - Fixed at top */}
      <div className="p-6 pb-4 bg-background/80 backdrop-blur sticky top-0 z-10">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold mb-2">Mes Intégrations</h1>
            <p className="text-muted-foreground text-lg">
              Gérez vos services connectés et leurs paramètres.
            </p>
          </div>
          
          <Link to="/marketplace">
            <Button variant="outline">
              <ExternalLink className="w-4 h-4 mr-2" />
              Découvrir plus de services
            </Button>
          </Link>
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
                    <p className="text-2xl font-bold">{activeIntegrations.length}</p>
                    <p className="text-sm text-muted-foreground">Actives</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                    <AlertCircle className="w-5 h-5 text-gray-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{inactiveIntegrations.length}</p>
                    <p className="text-sm text-muted-foreground">Inactives</p>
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
                    <p className="text-2xl font-bold">{integrations.length}</p>
                    <p className="text-sm text-muted-foreground">Total</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* No integrations message */}
          {integrations.length === 0 && (
            <Card className="p-8 text-center">
              <CardContent>
                <ExternalLink className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">Aucun service connecté</h3>
                <p className="text-muted-foreground mb-4">
                  Vous n'avez encore connecté aucun service. Découvrez notre marketplace pour commencer.
                </p>
                <Link to="/marketplace">
                  <Button>
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Découvrir les services
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}

          {/* Active Integrations */}
          {activeIntegrations.length > 0 && (
            <div className="mb-8">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                Services Actifs
                <Badge variant="default">{activeIntegrations.length}</Badge>
              </h2>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {activeIntegrations.map((integration) => {
                  const serviceInfo = getServiceInfo(integration.service_id);
                  const IconComponent = serviceIcons[integration.service_id] || Shield;
                  const tokenStatus = getTokenStatus(integration);
                  
                  return (
                    <ActiveCard
                      key={integration.id}
                      integration={integration}
                      serviceInfo={serviceInfo}
                      IconComponent={IconComponent}
                      onToggle={handleToggleConnection}
                      onDeactivate={handleDeactivateIntegration}
                      onDelete={handleDeleteIntegration}
                      getCategoryBadgeColor={getCategoryBadgeColor}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* Inactive Integrations */}
          {inactiveIntegrations.length > 0 && (
            <div className="mb-8">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                Services Inactifs
                <Badge variant="secondary">{inactiveIntegrations.length}</Badge>
              </h2>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {inactiveIntegrations.map((integration) => {
                  const serviceInfo = getServiceInfo(integration.service_id);
                  const IconComponent = serviceIcons[integration.service_id] || Shield;
                  
                  return (
                    <InactiveCard
                      key={integration.id}
                      integration={integration}
                      serviceInfo={serviceInfo}
                      IconComponent={IconComponent}
                      onToggle={handleToggleConnection}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* Security Notice */}
          {integrations.length > 0 && (
            <Card className="bg-muted/50 border-muted">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <Shield className="w-6 h-6 text-primary mt-1" />
                  <div>
                    <h3 className="font-semibold mb-2">Gestion des Accès</h3>
                    <p className="text-sm text-muted-foreground">
                      Vous pouvez révoquer l'accès à tout moment en désactivant un service ou en supprimant 
                      complètement la connexion. Pour une sécurité maximale, vous pouvez également révoquer 
                      les permissions directement depuis les paramètres de chaque service.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}