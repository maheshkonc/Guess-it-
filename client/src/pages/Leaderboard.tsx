import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Navbar } from "@/components/Navbar";
import { LeaderboardEntry } from "@/components/LeaderboardEntry";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trophy, Users } from "lucide-react";
import type { User } from "@shared/schema";

interface LeaderboardUser {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  profileImageUrl: string | null;
  totalStars: number;
}

export default function Leaderboard() {
  const { user } = useAuth();

  const { data: leaderboard, isLoading } = useQuery<LeaderboardUser[]>({
    queryKey: ["/api/leaderboard"],
  });

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />

      <main className="pt-24 pb-16 px-4 sm:px-8">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/30">
                <Trophy className="w-8 h-8 text-white" />
              </div>
            </div>
            <h1
              className="font-display font-bold text-3xl sm:text-4xl mb-2"
              data-testid="text-leaderboard-title"
            >
              Leaderboard
            </h1>
            <p className="text-muted-foreground">
              Top fans competing for glory!
            </p>
          </div>

          {isLoading ? (
            <Card>
              <CardContent className="p-6 space-y-4">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-4">
                    <Skeleton className="w-10 h-10 rounded-full" />
                    <Skeleton className="w-10 h-10 rounded-full" />
                    <Skeleton className="flex-1 h-6" />
                    <Skeleton className="w-20 h-8 rounded-full" />
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : leaderboard && leaderboard.length > 0 ? (
            <div className="space-y-3">
              {leaderboard.map((entry, index) => {
                const displayName =
                  entry.firstName ||
                  entry.email?.split("@")[0] ||
                  "Anonymous";

                return (
                  <LeaderboardEntry
                    key={entry.id}
                    rank={index + 1}
                    username={displayName}
                    profileImageUrl={entry.profileImageUrl}
                    totalStars={entry.totalStars || 0}
                    isCurrentUser={entry.id === user?.id}
                  />
                );
              })}
            </div>
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <Users className="w-16 h-16 text-muted-foreground/50 mx-auto mb-4" />
                <h3 className="font-display font-semibold text-xl mb-2">
                  No Rankings Yet
                </h3>
                <p className="text-muted-foreground">
                  Be the first to earn stars and claim your spot!
                </p>
              </CardContent>
            </Card>
          )}

          {user && leaderboard && leaderboard.length > 0 && (
            <Card className="mt-8">
              <CardHeader>
                <CardTitle className="text-lg">Your Position</CardTitle>
              </CardHeader>
              <CardContent>
                {(() => {
                  const userRank =
                    leaderboard.findIndex((e) => e.id === user.id) + 1;
                  const displayName =
                    user.firstName || user.email?.split("@")[0] || "You";

                  if (userRank > 0) {
                    return (
                      <LeaderboardEntry
                        rank={userRank}
                        username={displayName}
                        profileImageUrl={user.profileImageUrl}
                        totalStars={user.totalStars || 0}
                        isCurrentUser
                      />
                    );
                  }

                  return (
                    <p className="text-muted-foreground text-center py-4">
                      Complete quizzes to appear on the leaderboard!
                    </p>
                  );
                })()}
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
