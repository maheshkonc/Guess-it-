import { motion } from "framer-motion";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import landingBg from "@assets/image_1765903992679.png";

export default function Landing() {
  const { isAuthenticated } = useAuth();

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.3,
        delayChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30, scale: 0.9 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        type: "spring",
        stiffness: 100,
        damping: 12,
      },
    },
  };

  const hoverVariants = {
    hover: {
      scale: 1.05,
      textShadow: "0 0 20px rgba(255,255,255,0.5)",
      transition: { type: "spring", stiffness: 300 },
    },
    tap: { scale: 0.98 },
  };

  const GameLink = ({ href, isAuth, children, testId }: { href: string; isAuth: boolean; children: string; testId: string }) => {
    const content = (
      <motion.span
        variants={hoverVariants}
        whileHover="hover"
        whileTap="tap"
        className="block font-display font-bold text-4xl sm:text-5xl md:text-6xl text-white cursor-pointer"
        style={{ 
          textShadow: "0 4px 20px rgba(0,0,0,0.5), 0 0 40px rgba(139, 92, 246, 0.3)",
          letterSpacing: "0.05em"
        }}
        data-testid={testId}
      >
        {children}
      </motion.span>
    );

    if (isAuth) {
      return (
        <motion.div variants={itemVariants}>
          <Link href={href}>{content}</Link>
        </motion.div>
      );
    }

    return (
      <motion.div variants={itemVariants}>
        <a href={`/api/login?redirect=${href}`}>{content}</a>
      </motion.div>
    );
  };

  return (
    <div 
      className="min-h-screen flex items-center justify-center bg-cover bg-no-repeat relative overflow-hidden"
      style={{ backgroundImage: `url(${landingBg})`, backgroundPosition: 'center top' }}
    >
      <motion.div 
        className="absolute inset-0 bg-black/40"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
      />
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black to-transparent" />
      
      <motion.div 
        className="relative z-10 text-center space-y-6"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <GameLink href="/fan-quiz" isAuth={isAuthenticated} testId="link-fan-quiz">
          Fan Quiz
        </GameLink>

        <motion.div 
          className="w-16 h-px bg-white/30 mx-auto"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 0.6, duration: 0.5 }}
        />

        <GameLink href="/mind-reading" isAuth={isAuthenticated} testId="link-mind-reading">
          Mind Reading
        </GameLink>
      </motion.div>

      <motion.div
        className="absolute bottom-8 left-1/2 transform -translate-x-1/2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.6, y: [0, 8, 0] }}
        transition={{ 
          opacity: { delay: 1.5, duration: 0.5 },
          y: { repeat: Infinity, duration: 2, ease: "easeInOut" }
        }}
      >
        <div className="w-6 h-10 border-2 border-white/40 rounded-full flex justify-center pt-2">
          <div className="w-1 h-2 bg-white/60 rounded-full" />
        </div>
      </motion.div>
    </div>
  );
}
