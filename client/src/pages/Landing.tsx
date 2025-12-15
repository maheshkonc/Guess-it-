import { Button } from "@/components/ui/button";
import { Star, Trophy, Gamepad2, Zap, Award, Users } from "lucide-react";
import { motion } from "framer-motion";

export default function Landing() {
  return (
    <div className="min-h-screen">
      <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-background to-background" />
        
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-20 left-10 w-72 h-72 bg-primary/30 rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-amber-500/20 rounded-full blur-3xl" />
        </div>

        <div className="relative z-10 text-center px-4 max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex items-center justify-center gap-3 mb-6">
              <Gamepad2 className="w-12 h-12 text-primary" />
              <span className="font-display font-extrabold text-4xl">Fan Quiz</span>
            </div>

            <h1
              className="font-display font-extrabold text-4xl sm:text-5xl md:text-6xl mb-6 leading-tight"
              data-testid="text-hero-title"
            >
              Test Your{" "}
              <span className="bg-gradient-to-r from-amber-500 to-orange-500 bg-clip-text text-transparent">
                Fandom
              </span>{" "}
              Knowledge
            </h1>

            <p
              className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10"
              data-testid="text-hero-description"
            >
              Challenge yourself with quizzes on your favorite anime, movies, and TV
              series. Progress through 10 star levels, earn badges, and compete with
              fans worldwide!
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                size="lg"
                className="gap-2 text-lg px-8"
                asChild
                data-testid="button-login"
              >
                <a href="/api/login">
                  <Zap className="w-5 h-5" />
                  Start Playing
                </a>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="gap-2 text-lg px-8"
                asChild
                data-testid="button-leaderboard"
              >
                <a href="/leaderboard">
                  <Trophy className="w-5 h-5" />
                  View Leaderboard
                </a>
              </Button>
            </div>
          </motion.div>
        </div>

        <div className="absolute bottom-10 left-1/2 -translate-x-1/2">
          <motion.div
            animate={{ y: [0, 10, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="text-muted-foreground"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 14l-7 7m0 0l-7-7m7 7V3"
              />
            </svg>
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
              How It Works
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Challenge yourself and level up your fandom expertise
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: Star,
                title: "Choose Your Show",
                description:
                  "Pick from hundreds of anime, movies, and TV series. Start at level 1 and work your way up!",
              },
              {
                icon: Zap,
                title: "Answer Questions",
                description:
                  "Progress through increasingly difficult questions. Defeat the boss question to level up!",
              },
              {
                icon: Award,
                title: "Earn Rewards",
                description:
                  "Collect badges, climb the leaderboard, and prove you're the ultimate fan!",
              },
            ].map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="text-center p-6"
              >
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center mx-auto mb-6">
                  <feature.icon className="w-8 h-8 text-primary" />
                </div>
                <h3 className="font-display font-semibold text-xl mb-3">
                  {feature.title}
                </h3>
                <p className="text-muted-foreground">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 px-4">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="font-display font-bold text-3xl mb-4">
              10 Star Levels to Master
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Each show has 10 progressively harder levels. Can you reach the top?
            </p>
          </motion.div>

          <div className="flex justify-center items-center gap-2 flex-wrap max-w-3xl mx-auto">
            {Array.from({ length: 10 }, (_, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
              >
                <Star
                  className={`w-10 h-10 ${
                    i < 5
                      ? "fill-amber-400 text-amber-400"
                      : "fill-transparent text-muted-foreground/40"
                  } ${i === 4 ? "animate-pulse" : ""}`}
                />
              </motion.div>
            ))}
          </div>

          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.6 }}
            className="text-center text-muted-foreground mt-8"
          >
            From casual fan to ultimate expert!
          </motion.p>
        </div>
      </section>

      <section className="py-24 px-4 bg-gradient-to-b from-background to-primary/5">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <Users className="w-12 h-12 text-primary mx-auto mb-6" />
            <h2 className="font-display font-bold text-3xl mb-4">
              Ready to Prove Your Expertise?
            </h2>
            <p className="text-muted-foreground mb-10 max-w-xl mx-auto">
              Join thousands of fans competing to be the best. Your journey to
              becoming the ultimate fan starts now!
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
            <Gamepad2 className="w-5 h-5 text-primary" />
            <span className="font-display font-bold">Fan Quiz</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Made with passion for fans everywhere
          </p>
        </div>
      </footer>
    </div>
  );
}
