import { Navigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useEffect, useState } from 'react';

export function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    // Laisser un petit délai pour que l'auth se charge
    const timer = setTimeout(() => {
      setIsChecking(false);
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  // Pendant le délai initial, afficher un mini loader
  if (isChecking) {
    return (
      <div className="h-screen w-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-primary" />
      </div>
    );
  }

  // Après le délai, rediriger si pas d'utilisateur
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}