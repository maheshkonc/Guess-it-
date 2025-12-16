import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Navbar } from "@/components/Navbar";
import { QuizQuestion } from "@/components/QuizQuestion";
import { CelebrationModal } from "@/components/CelebrationModal";
import { FailureMessage } from "@/components/FailureMessage";
import { StarDisplay } from "@/components/StarDisplay";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, Loader2 } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { Show, Question, QuizSession, UserProgress } from "@shared/schema";
import { motion, AnimatePresence } from "framer-motion";

export default function Quiz() {
  const { id } = useParams<{ id: string }>();
  const showId = parseInt(id || "0", 10);
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [quizState, setQuizState] = useState<"loading" | "playing" | "success" | "failed">(
    "loading"
  );
  const [showCelebration, setShowCelebration] = useState(false);
  const [newLevel, setNewLevel] = useState(1);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [isAuthenticated, authLoading, toast]);

  const { data: show, isLoading: showLoading } = useQuery<Show>({
    queryKey: ["/api/shows", showId],
    enabled: showId > 0,
  });

  const { data: progress } = useQuery<UserProgress>({
    queryKey: ["/api/progress", showId],
    enabled: !!user && showId > 0,
  });

  const currentStarLevel = progress?.currentStarLevel || 1;

  const { data: questions, isLoading: questionsLoading } = useQuery<Question[]>({
    queryKey: ["/api/questions", showId, currentStarLevel],
    enabled: showId > 0 && currentStarLevel > 0,
  });

  const submitAnswerMutation = useMutation({
    mutationFn: async (data: { correct: boolean; questionIndex: number }) => {
      return apiRequest("POST", "/api/quiz/answer", {
        showId,
        starLevel: currentStarLevel,
        questionIndex: data.questionIndex,
        correct: data.correct,
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Session expired",
          description: "Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
      }
    },
  });

  const levelUpMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/quiz/complete", {
        showId,
        starLevel: currentStarLevel,
        passed: true,
      });
      return res.json();
    },
    onSuccess: (data) => {
      setNewLevel(data.newLevel || currentStarLevel + 1);
      setShowCelebration(true);
      queryClient.invalidateQueries({ queryKey: ["/api/progress"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Session expired",
          description: "Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
      }
    },
  });

  useEffect(() => {
    if (questions && questions.length > 0 && quizState === "loading") {
      setQuizState("playing");
      setCurrentQuestionIndex(0);
      setCorrectAnswers(0);
    }
  }, [questions, quizState]);

  const handleAnswer = (isCorrect: boolean) => {
    submitAnswerMutation.mutate({ correct: isCorrect, questionIndex: currentQuestionIndex });

    const newCorrect = isCorrect ? correctAnswers + 1 : correctAnswers;
    setCorrectAnswers(newCorrect);

    // Check if this is the last question
    if (questions && currentQuestionIndex === questions.length - 1) {
      // Quiz complete - check if all answers were correct
      if (newCorrect === questions.length) {
        // All correct - level up!
        if (currentStarLevel < 10) {
          levelUpMutation.mutate();
        } else {
          setShowCelebration(true);
        }
        setQuizState("success");
      } else {
        // Not all correct - show failure with score
        setQuizState("failed");
      }
    } else {
      // Move to next question after a short delay
      setTimeout(() => {
        setCurrentQuestionIndex((prev) => prev + 1);
      }, 500);
    }
  };

  const handleRetry = () => {
    setCurrentQuestionIndex(0);
    setCorrectAnswers(0);
    setQuizState("playing");
    queryClient.invalidateQueries({ queryKey: ["/api/questions", showId, currentStarLevel] });
  };

  const handleGoHome = () => {
    navigate("/");
  };

  const handleCelebrationClose = () => {
    setShowCelebration(false);
    // Start next level instead of going home
    if (newLevel <= 10) {
      setCurrentQuestionIndex(0);
      setCorrectAnswers(0);
      setQuizState("loading");
      // Invalidate to fetch new questions for the new level
      queryClient.invalidateQueries({ queryKey: ["/api/progress", showId] });
      queryClient.invalidateQueries({ queryKey: ["/api/questions", showId, newLevel] });
    } else {
      // Max level reached, go home
      navigate("/");
    }
  };

  const isLoading = authLoading || showLoading || questionsLoading;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar user={user} />
        <main className="pt-24 pb-16 px-4 flex items-center justify-center">
          <div className="w-full max-w-3xl">
            <Skeleton className="h-8 w-48 mb-6" />
            <Skeleton className="h-64 w-full mb-6" />
            <div className="grid grid-cols-2 gap-4">
              <Skeleton className="h-16" />
              <Skeleton className="h-16" />
              <Skeleton className="h-16" />
              <Skeleton className="h-16" />
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!show || !questions || questions.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar user={user} />
        <main className="pt-24 pb-16 px-4 flex items-center justify-center">
          <Card className="w-full max-w-md">
            <CardContent className="p-8 text-center">
              <h2 className="font-display font-bold text-xl mb-4">
                No Questions Available
              </h2>
              <p className="text-muted-foreground mb-6">
                This quiz doesn't have any questions yet. Check back soon!
              </p>
              <Button onClick={handleGoHome}>Back to Shows</Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const progressPercent = ((currentQuestionIndex + 1) / questions.length) * 100;

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />

      <main className="pt-24 pb-16 px-4">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <Button
              variant="ghost"
              onClick={handleGoHome}
              className="gap-2"
              data-testid="button-back"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </Button>

            <div className="text-center">
              <h2
                className="font-display font-bold text-lg"
                data-testid="text-show-title"
              >
                {show.title}
              </h2>
              <StarDisplay
                currentLevel={currentStarLevel}
                size="sm"
                showPulse
              />
            </div>

            <div className="w-20" />
          </div>

          {quizState === "playing" && (
            <>
              <div className="mb-8">
                <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
                  <span>Progress</span>
                  <span>
                    {currentQuestionIndex + 1} / {questions.length}
                  </span>
                </div>
                <Progress value={progressPercent} className="h-2" />
              </div>

              <AnimatePresence mode="wait">
                <QuizQuestion
                  key={currentQuestionIndex}
                  questionNumber={currentQuestionIndex + 1}
                  totalQuestions={questions.length}
                  questionText={currentQuestion.questionText}
                  options={currentQuestion.options as string[]}
                  correctAnswer={currentQuestion.correctAnswer}
                  isBossQuestion={currentQuestion.isBossQuestion || false}
                  imageUrl={currentQuestion.imageUrl}
                  onAnswer={handleAnswer}
                />
              </AnimatePresence>
            </>
          )}

          {quizState === "failed" && (
            <FailureMessage 
              correctAnswers={correctAnswers}
              totalQuestions={questions?.length || 5}
              onRetry={handleRetry} 
              onGoHome={handleGoHome} 
            />
          )}

          {quizState === "success" && !showCelebration && (
            <div className="text-center py-16">
              <Loader2 className="w-8 h-8 animate-spin mx-auto" />
            </div>
          )}
        </div>
      </main>

      <CelebrationModal
        isOpen={showCelebration}
        onClose={handleCelebrationClose}
        newLevel={newLevel}
        showTitle={show.title}
        isMaxLevel={newLevel >= 10}
      />
    </div>
  );
}
