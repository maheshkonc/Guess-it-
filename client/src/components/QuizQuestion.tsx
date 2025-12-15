import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Crown, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

interface QuizQuestionProps {
  questionNumber: number;
  totalQuestions: number;
  questionText: string;
  options: string[];
  correctAnswer: number;
  isBossQuestion?: boolean;
  imageUrl?: string | null;
  onAnswer: (isCorrect: boolean) => void;
}

const optionLabels = ["A", "B", "C", "D"];

export function QuizQuestion({
  questionNumber,
  totalQuestions,
  questionText,
  options,
  correctAnswer,
  isBossQuestion = false,
  imageUrl,
  onAnswer,
}: QuizQuestionProps) {
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  useEffect(() => {
    setSelectedAnswer(null);
    setShowResult(false);
  }, [questionText]);

  const handleSelectAnswer = (index: number) => {
    if (showResult) return;

    setSelectedAnswer(index);
    const correct = index === correctAnswer;
    setIsCorrect(correct);
    setShowResult(true);

    setTimeout(() => {
      onAnswer(correct);
    }, 1500);
  };

  const getOptionStyles = (index: number) => {
    if (!showResult) {
      return selectedAnswer === index
        ? "ring-2 ring-primary"
        : "hover-elevate";
    }

    if (index === correctAnswer) {
      return "bg-green-500/20 ring-2 ring-green-500 text-green-700 dark:text-green-300";
    }

    if (index === selectedAnswer && !isCorrect) {
      return "bg-red-500/20 ring-2 ring-red-500 text-red-700 dark:text-red-300 animate-shake";
    }

    return "opacity-50";
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="w-full max-w-3xl mx-auto"
    >
      <div className="flex items-center justify-between mb-6">
        {isBossQuestion && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white px-4 py-2 rounded-full shadow-lg"
          >
            <Crown className="w-5 h-5" />
            <span className="font-display font-bold">Boss Challenge</span>
          </motion.div>
        )}
        <span
          className="text-sm text-muted-foreground ml-auto"
          data-testid="text-question-counter"
        >
          Question {questionNumber} of {totalQuestions}
        </span>
      </div>

      {imageUrl && (
        <div className="mb-6 rounded-lg overflow-hidden">
          <img
            src={imageUrl}
            alt="Question context"
            className="w-full max-h-80 object-cover"
            data-testid="img-question"
          />
        </div>
      )}

      <Card className="mb-8">
        <CardContent className="p-6">
          <h2
            className="text-xl md:text-2xl font-semibold leading-relaxed"
            data-testid="text-question"
          >
            {questionText}
          </h2>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <AnimatePresence>
          {options.map((option, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.1 }}
            >
              <Button
                variant="outline"
                className={cn(
                  "w-full h-auto min-h-16 px-6 py-4 justify-start text-left transition-all duration-300",
                  getOptionStyles(index)
                )}
                onClick={() => handleSelectAnswer(index)}
                disabled={showResult}
                data-testid={`button-option-${index}`}
              >
                <div
                  className={cn(
                    "flex items-center justify-center w-8 h-8 rounded-full mr-4 font-display font-bold text-sm shrink-0",
                    showResult && index === correctAnswer
                      ? "bg-green-500 text-white"
                      : showResult && index === selectedAnswer && !isCorrect
                      ? "bg-red-500 text-white"
                      : "bg-primary/10 text-primary"
                  )}
                >
                  {showResult && index === correctAnswer ? (
                    <Check className="w-4 h-4" />
                  ) : showResult && index === selectedAnswer && !isCorrect ? (
                    <X className="w-4 h-4" />
                  ) : (
                    optionLabels[index]
                  )}
                </div>
                <span className="text-base">{option}</span>
              </Button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
