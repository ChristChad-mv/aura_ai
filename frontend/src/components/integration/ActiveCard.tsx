import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { 
  Shield,
  Clock,
  Settings,
} from "lucide-react";
import IntegrationActionModal from "./IntegrationActionModal";

interface ActiveCardProps {
  integration: {
    id: string;
    service_id: string;
    service_name: string;
    is_active: boolean;
    token_expires_at?: string;
    created_at: string;
    scopes: string[];
  };
  serviceInfo?: {
    id: string;
    category: string;
  };
  IconComponent: React.ComponentType<{ className?: string }>;
  onToggle: (id: string, status: boolean) => Promise<void>;
  onDeactivate: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  getCategoryBadgeColor: (category: string) => string;
}

export const ActiveCard: React.FC<ActiveCardProps> = ({
  integration,
  serviceInfo,
  IconComponent,
  onToggle,
  onDeactivate,
  onDelete,
  getCategoryBadgeColor,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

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

  const tokenStatus = getTokenStatus(integration);

  return (
    <>
      <Card className="integration-card">
        <CardHeader className="pb-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center">
                <IconComponent className="w-6 h-6 text-primary" />
              </div>
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  {integration.service_name}
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                </CardTitle>
                {serviceInfo && (
                  <Badge className={getCategoryBadgeColor(serviceInfo.category)}>
                    {serviceInfo.category}
                  </Badge>
                )}
              </div>
            </div>
            <Switch
              checked={integration.is_active}
              onCheckedChange={() => setIsModalOpen(true)}
            />
          </div>
        </CardHeader>
        
        <CardContent>
          <div className="space-y-4">
            {/* Token Status */}
            <div className="flex items-center gap-2 text-sm">
              <Clock className="w-4 h-4" />
              <span className={`font-medium ${
                tokenStatus.status === 'expired' ? 'text-red-600' :
                tokenStatus.status === 'expiring' ? 'text-yellow-600' :
                'text-green-600'
              }`}>
                {tokenStatus.text}
              </span>
            </div>

            {/* Scopes */}
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-2">Permissions accordées:</p>
              <div className="flex flex-wrap gap-1">
                {integration.scopes.slice(0, 3).map((scope, index) => (
                  <Badge key={index} variant="outline" className="text-xs">
                    {scope}
                  </Badge>
                ))}
                {integration.scopes.length > 3 && (
                  <Badge variant="outline" className="text-xs">
                    +{integration.scopes.length - 3}
                  </Badge>
                )}
              </div>
            </div>

            {/* Connected date */}
            <div className="text-xs text-muted-foreground">
              Connecté le {new Date(integration.created_at).toLocaleDateString()}
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-2">
              <Button variant="outline" size="sm" className="w-full">
                <Settings className="w-4 h-4 mr-2" />
                Paramètres
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <IntegrationActionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        integration={integration}
        onDeactivate={onDeactivate}
        onDelete={onDelete}
      />
    </>
  );
};

export default ActiveCard;