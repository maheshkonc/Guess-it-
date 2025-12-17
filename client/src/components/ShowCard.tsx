import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Star, Play, Quote } from "lucide-react";
import type { Show, UserProgress } from "@shared/schema";

interface ShowCardProps {
  show: Show;
  progress?: UserProgress;
  onSelect: (showId: number) => void;
  onSelectQuoteGame?: (showId: number) => void;
}

const categoryColors: Record<string, string> = {
  anime: "from-pink-500 to-purple-600",
  movie: "from-blue-500 to-cyan-600",
  tv_series: "from-green-500 to-emerald-600",
};

const categoryLabels: Record<string, string> = {
  anime: "Anime",
  movie: "Movie",
  tv_series: "TV Series",
};

export function ShowCard({ show, progress, onSelect, onSelectQuoteGame }: ShowCardProps) {
  const currentLevel = progress?.currentStarLevel ?? 0;
  const hasStarted = currentLevel > 0;
  const gradient = categoryColors[show.category] || "from-gray-500 to-gray-600";

  return (
    <Card
      className="group overflow-visible hover-elevate"
      data-testid={`card-show-${show.id}`}
    >
      <div className="relative aspect-[2/3] overflow-hidden rounded-t-lg">
        {show.imageUrl ? (
          <img
            src={show.imageUrl}
            alt={show.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            data-testid={`img-show-${show.id}`}
          />
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-br ${gradient} flex items-center justify-center`}
          >
            <span className="text-white text-xl font-display font-bold text-center px-4">
              {show.title}
            </span>
          </div>
        )}
        
        {hasStarted && (
          <div
            className="absolute bottom-3 left-3 flex items-center gap-1.5 bg-black/70 backdrop-blur-sm text-white px-2.5 py-1.5 rounded-full"
            data-testid={`level-badge-${show.id}`}
          >
            <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
            <span className="font-semibold text-sm">{currentLevel}</span>
          </div>
        )}
        
        <div className="absolute top-3 right-3">
          <span className="bg-white/90 dark:bg-black/70 backdrop-blur-sm text-xs font-medium px-2 py-1 rounded-full">
            {categoryLabels[show.category] || show.category}
          </span>
        </div>
      </div>

      <CardContent className="p-4">
        <h3
          className="font-display font-semibold text-base truncate mb-3"
          data-testid={`text-title-${show.id}`}
        >
          {show.title}
        </h3>
        
        <div className="flex flex-col gap-2">
          <Button
            className="w-full gap-2"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(show.id);
            }}
            data-testid={`button-play-${show.id}`}
          >
            <Play className="w-4 h-4" />
            {hasStarted ? "Continue Quiz" : "Fan Quiz"}
          </Button>
          
          {onSelectQuoteGame && (
            <Button
              variant="outline"
              className="w-full gap-2"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onSelectQuoteGame(show.id);
              }}
              data-testid={`button-quote-game-${show.id}`}
            >
              <Quote className="w-4 h-4" />
              Who Said What?
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
