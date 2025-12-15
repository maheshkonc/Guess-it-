import { Card } from "@/components/ui/card";
import {
  Crown,
  Trophy,
  Star,
  Flame,
  Zap,
  Award,
  Medal,
  Target,
  Shield,
  Lock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Badge as BadgeType } from "@shared/schema";

interface BadgeCardProps {
  badge: BadgeType;
  isEarned: boolean;
}

const iconMap: Record<string, typeof Crown> = {
  crown: Crown,
  trophy: Trophy,
  star: Star,
  flame: Flame,
  zap: Zap,
  award: Award,
  medal: Medal,
  target: Target,
  shield: Shield,
};

const rarityStyles: Record<string, string> = {
  bronze: "from-amber-600 to-amber-800 ring-amber-600/50",
  silver: "from-gray-300 to-gray-500 ring-gray-400/50",
  gold: "from-yellow-400 to-amber-500 ring-yellow-400/50",
};

const rarityGlow: Record<string, string> = {
  bronze: "",
  silver: "shadow-[0_0_15px_rgba(156,163,175,0.4)]",
  gold: "shadow-[0_0_20px_rgba(251,191,36,0.5)]",
};

export function BadgeCard({ badge, isEarned }: BadgeCardProps) {
  const Icon = iconMap[badge.iconName] || Award;
  const rarity = badge.rarity || "bronze";

  return (
    <Card
      className={cn(
        "relative flex flex-col items-center p-4 transition-all duration-300",
        isEarned
          ? cn("ring-2", rarityStyles[rarity].split(" ").pop(), rarityGlow[rarity])
          : "opacity-60 grayscale"
      )}
      data-testid={`badge-card-${badge.id}`}
    >
      <div
        className={cn(
          "w-16 h-16 rounded-full flex items-center justify-center mb-3",
          isEarned
            ? `bg-gradient-to-br ${rarityStyles[rarity].split(" ").slice(0, 2).join(" ")}`
            : "bg-muted"
        )}
      >
        {isEarned ? (
          <Icon className="w-8 h-8 text-white" />
        ) : (
          <Lock className="w-6 h-6 text-muted-foreground" />
        )}
      </div>

      <h4
        className="font-display font-semibold text-sm text-center"
        data-testid={`badge-name-${badge.id}`}
      >
        {badge.name}
      </h4>
      
      {badge.description && (
        <p className="text-xs text-muted-foreground text-center mt-1 line-clamp-2">
          {badge.description}
        </p>
      )}

      {isEarned && (
        <div
          className={cn(
            "absolute -top-1 -right-1 text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full",
            rarity === "gold" && "bg-yellow-400 text-yellow-900",
            rarity === "silver" && "bg-gray-400 text-gray-900",
            rarity === "bronze" && "bg-amber-600 text-amber-100"
          )}
        >
          {rarity}
        </div>
      )}
    </Card>
  );
}
