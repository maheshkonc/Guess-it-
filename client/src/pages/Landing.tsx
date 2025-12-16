import { motion } from "framer-motion";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import landingBg from "@assets/image_1765903992679.png";

export default function Landing() {
  const { isAuthenticated } = useAuth();

  return (
    <div 
      className="min-h-screen flex items-center justify-center bg-cover bg-no-repeat relative"
      style={{ backgroundImage: `url(${landingBg})`, backgroundPosition: 'center top' }}
    >
      <div className="absolute inset-0 bg-black/30" />
      <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-black/80 to-transparent" />
      
      <div className="relative z-10 text-center space-y-8">
        {isAuthenticated ? (
          <Link href="/fan-quiz">
            <motion.span
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="block font-display font-bold text-3xl sm:text-4xl text-white hover:text-white/80 transition-colors cursor-pointer drop-shadow-lg"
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
            className="block font-display font-bold text-3xl sm:text-4xl text-white hover:text-white/80 transition-colors cursor-pointer drop-shadow-lg"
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
              className="block font-display font-bold text-3xl sm:text-4xl text-white hover:text-white/80 transition-colors cursor-pointer drop-shadow-lg"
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
            className="block font-display font-bold text-3xl sm:text-4xl text-white hover:text-white/80 transition-colors cursor-pointer drop-shadow-lg"
            data-testid="link-mind-reading"
          >
            Mind Reading
          </motion.a>
        )}
      </div>
    </div>
  );
}
