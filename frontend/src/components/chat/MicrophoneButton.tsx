import { useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

type MicState = "idle" | "listening" | "thinking";

interface MicrophoneButtonProps {
  state: MicState;
  onToggle: () => void;
  className?: string;
  isConnected?: boolean;
}

export function MicrophoneButton({ 
  state, 
  onToggle, 
  className,
  isConnected = true
}: MicrophoneButtonProps) {
  // Generate pulse animation rings when listening
  const renderPulseRings = () => {
    if (state !== "listening") return null;
    
    return (
      <div className="absolute inset-0 z-0">
        {[1, 2, 3].map((i) => (
          <motion.div
            key={i}
            className="absolute inset-0 rounded-full border-2 border-red-500"
            initial={{ opacity: 0.6, scale: 1 }}
            animate={{ 
              opacity: 0, 
              scale: 1 + (i * 0.3),
            }}
            transition={{
              duration: 2,
              ease: "easeOut",
              delay: i * 0.4,
              repeat: Infinity,
              repeatType: "loop"
            }}
          />
        ))}
      </div>
    );
  };
  
  const getStateClasses = () => {
    switch (state) {
      case "listening":
        return "bg-red-500 hover:bg-red-600 shadow-lg shadow-red-500/20";
      case "thinking":
        return "bg-amber-500 hover:bg-amber-600 shadow-md shadow-amber-500/10";
      default:
        return "bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 shadow-lg shadow-indigo-500/30";
    }
  };

  const getStateText = () => {
    if (!isConnected) {
      return "Connecting...";
    }
    
    switch (state) {
      case "listening":
        return "Tap to stop";
      case "thinking":
        return "Processing...";
      default:
        return "Tap to speak";
    }
  };
  
  const renderThinkingDots = () => {
    if (state !== "thinking") return null;
    
    return (
      <div className="flex gap-1 mt-1">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="w-1.5 h-1.5 bg-amber-500 rounded-full"
            initial={{ y: 0 }}
            animate={{ y: [-2, 2, -2] }}
            transition={{
              duration: 0.8,
              ease: "easeInOut",
              delay: i * 0.2,
              repeat: Infinity
            }}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="flex flex-col items-center gap-3 relative">
      <div className="relative">
        {renderPulseRings()}
        <Button
          onClick={onToggle}
          className={cn(
            "w-16 h-16 rounded-full p-0 transition-all duration-300 hover:scale-105 relative z-10",
            getStateClasses(),
            className
          )}
          disabled={state === "thinking" || !isConnected}
        >
          {state === "listening" ? (
            <MicOff className="w-6 h-6 text-white" />
          ) : (
            <Mic className="w-6 h-6 text-white" />
          )}
          
          {state === "thinking" && (
            <motion.div 
              className="absolute inset-0 rounded-full bg-current opacity-20"
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            />
          )}
        </Button>
      </div>
      
      <div className="flex flex-col items-center gap-1 min-h-[2rem]">
        <p className="text-sm text-muted-foreground font-medium">
          {getStateText()}
        </p>
        {renderThinkingDots()}
      </div>
    </div>
  );
}