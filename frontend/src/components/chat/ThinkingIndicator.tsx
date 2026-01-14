import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * ThinkingIndicator Component
 * 
 * Displays an animated "thinking" indicator while the AI agent processes a response.
 * Features:
 * - Animated avatar with pulse effect
 * - Three animated dots that bounce in sequence
 * - Gradient styling matching agent's theme
 * - Smooth fade-in/fade-out animations
 * 
 * @returns Animated thinking indicator
 */
export function ThinkingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3 }}
      className="flex gap-3 items-start"
    >
      {/* Avatar with pulse animation */}
      <motion.div
        className={cn(
          "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 shadow-md",
          "bg-gradient-to-br from-blue-500 to-cyan-600"
        )}
        animate={{
          scale: [1, 1.1, 1],
        }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      >
        <Sparkles className="w-4 h-4 text-white" />
      </motion.div>

      {/* Thinking bubble with animated dots */}
      <div className={cn(
        "rounded-2xl py-3 px-4 shadow-sm rounded-tl-md",
        "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
      )}>
        <div className="flex items-center gap-1">
          <span className="text-sm text-gray-600 dark:text-gray-400 mr-2">
            Thinking
          </span>
          <div className="flex gap-1">
            {[0, 1, 2].map((index) => (
              <motion.div
                key={index}
                className="w-2 h-2 rounded-full bg-gradient-to-r from-blue-500 to-cyan-600"
                animate={{
                  y: [0, -8, 0],
                  opacity: [0.5, 1, 0.5],
                }}
                transition={{
                  duration: 0.8,
                  repeat: Infinity,
                  delay: index * 0.15,
                  ease: "easeInOut",
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
