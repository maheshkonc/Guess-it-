import { motion } from "framer-motion";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";

export default function Landing() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center space-y-12">
        {isAuthenticated ? (
          <Link href="/fan-quiz">
            <motion.span
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="block font-display font-bold text-3xl sm:text-4xl hover:text-primary transition-colors cursor-pointer"
              data-testid="link-fan-quiz"
            >
              Fan Quiz
            </motion.span>
          </Link>
        ) : (
          <motion.a
            href="/api/login?redirect=/fan-quiz"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="block font-display font-bold text-3xl sm:text-4xl hover:text-primary transition-colors cursor-pointer"
            data-testid="link-fan-quiz"
          >
            Fan Quiz
          </motion.a>
        )}

        {isAuthenticated ? (
          <Link href="/mind-reading">
            <motion.span
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="block font-display font-bold text-3xl sm:text-4xl hover:text-primary transition-colors cursor-pointer"
              data-testid="link-mind-reading"
            >
              Mind Reading
            </motion.span>
          </Link>
        ) : (
          <motion.a
            href="/api/login?redirect=/mind-reading"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="block font-display font-bold text-3xl sm:text-4xl hover:text-primary transition-colors cursor-pointer"
            data-testid="link-mind-reading"
          >
            Mind Reading
          </motion.a>
        )}
      </div>
    </div>
  );
}
