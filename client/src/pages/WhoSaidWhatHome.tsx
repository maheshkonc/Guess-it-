import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Quote, Play } from "lucide-react";
import fantasyBg from "@assets/image_1765898623704.png";

export default function WhoSaidWhatHome() {
  const { user } = useAuth();
  const [, navigate] = useLocation();

  const handlePlay = () => {
    navigate("/who-said-what/play");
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
        <div className="max-w-2xl mx-auto flex flex-col items-center justify-center min-h-[60vh]">
          <motion.div
            className="text-center space-y-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <motion.div
              className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-primary/10"
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            >
              <Quote className="w-12 h-12 text-primary" />
            </motion.div>

            <div className="space-y-4">
              <h1
                className="font-display font-bold text-3xl sm:text-4xl"
                data-testid="text-page-title"
              >
                Who Said What?
              </h1>
              <p className="text-muted-foreground text-lg max-w-md mx-auto">
                Test your knowledge! Guess which character said the famous quote from your favorite shows.
              </p>
            </div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3, duration: 0.3 }}
            >
              <Button
                size="lg"
                className="gap-3 text-lg px-8 py-6"
                onClick={handlePlay}
                data-testid="button-play"
              >
                <Play className="w-6 h-6" />
                Play
              </Button>
            </motion.div>

            <p className="text-sm text-muted-foreground">
              Answer 10 questions from random shows
            </p>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
