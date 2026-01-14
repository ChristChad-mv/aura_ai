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
          <CardTitle className="text-2xl">Integration Successful!</CardTitle>
          <CardDescription className="text-lg">
            {displayName} has been successfully connected to your Aura AI account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="mb-6">
            You can now use Aura AI to manage this service.
          </p>
          <Button 
            className="w-full" 
            onClick={handleContinue}
            size="lg"
          >
            Continue
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default AuthSuccess;