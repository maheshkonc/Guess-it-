import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarDisplayProps {
  currentLevel: number;
  maxLevel?: number;
  size?: "sm" | "md" | "lg";
  showPulse?: boolean;
}

const sizeClasses = {
  sm: "w-4 h-4",
  md: "w-6 h-6",
  lg: "w-8 h-8",
};

export function StarDisplay({
  currentLevel,
  maxLevel = 10,
  size = "md",
  showPulse = false,
}: StarDisplayProps) {
  return (
    <div className="flex gap-0.5" data-testid="star-display">
      {Array.from({ length: maxLevel }, (_, i) => {
        const starNumber = i + 1;
        const isFilled = starNumber <= currentLevel;
        const isCurrent = starNumber === currentLevel && showPulse;

        return (
          <Star
            key={i}
            className={cn(
              sizeClasses[size],
              "transition-all duration-300",
              isFilled
                ? "fill-amber-400 text-amber-400"
                : "fill-transparent text-muted-foreground/40",
              isCurrent && "animate-pulse drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]"
            )}
            data-testid={`star-${starNumber}`}
          />
        );
      })}
    </div>
  );
}

export function StarBadge({ level }: { level: number }) {
  return (
    <div
      className="flex items-center gap-1 bg-gradient-to-r from-amber-500 to-orange-500 text-white px-2 py-1 rounded-full text-sm font-semibold shadow-md"
      data-testid="star-badge"
    >
      <Star className="w-4 h-4 fill-white" />
      <span>{level}</span>
    </div>
  );
}
