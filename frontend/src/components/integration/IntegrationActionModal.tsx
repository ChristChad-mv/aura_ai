import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { AlertCircle, Trash2, PowerOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface IntegrationActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  integration: {
    id: string;
    service_id: string;
    service_name: string;
  } | null;
  onDeactivate: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const IntegrationActionModal: React.FC<IntegrationActionModalProps> = ({
  isOpen,
  onClose,
  integration,
  onDeactivate,
  onDelete,
}) => {
  const [isLoading, setIsLoading] = React.useState<string | null>(null);

  const handleDeactivate = async () => {
    if (!integration) return;
    
    setIsLoading("deactivate");
    try {
      await onDeactivate(integration.id);
      onClose();
    } catch (error) {
      console.error("Error deactivating integration:", error);
    } finally {
      setIsLoading(null);
    }
  };

  const handleDelete = async () => {
    if (!integration) return;
    
    setIsLoading("delete");
    try {
      await onDelete(integration.id);
      onClose();
    } catch (error) {
      console.error("Error deleting integration:", error);
    } finally {
      setIsLoading(null);
    }
  };

  if (!integration) return null;

  return (
    <Dialog open={isOpen} onOpenChange={() => !isLoading && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Gérer l'intégration
            <Badge variant="outline" className="ml-2">
              {integration.service_name}
            </Badge>
          </DialogTitle>
          <DialogDescription>
            Choisissez une action pour cette intégration
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="deactivate" className="mt-4">
          <TabsList className="grid grid-cols-2">
            <TabsTrigger value="deactivate">Désactiver</TabsTrigger>
            <TabsTrigger value="delete">Supprimer</TabsTrigger>
          </TabsList>
          
          <TabsContent value="deactivate" className="mt-4">
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="bg-yellow-50 p-2 rounded-full">
                  <PowerOff className="h-5 w-5 text-yellow-600" />
                </div>
                <div>
                  <h4 className="font-medium">Désactiver temporairement</h4>
                  <p className="text-sm text-muted-foreground mt-1">
                    Le service sera désactivé mais vos données et autorisations seront conservées.
                    Vous pourrez réactiver cette intégration à tout moment.
                  </p>
                </div>
              </div>
              
              <div className="flex justify-end gap-3 mt-6">
                <Button variant="outline" onClick={onClose} disabled={isLoading === "deactivate"}>
                  Annuler
                </Button>
                <Button 
                  variant="default" 
                  onClick={handleDeactivate}
                  disabled={isLoading === "deactivate"}
                  className="bg-yellow-600 hover:bg-yellow-700"
                >
                  {isLoading === "deactivate" ? "Désactivation..." : "Désactiver"}
                </Button>
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="delete" className="mt-4">
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="bg-red-50 p-2 rounded-full">
                  <AlertCircle className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <h4 className="font-medium">Supprimer définitivement</h4>
                  <p className="text-sm text-muted-foreground mt-1">
                    Cette action supprimera complètement cette intégration et révoquera toutes les autorisations.
                    Pour vous reconnecter à ce service, vous devrez refaire le processus d'autorisation.
                  </p>
                </div>
              </div>
              
              <div className="flex justify-end gap-3 mt-6">
                <Button variant="outline" onClick={onClose} disabled={isLoading === "delete"}>
                  Annuler
                </Button>
                <Button 
                  variant="destructive" 
                  onClick={handleDelete}
                  disabled={isLoading === "delete"}
                >
                  {isLoading === "delete" ? "Suppression..." : "Supprimer définitivement"}
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default IntegrationActionModal;