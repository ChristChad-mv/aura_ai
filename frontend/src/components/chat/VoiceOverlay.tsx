import { motion } from 'framer-motion';
import { Button } from "@/components/ui/button";
import { MicOff } from 'lucide-react';

interface VoiceOverlayProps {
  isActive: boolean;
  isAgentSpeaking: boolean;
  onClose: () => void;
}

export const VoiceOverlay = ({ isActive, isAgentSpeaking, onClose }: VoiceOverlayProps) => {
  if (!isActive) return null;
  
  return (
    <motion.div 
      className="fixed inset-0 bg-background/95 backdrop-blur-sm z-50 flex flex-col items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="flex-1 flex items-center justify-center w-full">
        <div className="text-center">
          {/* Boule animée avec bordure floue qui bouge uniquement quand l'agent parle */}
          <motion.div 
            className="w-40 h-40 mx-auto relative"
            animate={{ scale: isAgentSpeaking ? [1, 1.05, 1] : 1 }}
            transition={{ 
              repeat: isAgentSpeaking ? Infinity : 0, 
              duration: 1.5
            }}
          >
            {/* Cercle principal */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 flex items-center justify-center shadow-lg">
              {/* Icone du microphone au centre */}
              <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
                <span className="text-white text-2xl">🎙️</span>
              </div>
            </div>
            
            {/* Effet de pulsation quand l'agent parle */}
            {isAgentSpeaking && (
              <>
                <motion.div 
                  className="absolute inset-0 rounded-full bg-indigo-500/30"
                  animate={{ 
                    scale: [1, 1.2, 1],
                    opacity: [0.7, 0.5, 0.7]
                  }}
                  transition={{ 
                    repeat: Infinity, 
                    duration: 2,
                    ease: "easeInOut"
                  }}
                />
                <motion.div 
                  className="absolute inset-0 rounded-full bg-purple-500/20"
                  animate={{ 
                    scale: [1, 1.35, 1],
                    opacity: [0.5, 0.2, 0.5]
                  }}
                  transition={{ 
                    repeat: Infinity, 
                    duration: 2.5,
                    ease: "easeInOut",
                    delay: 0.3
                  }}
                />
              </>
            )}
          </motion.div>
        </div>
      </div>
      
      {/* Bouton de contrôle en bas */}
      <div className="pb-12 fixed bottom-0 w-full flex justify-center">
        <Button
          onClick={onClose}
          size="lg"
          className="rounded-full w-16 h-16 bg-red-600 hover:bg-red-700 shadow-lg"
        >
          <MicOff className="h-8 w-8 text-white" />
        </Button>
      </div>
    </motion.div>
  );
};