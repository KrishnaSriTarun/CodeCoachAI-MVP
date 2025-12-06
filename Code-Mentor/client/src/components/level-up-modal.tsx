import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trophy, Sparkles, Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface LevelUpModalProps {
  isOpen: boolean;
  level: number;
  onClose: () => void;
}

export function LevelUpModal({ isOpen, level, onClose }: LevelUpModalProps) {
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShowConfetti(true);
      const timer = setTimeout(() => setShowConfetti(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
      {showConfetti && <Confetti />}
      
      <Card className="w-full max-w-sm p-6 text-center relative overflow-hidden" data-testid="level-up-modal">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/10 to-transparent pointer-events-none" />
        
        <div className="relative z-10 space-y-4">
          <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center mx-auto">
            <Trophy className="h-10 w-10 text-primary" />
          </div>
          
          <div>
            <p className="text-sm text-muted-foreground uppercase tracking-wide">Congratulations!</p>
            <h2 className="text-3xl font-bold mt-1 flex items-center justify-center gap-2">
              Level {level}
              <Sparkles className="h-6 w-6 text-warning" />
            </h2>
          </div>
          
          <p className="text-muted-foreground text-sm">
            You've reached a new milestone! Keep solving problems to level up further.
          </p>
          
          <Button onClick={onClose} className="w-full" data-testid="button-close-level-up">
            Continue Coding
          </Button>
        </div>
      </Card>
    </div>
  );
}

function Confetti() {
  const particles = Array.from({ length: 50 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    delay: Math.random() * 0.5,
    duration: 1 + Math.random() * 2,
    size: 4 + Math.random() * 8,
    color: ['#0070F3', '#22C55E', '#F59E0B', '#8B5CF6'][Math.floor(Math.random() * 4)],
  }));

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden">
      {particles.map((particle) => (
        <div
          key={particle.id}
          className="absolute animate-bounce"
          style={{
            left: `${particle.x}%`,
            top: '-10px',
            width: particle.size,
            height: particle.size,
            backgroundColor: particle.color,
            borderRadius: Math.random() > 0.5 ? '50%' : '0',
            animationDelay: `${particle.delay}s`,
            animationDuration: `${particle.duration}s`,
            transform: `rotate(${Math.random() * 360}deg)`,
          }}
        />
      ))}
    </div>
  );
}
