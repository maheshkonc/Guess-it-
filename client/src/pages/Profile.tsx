import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Navbar } from "@/components/Navbar";
import { StarDisplay } from "@/components/StarDisplay";
import { BadgeCard } from "@/components/BadgeCard";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Star, Trophy, Gamepad2, Award } from "lucide-react";
import type { UserProgress, Badge, UserBadge, Show } from "@shared/schema";

interface ProgressWithShow extends UserProgress {
  show: Show;
}

export default function Profile() {
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/auth/google";
      }, 500);
    }
  }, [isAuthenticated, authLoading, toast]);

  const { data: progressData, isLoading: progressLoading } = useQuery<
    ProgressWithShow[]
  >({
    queryKey: ["/api/progress/detailed"],
    enabled: !!user,
  });

  const { data: badges } = useQuery<Badge[]>({
    queryKey: ["/api/badges"],
  });

  const { data: userBadges } = useQuery<(UserBadge & { badge: Badge })[]>({
    queryKey: ["/api/user/badges"],
    enabled: !!user,
  });

  const earnedBadgeIds = new Set(userBadges?.map((ub) => ub.badgeId) || []);

  // Get user's highest-tier title from earned badges
  // Sort by rarity (gold > silver > bronze), then by badge id (highest id first) for deterministic tie-breaking
  // Unknown rarities default to bronze-level (rank 1) to prevent them outranking known tiers
  const rarityRank: Record<string, number> = { gold: 3, silver: 2, bronze: 1 };
  const userTitle = badges
    ?.filter((b) => earnedBadgeIds.has(b.id) && b.title)
    .sort((a, b) => {
      const rarityA = rarityRank[a.rarity || "bronze"] ?? 1;
      const rarityB = rarityRank[b.rarity || "bronze"] ?? 1;
      const rarityDiff = rarityB - rarityA;
      return rarityDiff !== 0 ? rarityDiff : b.id - a.id;
    })[0]?.title;

  const displayName =
    user?.firstName ||
    user?.email?.split("@")[0] ||
    "Fan";

  const totalStars =
    progressData?.reduce((sum, p) => sum + (p.currentStarLevel || 0), 0) || 0;

  const showsAttempted = progressData?.length || 0;
  const levelsCompleted =
    progressData?.filter((p) => (p.currentStarLevel || 0) > 1).length || 0;
  const badgesEarned = userBadges?.length || 0;

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar user={user} />
        <main className="pt-24 pb-16 px-4">
          <div className="max-w-4xl mx-auto">
            <Skeleton className="h-48 w-full mb-8" />
            <div className="grid grid-cols-3 gap-4 mb-8">
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />

      <main className="pt-24 pb-16 px-4 sm:px-8">
        <div className="max-w-4xl mx-auto">
          <Card className="mb-8 overflow-hidden">
            <div className="h-24 bg-gradient-to-r from-primary/30 via-primary/20 to-amber-500/20" />
            <CardContent className="relative pt-0 pb-8">
              <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 -mt-12">
                <Avatar className="w-24 h-24 border-4 border-background shadow-lg">
                  <AvatarImage
                    src={user?.profileImageUrl || undefined}
                    alt={displayName}
                    className="object-cover"
                  />
                  <AvatarFallback className="bg-primary text-primary-foreground text-3xl font-bold">
                    {displayName.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>

                <div className="text-center sm:text-left sm:flex-1">
                  <h1
                    className="font-display font-bold text-2xl"
                    data-testid="text-profile-name"
                  >
                    {displayName}
                  </h1>
                  {userTitle && (
                    <p
                      className="text-sm font-medium text-amber-600 dark:text-amber-400"
                      data-testid="text-user-title"
                    >
                      {userTitle}
                    </p>
                  )}
                  {user?.email && (
                    <p className="text-muted-foreground">{user.email}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 bg-gradient-to-r from-amber-500/20 to-orange-500/10 px-4 py-2 rounded-full">
                  <Star className="w-6 h-6 fill-amber-500 text-amber-500" />
                  <span className="font-display font-bold text-2xl text-amber-600 dark:text-amber-400">
                    {totalStars}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    Total Stars
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            <Card>
              <CardContent className="p-6 text-center">
                <Gamepad2 className="w-8 h-8 text-primary mx-auto mb-2" />
                <p
                  className="font-display font-bold text-2xl"
                  data-testid="text-shows-attempted"
                >
                  {showsAttempted}
                </p>
                <p className="text-sm text-muted-foreground">Shows Attempted</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 text-center">
                <Trophy className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                <p
                  className="font-display font-bold text-2xl"
                  data-testid="text-levels-completed"
                >
                  {levelsCompleted}
                </p>
                <p className="text-sm text-muted-foreground">
                  Levels Completed
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 text-center">
                <Award className="w-8 h-8 text-purple-500 mx-auto mb-2" />
                <p
                  className="font-display font-bold text-2xl"
                  data-testid="text-badges-earned"
                >
                  {badgesEarned}
                </p>
                <p className="text-sm text-muted-foreground">Badges Earned</p>
              </CardContent>
            </Card>
          </div>

          {progressData && progressData.length > 0 && (
            <Card className="mb-8">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Star className="w-5 h-5 text-amber-500" />
                  Your Progress
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {progressData.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-4 p-4 rounded-lg bg-muted/50"
                      data-testid={`progress-item-${p.showId}`}
                    >
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold truncate">
                          {p.show?.title || `Show #${p.showId}`}
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          Level {p.currentStarLevel} of 10
                        </p>
                      </div>
                      <StarDisplay
                        currentLevel={p.currentStarLevel || 1}
                        size="sm"
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {badges && badges.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-purple-500" />
                  Badges
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {badges.map((badge) => (
                    <BadgeCard
                      key={badge.id}
                      badge={badge}
                      isEarned={earnedBadgeIds.has(badge.id)}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {(!progressData || progressData.length === 0) &&
            (!badges || badges.length === 0) && (
              <Card>
                <CardContent className="p-12 text-center">
                  <Gamepad2 className="w-16 h-16 text-muted-foreground/50 mx-auto mb-4" />
                  <h3 className="font-display font-semibold text-xl mb-2">
                    Start Your Journey
                  </h3>
                  <p className="text-muted-foreground">
                    Complete quizzes to track your progress and earn badges!
                  </p>
                </CardContent>
              </Card>
            )}
        </div>
      </main>
    </div>
  );
}
