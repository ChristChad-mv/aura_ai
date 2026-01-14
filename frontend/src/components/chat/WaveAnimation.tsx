import { useRef, useEffect } from 'react';
import { motion } from 'framer-motion';

interface WaveAnimationProps {
  isActive: boolean;
  color?: string;
}

export const WaveAnimation = ({ isActive, color = "#4F46E5" }: WaveAnimationProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Configuration de l'animation
  const waveCount = 5;
  const waveSpacing = 10;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    let animationFrameId: number;
    const startTime = Date.now();
    
    // Fonction pour dessiner une vague
    const drawWave = (
      phase: number,
      amplitude: number,
      frequency: number,
      yOffset: number,
      thickness: number,
      opacity: number
    ) => {
      ctx.beginPath();
      ctx.lineWidth = thickness;
      ctx.strokeStyle = `${color}${Math.floor(opacity * 255).toString(16).padStart(2, '0')}`;
      
      for (let x = 0; x < canvas.width; x++) {
        const y = yOffset + amplitude * Math.sin((x * frequency) / 100 + phase);
        if (x === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      
      ctx.stroke();
    };
    
    // Fonction d'animation
    const animate = () => {
      if (!isActive) {
        // Effacer le canvas si inactif
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }
      
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      const elapsed = (Date.now() - startTime) / 1000;
      const centerY = canvas.height / 2;
      
      // Dessiner plusieurs vagues avec des paramètres différents
      for (let i = 0; i < waveCount; i++) {
        const phase = elapsed * (1 + i * 0.2);
        const amplitude = isActive ? 8 + Math.sin(elapsed * 0.5) * 4 : 0;
        const frequency = 5 + i * 0.5;
        const yOffset = centerY + (i - Math.floor(waveCount / 2)) * waveSpacing;
        const thickness = 2 + (waveCount - i) * 0.5;
        const opacity = 0.7 - (i / waveCount) * 0.5;
        
        drawWave(phase, amplitude, frequency, yOffset, thickness, opacity);
      }
      
      animationFrameId = requestAnimationFrame(animate);
    };
    
    // Ajuster la taille du canvas
    const resizeCanvas = () => {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
    };
    
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
    
    // Démarrer l'animation
    animate();
    
    // Nettoyer
    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, [isActive, color]);
  
  return (
    <motion.div
      className="w-full h-40 flex items-center justify-center"
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ 
        opacity: isActive ? 1 : 0.5,
        scale: isActive ? 1 : 0.8
      }}
      transition={{ duration: 0.4 }}
    >
      <canvas 
        ref={canvasRef} 
        className="w-full h-full" 
        style={{ maxWidth: '500px' }}
      />
    </motion.div>
  );
};