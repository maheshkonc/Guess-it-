import { motion } from "framer-motion";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import landingBg from "@assets/image_1765903992679.png";

function FloatingParticle({ delay, duration, x, size }: { delay: number; duration: number; x: number; size: number }) {
  return (
    <motion.div
      className="absolute rounded-full bg-white/20"
      style={{ width: size, height: size, left: `${x}%` }}
      initial={{ bottom: -20, opacity: 0 }}
      animate={{ 
        bottom: "110%", 
        opacity: [0, 0.6, 0.6, 0],
        x: [0, 30, -20, 10, 0]
      }}
      transition={{ 
        duration, 
        delay, 
        repeat: Infinity,
        ease: "linear"
      }}
    />
  );
}

export default function Landing() {
  const { isAuthenticated } = useAuth();

  const particles = Array.from({ length: 15 }, (_, i) => ({
    id: i,
    delay: i * 0.8,
    duration: 8 + Math.random() * 6,
    x: 5 + (i * 6.5),
    size: 3 + Math.random() * 4,
  }));

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.4,
        delayChildren: 0.5,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 50, scale: 0.8, rotateX: -15 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      rotateX: 0,
      transition: {
        type: "spring",
        stiffness: 80,
        damping: 15,
      },
    },
  };

  const glowVariants = {
    animate: {
      boxShadow: [
        "0 0 20px rgba(139, 92, 246, 0.3)",
        "0 0 40px rgba(139, 92, 246, 0.5)",
        "0 0 20px rgba(139, 92, 246, 0.3)",
      ],
    },
  };

  const GameLink = ({ href, isAuth, children, testId, index }: { href: string; isAuth: boolean; children: string; testId: string; index: number }) => {
    const content = (
      <motion.span
        className="block font-display font-bold text-4xl sm:text-5xl md:text-6xl text-white cursor-pointer px-8 py-4 rounded-lg relative"
        style={{ 
          textShadow: "0 4px 30px rgba(0,0,0,0.7), 0 0 60px rgba(139, 92, 246, 0.4)",
          letterSpacing: "0.08em"
        }}
        whileHover={{ 
          scale: 1.08,
          textShadow: "0 4px 40px rgba(255,255,255,0.4), 0 0 80px rgba(139, 92, 246, 0.6)",
        }}
        whileTap={{ scale: 0.95 }}
        animate={{
          y: [0, -5, 0],
        }}
        transition={{
          y: { repeat: Infinity, duration: 3, delay: index * 0.5, ease: "easeInOut" }
        }}
        data-testid={testId}
      >
        <motion.span
          className="absolute inset-0 rounded-lg opacity-0"
          style={{ background: "linear-gradient(135deg, rgba(139,92,246,0.2), rgba(59,130,246,0.2))" }}
          whileHover={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        />
        <span className="relative z-10">{children}</span>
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
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      <motion.div 
        className="absolute inset-0 bg-cover bg-no-repeat"
        style={{ backgroundImage: `url(${landingBg})`, backgroundPosition: 'center top' }}
        initial={{ scale: 1.1 }}
        animate={{ scale: 1 }}
        transition={{ duration: 2, ease: "easeOut" }}
      />
      
      <motion.div 
        className="absolute inset-0"
        style={{ background: "radial-gradient(ellipse at center, transparent 0%, rgba(0,0,0,0.5) 100%)" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.5 }}
      />
      
      <motion.div 
        className="absolute inset-0 bg-black/30"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
      />

      {particles.map((p) => (
        <FloatingParticle key={p.id} {...p} />
      ))}

      <motion.div
        className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full"
        style={{ 
          background: "radial-gradient(circle, rgba(139,92,246,0.15) 0%, transparent 70%)",
          filter: "blur(40px)"
        }}
        animate={{ 
          x: [0, 50, 0],
          y: [0, 30, 0],
          scale: [1, 1.2, 1],
        }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
      />
      
      <motion.div
        className="absolute bottom-1/3 right-1/4 w-48 h-48 rounded-full"
        style={{ 
          background: "radial-gradient(circle, rgba(59,130,246,0.15) 0%, transparent 70%)",
          filter: "blur(40px)"
        }}
        animate={{ 
          x: [0, -40, 0],
          y: [0, -20, 0],
          scale: [1, 1.3, 1],
        }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 2 }}
      />

      <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-black via-black/80 to-transparent" />
      
      <motion.div 
        className="relative z-10 text-center space-y-8"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <GameLink href="/fan-quiz" isAuth={isAuthenticated} testId="link-fan-quiz" index={0}>
          Fan Quiz
        </GameLink>

        <motion.div 
          className="flex items-center justify-center gap-3"
          initial={{ opacity: 0, scaleX: 0 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ delay: 1, duration: 0.6 }}
        >
          <motion.div 
            className="w-2 h-2 rounded-full bg-purple-400/60"
            animate={{ scale: [1, 1.3, 1], opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <div className="w-20 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" />
          <motion.div 
            className="w-2 h-2 rounded-full bg-blue-400/60"
            animate={{ scale: [1, 1.3, 1], opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
          />
        </motion.div>

        <GameLink href="/mind-reading" isAuth={isAuthenticated} testId="link-mind-reading" index={1}>
          Mind Reading
        </GameLink>

        <motion.div 
          className="flex items-center justify-center gap-3"
          initial={{ opacity: 0, scaleX: 0 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ delay: 1.4, duration: 0.6 }}
        >
          <motion.div 
            className="w-2 h-2 rounded-full bg-purple-400/60"
            animate={{ scale: [1, 1.3, 1], opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <div className="w-20 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" />
          <motion.div 
            className="w-2 h-2 rounded-full bg-blue-400/60"
            animate={{ scale: [1, 1.3, 1], opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
          />
        </motion.div>

        <GameLink href="/who-said-what" isAuth={isAuthenticated} testId="link-who-said-what" index={2}>
          Who Said What
        </GameLink>
      </motion.div>

      <motion.div
        className="absolute bottom-6 left-1/2 transform -translate-x-1/2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.5 }}
        transition={{ delay: 2, duration: 0.5 }}
      >
        <motion.div 
          className="w-6 h-10 border-2 border-white/30 rounded-full flex justify-center pt-2"
          animate={{ y: [0, 6, 0] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
        >
          <motion.div 
            className="w-1 h-2 bg-white/50 rounded-full"
            animate={{ opacity: [0.5, 1, 0.5], y: [0, 4, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
          />
        </motion.div>
      </motion.div>
    </div>
  );
}
