import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { 
  CheckCircle,
  Info
} from "lucide-react";

interface InactiveCardProps {
  integration: {
    id: string;
    service_id: string;
    service_name: string;
    is_active: boolean;
    updated_at: string;
  };
  serviceInfo?: {
    id: string;
    category: string;
  };
  IconComponent: React.ComponentType<{ className?: string }>;
  onToggle: (id: string, status: boolean) => Promise<void>;
}

export const InactiveCard: React.FC<InactiveCardProps> = ({
  integration,
  serviceInfo,
  IconComponent,
  onToggle,
}) => {
  return (
    <Card className="integration-card opacity-60">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
              <IconComponent className="w-6 h-6 text-gray-500" />
            </div>
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                {integration.service_name}
                <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
              </CardTitle>
              {serviceInfo && (
                <Badge variant="outline" className="text-gray-500">
                  {serviceInfo.category}
                </Badge>
              )}
            </div>
          </div>
          <Switch
            checked={integration.is_active}
            onCheckedChange={() => onToggle(integration.id, integration.is_active)}
          />
        </div>
      </CardHeader>
      
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Info className="w-4 h-4" />
            <span>Service désactivé</span>
          </div>

          <div className="text-xs text-muted-foreground">
            Dernière activité le {new Date(integration.updated_at).toLocaleDateString()}
          </div>

          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => onToggle(integration.id, integration.is_active)}
          >
            <CheckCircle className="w-4 h-4 mr-2" />
            Réactiver
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default InactiveCard;