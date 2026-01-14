import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircleIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

// Mapping des noms de services pour un affichage plus convivial
const serviceNames: Record<string, string> = {
  'gmail': 'Gmail',
  'google_calendar': 'Google Calendar',
  'google_drive': 'Google Drive',
  'microsoft_outlook': 'Microsoft Outlook',
  'microsoft_onedrive': 'Microsoft OneDrive',
  'notion': 'Notion'
};

const AuthSuccess: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const service = searchParams.get('service') || '';

  const displayName = serviceNames[service] || service;

  // Redirection vers le marketplace ou le tableau de bord
  const handleContinue = () => {
    navigate('/marketplace');
  };

  return (
    <div className="container flex h-screen items-center justify-center">
      <Card className="w-full max-w-md mx-auto text-center">
        <CardHeader>
          <div className="flex justify-center mb-4">
            <CheckCircleIcon className="h-16 w-16 text-green-500" />
          </div>
          <CardTitle className="text-2xl">Intégration réussie !</CardTitle>
          <CardDescription className="text-lg">
            {displayName} a été connecté avec succès à votre compte Aura AI.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="mb-6">
            Vous pouvez maintenant utiliser Aura AI pour gérer ce service.
          </p>
          <Button 
            className="w-full" 
            onClick={handleContinue}
            size="lg"
          >
            Continuer
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default AuthSuccess;