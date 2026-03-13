import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Loader2, Volume2, X, MessageCircle, Upload, Video, User, Edit2, Briefcase } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import useVoiceController from '../../hooks/useVoiceController';

const API_BASE_URL = import.meta.env.VITE_API_URL;

// ✅ ENHANCED CLIENT-SIDE INTENT DETECTOR (BidBuddy Marketplace Focus)
const detectLocalIntent = (userText) => {
  if (!userText || typeof userText !== 'string') return null;

  let text = userText.normalize('NFKC').toLowerCase();
  text = text.replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();

  // ✅ NAVIGATION INTENTS
  const generalIntents = [
    { keywords: ['marketplace', 'projects', 'mmarket', 'market'], action: { type: 'NAVIGATE', params: { route: '/marketplace' } }, response: 'Opening the Projects Marketplace.' },
    { keywords: ['client', 'employer', 'post'], action: { type: 'NAVIGATE', params: { route: '/client-dashboard' } }, response: 'Navigating to the Client Ecosystem.' },
    { keywords: ['dashboard', 'freelancer', 'home', 'main'], action: { type: 'NAVIGATE', params: { route: '/dashboard' } }, response: 'Navigating to your Freelancer Dashboard.' },
    { keywords: ['profile', 'settings', 'me'], action: { type: 'NAVIGATE', params: { route: '/profile' } }, response: 'Showing your professional profile.' },
    { keywords: ['logout', 'sign out', 'exit'], action: { type: 'LOGOUT' }, response: 'Logging you out safely.' }
  ];

  // ✅ MARKETPLACE SPECIFIC INTENTS
  const marketplaceIntents = [
    { keywords: ['analyze', 'query', 'document', 'rag', 'knowledge'], action: { type: 'QUERY_KNOWLEDGE_BASE' }, response: 'Activating Living Knowledge Base Assistant.' },
    { keywords: ['bid', 'proposal', 'apply'], action: { type: 'START_BIDDING' }, response: 'Opening the Bidding Arena.' },
    { keywords: ['submit', 'send', 'transmit'], action: { type: 'SUBMIT_PROPOSAL' }, response: 'Transmitting your proposal to the client.' }
  ];
  
  const allIntents = [...generalIntents, ...marketplaceIntents];

  for (const intent of allIntents) {
    if (intent.keywords.some(kw => text.includes(kw))) return intent;
  }

  return null;
};

