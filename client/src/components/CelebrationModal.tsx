import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Star, PartyPopper } from "lucide-react";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";

interface CelebrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  newLevel: number;
  showTitle: string;
  isMaxLevel?: boolean;
}

function Confetti() {
  const [particles, setParticles] = useState<
    Array<{ id: number; x: number; color: string; delay: number }>
  >([]);

  useEffect(() => {
    const colors = ["#fbbf24", "#f97316", "#ef4444", "#8b5cf6", "#3b82f6", "#10b981"];
    const newParticles = Array.from({ length: 50 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      color: colors[Math.floor(Math.random() * colors.length)],
      delay: Math.random() * 0.5,
    }));
    setParticles(newParticles);
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute w-3 h-3 rounded-sm"
          style={{
            left: `${p.x}%`,
            top: "-10px",
            backgroundColor: p.color,
          }}
          initial={{ y: -20, rotate: 0, opacity: 1 }}
          animate={{
            y: 500,
            rotate: 360 + Math.random() * 360,
            opacity: 0,
          }}
          transition={{
            duration: 2 + Math.random(),
            delay: p.delay,
            ease: "easeOut",
          }}
        />
      ))}
    </div>
  );
}

export function CelebrationModal({
  isOpen,
  onClose,
  newLevel,
  showTitle,
  isMaxLevel = false,
}: CelebrationModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        className="sm:max-w-md overflow-hidden"
        data-testid="modal-celebration"
      >
        <Confetti />

        <div className="flex flex-col items-center py-8 relative z-10">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", damping: 10, stiffness: 200 }}
            className="mb-6"
          >
            <PartyPopper className="w-16 h-16 text-amber-500" />
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="font-display font-extrabold text-3xl mb-4 text-center"
          >
            Level Up!
          </motion.h2>

          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.4, type: "spring" }}
            className="flex items-center gap-3 mb-4"
          >
            <div className="flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 shadow-lg shadow-amber-500/30">
              <Star className="w-10 h-10 fill-white text-white" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="text-center"
          >
            <span
              className="font-display font-extrabold text-6xl bg-gradient-to-r from-amber-500 to-orange-500 bg-clip-text text-transparent"
              data-testid="text-new-level"
            >
              {newLevel}
            </span>
            <p className="text-muted-foreground mt-2">
              Star Level for <span className="font-semibold">{showTitle}</span>
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="mt-8"
          >
            <Button onClick={onClose} size="lg" data-testid="button-continue">
              {isMaxLevel ? "Complete!" : "Next Level"}
            </Button>
          </motion.div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
