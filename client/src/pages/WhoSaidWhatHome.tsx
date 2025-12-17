import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { Navbar } from "@/components/Navbar";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Quote, MessageCircle } from "lucide-react";
import type { Show } from "@shared/schema";
import fantasyBg from "@assets/image_1765898623704.png";

const categories = [
  { value: "all", label: "All Shows" },
  { value: "anime", label: "Anime" },
  { value: "movie", label: "Movies" },
  { value: "tv_series", label: "TV Series" },
];

interface QuoteCount {
  showId: number;
  count: number;
}

export default function WhoSaidWhatHome() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  const { data: shows, isLoading: showsLoading } = useQuery<Show[]>({
    queryKey: ["/api/shows"],
  });

  const { data: quoteCounts } = useQuery<QuoteCount[]>({
    queryKey: ["/api/quotes/all-counts"],
  });

  const quoteCountMap = new Map(
    quoteCounts?.map((q) => [q.showId, q.count]) || []
  );

  const filteredShows = shows?.filter((show) => {
    const matchesSearch = show.title
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === "all" || show.category === selectedCategory;
    const hasQuotes = (quoteCountMap.get(show.id) || 0) > 0;
    return matchesSearch && matchesCategory && hasQuotes;
  });

  const handleSelectShow = (showId: number) => {
    navigate(`/who-said-what/${showId}`);
  };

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
      
      <Navbar user={user ?? undefined} />

      <main className="pt-24 pb-16 px-4 sm:px-8 relative z-10">
        <div className="max-w-7xl mx-auto">
          <div className="mb-12">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <Quote className="w-8 h-8 text-primary" />
                  <h1
                    className="font-display font-bold text-2xl sm:text-3xl"
                    data-testid="text-page-title"
                  >
                    Who Said What?
                  </h1>
                </div>
                <p className="text-muted-foreground">
                  Guess which character said the famous quote!
                </p>
              </div>
            </div>
          </div>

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
                <QuoteShowCard
                  key={show.id}
                  show={show}
                  quoteCount={quoteCountMap.get(show.id) || 0}
                  onSelect={handleSelectShow}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <MessageCircle className="w-16 h-16 text-muted-foreground/50 mx-auto mb-4" />
              <h3 className="font-display font-semibold text-xl mb-2">
                No Shows Found
              </h3>
              <p className="text-muted-foreground">
                {searchQuery
                  ? `No shows match "${searchQuery}"`
                  : "Check back soon for more quote games!"}
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function QuoteShowCard({ 
  show, 
  quoteCount,
  onSelect 
}: { 
  show: Show; 
  quoteCount: number;
  onSelect: (id: number) => void;
}) {
  const categoryLabels: Record<string, string> = {
    anime: "Anime",
    movie: "Movie",
    tv_series: "TV Series",
  };

  return (
    <Card 
      className="group relative overflow-visible cursor-pointer hover-elevate"
      onClick={() => onSelect(show.id)}
      data-testid={`card-show-${show.id}`}
    >
      <div className="relative aspect-[2/3] overflow-hidden rounded-t-md">
        <img
          src={show.imageUrl || ""}
          alt={show.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
        
        <Badge 
          variant="secondary" 
          className="absolute top-2 left-2 text-xs"
        >
          {categoryLabels[show.category] || show.category}
        </Badge>

        <div className="absolute bottom-2 right-2 flex items-center gap-1 bg-black/60 px-2 py-1 rounded-full">
          <Quote className="w-3 h-3 text-primary" />
          <span className="text-xs text-white font-medium">{quoteCount}</span>
        </div>
      </div>

      <div className="p-3 space-y-3">
        <h3 
          className="font-display font-semibold text-sm line-clamp-2 min-h-[2.5rem]"
          data-testid={`text-show-title-${show.id}`}
        >
          {show.title}
        </h3>

        <Button 
          className="w-full gap-2"
          size="sm"
          data-testid={`button-play-quotes-${show.id}`}
        >
          <MessageCircle className="w-4 h-4" />
          Play
        </Button>
      </div>
    </Card>
  );
}