const VoiceBot = () => {
  const { t, i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [conversation, setConversation] = useState([]);
  const [error, setError] = useState(null);
  const [showTextPreview, setShowTextPreview] = useState('');
  
  const { executeAction } = useVoiceController();
  const synthRef = useRef(window.speechSynthesis);

  const speakText = useCallback((text) => {
    if (!synthRef.current) return;
    synthRef.current.cancel(); 
    const utterance = new SpeechSynthesisUtterance(text);
    
    const isKannada = /[\u0C80-\u0CFF]/.test(text);
    utterance.lang = isKannada ? 'kn-IN' : 'en-IN';
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    synthRef.current.speak(utterance);
  }, []);

  const toggleBot = () => setIsOpen(!isOpen);

  const startListening = () => {
    if (!('webkitSpeechRecognition' in window)) {
        setError("Speech recognition not supported");
        return;
    }
    const recognition = new window.webkitSpeechRecognition();
    recognition.lang = i18n.language === 'kn' ? 'kn-IN' : 'en-IN'; 
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event) => {
        const text = event.results[0][0].transcript;
        setShowTextPreview(text);
        if (event.results[0].isFinal) {
            handleVoiceInput(text);
        }
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const handleVoiceInput = async (text) => {
    if (!text.trim()) return;

    setConversation(prev => [...prev, { role: 'user', text, timestamp: Date.now() }]);
    setIsProcessing(true);
    setShowTextPreview('');
    
    const localIntent = detectLocalIntent(text);
    
    try {
        const userId = localStorage.getItem('userId') || 'demo-user';
        const response = await axios.post(`${API_BASE_URL}/voice/query`, {
            userText: text,
            conversationHistory: conversation.slice(-10),
            userId,
            language: i18n.language
        }).catch(() => ({ data: { success: false } })); // Fallback for voice query

        if (response.data.success) {
            const aiText = response.data.aiText;
            const action = response.data.action || (localIntent ? localIntent.action : null);
            
            const aiMsg = { role: 'assistant', text: aiText, timestamp: Date.now() };
            setConversation(prev => [...prev, aiMsg]);
            speakText(aiText);

            if (action) {
                setTimeout(() => executeAction(action, speakText, text), 1000);
            }
        } else {
            // Local Fallback if AI server is down
            const aiText = localIntent ? localIntent.response : "I can help with navigation, queries, and bidding. Just ask me!";
            const aiMsg = { role: 'assistant', text: aiText, timestamp: Date.now() };
            setConversation(prev => [...prev, aiMsg]);
            speakText(aiText);

            if (localIntent) {
                setTimeout(() => executeAction(localIntent.action, speakText, text), 1000);
            }
        }
    } catch (err) {
        console.error('Voice query error:', err);
        const fallback = "Connection error. Reverting to local assistant.";
        setConversation(prev => [...prev, { role: 'assistant', text: fallback, timestamp: Date.now() }]);
        speakText(fallback);
    } finally {
        setIsProcessing(false);
    }
  };

  return (
    <div className="fixed bottom-24 right-6 z-[60]">
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            className="mb-4 w-80 h-[450px] bg-slate-950/95 backdrop-blur-2xl rounded-[2.5rem] border border-white/10 shadow-[0_0_50px_-12px_rgba(79,70,229,0.5)] overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="p-6 bg-indigo-600 flex justify-between items-center relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-purple-600 opacity-50" />
              <div className="relative z-10 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-md">
                   <Briefcase className="w-4 h-4 text-white" />
                </div>
                <span className="font-black text-white tracking-tighter uppercase text-sm">BidBuddy Sparky</span>
              </div>
              <button onClick={toggleBot} className="relative z-10 text-white/80 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Chat Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar relative">
              {/* Cute Sparky Avatar Popup */}
              {conversation.length === 0 && (
                <motion.div 
                  initial={{ opacity: 0, y: 50, scale: 0.8 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
                  className="absolute top-6 left-0 right-0 flex flex-col items-center justify-center z-20 pointer-events-none"
                >
                  <div className="relative">
                    <div className="absolute -top-10 -right-20 bg-white text-indigo-600 px-4 py-2 rounded-2xl rounded-bl-none text-[10px] font-black shadow-xl shadow-indigo-500/20 whitespace-nowrap">
                      Hi! I am Sparky 👋<br/>I will help you now!
                    </div>
                    <div className="w-24 h-24 bg-gradient-to-br from-indigo-400 to-purple-600 rounded-full border-4 border-slate-950 shadow-[0_0_30px_rgba(79,70,229,0.5)] overflow-hidden">
                      <img src="https://api.dicebear.com/7.x/bottts/svg?seed=SparkyAI&backgroundColor=transparent" alt="Sparky" className="w-full h-full object-cover scale-110" />
                    </div>
                  </div>
                </motion.div>
              )}

              {conversation.length === 0 && (
                <div className="text-center py-8 opacity-50 mt-32">
                   <p className="text-[10px] font-black uppercase tracking-widest text-indigo-400 mb-2">Voice Assistant Active</p>
                   <p className="text-xs text-slate-400 px-4">Try saying: "Show me the marketplace" or "Analyze this project brief"</p>
                </div>
              )}
              {conversation.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] p-4 rounded-2xl text-xs font-medium leading-relaxed ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-white/5 text-slate-300 border border-white/5 rounded-tl-none'}`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              
              {isProcessing && (
                <div className="flex justify-start">
                  <div className="bg-white/5 p-4 rounded-2xl rounded-tl-none border border-white/5">
                    <div className="flex gap-1.5 mb-2">
                      <motion.div animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }} transition={{ repeat: Infinity, duration: 1 }} className="w-1.5 h-1.5 bg-indigo-500 rounded-full" />
                      <motion.div animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-1.5 h-1.5 bg-indigo-500 rounded-full" />
                      <motion.div animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-1.5 h-1.5 bg-indigo-500 rounded-full" />
                    </div>
                    <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">Processing...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Input Area */}
            <div className="p-6 bg-white/5 border-t border-white/5 flex flex-col items-center gap-4">
              {showTextPreview && (
                 <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute bottom-32 left-0 right-0 px-6">
                    <div className="bg-indigo-900/80 backdrop-blur-xl p-3 rounded-xl border border-indigo-500/30 text-center">
                       <p className="text-[10px] text-white font-bold italic truncate">{showTextPreview}</p>
                    </div>
                 </motion.div>
              )}
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.9 }}
                onClick={startListening}
                className={`w-20 h-20 rounded-full flex items-center justify-center shadow-2xl transition-all relative ${isListening ? 'bg-red-500' : 'bg-indigo-600 hover:bg-indigo-700'}`}
              >
                {isListening && (
                   <motion.div 
                     animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
                     transition={{ repeat: Infinity, duration: 1.5 }}
                     className="absolute inset-0 rounded-full bg-red-500"
                   />
                )}
                {isListening ? <MicOff className="w-8 h-8 text-white relative z-10" /> : <Mic className="w-8 h-8 text-white" />}
              </motion.button>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em]">Speak with Assistant</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button 
        whileHover={{ scale: 1.1, rotate: 5 }}
        whileTap={{ scale: 0.9 }}
        onClick={toggleBot}
        className="w-16 h-16 rounded-3xl bg-indigo-600 border-[3px] border-slate-950 shadow-[0_20px_50px_-12px_rgba(79,70,229,0.5)] flex items-center justify-center text-white overflow-hidden group"
      >
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent transform -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
        <MessageCircle className="w-7 h-7" />
      </motion.button>
    </div>
  );
};

export default VoiceBot;
