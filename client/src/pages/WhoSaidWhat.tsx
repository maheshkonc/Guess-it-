import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Navbar } from "@/components/Navbar";
import { CelebrationModal } from "@/components/CelebrationModal";
import { FailureMessage } from "@/components/FailureMessage";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, Quote, Star, CheckCircle, XCircle } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { Show, Quote as QuoteType } from "@shared/schema";
import { motion, AnimatePresence } from "framer-motion";

export default function WhoSaidWhat() {
  const { id } = useParams<{ id: string }>();
  const showId = parseInt(id || "0", 10);
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const [difficulty, setDifficulty] = useState(1);
  const [gameStarted, setGameStarted] = useState(false);
  const [currentQuoteIndex, setCurrentQuoteIndex] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [gameQuotes, setGameQuotes] = useState<QuoteType[]>([]);
  const [gameState, setGameState] = useState<"selecting" | "playing" | "success" | "failed">("selecting");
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

  const { data: show, isLoading: showLoading } = useQuery<Show>({
    queryKey: ["/api/shows", showId],
    enabled: showId > 0,
  });

  const { data: quoteCount } = useQuery<{ count: number }>({
    queryKey: ["/api/quote-count", showId],
    enabled: showId > 0,
  });

  const startGameMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/quote-game/start", {
        showId,
        difficulty,
      });
      return res.json();
    },
    onSuccess: (data) => {
      if (data.quotes && data.quotes.length > 0) {
        setGameQuotes(data.quotes);
        setGameStarted(true);
        setGameState("playing");
        setCurrentQuoteIndex(0);
        setCorrectAnswers(0);
      } else {
        toast({
          title: "No Quotes Available",
          description: "This show doesn't have quotes for this difficulty level yet.",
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
    setGameState("playing");
    startGameMutation.mutate();
  };

  const handleGoHome = () => {
    navigate("/");
  };

  const handleCelebrationClose = () => {
    setShowCelebration(false);
    if (difficulty < 10) {
      setDifficulty((prev) => prev + 1);
      setGameState("selecting");
      setGameStarted(false);
    } else {
      navigate("/");
    }
  };

  const getDifficultyLabel = (level: number) => {
    if (level <= 2) return "Easy";
    if (level <= 5) return "Medium";
    if (level <= 8) return "Hard";
    return "Legend";
  };

  const getDifficultyColor = (level: number) => {
    if (level <= 2) return "bg-green-500/10 text-green-600 dark:text-green-400";
    if (level <= 5) return "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400";
    if (level <= 8) return "bg-orange-500/10 text-orange-600 dark:text-orange-400";
    return "bg-red-500/10 text-red-600 dark:text-red-400";
  };

  const isLoading = authLoading || showLoading;

  if (isLoading) {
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

  if (!show) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar user={user ?? undefined} />
        <main className="pt-24 pb-16 px-4 flex items-center justify-center">
          <Card className="w-full max-w-md">
            <CardContent className="p-8 text-center">
              <h2 className="font-display font-bold text-xl mb-4">Show Not Found</h2>
              <p className="text-muted-foreground mb-6">
                This show doesn't exist or has been removed.
              </p>
              <Button onClick={handleGoHome} data-testid="button-back-home">
                Back to Shows
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  if (!quoteCount || quoteCount.count === 0) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar user={user ?? undefined} />
        <main className="pt-24 pb-16 px-4 flex items-center justify-center">
          <Card className="w-full max-w-md">
            <CardContent className="p-8 text-center">
              <Quote className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <h2 className="font-display font-bold text-xl mb-4">No Quotes Available</h2>
              <p className="text-muted-foreground mb-6">
                This show doesn't have any quotes yet. Check back soon!
              </p>
              <Button onClick={handleGoHome} data-testid="button-back-home">
                Back to Shows
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  const currentQuote = gameQuotes[currentQuoteIndex];
  const progressPercent = gameQuotes.length > 0 ? ((currentQuoteIndex + 1) / gameQuotes.length) * 100 : 0;

  const getShuffledOptions = (quote: QuoteType) => {
    const options = [quote.characterName, ...(quote.wrongOptions as string[])];
    return options.sort(() => Math.random() - 0.5);
  };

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
              <h2 className="font-display font-bold text-lg" data-testid="text-show-title">
                {show.title}
              </h2>
              <p className="text-sm text-muted-foreground">Who Said What?</p>
            </div>

            <div className="w-20" />
          </div>

          {gameState === "selecting" && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card>
                <CardContent className="p-8">
                  <div className="text-center mb-8">
                    <Quote className="w-16 h-16 mx-auto mb-4 text-primary" />
                    <h3 className="font-display font-bold text-2xl mb-2">
                      Who Said This Line?
                    </h3>
                    <p className="text-muted-foreground">
                      Guess which character said the famous quote!
                    </p>
                  </div>

                  <div className="mb-8">
                    <label className="block text-sm font-medium mb-3">
                      Select Difficulty Level
                    </label>
                    <div className="grid grid-cols-5 gap-2">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((level) => (
                        <Button
                          key={level}
                          variant={difficulty === level ? "default" : "outline"}
                          size="sm"
                          onClick={() => setDifficulty(level)}
                          className="relative"
                          data-testid={`button-difficulty-${level}`}
                        >
                          <Star className="w-3 h-3 mr-1" />
                          {level}
                        </Button>
                      ))}
                    </div>
                    <div className="mt-3 flex items-center justify-center gap-2">
                      <Badge className={getDifficultyColor(difficulty)}>
                        {getDifficultyLabel(difficulty)}
                      </Badge>
                    </div>
                  </div>

                  <Button
                    className="w-full"
                    size="lg"
                    onClick={handleStartGame}
                    disabled={startGameMutation.isPending}
                    data-testid="button-start-game"
                  >
                    {startGameMutation.isPending ? "Loading..." : "Start Game"}
                  </Button>
                </CardContent>
              </Card>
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
                    {getShuffledOptions(currentQuote).map((option, index) => {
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
        newLevel={difficulty + 1}
        showTitle={`${show.title} - Who Said What?`}
        isMaxLevel={difficulty >= 10}
      />
    </div>
  );
}
