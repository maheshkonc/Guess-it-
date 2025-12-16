import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { Navbar } from "@/components/Navbar";
import { ShowCard } from "@/components/ShowCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Filter, Star, Gamepad2, Brain, Sparkles, ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { Show, UserProgress } from "@shared/schema";
import fantasyBg from "@assets/image_1765898623704.png";

const categories = [
  { value: "all", label: "All Shows" },
  { value: "anime", label: "Anime" },
  { value: "movie", label: "Movies" },
  { value: "tv_series", label: "TV Series" },
];

export default function Home() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  const { data: shows, isLoading: showsLoading } = useQuery<Show[]>({
    queryKey: ["/api/shows"],
  });

  const { data: progressData } = useQuery<UserProgress[]>({
    queryKey: ["/api/progress"],
    enabled: !!user,
  });

  const progressMap = new Map(
    progressData?.map((p) => [p.showId, p]) || []
  );

  const filteredShows = shows?.filter((show) => {
    const matchesSearch = show.title
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === "all" || show.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleSelectShow = (showId: number) => {
    navigate(`/quiz/${showId}`);
  };

  const totalStars =
    progressData?.reduce((sum, p) => sum + (p.currentStarLevel || 0), 0) || 0;

  return (
    <div className="min-h-screen bg-background relative">
      <div 
        className="fixed inset-0 z-0 opacity-15 dark:opacity-10"
        style={{
          backgroundImage: `url(${fantasyBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center bottom',
          backgroundRepeat: 'no-repeat',
        }}
      />
      <div className="fixed inset-0 z-0 bg-gradient-to-b from-background/80 via-background/60 to-background" />
      
      <Navbar user={user} />

      <main className="pt-24 pb-16 px-4 sm:px-8 relative z-10">
        <div className="max-w-7xl mx-auto">
          <div className="mb-12">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2">
              <div>
                <h1
                  className="font-display font-bold text-2xl sm:text-3xl"
                  data-testid="text-welcome"
                >
                  Welcome back, {user?.firstName || "Fan"}!
                </h1>
                <p className="text-muted-foreground mt-1">
                  Ready to test your knowledge?
                </p>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 bg-gradient-to-r from-amber-500/20 to-orange-500/10 px-4 py-2 rounded-full">
                  <Star className="w-5 h-5 fill-amber-500 text-amber-500" />
                  <span className="font-display font-bold text-lg text-amber-600 dark:text-amber-400">
                    {totalStars}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    Total Stars
                  </span>
                </div>
              </div>
            </div>
          </div>

          <Card 
            className="mb-8 overflow-visible bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-purple-500/10 border-purple-500/20 hover-elevate cursor-pointer"
            onClick={() => navigate("/mind-reading")}
            data-testid="card-mind-reading"
          >
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-gradient-to-br from-purple-500/30 to-pink-500/30 flex items-center justify-center">
                    <Brain className="w-7 h-7 text-purple-500" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-display font-bold text-lg">Mind Reading</h3>
                      <Sparkles className="w-4 h-4 text-pink-500" />
                    </div>
                    <p className="text-muted-foreground text-sm">
                      Think of a character, animal, or object. I'll try to guess it!
                    </p>
                  </div>
                </div>
                <Button className="bg-gradient-to-r from-purple-500 to-pink-500 text-white border-0 gap-2">
                  Play Now
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-col sm:flex-row gap-4 mb-8">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search shows..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-search"
              />
            </div>

            <div className="flex gap-2 flex-wrap">
              {categories.map((cat) => (
                <Button
                  key={cat.value}
                  variant={selectedCategory === cat.value ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory(cat.value)}
                  data-testid={`button-filter-${cat.value}`}
                >
                  {cat.label}
                </Button>
              ))}
            </div>
          </div>

          {showsLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="space-y-4">
                  <Skeleton className="aspect-[2/3] rounded-lg" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-9 w-full" />
                </div>
              ))}
            </div>
          ) : filteredShows && filteredShows.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {filteredShows.map((show) => (
                <ShowCard
                  key={show.id}
                  show={show}
                  progress={progressMap.get(show.id)}
                  onSelect={handleSelectShow}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <Gamepad2 className="w-16 h-16 text-muted-foreground/50 mx-auto mb-4" />
              <h3 className="font-display font-semibold text-xl mb-2">
                No Shows Found
              </h3>
              <p className="text-muted-foreground">
                {searchQuery
                  ? `No shows match "${searchQuery}"`
                  : "Check back soon for new quizzes!"}
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
