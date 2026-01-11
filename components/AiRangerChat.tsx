
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GoogleGenAI, Chat } from "@google/genai";
import { ObservationData, LocationContext, Observation, RawDetectionLabel } from '../types.ts';
import { askAiRangerChat } from '../services/gemini.ts';

interface ChatMessage {
  sender: 'user' | 'ai';
  text: string;
}

interface AiRangerChatProps {
  location: LocationContext;
  observations: Observation[]; // Keep this as Observation[] to match App.tsx prop
  ecoCredits: number;
  globalHealthIndex: number;
  onClose: () => void;
}

export const AiRangerChat: React.FC<AiRangerChatProps> = ({
  location,
  observations,
  ecoCredits,
  globalHealthIndex,
  onClose,
}) => {
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatSessionRef = useRef<Chat | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Initialize Gemini chat session
    const initializeChat = async () => {
      // Always create a new GoogleGenAI instance to ensure the latest API key from the dialog is used.
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      chatSessionRef.current = ai.chats.create({
        model: 'gemini-3-flash-preview',
        config: {
            temperature: 0.7, // Keep responses focused and coherent
        }
      });
      setChatMessages([{ sender: 'ai', text: `Hello Ranger! I'm your AI assistant for the ${location.name} monitoring station. Ask me anything about the current environmental status or recent observations.` }]);
    };

    initializeChat();
  }, [location.name]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const handleSendMessage = async () => {
    if (!chatInput.trim() || isChatLoading || !chatSessionRef.current) return;

    const userMessage = chatInput;
    setChatMessages(prev => [...prev, { sender: 'user', text: userMessage }]);
    setChatInput('');
    setIsChatLoading(true);

    try {
      const response = await askAiRangerChat(
        chatSessionRef.current,
        userMessage,
        // The `askAiRangerChat` function expects `ObservationData[]`, so we map the received `Observation[]` to `ObservationData[]`.
        { location, observations: observations.map(o => o.data), ecoCredits, globalHealthIndex }
      );
      setChatMessages(prev => [...prev, { sender: 'ai', text: response }]);
    } catch (error) {
      console.error("Failed to get AI Ranger chat response:", error);
      setChatMessages(prev => [...prev, { sender: 'ai', text: "Error: Could not connect to AI Ranger. Please try again." }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'tween', duration: 0.3 }}
      className="fixed inset-y-0 right-0 w-96 bg-gray-900/90 backdrop-blur-md border-l border-white/10 flex flex-col z-[70]"
    >
      <div className="h-16 flex items-center justify-between px-6 border-b border-white/10 bg-black/20">
        <h2 className="text-sm font-bold tracking-widest text-blue-400 uppercase">AI Ranger Chat</h2>
        <button onClick={onClose} className="text-white/50 hover:text-white transition-colors">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 ranger-log">
        {chatMessages.map((msg, index) => (
          <div
            key={index}
            className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[75%] p-3 rounded-lg text-sm ${
                msg.sender === 'user'
                  ? 'bg-blue-600/30 text-white/90'
                  : 'bg-gray-700/50 text-white/80'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}
        {isChatLoading && (
          <div className="flex justify-start">
            <div className="max-w-[75%] p-3 rounded-lg text-sm bg-gray-700/50 text-white/60 italic">
              AI is typing...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 border-t border-white/10 bg-black/40 flex items-center gap-2">
        <input
          type="text"
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          onKeyPress={(e) => { if (e.key === 'Enter') handleSendMessage(); }}
          placeholder="Ask AI Ranger..."
          className="flex-1 px-4 py-2 text-sm bg-white/5 border border-white/10 rounded-full focus:outline-none focus:ring-1 focus:ring-blue-500/50 text-white placeholder-white/40"
          disabled={isChatLoading}
        />
        <button
          onClick={handleSendMessage}
          className="bg-blue-600/50 hover:bg-blue-600/70 text-white p-2 rounded-full transition-colors disabled:opacity-50"
          disabled={isChatLoading || !chatInput.trim()}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg>
        </button>
      </div>
    </motion.div>
  );
};