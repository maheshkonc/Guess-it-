import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle, X, Send, Loader2 } from "lucide-react";
import kakashiCharacter from "@assets/image_1766340157679.png";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { apiRequest } from "@/lib/queryClient";

interface Message {
  role: "user" | "assistant";
  content: string;
}

export function FeedbackChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [hasInitialized, setHasInitialized] = useState(false);
  const [movingRight, setMovingRight] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      const directionInterval = setInterval(() => {
        setMovingRight((prev) => !prev);
      }, 10000);
      return () => clearInterval(directionInterval);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && !hasInitialized) {
      initializeChat();
    }
  }, [isOpen, hasInitialized]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const initializeChat = async () => {
    setIsLoading(true);
    try {
      const res = await apiRequest("POST", "/api/feedback/chat", { messages: [] });
      const data = await res.json();
      setMessages([{ role: "assistant", content: data.response }]);
      setHasInitialized(true);
    } catch (error) {
      setMessages([{ role: "assistant", content: "Hey there! How's your experience with our games? Any suggestions or feedback?" }]);
      setHasInitialized(true);
    }
    setIsLoading(false);
  };

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: "user", content: input.trim() };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput("");
    setIsLoading(true);

    try {
      const res = await apiRequest("POST", "/api/feedback/chat", { messages: newMessages });
      const data = await res.json();
      setMessages([...newMessages, { role: "assistant", content: data.response }]);
    } catch (error) {
      setMessages([...newMessages, { role: "assistant", content: "Thanks for sharing! I appreciate your feedback." }]);
    }
    setIsLoading(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="fixed bottom-24 right-6 z-50 w-80 sm:w-96"
            data-testid="feedback-chat-dialog"
          >
            <Card className="flex flex-col h-[400px] shadow-2xl border-purple-500/30 bg-background/95 backdrop-blur-sm">
              <div className="flex items-center justify-between gap-2 p-4 border-b bg-gradient-to-r from-purple-600/20 to-blue-600/20 rounded-t-md">
                <div className="flex items-center gap-2">
                  <MessageCircle className="h-5 w-5 text-purple-400" />
                  <span className="font-semibold text-foreground">Share Your Feedback</span>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setIsOpen(false)}
                  data-testid="button-close-chat"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <ScrollArea className="flex-1 p-4" ref={scrollRef}>
                <div className="space-y-4">
                  {messages.map((message, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[85%] px-4 py-2 rounded-lg text-sm ${
                          message.role === "user"
                            ? "bg-purple-600 text-white"
                            : "bg-muted text-foreground"
                        }`}
                        data-testid={`message-${message.role}-${index}`}
                      >
                        {message.content}
                      </div>
                    </motion.div>
                  ))}
                  {isLoading && (
                    <div className="flex justify-start">
                      <div className="bg-muted px-4 py-2 rounded-lg">
                        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>

              <div className="p-4 border-t">
                <div className="flex gap-2">
                  <Input
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyPress}
                    placeholder="Type your message..."
                    disabled={isLoading}
                    className="flex-1"
                    data-testid="input-feedback-message"
                  />
                  <Button
                    size="icon"
                    onClick={sendMessage}
                    disabled={!input.trim() || isLoading}
                    data-testid="button-send-message"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {isOpen ? (
          <motion.div
            key="close-button"
            className="fixed bottom-6 right-6 z-50"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            transition={{ type: "spring", stiffness: 200 }}
          >
            <Button
              size="lg"
              onClick={() => setIsOpen(false)}
              className="h-14 w-14 rounded-full shadow-lg bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
              data-testid="button-open-feedback-chat"
            >
              <X className="h-6 w-6" />
            </Button>
          </motion.div>
        ) : (
          <motion.div
            key="character-button"
            onClick={() => setIsOpen(true)}
            className="fixed bottom-4 z-50 cursor-pointer"
            style={{ background: 'none', border: 'none', padding: 0 }}
            initial={{ opacity: 0, left: '5%' }}
            animate={{ 
              opacity: 1,
              left: movingRight ? '85%' : '5%',
              y: [0, -6, 0, -6, 0],
            }}
            exit={{ opacity: 0 }}
            transition={{ 
              opacity: { duration: 0.3 },
              left: { duration: 10, ease: "linear" },
              y: { repeat: Infinity, duration: 0.5, ease: "easeInOut" }
            }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            data-testid="button-open-feedback-chat"
          >
            <img 
              src={kakashiCharacter} 
              alt="Chat with us" 
              className="h-24 w-auto"
              style={{ 
                background: 'transparent',
                transform: movingRight ? 'scaleX(-1)' : 'scaleX(1)'
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
