import { Gamepad2, Brain, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

export default function Landing() {
  return (
    <div className="min-h-screen flex flex-col">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-purple-500/10" />
      
      <div className="absolute inset-0 opacity-20">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-amber-500/30 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/30 rounded-full blur-3xl" />
      </div>

      <header className="relative z-10 p-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center justify-center gap-2"
        >
          <Sparkles className="w-6 h-6 text-amber-500" />
          <span className="font-display font-bold text-xl">Game Hub</span>
          <Sparkles className="w-6 h-6 text-amber-500" />
        </motion.div>
      </header>

      <main className="flex-1 flex items-center justify-center relative z-10 px-4">
        <div className="w-full max-w-4xl">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center font-display font-extrabold text-3xl sm:text-4xl mb-16"
            data-testid="text-hero-title"
          >
            Choose a Game
          </motion.h1>

          <div className="grid md:grid-cols-2 gap-8 md:gap-12">
            <motion.a
              href="/api/login?redirect=/"
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="group block text-center p-8 rounded-lg hover-elevate active-elevate-2 cursor-pointer border border-transparent hover:border-amber-500/30 transition-colors"
              data-testid="link-fan-quiz"
            >
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-500/20 to-orange-500/20 flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform">
                <Gamepad2 className="w-10 h-10 text-amber-500" />
              </div>
              <h2 
                className="font-display font-bold text-2xl sm:text-3xl group-hover:text-amber-500 transition-colors"
                data-testid="text-fan-quiz-title"
              >
                Fan Quiz
              </h2>
              <p className="text-muted-foreground mt-2 text-sm">
                Test your knowledge
              </p>
            </motion.a>

            <motion.a
              href="/api/login?redirect=/mind-reading"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="group block text-center p-8 rounded-lg hover-elevate active-elevate-2 cursor-pointer border border-transparent hover:border-purple-500/30 transition-colors"
              data-testid="link-mind-reading"
            >
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform">
                <Brain className="w-10 h-10 text-purple-500" />
              </div>
              <h2 
                className="font-display font-bold text-2xl sm:text-3xl group-hover:text-purple-500 transition-colors"
                data-testid="text-mind-reading-title"
              >
                Mind Reading
              </h2>
              <p className="text-muted-foreground mt-2 text-sm">
                Let AI guess your thoughts
              </p>
            </motion.a>
          </div>
        </div>
      </main>

      <footer className="relative z-10 p-6 text-center">
        <p className="text-sm text-muted-foreground">
          Made with passion for fans everywhere
        </p>
      </footer>
    </div>
  );
}
