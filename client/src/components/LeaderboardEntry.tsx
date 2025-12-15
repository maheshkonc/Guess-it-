import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Star, Crown, Medal } from "lucide-react";
import { cn } from "@/lib/utils";

interface LeaderboardEntryProps {
  rank: number;
  username: string;
  profileImageUrl?: string | null;
  totalStars: number;
  isCurrentUser?: boolean;
}

export function LeaderboardEntry({
  rank,
  username,
  profileImageUrl,
  totalStars,
  isCurrentUser = false,
}: LeaderboardEntryProps) {
  const isTopThree = rank <= 3;

  const getRankIcon = () => {
    if (rank === 1) {
      return <Crown className="w-6 h-6 text-yellow-500 fill-yellow-500" />;
    }
    if (rank === 2) {
      return <Medal className="w-6 h-6 text-gray-400 fill-gray-400" />;
    }
    if (rank === 3) {
      return <Medal className="w-6 h-6 text-amber-600 fill-amber-600" />;
    }
    return null;
  };

  const getRankStyles = () => {
    if (rank === 1) return "bg-gradient-to-r from-yellow-500/20 to-amber-500/10 border-yellow-500/30";
    if (rank === 2) return "bg-gradient-to-r from-gray-300/20 to-gray-400/10 border-gray-400/30";
    if (rank === 3) return "bg-gradient-to-r from-amber-600/20 to-orange-500/10 border-amber-600/30";
    return "";
  };

  return (
    <div
      className={cn(
        "flex items-center gap-4 p-4 rounded-lg border transition-all",
        isTopThree && getRankStyles(),
        isCurrentUser && "ring-2 ring-primary/50 bg-primary/5",
        !isTopThree && !isCurrentUser && "bg-card hover-elevate"
      )}
      data-testid={`leaderboard-entry-${rank}`}
    >
      <div className="w-10 flex justify-center">
        {isTopThree ? (
          getRankIcon()
        ) : (
          <span className="text-lg font-display font-bold text-muted-foreground">
            {rank}
          </span>
        )}
      </div>

      <Avatar className="h-10 w-10">
        <AvatarImage
          src={profileImageUrl || undefined}
          alt={username}
          className="object-cover"
        />
        <AvatarFallback className="bg-primary/10 text-primary font-semibold">
          {username.charAt(0).toUpperCase()}
        </AvatarFallback>
      </Avatar>

      <div className="flex-1 min-w-0">
        <p
          className={cn(
            "font-semibold truncate",
            isCurrentUser && "text-primary"
          )}
          data-testid={`text-username-${rank}`}
        >
          {username}
          {isCurrentUser && (
            <span className="ml-2 text-xs text-muted-foreground">(You)</span>
          )}
        </p>
      </div>

      <div className="flex items-center gap-1.5 bg-gradient-to-r from-amber-500/20 to-orange-500/10 px-3 py-1.5 rounded-full">
        <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
        <span
          className="font-display font-bold text-amber-600 dark:text-amber-400"
          data-testid={`text-stars-${rank}`}
        >
          {totalStars}
        </span>
      </div>
    </div>
  );
}
