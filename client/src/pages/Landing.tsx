import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Star, Trophy, Gamepad2, Brain, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "wouter";

export default function Landing() {
  return (
    <div className="min-h-screen">
      <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-background to-background" />
        
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-20 left-10 w-72 h-72 bg-primary/30 rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-amber-500/20 rounded-full blur-3xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-purple-500/20 rounded-full blur-3xl" />
        </div>

        <div className="relative z-10 text-center px-4 max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex items-center justify-center gap-3 mb-6">
              <Sparkles className="w-10 h-10 text-amber-500" />
              <span className="font-display font-extrabold text-3xl sm:text-4xl">Game Hub</span>
              <Sparkles className="w-10 h-10 text-amber-500" />
            </div>

            <h1
              className="font-display font-extrabold text-4xl sm:text-5xl md:text-6xl mb-6 leading-tight"
              data-testid="text-hero-title"
            >
              Choose Your{" "}
              <span className="bg-gradient-to-r from-amber-500 to-orange-500 bg-clip-text text-transparent">
                Adventure
              </span>
            </h1>

            <p
              className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-12"
              data-testid="text-hero-description"
            >
              Two exciting games await! Test your knowledge or let AI read your mind.
            </p>

            <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
              <motion.div
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
              >
                <Card 
                  className="relative overflow-visible p-8 hover-elevate active-elevate-2 cursor-pointer group border-2 border-transparent hover:border-primary/50 transition-colors"
                  data-testid="card-fan-quiz"
                >
                  <a href="/api/login?redirect=/" className="block">
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                      <div className="bg-gradient-to-r from-amber-500 to-orange-500 text-white px-4 py-1 rounded-full text-sm font-semibold">
                        Trivia Game
                      </div>
                    </div>
                    
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform">
                      <Gamepad2 className="w-10 h-10 text-amber-500" />
                    </div>
                    
                    <h2 className="font-display font-bold text-2xl mb-3" data-testid="text-fan-quiz-title">
                      Fan Quiz
                    </h2>
                    
                    <p className="text-muted-foreground mb-6">
                      Test your knowledge of anime, movies, and TV series. Progress through 10 star levels, earn badges, and compete on the leaderboard!
                    </p>
                    
                    <div className="flex items-center justify-center gap-1 mb-4">
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star key={i} className="w-5 h-5 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    
                    <Button className="w-full gap-2" data-testid="button-play-quiz">
                      <Gamepad2 className="w-4 h-4" />
                      Play Fan Quiz
                    </Button>
                  </a>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: 0.3 }}
              >
                <Card 
                  className="relative overflow-visible p-8 hover-elevate active-elevate-2 cursor-pointer group border-2 border-transparent hover:border-purple-500/50 transition-colors"
                  data-testid="card-mind-reading"
                >
                  <a href="/api/login?redirect=/mind-reading" className="block">
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                      <div className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-1 rounded-full text-sm font-semibold">
                        AI Game
                      </div>
                    </div>
                    
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform">
                      <Brain className="w-10 h-10 text-purple-500" />
                    </div>
                    
                    <h2 className="font-display font-bold text-2xl mb-3" data-testid="text-mind-reading-title">
                      Mind Reading
                    </h2>
                    
                    <p className="text-muted-foreground mb-6">
                      Think of a character, animal, or object. Our AI will ask clever questions and try to guess what you're thinking!
                    </p>
                    
                    <div className="flex items-center justify-center gap-2 mb-4 text-purple-500">
                      <Sparkles className="w-5 h-5" />
                      <span className="text-sm font-medium">Powered by AI</span>
                      <Sparkles className="w-5 h-5" />
                    </div>
                    
                    <Button className="w-full gap-2 bg-purple-600 hover:bg-purple-700" data-testid="button-play-mind-reading">
                      <Brain className="w-4 h-4" />
                      Play Mind Reading
                    </Button>
                  </a>
                </Card>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.5 }}
              className="mt-10"
            >
              <Button
                size="lg"
                variant="outline"
                className="gap-2"
                asChild
                data-testid="button-leaderboard"
              >
                <Link href="/leaderboard">
                  <Trophy className="w-5 h-5" />
                  View Leaderboard
                </Link>
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </section>

      <section className="py-24 px-4 bg-card/50">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="font-display font-bold text-3xl mb-4">
              Two Games, Endless Fun
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Whether you want to test your knowledge or challenge AI, we've got you covered
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="space-y-6"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 flex items-center justify-center">
                  <Gamepad2 className="w-6 h-6 text-amber-500" />
                </div>
                <h3 className="font-display font-semibold text-xl">Fan Quiz Features</h3>
              </div>
              <ul className="space-y-3 text-muted-foreground">
                <li className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-500" />
                  10 progressive star levels per show
                </li>
                <li className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-500" />
                  Hundreds of anime, movies, and TV series
                </li>
                <li className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-500" />
                  Earn badges and achievements
                </li>
                <li className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-500" />
                  Compete on global leaderboards
                </li>
              </ul>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="space-y-6"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                  <Brain className="w-6 h-6 text-purple-500" />
                </div>
                <h3 className="font-display font-semibold text-xl">Mind Reading Features</h3>
              </div>
              <ul className="space-y-3 text-muted-foreground">
                <li className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-500" />
                  Powered by advanced AI
                </li>
                <li className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-500" />
                  Think of characters, animals, or objects
                </li>
                <li className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-500" />
                  Strategic yes/no questions
                </li>
                <li className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-500" />
                  See if AI can read your mind!
                </li>
              </ul>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="py-24 px-4 bg-gradient-to-b from-background to-primary/5">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <Sparkles className="w-12 h-12 text-primary mx-auto mb-6" />
            <h2 className="font-display font-bold text-3xl mb-4">
              Ready to Play?
            </h2>
            <p className="text-muted-foreground mb-10 max-w-xl mx-auto">
              Join thousands of players and start your gaming adventure today!
            </p>
            <Button
              size="lg"
              className="gap-2 text-lg px-10"
              asChild
              data-testid="button-cta-login"
            >
              <a href="/api/login">
                <Star className="w-5 h-5" />
                Get Started Free
              </a>
            </Button>
          </motion.div>
        </div>
      </section>

      <footer className="py-8 px-4 border-t">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            <span className="font-display font-bold">Game Hub</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Made with passion for fans everywhere
          </p>
        </div>
      </footer>
    </div>
  );
}
