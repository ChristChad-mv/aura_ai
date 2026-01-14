import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";

export default function OAuthCallback() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { updateSession } = useAuth();

  useEffect(() => {
    const handleCallback = async () => {
      const access_token = searchParams.get("access_token");
      const refresh_token = searchParams.get("refresh_token");
      const error = searchParams.get("error");

      if (error) {
        toast({
          title: "Authentication Error",
          description: error,
          variant: "destructive",
        });
        navigate("/login");
        return;
      }

      if (!access_token) {
        toast({
          title: "Authentication Error",
          description: "No access token received",
          variant: "destructive",
        });
        navigate("/login");
        return;
      }

      try {
        // Valider la session avec notre backend
        const response = await fetch("/api/v1/auth/flow/validate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            access_token,
            refresh_token,
          }),
          credentials: "include",
        });

        if (!response.ok) {
          throw new Error("Failed to validate session");
        }

        // Mettre à jour le contexte d'authentification avec le nouveau token
        await updateSession(access_token, refresh_token);

        toast({
          title: "Authentication Successful",
          description: "You have been successfully authenticated!",
        });

        // La redirection sera gérée par AuthContext
      } catch (err) {
        console.error("Error during OAuth callback:", err);
        toast({
          title: "Authentication Error",
          description: err instanceof Error ? err.message : "Failed to complete authentication",
          variant: "destructive",
        });
        navigate("/login");
      }
    };

    handleCallback();
  }, [searchParams, navigate, toast, updateSession]);

  return (
    <div className="h-screen w-screen flex items-center justify-center">
      <div className="text-center">
        <h2 className="text-2xl font-semibold mb-2">Finalizing Authentication...</h2>
        <p className="text-muted-foreground">Please wait while we complete the setup.</p>
      </div>
    </div>
  );
}