import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircleIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const AuthError: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const errorMessage = searchParams.get('message') || 'An error occurred during service integration';
  
  const handleReturn = () => {
    navigate('/marketplace');
  };

  return (
    <div className="container flex h-screen items-center justify-center">
      <Card className="w-full max-w-md mx-auto text-center">
        <CardHeader>
          <div className="flex justify-center mb-4">
            <AlertCircleIcon className="h-16 w-16 text-red-500" />
          </div>
          <CardTitle className="text-2xl">Integration Failed</CardTitle>
        </CardHeader>
        <CardContent>
          <CardDescription className="text-base mb-6">
            {errorMessage}
          </CardDescription>
          <Button 
            className="w-full" 
            onClick={handleReturn}
            size="lg"
          >
            Return to Marketplace
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default AuthError;