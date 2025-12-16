import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RefreshCw, Home } from "lucide-react";
import { motion } from "framer-motion";

interface FailureMessageProps {
  message?: string;
  correctAnswers?: number;
  totalQuestions?: number;
  onRetry: () => void;
  onGoHome: () => void;
}

const encouragingMessages = [
  "Not quite! But hey, even the greatest heroes fail before they succeed.",
  "Oops! Don't worry, every fan stumbles sometimes.",
  "Almost there! Give it another shot.",
  "That was a tough one! Ready to try again?",
  "No worries! Even experts get tripped up occasionally.",
];

export function FailureMessage({ message, correctAnswers, totalQuestions, onRetry, onGoHome }: FailureMessageProps) {
  const displayMessage =
    message || encouragingMessages[Math.floor(Math.random() * encouragingMessages.length)];

  const hasScore = correctAnswers !== undefined && totalQuestions !== undefined;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full max-w-md mx-auto"
    >
      <Card className="overflow-hidden">
        <div className="h-2 bg-gradient-to-r from-red-500 to-orange-500" />
        <CardContent className="p-8 text-center">
          <motion.div
            initial={{ rotate: 0 }}
            animate={{ rotate: [0, -10, 10, -10, 0] }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-6xl mb-6"
          >
            <RefreshCw className="w-16 h-16 mx-auto text-muted-foreground" />
          </motion.div>

          <h3
            className="font-display font-bold text-xl mb-4"
            data-testid="text-failure-title"
          >
            Level Not Complete
          </h3>

          {hasScore && (
            <div className="mb-4" data-testid="text-score">
              <p className="text-2xl font-bold text-foreground">
                {correctAnswers} / {totalQuestions} correct
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                You need all {totalQuestions} correct to advance
              </p>
            </div>
          )}

          <p
            className="text-muted-foreground mb-8"
            data-testid="text-failure-message"
          >
            {displayMessage}
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button onClick={onRetry} className="gap-2" data-testid="button-retry">
              <RefreshCw className="w-4 h-4" />
              Try Again
            </Button>
            <Button
              variant="outline"
              onClick={onGoHome}
              className="gap-2"
              data-testid="button-go-home"
            >
              <Home className="w-4 h-4" />
              Back to Shows
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
