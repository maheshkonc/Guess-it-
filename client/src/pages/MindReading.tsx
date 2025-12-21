import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Brain, Sparkles, ArrowLeft, RotateCcw, Check, X, HelpCircle, RefreshCw, Send, Lightbulb } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { apiRequest } from "@/lib/queryClient";
import fantasyBg from "@assets/image_1765898623704.png";

type GameState = "start" | "thinking" | "playing" | "guessing" | "result" | "feedback" | "error";
type ThinkingCategory = "character" | "animal" | "object" | null;

interface Message {
  type: "agent" | "user";
  content: string;
}

interface GameHistory {
  question: string;
  answer: string;
}

export default function MindReading() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [gameState, setGameState] = useState<GameState>("start");
  const [category, setCategory] = useState<ThinkingCategory>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [history, setHistory] = useState<GameHistory[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState("");
  const [questionCount, setQuestionCount] = useState(0);
  const [guess, setGuess] = useState("");
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [feedbackAnswer, setFeedbackAnswer] = useState("");
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const askQuestionMutation = useMutation({
    mutationFn: async (data: { category: string; history: GameHistory[]; questionCount: number }) => {
      const response = await apiRequest("POST", "/api/mind-reading/ask", data);
      return response.json();
    },
  });

  const makeGuessMutation = useMutation({
    mutationFn: async (data: { category: string; history: GameHistory[] }) => {
      const response = await apiRequest("POST", "/api/mind-reading/guess", data);
      return response.json();
    },
  });

  const submitFeedbackMutation = useMutation({
    mutationFn: async (data: { category: string; history: GameHistory[]; aiGuess: string; actualAnswer: string; userId?: string }) => {
      const response = await apiRequest("POST", "/api/mind-reading/feedback", data);
      return response.json();
    },
  });

  const handleStartGame = () => {
    setGameState("thinking");
    setMessages([]);
    setHistory([]);
    setQuestionCount(0);
    setGuess("");
    setIsCorrect(null);
    setHasError(false);
  };

  const handleSelectCategory = async (selectedCategory: ThinkingCategory) => {
    if (!selectedCategory) return;
    
    setCategory(selectedCategory);
    setGameState("playing");
    setIsLoading(true);
    setHasError(false);
    
    const categoryLabels = {
      character: "a character from anime, movies, or TV",
      animal: "an animal",
      object: "an object",
    };
    
    setMessages([
      { type: "agent", content: `Perfect! You're thinking of ${categoryLabels[selectedCategory]}. I'll try to guess it by asking some questions.` },
      { type: "agent", content: "Answer with Yes, No, Maybe, or I don't know. Let's begin!" },
    ]);

    try {
      const result = await askQuestionMutation.mutateAsync({
        category: selectedCategory,
        history: [],
        questionCount: 0,
      });
      
      if (result.question) {
        setCurrentQuestion(result.question);
        setMessages(prev => [...prev, { type: "agent", content: result.question }]);
        setQuestionCount(1);
      } else {
        throw new Error("No question received");
      }
    } catch (error) {
      console.error("Error getting first question:", error);
      setHasError(true);
      setMessages(prev => [...prev, { type: "agent", content: "Oops! I had trouble thinking of a question. Let me try again..." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRetry = async () => {
    if (!category) return;
    
    setIsLoading(true);
    
    try {
      const result = await askQuestionMutation.mutateAsync({
        category,
        history,
        questionCount,
      });
      
      if (result.question && result.question.trim()) {
        setCurrentQuestion(result.question);
        setMessages(prev => [...prev, { type: "agent", content: result.question }]);
        setHasError(false);
        if (questionCount === 0) {
          setQuestionCount(1);
        } else {
          setQuestionCount(prev => prev + 1);
        }
      } else {
        throw new Error("No question received");
      }
    } catch (error) {
      console.error("Error retrying question:", error);
      setHasError(true);
      setMessages(prev => [...prev, { type: "agent", content: "Still having trouble. Please try again or start a new game." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnswer = async (answer: string) => {
    if (!category || !currentQuestion) return;
    
    setMessages(prev => [...prev, { type: "user", content: answer }]);
    
    const newHistory = [...history, { question: currentQuestion, answer }];
    setHistory(newHistory);
    setIsLoading(true);
    setHasError(false);

    try {
      if (questionCount >= 18) {
        const guessResult = await makeGuessMutation.mutateAsync({
          category,
          history: newHistory,
        });
        
        if (guessResult.guess && guessResult.guess.trim()) {
          setGameState("guessing");
          setGuess(guessResult.guess);
          setMessages(prev => [...prev, { 
            type: "agent", 
            content: `Based on your answers, I think you're thinking of... ${guessResult.guess}!` 
          }]);
        } else {
          const result = await askQuestionMutation.mutateAsync({
            category,
            history: newHistory,
            questionCount: questionCount + 1,
          });
          if (result.question && result.question.trim()) {
            setCurrentQuestion(result.question);
            setMessages(prev => [...prev, { type: "agent", content: result.question }]);
            setQuestionCount(prev => prev + 1);
          } else {
            throw new Error("No fallback question received");
          }
        }
      } else {
        const result = await askQuestionMutation.mutateAsync({
          category,
          history: newHistory,
          questionCount,
        });
        
        if (result.shouldGuess && result.guess && result.guess.trim()) {
          setGameState("guessing");
          setGuess(result.guess);
          setMessages(prev => [...prev, { 
            type: "agent", 
            content: `I'm confident now! I think you're thinking of... ${result.guess}!` 
          }]);
        } else if (result.question && result.question.trim()) {
          setCurrentQuestion(result.question);
          setMessages(prev => [...prev, { type: "agent", content: result.question }]);
          setQuestionCount(prev => prev + 1);
        } else if (result.shouldGuess && (!result.guess || !result.guess.trim())) {
          const fallbackResult = await askQuestionMutation.mutateAsync({
            category,
            history: newHistory,
            questionCount: questionCount + 1,
          });
          if (fallbackResult.question && fallbackResult.question.trim()) {
            setCurrentQuestion(fallbackResult.question);
            setMessages(prev => [...prev, { type: "agent", content: fallbackResult.question }]);
            setQuestionCount(prev => prev + 1);
          } else {
            throw new Error("No fallback question received");
          }
        } else {
          throw new Error("Invalid response from AI");
        }
      }
    } catch (error) {
      console.error("Error processing answer:", error);
      setHasError(true);
      setMessages(prev => [...prev, { type: "agent", content: "I had trouble processing that. Click retry to continue." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGuessResult = (correct: boolean) => {
    setIsCorrect(correct);
    
    if (correct) {
      setGameState("result");
      setMessages(prev => [...prev, 
        { type: "user", content: "Yes, that's right!" },
        { type: "agent", content: "I read your mind! That was fun!" }
      ]);
    } else {
      setGameState("feedback");
      setMessages(prev => [...prev, 
        { type: "user", content: "No, that's not it." },
        { type: "agent", content: "Hmm, what were you actually thinking of? I'd like to learn from this!" }
      ]);
    }
  };

  const handleSubmitFeedback = async () => {
    if (!feedbackAnswer.trim() || !category) return;
    
    setIsLoading(true);
    try {
      await submitFeedbackMutation.mutateAsync({
        category,
        history,
        aiGuess: guess,
        actualAnswer: feedbackAnswer.trim(),
        userId: user?.id,
      });
      setFeedbackSubmitted(true);
      setMessages(prev => [...prev, 
        { type: "user", content: feedbackAnswer },
        { type: "agent", content: "Thank you! I'll remember this for next time. The more we play, the better I get!" }
      ]);
      setGameState("result");
    } catch (error) {
      console.error("Error submitting feedback:", error);
      setMessages(prev => [...prev, 
        { type: "agent", content: "I couldn't save that, but thanks for playing! Let's try again." }
      ]);
      setGameState("result");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayAgain = () => {
    setGameState("start");
    setCategory(null);
    setMessages([]);
    setHistory([]);
    setQuestionCount(0);
    setGuess("");
    setIsCorrect(null);
    setHasError(false);
    setFeedbackAnswer("");
    setFeedbackSubmitted(false);
  };

  return (
    <div className="min-h-screen bg-background relative">
      <div 
        className="fixed inset-0 z-0 opacity-20 dark:opacity-15"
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
        <div className="max-w-2xl mx-auto">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/")}
            className="mb-6"
            data-testid="button-back-home"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>

          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-500/20 to-pink-500/20 px-4 py-2 rounded-full mb-4">
              <Brain className="w-5 h-5 text-purple-500" />
              <span className="font-display font-bold text-purple-600 dark:text-purple-400" data-testid="text-section-label">
                Mind Reading
              </span>
              <Sparkles className="w-4 h-4 text-pink-500" />
            </div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl mb-2" data-testid="text-mind-reading-title">
              I Can Read Your Mind
            </h1>
            <p className="text-muted-foreground" data-testid="text-subtitle">
              Think of something and I'll try to guess it!
            </p>
          </div>

          <AnimatePresence mode="wait">
            {gameState === "start" && (
              <motion.div
                key="start"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <Card className="overflow-visible">
                  <CardContent className="p-8 text-center">
                    <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                      <Brain className="w-12 h-12 text-purple-500" />
                    </div>
                    
                    <h2 className="font-display font-bold text-xl mb-4" data-testid="text-how-it-works">
                      How It Works
                    </h2>
                    
                    <div className="text-left space-y-3 mb-8 text-muted-foreground">
                      <p className="flex items-start gap-2" data-testid="text-instruction-1">
                        <span className="text-purple-500 font-bold">1.</span>
                        Think of a character, animal, or object
                      </p>
                      <p className="flex items-start gap-2" data-testid="text-instruction-2">
                        <span className="text-purple-500 font-bold">2.</span>
                        Answer my yes/no questions honestly
                      </p>
                      <p className="flex items-start gap-2" data-testid="text-instruction-3">
                        <span className="text-purple-500 font-bold">3.</span>
                        I'll try to guess what you're thinking!
                      </p>
                    </div>
                    
                    <Button
                      size="lg"
                      onClick={handleStartGame}
                      className="bg-gradient-to-r from-purple-500 to-pink-500 text-white border-0"
                      data-testid="button-start-game"
                    >
                      <Sparkles className="w-5 h-5 mr-2" />
                      Start Mind Reading
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {gameState === "thinking" && (
              <motion.div
                key="thinking"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <Card className="overflow-visible">
                  <CardContent className="p-8 text-center">
                    <h2 className="font-display font-bold text-xl mb-6" data-testid="text-category-prompt">
                      What are you thinking of?
                    </h2>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <Button
                        variant="outline"
                        className="h-auto py-6 flex-col gap-2"
                        onClick={() => handleSelectCategory("character")}
                        data-testid="button-category-character"
                      >
                        <span className="text-2xl">
                          <Sparkles className="w-8 h-8 text-purple-500" />
                        </span>
                        <span className="font-semibold">Character</span>
                        <span className="text-xs text-muted-foreground">
                          Anime, Movie, TV
                        </span>
                      </Button>
                      
                      <Button
                        variant="outline"
                        className="h-auto py-6 flex-col gap-2"
                        onClick={() => handleSelectCategory("animal")}
                        data-testid="button-category-animal"
                      >
                        <span className="text-2xl">
                          <Brain className="w-8 h-8 text-teal-500" />
                        </span>
                        <span className="font-semibold">Animal</span>
                        <span className="text-xs text-muted-foreground">
                          Any animal
                        </span>
                      </Button>
                      
                      <Button
                        variant="outline"
                        className="h-auto py-6 flex-col gap-2"
                        onClick={() => handleSelectCategory("object")}
                        data-testid="button-category-object"
                      >
                        <span className="text-2xl">
                          <HelpCircle className="w-8 h-8 text-amber-500" />
                        </span>
                        <span className="font-semibold">Object</span>
                        <span className="text-xs text-muted-foreground">
                          Thing or item
                        </span>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {(gameState === "playing" || gameState === "guessing" || gameState === "feedback" || gameState === "result") && (
              <motion.div
                key="game"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <Card className="overflow-visible mb-4">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <Badge variant="secondary" className="gap-1" data-testid="badge-question-count">
                        <Brain className="w-3 h-3" />
                        Question {questionCount}
                      </Badge>
                      <Badge variant="outline" data-testid="badge-category">
                        {category === "character" ? "Character" : category === "animal" ? "Animal" : "Object"}
                      </Badge>
                    </div>
                    
                    <div className="space-y-3 max-h-80 overflow-y-auto p-2" data-testid="container-messages">
                      {messages.map((message, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={`flex ${message.type === "user" ? "justify-end" : "justify-start"}`}
                          data-testid={`message-${message.type}-${index}`}
                        >
                          <div
                            className={`max-w-[80%] px-4 py-2 rounded-2xl ${
                              message.type === "user"
                                ? "bg-primary text-primary-foreground rounded-br-md"
                                : "bg-muted rounded-bl-md"
                            }`}
                          >
                            {message.content}
                          </div>
                        </motion.div>
                      ))}
                      
                      {isLoading && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="flex justify-start"
                          data-testid="loading-indicator"
                        >
                          <div className="bg-muted px-4 py-2 rounded-2xl rounded-bl-md">
                            <span className="flex gap-1">
                              <span className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                              <span className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                              <span className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                            </span>
                          </div>
                        </motion.div>
                      )}
                      <div ref={messagesEndRef} />
                    </div>
                  </CardContent>
                </Card>

                {gameState === "playing" && !isLoading && !hasError && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="grid grid-cols-2 sm:grid-cols-4 gap-3"
                  >
                    <Button
                      onClick={() => handleAnswer("Yes")}
                      className="bg-green-500/90 text-white border-0"
                      data-testid="button-answer-yes"
                    >
                      <Check className="w-4 h-4 mr-1" />
                      Yes
                    </Button>
                    <Button
                      onClick={() => handleAnswer("No")}
                      className="bg-red-500/90 text-white border-0"
                      data-testid="button-answer-no"
                    >
                      <X className="w-4 h-4 mr-1" />
                      No
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => handleAnswer("Maybe")}
                      data-testid="button-answer-maybe"
                    >
                      Maybe
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => handleAnswer("I don't know")}
                      data-testid="button-answer-idk"
                    >
                      Don't know
                    </Button>
                  </motion.div>
                )}

                {gameState === "playing" && hasError && !isLoading && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex gap-3 justify-center"
                  >
                    <Button
                      onClick={handleRetry}
                      variant="outline"
                      className="gap-2"
                      data-testid="button-retry"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Retry
                    </Button>
                    <Button
                      onClick={handlePlayAgain}
                      variant="ghost"
                      data-testid="button-new-game"
                    >
                      Start New Game
                    </Button>
                  </motion.div>
                )}

                {gameState === "guessing" && !isLoading && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <Card className="overflow-visible bg-gradient-to-r from-purple-500/10 to-pink-500/10">
                      <CardContent className="p-6 text-center">
                        <p className="text-muted-foreground mb-4" data-testid="text-guess-prompt">Was I correct?</p>
                        <div className="flex gap-4 justify-center flex-wrap">
                          <Button
                            onClick={() => handleGuessResult(true)}
                            className="bg-green-500 text-white border-0"
                            data-testid="button-guess-correct"
                          >
                            <Check className="w-4 h-4 mr-2" />
                            Yes, you got it!
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => handleGuessResult(false)}
                            data-testid="button-guess-wrong"
                          >
                            <X className="w-4 h-4 mr-2" />
                            No, that's wrong
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}

                {gameState === "feedback" && !isLoading && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <Card className="overflow-visible bg-gradient-to-r from-amber-500/10 to-orange-500/10">
                      <CardContent className="p-6">
                        <div className="flex items-center gap-2 mb-4">
                          <Lightbulb className="w-5 h-5 text-amber-500" />
                          <p className="font-medium" data-testid="text-feedback-prompt">Help me learn!</p>
                        </div>
                        <p className="text-muted-foreground text-sm mb-4">
                          What were you actually thinking of? This helps me get better at reading minds!
                        </p>
                        <div className="flex gap-2">
                          <Input
                            value={feedbackAnswer}
                            onChange={(e) => setFeedbackAnswer(e.target.value)}
                            placeholder="Enter what you were thinking of..."
                            className="flex-1"
                            data-testid="input-feedback-answer"
                            onKeyDown={(e) => e.key === "Enter" && handleSubmitFeedback()}
                          />
                          <Button
                            onClick={handleSubmitFeedback}
                            disabled={!feedbackAnswer.trim()}
                            data-testid="button-submit-feedback"
                          >
                            <Send className="w-4 h-4" />
                          </Button>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="mt-3 text-muted-foreground"
                          onClick={() => setGameState("result")}
                          data-testid="button-skip-feedback"
                        >
                          Skip
                        </Button>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}

                {gameState === "result" && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                  >
                    <Card className={`overflow-visible ${isCorrect ? "bg-gradient-to-r from-green-500/10 to-teal-500/10" : "bg-gradient-to-r from-orange-500/10 to-red-500/10"}`}>
                      <CardContent className="p-6 text-center">
                        <div className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${isCorrect ? "bg-green-500/20" : "bg-orange-500/20"}`}>
                          {isCorrect ? (
                            <Sparkles className="w-8 h-8 text-green-500" />
                          ) : (
                            <Brain className="w-8 h-8 text-orange-500" />
                          )}
                        </div>
                        
                        <h3 className="font-display font-bold text-xl mb-2" data-testid="text-result-title">
                          {isCorrect ? "Mind Reading Success!" : "Not quite this time!"}
                        </h3>
                        <p className="text-muted-foreground mb-6" data-testid="text-result-message">
                          {isCorrect 
                            ? `I correctly guessed "${guess}" in ${questionCount} questions!`
                            : "The more we play, the better I get at reading minds!"}
                        </p>
                        
                        <Button
                          onClick={handlePlayAgain}
                          className="bg-gradient-to-r from-purple-500 to-pink-500 text-white border-0"
                          data-testid="button-play-again"
                        >
                          <RotateCcw className="w-4 h-4 mr-2" />
                          Play Again
                        </Button>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
