import { useState, useEffect, useMemo } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocation, useSearch } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Navbar } from "@/components/Navbar";
import { CelebrationModal } from "@/components/CelebrationModal";
import { FailureMessage } from "@/components/FailureMessage";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, Quote, CheckCircle, XCircle, Play } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { Quote as QuoteType } from "@shared/schema";
import { motion, AnimatePresence } from "framer-motion";

export default function WhoSaidWhatPlay() {
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const searchString = useSearch();
  const { toast } = useToast();
  
  // Get category from URL params
  const category = useMemo(() => {
    const params = new URLSearchParams(searchString);
    const cat = params.get("category");
    return cat === "anime" || cat === "tv-movies" ? cat : null;
  }, [searchString]);

  const [currentQuoteIndex, setCurrentQuoteIndex] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [gameQuotes, setGameQuotes] = useState<QuoteType[]>([]);
  const [gameState, setGameState] = useState<"idle" | "playing" | "success" | "failed">("idle");
  const [showCelebration, setShowCelebration] = useState(false);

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

  // Redirect if no category selected
  useEffect(() => {
    if (!category && !authLoading) {
      navigate("/who-said-what");
    }
  }, [category, authLoading, navigate]);

  const categoryLabel = category === "anime" ? "Anime" : "TV & Movies";

  const startGameMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/quote-game/start-random", { category });
      return res.json();
    },
    onSuccess: (data) => {
      if (data.quotes && data.quotes.length > 0) {
        setGameQuotes(data.quotes);
        setGameState("playing");
        setCurrentQuoteIndex(0);
        setCorrectAnswers(0);
        setSelectedAnswer(null);
        setShowResult(false);
      } else {
        toast({
          title: "No Quotes Available",
          description: "No quotes are available. Please try again later.",
          variant: "destructive",
        });
      }
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Session expired",
          description: "Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/auth/google";
        }, 500);
      } else {
        toast({
          title: "Error",
          description: "Failed to start game. Please try again.",
          variant: "destructive",
        });
      }
    },
  });

  const handleStartGame = () => {
    startGameMutation.mutate();
  };

  const handleAnswerSelect = (answer: string) => {
    if (showResult) return;
    
    setSelectedAnswer(answer);
    setShowResult(true);
    
    const currentQuote = gameQuotes[currentQuoteIndex];
    const isCorrect = answer === currentQuote.characterName;
    
    if (isCorrect) {
      setCorrectAnswers((prev) => prev + 1);
    }

    setTimeout(() => {
      if (currentQuoteIndex < gameQuotes.length - 1) {
        setCurrentQuoteIndex((prev) => prev + 1);
        setSelectedAnswer(null);
        setShowResult(false);
      } else {
        const finalCorrect = isCorrect ? correctAnswers + 1 : correctAnswers;
        const passThreshold = Math.ceil(gameQuotes.length * 0.8);
        
        if (finalCorrect >= passThreshold) {
          setShowCelebration(true);
          setGameState("success");
        } else {
          setGameState("failed");
        }
      }
    }, 1500);
  };

  const handleRetry = () => {
    setCurrentQuoteIndex(0);
    setCorrectAnswers(0);
    setSelectedAnswer(null);
    setShowResult(false);
    startGameMutation.mutate();
  };

  const handleGoHome = () => {
    navigate("/who-said-what");
  };

  const handleCelebrationClose = () => {
    setShowCelebration(false);
    navigate("/who-said-what");
  };

  const currentQuote = gameQuotes[currentQuoteIndex];
  const progressPercent = gameQuotes.length > 0 ? ((currentQuoteIndex + 1) / gameQuotes.length) * 100 : 0;

  const shuffledOptions = useMemo(() => {
    if (!currentQuote) return [];
    const options = [currentQuote.characterName, ...(currentQuote.wrongOptions as string[])];
    return options.sort(() => Math.random() - 0.5);
  }, [currentQuote?.id]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar user={user ?? undefined} />
        <main className="pt-24 pb-16 px-4 flex items-center justify-center">
          <div className="w-full max-w-3xl">
            <Skeleton className="h-8 w-48 mb-6" />
            <Skeleton className="h-64 w-full mb-6" />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user ?? undefined} />

      <main className="pt-24 pb-16 px-4">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center justify-between gap-4 mb-8">
            <Button
              variant="ghost"
              onClick={handleGoHome}
              className="gap-2"
              data-testid="button-back"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </Button>

            <div className="text-center flex-1">
              <h2 className="font-display font-bold text-lg" data-testid="text-page-title">
                Who Said What?
              </h2>
              <p className="text-sm text-muted-foreground">{categoryLabel}</p>
            </div>

            <div className="w-20" />
          </div>

          {gameState === "idle" && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center min-h-[50vh]"
            >
              <motion.div
                className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-primary/10 mb-8"
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              >
                <Quote className="w-12 h-12 text-primary" />
              </motion.div>

              <h3 className="font-display font-bold text-2xl mb-4 text-center">
                Ready to Play?
              </h3>
              <p className="text-muted-foreground mb-8 text-center max-w-md">
                You'll get 10 random quotes from various shows. Guess which character said each quote!
              </p>

              <Button
                size="lg"
                className="gap-3 text-lg px-8"
                onClick={handleStartGame}
                disabled={startGameMutation.isPending}
                data-testid="button-start-game"
              >
                {startGameMutation.isPending ? (
                  "Loading..."
                ) : (
                  <>
                    <Play className="w-5 h-5" />
                    Start Game
                  </>
                )}
              </Button>
            </motion.div>
          )}

          {gameState === "playing" && currentQuote && (
            <>
              <div className="mb-8">
                <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
                  <span>Progress</span>
                  <span>{currentQuoteIndex + 1} / {gameQuotes.length}</span>
                </div>
                <Progress value={progressPercent} className="h-2" />
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={currentQuoteIndex}
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -50 }}
                  transition={{ duration: 0.3 }}
                >
                  <Card className="mb-6">
                    <CardContent className="p-8">
                      <div className="flex items-start gap-4 mb-6">
                        <Quote className="w-8 h-8 text-primary flex-shrink-0 mt-1" />
                        <blockquote
                          className="text-xl font-medium italic leading-relaxed"
                          data-testid="text-quote"
                        >
                          "{currentQuote.quoteText}"
                        </blockquote>
                      </div>

                      {showResult && currentQuote.episodeReference && (
                        <p className="text-sm text-muted-foreground text-right">
                          {currentQuote.episodeReference}
                        </p>
                      )}
                    </CardContent>
                  </Card>

                  <div className="grid grid-cols-2 gap-4">
                    {shuffledOptions.map((option, index) => {
                      const isCorrect = option === currentQuote.characterName;
                      const isSelected = selectedAnswer === option;
                      
                      let buttonClass = "";
                      if (showResult) {
                        if (isCorrect) {
                          buttonClass = "bg-green-500 hover:bg-green-500 text-white border-green-500";
                        } else if (isSelected && !isCorrect) {
                          buttonClass = "bg-red-500 hover:bg-red-500 text-white border-red-500";
                        }
                      }

                      return (
                        <Button
                          key={`${option}-${index}`}
                          variant="outline"
                          size="lg"
                          className={`h-auto py-4 px-6 text-left justify-start ${buttonClass}`}
                          onClick={() => handleAnswerSelect(option)}
                          disabled={showResult}
                          data-testid={`button-option-${index}`}
                        >
                          <span className="flex items-center gap-2">
                            {showResult && isCorrect && (
                              <CheckCircle className="w-5 h-5" />
                            )}
                            {showResult && isSelected && !isCorrect && (
                              <XCircle className="w-5 h-5" />
                            )}
                            {option}
                          </span>
                        </Button>
                      );
                    })}
                  </div>
                </motion.div>
              </AnimatePresence>
            </>
          )}

          {gameState === "failed" && (
            <FailureMessage
              correctAnswers={correctAnswers}
              totalQuestions={gameQuotes.length}
              onRetry={handleRetry}
              onGoHome={handleGoHome}
            />
          )}
        </div>
      </main>

      <CelebrationModal
        isOpen={showCelebration}
        onClose={handleCelebrationClose}
        newLevel={1}
        showTitle="Who Said What?"
        isMaxLevel={false}
      />
    </div>
  );
}
