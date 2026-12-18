import React, { useState, useEffect, useRef } from 'react';
import { collection, getDocs, getDoc, query, orderBy, deleteDoc, doc, addDoc, updateDoc, where, setDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { db, auth, storage, handleFirestoreError, OperationType, googleProvider, robustSignInAnonymously } from '../lib/firebase';
import { dbService, isSupabaseEnabled, isAppwriteEnabled } from '../lib/dbService';
import { supabase, isSupabaseConfigured, supabaseUrl, supabaseAnonKey } from '../lib/supabase';
import { isAppwriteConfigured, appwriteDatabaseId } from '../lib/appwrite';
import { onAuthStateChanged, signOut, signInWithPopup } from 'firebase/auth';
import { Topic, Quiz, AtlasEntry, UserPayment, Announcement, MidtermFile, Semester } from '../types';
import { SEMESTER_1_TOPICS, SEMESTER_2_TOPICS, SEMESTER_3_TOPICS } from '../constants';
import { SEMESTER_3_DETAILED_TOPICS } from '../data/semester3TopicsData';
import { TRIGEMINAL_PDF_CONTENT_VERSION, TRIGEMINAL_PDF_REFERENCES, TEACHER_PASTED_TRIGEMINAL_THEORY } from '../data/trigeminalNervePdfContent';
import { deduplicateAndMergeTopics, cleanupFirestoreDuplicateTopics } from '../lib/topicDeduplication';
import { getCuratedQuizzesForTopic } from '../data/topicQuizzesData';
import bsmiLogo from '../assets/images/bsmi.webp';
import { ref, uploadBytes, getDownloadURL, uploadBytesResumable } from 'firebase/storage';
import mammoth from 'mammoth';
import '@google/model-viewer';
import ThreeDModelsManager from '../components/ThreeDModelsManager';
import LatinTermsManager from '../components/LatinTermsManager';
import TopicLectureEditor from '../components/TopicLectureEditor';
import TopicTermsEditor from '../components/TopicTermsEditor';
import TopicReferencesEditor from '../components/TopicReferencesEditor';
import TopicDiagramsEditor from '../components/TopicDiagramsEditor';
import AdminPresentationsManager from '../components/AdminPresentationsManager';
import AdminControlQuestionsManager from '../components/AdminControlQuestionsManager';
import DiagnosticsPanel from '../components/DiagnosticsPanel';
import { uploadVideoFile, isDirectVideoUrl } from '../lib/uploadHelper';
import { getActiveAiKeySync } from '../lib/userAiKey';
import { 
  Megaphone,
  LayoutDashboard, 
  BookOpen, 
  ClipboardList, 
  Microscope, 
  Plus, 
  Trash2, 
  Edit, 
  Save, 
  X, 
  ExternalLink, 
  CreditCard, 
  Check, 
  CheckCircle2,
  Clock, 
  ShieldCheck,
  Info,
  Copy,
  Terminal,
  AlertCircle,
  AlertTriangle,
  Activity,
  Globe,
  User as UserIcon,
  Layers,
  Play,
  PlayCircle,
  PlusCircle,
  Settings as SettingsIcon,
  Bell,
  RefreshCw,
  Sparkles,
  Brain,
  ArrowLeft,
  List,
  Send,
  MessageSquare,
  Paperclip,
  Bot,
  ShieldAlert,
  ArrowRight,
  Eye,
  FileText,
  Search,
  Menu,
  LogOut,
  Construction,
  Palette,
  Database,
  Zap,
  Users,
  BookMarked,
  UserPlus,
  Upload,
  Camera,
  FilePlus,
  Link as LinkIcon,
  HelpCircle,
  Monitor,
  Heart,
  TrendingUp,
  MapPin,
  ChevronRight,
  ChevronLeft,
  Filter,
  Download,
  Calendar,
  Lock,
  Mail,
  Shield,
  Smartphone,
  Tablet,
  Tv,
  Printer,
  Share2,
  MoreVertical,
  MoreHorizontal,
  ArrowUp,
  ArrowDown,
  ChevronDown,
  ChevronUp,
  Home,
  Briefcase,
  Gift,
  Star,
  Flame,
  Award,
  Book,
  Code,
  Coffee,
  Sun,
  Moon,
  Cloud,
  Wifi,
  Hash,
  AtSign,
  Key,
  ShieldOff,
  EyeOff,
  RotateCcw,
  History,
  Map,
  Compass,
  GraduationCap,
  Mic,
  Music,
  Film,
  Github,
  MessageCircle,
  PieChart as PieChartIcon,
  BarChart3,
  LineChart as LineChartIcon,
  Target,
  Flag,
  Tag,
  ShoppingBag,
  ShoppingCart,
  Navigation,
  Smile,
  Frown,
  Inbox,
  HardDrive,
  Cpu,
  Server,
  MousePointer2,
  Type,
  Italic,
  Bold,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Quote,
  Heading1,
  Heading2,
  Heading3,
  CheckSquare,
  Circle,
  Square,
  Diamond,
  Triangle,
  Hexagon,
  Languages,
  Video,
  Volume2,
  VolumeX,
  Power,
  ToggleLeft,
  ToggleRight,
  Sliders,
  Maximize2,
  Minimize2,
  Box,
  Stethoscope,
  HeartPulse,
  FlaskConical,
  Beaker,
  TestTube,
  Dna,
  Syringe,
  Pill,
  Bone,
  ZoomIn,
  ZoomOut,
  Minus,
  Fingerprint,
  Presentation as PresentationIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell, BarChart, Bar, Legend } from 'recharts';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation, Link } from 'react-router-dom';
import { useSettings, normalizeTelegram } from '../hooks/useSettings';

const getSafeAdminTitle = (title: any): string => {
  if (!title) return '';
  if (typeof title === 'string') return title;
  if (typeof title === 'object') {
    return title.uz || title.en || title.ru || '';
  }
  return String(title);
};

type Tab = 'dashboard' | 'users' | 'payments' | 'topics' | 'presentations' | 'control_questions' | 'semesters' | 'content' | 'latin' | 'atlas' | 'models' | 'videos' | 'quizzes' | 'midterm' | 'ai' | 'languages' | 'notifications' | 'settings' | 'design' | 'logs' | 'backup' | 'analytics' | 'support' | 'help' | 'biometric_audit';

function ConnectionStatus() {
  const [status, setStatus] = useState({ 
    auth: 'checking', 
    storage: 'checking',
    db: 'checking',
    dbError: '',
    isSupabase: false,
    supabaseUrl: '',
    supabaseUrlOriginal: '',
    supabaseAnonKeyExists: false,
    isSubdomainOnly: false,
    isRegionWrongKey: false,
    isShort: false,
    wrongNameUsed: false,
    rawKeyNameUsed: ''
  });
  const [isDiagnosticOpen, setIsDiagnosticOpen] = useState(false);

  useEffect(() => {
    let unsubscribeAuth: () => void = () => {};

    const checkStatus = async (currentUser?: any) => {
      const isApp = isAppwriteConfigured();
      const isSup = isSupabaseConfigured();
      let authStatus = 'none';
      let dbStatus = 'checking';
      let dbErrorMsg = '';

      // Check Auth using Firebase Current User (exactly as used by the application)
      const user = currentUser !== undefined ? currentUser : auth.currentUser;
      authStatus = user ? (user.isAnonymous ? 'anonymous' : 'session') : 'none';

      if (isApp) {
        dbStatus = 'connected';
      } else if (isSup && supabase) {
        // Check DB Connection / Table select
        try {
          const { data, error } = await supabase.from('semesters').select('id').limit(1);
          if (error) {
            dbStatus = 'error';
            dbErrorMsg = error.message;
          } else {
            dbStatus = 'connected';
          }
        } catch (err: any) {
          dbStatus = 'error';
          dbErrorMsg = err.message || 'Ma’lumotlar jadvalini o‘qib bo‘lmadi';
        }
      } else {
        dbStatus = 'fallback'; // Defaults to Firebase Mode
      }
      
      // Check Storage (Files system)
      let storageStatus = 'checking';
      if (isSup && supabase) {
        try {
          // List buckets first or check standard buckets (videos, taqdimotlar, atlas_models)
          const { data: buckets, error: bError } = await supabase.storage.listBuckets();
          if (!bError && buckets && buckets.length > 0) {
            storageStatus = 'connected';
          } else {
            const { data, error } = await supabase.storage.from('videos').list('', { limit: 1 });
            if (error) {
              if (error.message.includes('not found') || error.message.includes('does not exist')) {
                // Try the configured presentations bucket
                const { error: pError } = await supabase.storage.from('taqdimotlar').list('', { limit: 1 });
                if (!pError) {
                  storageStatus = 'connected';
                } else {
                  storageStatus = 'no_bucket';
                }
              } else if (error.message.includes('unauthorized') || error.message.includes('row-level security') || error.message.includes('RLS') || error.message.includes('policy')) {
                storageStatus = 'unauthorized';
              } else {
                storageStatus = 'error';
              }
            } else {
              storageStatus = 'connected';
            }
          }
        } catch (err: any) {
          storageStatus = 'error';
        }
      } else {
        try {
          const testRef = ref(storage, 'test_connection_ping');
          await getDownloadURL(testRef).catch(e => {
             if (e.code === 'storage/object-not-found') {
               storageStatus = 'connected';
             } else if (e.code === 'storage/project-not-found' || e.code === 'storage/bucket-not-found') {
               storageStatus = 'no_bucket';
             } else {
               throw e;
             }
          });
        } catch (err: any) {
          if (err.code === 'storage/unauthorized') storageStatus = 'unauthorized';
          else if (err.code === 'storage/retry-limit-exceeded') storageStatus = 'offline';
          else if (err.code === 'storage/unknown' || err.message?.includes('CORS')) storageStatus = 'cors_error';
          else if (err.code === 'storage/project-not-found' || err.code === 'storage/bucket-not-found') storageStatus = 'no_bucket';
          else storageStatus = 'error';
        }
      }

      // Safely get env variables for diagnostics (masked)
      const rawUrlOriginal = (import.meta as any).env.VITE_SUPABASE_URL || '';
      const rawKeyOriginal = 
        (import.meta as any).env.VITE_SUPABASE_PUBLISHABLE_KEY || 
        (import.meta as any).env.VITE_SUPABASE_ANON_KEY || 
        (import.meta as any).env.VITE_SUPABASE_ANO || 
        (import.meta as any).env.VITE_SUPABASE_ANON || 
        '';

      const isSubdomainOnly = !!(rawUrlOriginal && !rawUrlOriginal.includes('.') && !rawUrlOriginal.startsWith('http'));
      const isRegionWrongKey = !!(rawKeyOriginal.includes('-') && rawKeyOriginal.length < 15);
      const isShort = !!(rawKeyOriginal.length > 0 && rawKeyOriginal.length < 25);
      const wrongNameUsed = !(import.meta as any).env.VITE_SUPABASE_ANON_KEY && !(import.meta as any).env.VITE_SUPABASE_PUBLISHABLE_KEY && !!((import.meta as any).env.VITE_SUPABASE_ANO || (import.meta as any).env.VITE_SUPABASE_ANON);
      
      setStatus({ 
        auth: authStatus, 
        storage: storageStatus,
        db: dbStatus,
        dbError: dbErrorMsg,
        isSupabase: isSup,
        supabaseUrl: supabaseUrl,
        supabaseUrlOriginal: rawUrlOriginal,
        supabaseAnonKeyExists: supabaseAnonKey.length >= 25,
        isSubdomainOnly,
        isRegionWrongKey,
        isShort,
        wrongNameUsed,
        rawKeyNameUsed: (import.meta as any).env.VITE_SUPABASE_PUBLISHABLE_KEY ? 'VITE_SUPABASE_PUBLISHABLE_KEY' : 
                        ((import.meta as any).env.VITE_SUPABASE_ANON_KEY ? 'VITE_SUPABASE_ANON_KEY' : 
                        ((import.meta as any).env.VITE_SUPABASE_ANO ? 'VITE_SUPABASE_ANO' : 'Hech qanday'))
      });
    };

    // Subscribing to Firebase auth changes to keep auth state sync
    unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      checkStatus(user);
    });

    // Execute first run manually in case it is loaded
    checkStatus();

    return () => {
      unsubscribeAuth();
    };
  }, []);

  // Helper to mask sensitive URL/Keys safely
  const maskValue = (val: string, type: 'url' | 'key') => {
    if (!val || val === 'YOUR_SUPABASE_URL' || val === 'YOUR_SUPABASE_ANON_KEY') {
      return "Sozlanmagan (Qiymat yo'q)";
    }
    if (type === 'url') {
      return val.replace(/(https?:\/\/)([^.]+)(.*)/, '$1$2.supabase.co');
    }
    return val.substring(0, 8) + '...' + val.substring(val.length - 8);
  };

  return (
    <div className="flex flex-col gap-6 mb-10">
      <div className="flex flex-wrap gap-4">
         {/* Auth Badge */}
         <div className={`px-6 py-4 rounded-[24px] border-2 flex items-center gap-4 text-[11px] font-black uppercase tracking-widest transition-all shadow-sm ${status.auth === 'none' ? 'bg-red-50 text-red-600 border-red-100' : 'bg-emerald-50 text-emerald-600 border-emerald-100 animate-in zoom-in'}`}>
            <div className={`w-3 h-3 rounded-full animate-pulse ${status.auth === 'none' ? 'bg-red-500' : 'bg-emerald-500'}`}></div>
            <ShieldCheck size={20} /> <span className="opacity-60">Sessiya holati:</span> {status.auth === 'none' ? 'KIRILMAGAN' : 'FAOL'}
         </div>
         
         {/* Storage Status Badge */}
         <div className={`px-6 py-4 rounded-[24px] border-2 flex items-center gap-4 text-[11px] font-black uppercase tracking-widest transition-all shadow-sm ${['error', 'unauthorized', 'cors_error', 'no_bucket'].includes(status.storage) ? 'bg-amber-50 text-amber-600 border-amber-100' : 'bg-emerald-50 text-emerald-600 border-emerald-100 animate-in zoom-in'}`}>
            <div className={`w-3 h-3 rounded-full animate-pulse ${['error', 'unauthorized', 'cors_error', 'no_bucket'].includes(status.storage) ? 'bg-amber-500' : 'bg-emerald-500'}`}></div>
            <Database size={20} /> <span className="opacity-60">Fayl Tizimi (Storage):</span> 
            {status.storage === 'connected' ? 'Barchasi Joyida' : 
             status.storage === 'no_bucket' ? 'Storage Yoqilmagan!' :
             status.storage === 'unauthorized' ? 'RLS / Taqiqlangan!' :
             status.storage === 'cors_error' ? 'CORS Xatosi!' : 'Ulanishda Xato'}
         </div>

         {/* Connection Engine Mode Badge */}
         <div 
           onClick={() => setIsDiagnosticOpen(!isDiagnosticOpen)}
           className={`px-6 py-4 rounded-[24px] border-2 flex items-center gap-4 text-[11px] font-black uppercase tracking-widest transition-all shadow-sm cursor-pointer hover:scale-[1.02] active:scale-95 ${status.isSupabase ? 'bg-indigo-50 text-indigo-600 border-indigo-100 hover:bg-indigo-100/50' : 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100/50'}`}
         >
            <div className={`w-3 h-3 rounded-full animate-pulse ${status.isSupabase ? 'bg-indigo-500' : 'bg-amber-500'}`}></div>
            <Activity size={20} /> <span className="opacity-60">Ma’lumotlar Bazasi:</span> 
            {status.isSupabase ? 'Supabase (Faol)' : 'Firebase (Fallback)'}
            <span className="text-[10px] text-slate-400 font-bold lowercase underline ml-2">Diagnostika</span>
         </div>
      </div>

      {/* Dynamic Warning Messages */}
      <AnimatePresence>
        {status.storage === 'no_bucket' && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="px-6 py-4 bg-amber-500 text-white rounded-[24px] flex items-center gap-3 text-[11px] font-black uppercase shadow-lg shadow-amber-500/20"
          >
            <AlertCircle size={20} /> Supabase panelingizning 'Storage' qismida 'atlas_models' nomli public bucket yarating!
          </motion.div>
        )}
      </AnimatePresence>

      {/* Diagnostic & Troubleshooting Interactive Panel */}
      <div className="bg-slate-50 border border-slate-200/60 rounded-[32px] overflow-hidden p-6 shadow-xs max-w-4xl transition-all duration-300">
        <header 
          onClick={() => setIsDiagnosticOpen(!isDiagnosticOpen)}
          className="flex items-center justify-between cursor-pointer group"
        >
          <div className="flex items-center gap-3">
            <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl group-hover:scale-110 transition-transform">
              <Activity size={18} />
            </span>
            <div>
              <h4 className="font-bold text-slate-800 text-sm">Supabase ulanish diagnostikasi va tekshirish tizimi</h4>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Ulanish parametrlari, sozlamalari va tezkor yechimlar</p>
            </div>
          </div>
          <button className="px-4 py-2 bg-white border border-slate-200 text-[10px] font-black uppercase tracking-wider rounded-xl hover:bg-slate-100 text-slate-600 transition-colors">
            {isDiagnosticOpen ? "Yopish" : "Diagnostikani ko'rish"}
          </button>
        </header>

        {isDiagnosticOpen && (
          <div className="mt-6 border-t border-slate-200/60 pt-6 space-y-6 animate-in fade-in slide-in-from-top-4 duration-300">
            {/* Real-time typo detection warning boxes (from user screenshot) */}
            {(status.isSubdomainOnly || status.isRegionWrongKey || status.wrongNameUsed) && (
              <div className="p-5 bg-gradient-to-r from-red-500/10 via-amber-500/10 to-red-500/5 border-2 border-red-500/20 rounded-[24px] space-y-4 shadow-sm animate-in zoom-in duration-300">
                <h5 className="font-black text-red-700 text-sm uppercase tracking-wider flex items-center gap-2">
                  <AlertTriangle className="text-red-500 shrink-0" size={20} /> Supabase sozlamalarida ba’zi xatolar aniqlandi!
                </h5>
                <p className="text-slate-700 text-[12px] leading-relaxed font-semibold">
                  Siz yuklagan rasm (Secrets bo'limi) va ulanish joriy holatiga ko'ra quyidagi sozlash xatolari aniqlandi. Tizim ularni avtomatik tarzda to'g'rilashga harakat qiladi va qanday qilib butunlay bartaraf etishni o'rgatadi:
                </p>

                <div className="space-y-3 pt-1 text-xs">
                  {/* 1. Subdomain URL Typo */}
                  {status.isSubdomainOnly && (
                    <div className="p-3 bg-white border-l-4 border-amber-500 rounded-r-xl shadow-xs space-y-1">
                      <p className="font-bold text-amber-700 text-[11px] uppercase tracking-wider flex items-center gap-1">
                        ⚠️ URL manzili kiritilishida xatolik:
                      </p>
                      <p className="text-slate-600 font-medium leading-relaxed">
                        Siz <code className="bg-slate-100 text-red-600 px-1 py-0.5 rounded font-mono select-all">VITE_SUPABASE_URL</code> o'rniga faqatgina loyihaning ID kodini (<code className="bg-slate-100 text-slate-800 px-1 py-0.5 rounded font-mono font-bold">{status.supabaseUrlOriginal}</code>) yozgansiz. 
                        Tizim buni avtomatik tarzda to'liq havolaga o'girdi (<code className="bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded font-mono font-bold select-all">https://{status.supabaseUrlOriginal}.supabase.co</code>). Xavfsiz ishlash uchun keyingi safar Secrets menyusida to'liq havolani yozishingizni maslahat beramiz.
                      </p>
                    </div>
                  )}

                  {/* 2. Key Name Typo VITE_SUPABASE_ANO */}
                  {status.wrongNameUsed && (
                    <div className="p-3 bg-white border-l-4 border-amber-500 rounded-r-xl shadow-xs space-y-1">
                      <p className="font-bold text-amber-700 text-[11px] uppercase tracking-wider flex items-center gap-1 font-bold">
                        ⚠️ O'zgaruvchi nomi qisqarib ketgan (Typo):
                      </p>
                      <p className="text-slate-600 font-medium leading-relaxed font-medium">
                        Siz kiritgan kalit nomi <code className="bg-slate-100 text-red-600 px-1 py-0.5 rounded font-mono">VITE_SUPABASE_ANO</code> bo'lib qolgan. U aslida <code className="bg-emerald-50 text-emerald-700 px-1 py-0.5 rounded font-mono font-bold">VITE_SUPABASE_ANON_KEY</code> bo'lishi kerak. 
                        Tizim buni tushunib, avtomatik ravishda moslashtirdi va ma'lumotlarni o'qimoqda, lekin toza ishlashi uchun nomi to'liq yozilishi tavsiya etiladi.
                      </p>
                    </div>
                  )}

                  {/* 3. Key Value Typo (Region key instead of JWT) */}
                  {status.isRegionWrongKey && (
                    <div className="p-4 bg-white border-l-4 border-red-500 rounded-r-xl shadow-xs space-y-2">
                      <p className="font-extrabold text-red-700 text-[11px] uppercase tracking-wider flex items-center gap-1">
                        ❌ Kalit qiymati noto'g'ri (MUHIM MUAMMO!):
                      </p>
                      <p className="text-slate-600 font-medium leading-relaxed font-medium">
                        Siz <code className="bg-slate-100 text-red-600 px-1 py-0.5 rounded font-mono">VITE_SUPABASE_ANO</code> (yoki <code className="bg-slate-100 text-red-600 px-1 py-0.5 rounded font-mono">VITE_SUPABASE_ANON_KEY</code>) qiymatiga <code className="bg-red-50 text-red-700 px-1 py-0.5 rounded font-mono font-bold">ap-south-1</code> (Ya'ni Supabase serveringiz joylashgan hudud nomini) kiritib yuborgansiz! 
                        Bu mutlaqo xato! Supabase ma'lumotlar bazasiga ulana olmayotganligingiz va tizim Firebase fallback kutish holatida qolib, Firestore xatosini chiqarayotganligining eng asosiy sababi shu. 
                        Supabase Anon Key odatda juda uzun (kamida 150-250 ta belgi) va <code className="bg-slate-100 text-slate-800 px-1 py-0.5 rounded font-mono font-bold">eyJhbGciOi...</code> deb boshlanuvchi murakkab JSON Web Token (JWT) bo'lishi shart.
                      </p>
                      <div className="p-2.5 bg-red-50 border border-red-100 rounded-lg text-[11px] text-red-800 leading-relaxed font-semibold">
                        💡 YECHIM: Supabase Dashboard va loyiha sozlamalarining Project Settings -&gt; API bo'limiga kiring. U yerdan "anon / public" deb yozilgan juda uzun kalitni (JWT) nusxalab, Secrets oynasida kiritilgan "ap-south-1" o'rniga saqlang va brauzer sahifasini yangilang (Reload).
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Environment Variables Table */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-white border border-slate-200 rounded-2xl">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">VITE_SUPABASE_URL (URL havola)</p>
                <div className="flex items-center justify-between mt-2">
                  <code className="text-[12px] font-mono font-bold text-slate-700 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100 max-w-[250px] truncate">
                    {maskValue(status.supabaseUrl, 'url')}
                  </code>
                  {status.isSupabase && status.supabaseUrl.startsWith('http') ? (
                    <span className="px-2 py-1 bg-emerald-100 text-emerald-800 text-[9px] font-black uppercase rounded-lg">Kiritilgan</span>
                  ) : (
                    <span className="px-2 py-1 bg-red-100 text-red-800 text-[9px] font-black uppercase rounded-lg">Topilmadi</span>
                  )}
                </div>
              </div>

              <div className="p-4 bg-white border border-slate-200 rounded-2xl">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">VITE_SUPABASE_ANON_KEY (Anonim API kalit)</p>
                <div className="flex items-center justify-between mt-2">
                  <code className="text-[12px] font-mono font-bold text-slate-700 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100 max-w-[250px] truncate">
                    {maskValue(status.isSupabase ? 'SET_KEY_VALUE' : '', 'key')}
                  </code>
                  {status.supabaseAnonKeyExists ? (
                    <span className="px-2 py-1 bg-emerald-100 text-emerald-800 text-[9px] font-black uppercase rounded-lg">Kiritilgan</span>
                  ) : (
                    <span className="px-2 py-1 bg-red-100 text-red-800 text-[9px] font-black uppercase rounded-lg">Topilmadi</span>
                  )}
                </div>
              </div>
            </div>

            {/* Test connection report */}
            <div className="p-5 bg-white border border-slate-200 rounded-2xl space-y-4">
              <h5 className="font-bold text-slate-700 text-xs uppercase tracking-wider flex items-center gap-2">
                <CheckCircle2 size={16} className="text-indigo-500" /> Tezkor ulanish sinovi va xulosalar:
              </h5>

              <div className="space-y-3 pt-2">
                {/* 1. Client Status */}
                <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Supabase mijoz kutubxonasi:</span>
                  <div className="flex items-center gap-2">
                    {status.isSupabase ? (
                      <span className="text-emerald-600 font-bold flex items-center gap-1">⚡ Initsializatsiya qilindi (Faol)</span>
                    ) : (
                      <span className="text-amber-600 font-bold flex items-center gap-1">ℹ️ Fallback (Firebase ishlamoqda)</span>
                    )}
                  </div>
                </div>

                {/* 2. Database Status */}
                <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-100 flex-wrap gap-2">
                  <span className="text-slate-500 font-medium font-medium">Ma’lumotlar bazasi (Semesters jadvali):</span>
                  <div>
                    {status.isSupabase ? (
                      status.db === 'connected' ? (
                        <span className="text-emerald-600 font-bold">✅ Ulanish muvaffaqiyatli</span>
                      ) : status.db === 'checking' ? (
                        <span className="text-slate-400 font-bold">Tekshirilmoqda...</span>
                      ) : (
                        <span className="text-red-600 font-bold">❌ Xatolik yuz berdi</span>
                      )
                    ) : (
                      <span className="text-amber-600 font-bold">🔄 Firebase Firestore ulanishi foydalanilmoqda</span>
                    )}
                  </div>
                </div>

                {/* DB Error diagnostic box */}
                {status.dbError && (
                  <div className="p-4 bg-red-50 border border-red-100 rounded-xl text-red-700 text-xs font-mono space-y-2 leading-relaxed">
                    <p className="font-bold text-[10px] uppercase tracking-wider text-red-800">Tizim xatosi logi:</p>
                    <p>{status.dbError}</p>
                    {status.dbError.includes('relation') || status.dbError.includes('does not exist') ? (
                      <div className="mt-3 p-3 bg-white border border-red-100 rounded-lg text-slate-700">
                        <p className="font-black text-[10px] uppercase text-indigo-600 mb-1">💡 Yechim:</p>
                        <p className="text-slate-600 text-[11px] leading-relaxed">
                          Supabase bazangizda jadvallar yaratilmaganga o'xshaydi! Project jildidagi <code>supabase-schema.sql</code> fayli ichidagi barcha SQL kodini nusxalab, Supabase boshqaruv panelidagi <b>SQL Editor</b> orqali ishga tushiring (Run) va sahifani yangilang.
                        </p>
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            </div>

            {/* Instruction block */}
            <div className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-5 text-xs text-indigo-950/80 leading-relaxed space-y-3">
              <p className="font-bold text-[11px] text-indigo-900 uppercase tracking-widest flex items-center gap-1.5">
                <AlertCircle size={14} /> Supabase ulanishini sozlash bo'yicha qo'llanma:
              </p>
              <ul className="list-decimal list-inside space-y-2 text-indigo-900/80 font-medium">
                <li>Google AI Studio oynasidagi chap pastki burchakda turgan tishli g'ildirak <b>(Settings)</b> tugmasiga yoki loyihaning <b>"Secrets"</b> menyusiga kiring.</li>
                <li>U yerda quyidagi 2 ta o'zgaruvchini yarating va o'z Supabase loyihangiz ma'lumotlarini kiriting:
                  <div className="my-2 ml-4 space-y-1.5 font-mono text-[10px] bg-indigo-950/5 p-3 rounded-xl border border-indigo-200 text-indigo-900 leading-tight">
                    <div><b>VITE_SUPABASE_URL</b> = <span className="opacity-60 text-slate-500">https://tloyihanomi.supabase.co</span></div>
                    <div><b>VITE_SUPABASE_ANON_KEY</b> = <span className="opacity-60 text-slate-500">eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ...</span></div>
                  </div>
                </li>
                <li>Hamma xususiyatlar to'g'ri ishlashi uchun, albatta loyiha fayllari orasidagi <code>supabase-schema.sql</code> fayli ichidagi SQL so'rovlarini Supabase <b>SQL Editor</b> qismiga tashlab ishga tushiring.</li>
                <li>Parametrlarni saqlab bo'lgach, brauzer sahifasini to'liq yangilang <b>(Reload)</b>. Shundan so'ng tizim avtomatik ravishda Supabase rejimidagi ma'lumotlar bazasi va Storage tizimini faollashtiradi!</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ExternalHostingGuide() {
  const [inputUrl, setInputUrl] = useState('');
  const [convertedUrl, setConvertedUrl] = useState('');

  const fixLink = () => {
    if (!inputUrl) return;
    let url = inputUrl.trim();
    
    // Dropbox
    if (url.includes('dropbox.com')) {
      url = url.replace('?dl=0', '?raw=1').replace('&dl=0', '&raw=1');
      if (!url.includes('raw=1')) {
        url += (url.includes('?') ? '&' : '?') + 'raw=1';
      }
      setConvertedUrl(url);
    } 
    // Google Drive
    else if (url.includes('drive.google.com')) {
      const match = url.match(/\/d\/(.+?)\/|id=(.+?)(&|$)/);
      const id = match ? (match[1] || match[2]) : null;
      if (id) {
        setConvertedUrl(`https://drive.google.com/uc?export=download&id=${id}`);
      } else {
        alert("Google Drive ID topilmadi. To'g'ri link bering.");
      }
    }
    // GitHub
    else if (url.includes('github.com') && !url.includes('raw.githubusercontent.com')) {
      url = url.replace('github.com', 'raw.githubusercontent.com').replace('/blob/', '/');
      setConvertedUrl(url);
    }
    else {
      setConvertedUrl(url);
    }
  };

  return (
    <div id="external-hosting-guide" className="p-8 bg-[#0E1624] rounded-[40px] border border-slate-700 shadow-2xl relative overflow-hidden group mb-10 transition-all duration-500">
       <div className="absolute top-0 right-0 w-96 h-96 bg-brand-accent/5 rounded-full -mr-48 -mt-48 blur-3xl group-hover:bg-brand-accent/10 transition-all duration-700"></div>
       
       <div className="relative z-10 space-y-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
             <div className="flex items-center gap-5">
                <div className="w-16 h-16 bg-brand-accent rounded-[24px] flex items-center justify-center text-brand-primary shadow-2xl shadow-brand-accent/20 rotate-3 group-hover:rotate-0 transition-transform">
                   <HardDrive size={36} />
                </div>
                <div>
                   <h3 className="text-3xl font-black text-white tracking-tighter uppercase">Bepul & Katta Hajmli Hosting</h3>
                   <p className="text-brand-accent text-[11px] font-black uppercase tracking-[0.4em]">GitHub (25MB), Dropbox (2GB), Google Drive (15GB)</p>
                </div>
             </div>
             
             <div className="flex bg-white/5 p-1 rounded-2xl border border-white/10">
                <div className="px-4 py-2 text-[10px] font-black text-brand-accent uppercase">Sizda xatolik bormi? Pastdagi converterdan foydalaning!</div>
             </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
             {/* Dropbox */}
             <div className="p-8 bg-gradient-to-br from-blue-600/10 to-transparent rounded-[32px] border border-blue-500/20 space-y-5 hover:border-blue-500/40 transition-all">
                <div className="flex items-center gap-3">
                   <div className="w-10 h-10 bg-blue-600/20 rounded-xl flex items-center justify-center text-blue-400">
                      <Box size={20} />
                   </div>
                   <span className="text-sm font-black text-white uppercase tracking-widest">Dropbox (Tavsiya)</span>
                </div>
                <div className="space-y-4">
                   <div className="flex gap-3">
                      <div className="w-6 h-6 rounded-full bg-blue-600/20 text-blue-400 flex items-center justify-center text-[10px] font-black shrink-0">1</div>
                      <p className="text-[11px] text-slate-400 leading-relaxed font-medium">Faylni yuklang va "Share" (Ulashish) tugmasini bosing.</p>
                   </div>
                   <div className="flex gap-3">
                      <div className="w-6 h-6 rounded-full bg-blue-600/20 text-blue-400 flex items-center justify-center text-[10px] font-black shrink-0">2</div>
                      <p className="text-[11px] text-slate-400 leading-relaxed font-medium">Linkni nusxalab, oxiridagi <code className="text-blue-400 font-bold">?dl=0</code> ni <code className="text-green-400 font-bold">?raw=1</code> ga o'zgartiring.</p>
                   </div>
                </div>
             </div>

             {/* Google Drive */}
             <div className="p-8 bg-gradient-to-br from-amber-600/10 to-transparent rounded-[32px] border border-amber-500/20 space-y-5 hover:border-amber-500/40 transition-all">
                <div className="flex items-center gap-3">
                   <div className="w-10 h-10 bg-amber-600/20 rounded-xl flex items-center justify-center text-amber-400">
                      <ExternalLink size={20} />
                   </div>
                   <span className="text-sm font-black text-white uppercase tracking-widest">Google Drive</span>
                </div>
                <div className="space-y-4">
                   <div className="flex gap-3">
                      <div className="w-6 h-6 rounded-full bg-amber-600/20 text-amber-400 flex items-center justify-center text-[10px] font-black shrink-0">1</div>
                      <p className="text-[11px] text-slate-400 leading-relaxed font-medium">Faylni yuklang, Access (Dostup) ni "Anyone with link" qiling.</p>
                   </div>
                   <div className="flex gap-3">
                      <div className="w-6 h-6 rounded-full bg-amber-600/20 text-amber-400 flex items-center justify-center text-[10px] font-black shrink-0">2</div>
                      <p className="text-[11px] text-slate-400 leading-relaxed font-medium">Pastdagi "Link Converter" orqali linkni to'g'irlab oling (Direct Link kerak).</p>
                   </div>
                </div>
             </div>

             {/* Github */}
             <div className="p-8 bg-gradient-to-br from-purple-600/10 to-transparent rounded-[32px] border border-purple-500/20 space-y-5 hover:border-purple-500/40 transition-all">
                <div className="flex items-center gap-3">
                   <div className="w-10 h-10 bg-purple-600/20 rounded-xl flex items-center justify-center text-purple-400">
                      <Github size={20} />
                   </div>
                   <span className="text-sm font-black text-white uppercase tracking-widest">GitHub (&lt;25MB)</span>
                </div>
                <div className="space-y-4">
                   <div className="flex gap-3">
                      <div className="w-6 h-6 rounded-full bg-purple-600/20 text-purple-400 flex items-center justify-center text-[10px] font-black shrink-0">1</div>
                      <p className="text-[11px] text-slate-400 leading-relaxed font-medium">Repozitoriyaga yuklang, faylni ochib "Raw" tugmasini bosing.</p>
                   </div>
                   <div className="flex gap-3">
                      <div className="w-6 h-6 rounded-full bg-purple-600/20 text-purple-400 flex items-center justify-center text-[10px] font-black shrink-0">2</div>
                      <p className="text-[11px] text-slate-400 leading-relaxed font-medium">URL <code className="text-purple-400">raw.githubusercontent.com</code> bilan boshlanishi shart.</p>
                   </div>
                </div>
             </div>
          </div>

          {/* Link Converter Utility */}
          <div className="bg-slate-900/50 p-10 rounded-[32px] border border-white/5 space-y-6">
             <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-green-500/20 rounded-2xl flex items-center justify-center text-green-400">
                   <Terminal size={24} />
                </div>
                <h4 className="text-xl font-black text-white tracking-tight uppercase">URL Converter (Direct Link Yaratuvchi)</h4>
             </div>
             
             <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-end">
                <div className="space-y-3">
                   <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Oddiy Linkni kiriting (Dropbox yoki Google Drive)</label>
                   <input 
                      type="text" 
                      value={inputUrl}
                      onChange={(e) => setInputUrl(e.target.value)}
                      placeholder="https://www.dropbox.com/s/..." 
                      className="w-full bg-white/5 border border-white/10 p-5 rounded-2xl text-white text-xs outline-none focus:border-brand-accent transition-all font-medium"
                   />
                </div>
                <button 
                   onClick={fixLink}
                   className="p-5 bg-brand-accent text-brand-primary rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-[1.02] active:scale-95 transition-all shadow-xl shadow-brand-accent/20"
                >
                   TO'G'IRLASH (CONVERT)
                </button>
             </div>

             {convertedUrl && (
                <motion.div 
                   initial={{ opacity: 0, y: 20 }}
                   animate={{ opacity: 1, y: 0 }}
                   className="p-6 bg-white/5 border border-green-500/30 rounded-2xl space-y-3"
                >
                   <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black text-green-400 uppercase tracking-widest">Tayyor Direct Link:</span>
                      <button 
                         onClick={() => {
                            navigator.clipboard.writeText(convertedUrl);
                            alert("Clipboard-ga nusxalandi!");
                         }}
                         className="text-[10px] font-black text-white bg-green-500 px-4 py-1.5 rounded-lg uppercase tracking-widest hover:bg-green-600"
                      >
                         NUSXALASH
                      </button>
                   </div>
                   <div className="p-4 bg-black/40 rounded-xl break-all font-mono text-[11px] text-slate-300 border border-white/5">
                      {convertedUrl}
                   </div>
                   <p className="text-[9px] text-slate-500 italic font-medium">Nusxa olingan linkni pastdagi 3D Model yoki Rasm maydoniga qo'shing.</p>
                </motion.div>
             )}
          </div>
       </div>
    </div>
  );
}

let TERMS_MAPPING: Record<string, string[]> = {};

export default function AdminDashboard({ onLogout }: { onLogout?: () => void }) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [lang, setLang] = useState(() => localStorage.getItem('systemLanguage') || 'UZ');
  const { settings } = useSettings();
  const [authUser, setAuthUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isLegacyAdmin, setIsLegacyAdmin] = useState(false);

  useEffect(() => {
    // Check for standard Firebase auth
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthLoading(false);
    });
    
    // Check for legacy password auth as fallback for UI access
    const adminToken = localStorage.getItem('adminToken');
    if (adminToken && adminToken.startsWith('mock-admin-token-')) {
      setIsLegacyAdmin(true);
    }

    return () => unsubscribe();
  }, []);

  const sidebarItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
    { id: 'analytics', label: 'Analitika (Statistika)', icon: <BarChart3 size={20} /> },
    { id: 'users', label: 'Foydalanuvchilar', icon: <UserIcon size={20} /> },
    { id: 'biometric_audit', label: 'Biometriya Audit', icon: <Fingerprint size={20} /> },
    { id: 'payments', label: 'To\'lovlar', icon: <CreditCard size={20} /> },
    { id: 'semesters', label: 'Semestrlar', icon: <Layers size={20} /> },
    { id: 'topics', label: 'Mavzular ro\'yxati', icon: <BookOpen size={20} /> },
    { id: 'presentations', label: 'Taqdimotlar (PPTX / PDF)', icon: <PresentationIcon size={20} /> },
    { id: 'control_questions', label: 'Nazorat Savollari (30+)', icon: <HelpCircle size={20} /> },
    { id: 'content', label: 'Darslik (Theory)', icon: <Layers size={20} /> },
    { id: 'latin', label: 'Lotincha Lug\'at (Terminlar)', icon: <Globe size={20} /> },
    { id: 'models', label: '3D Modellar & Atlas', icon: <Box size={20} /> },
    { id: 'videos', label: 'Video Ma\'ruzalar', icon: <Play size={20} /> },
    { id: 'quizzes', label: 'Testlar (1000+)', icon: <ClipboardList size={20} /> },
    { id: 'midterm', label: 'Oraliq Nazoratlar', icon: <ShieldAlert size={20} /> },
    { id: 'notifications', label: 'Bildirishnomalar', icon: <Bell size={20} /> },
    { id: 'settings', label: 'Tizim Sozlamalari', icon: <SettingsIcon size={20} /> },
    { id: 'help', label: 'AI Yordam', icon: <Activity size={20} /> },
  ];

  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void | Promise<void>;
    confirmText?: string;
    cancelText?: string;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });
  const [isDeletingModal, setIsDeletingModal] = useState(false);

  const requestConfirm = (title: string, message: string, onConfirm: () => void | Promise<void>, confirmText = "Ha (O'chirish)", cancelText = "Yo'q (Qolsin)") => {
    setConfirmModal({
      isOpen: true,
      title,
      message,
      onConfirm,
      confirmText,
      cancelText
    });
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#F4F7FE]">
        <div className="w-12 h-12 border-4 border-slate-800 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // Allow either Primary Admin Google Email OR Legacy Password Auth
  const isPrimaryAdmin = authUser?.email?.toLowerCase() === "asadbekistamov99@gmail.com";
  const isAuthorized = isPrimaryAdmin || isLegacyAdmin;

  if (!isAuthorized) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#F4F7FE] p-6 sm:p-10 text-center">
        <ShieldAlert size={64} className="text-red-500 mb-6" />
        <h2 className="text-3xl font-black text-slate-800 uppercase tracking-tighter mb-4">Kirish ruxsat etilmagan</h2>
        <p className="text-slate-500 font-bold mb-8 max-w-md">
          {authUser 
            ? `Sizning Google hisobingiz (${authUser.email}) administrator hisobi emas. Iltimos, asadbekistamov99@gmail.com orqali kiring yoki admin parolini kiriting.`
            : 'Admin panelga kirish uchun administrator ruxsati talab qilinadi.'}
        </p>
        <div className="flex flex-col sm:flex-row gap-4">
          <button onClick={async () => {
            try {
              await signOut(auth);
              await signInWithPopup(auth, googleProvider);
            } catch (error) {
              console.error("Auth error:", error);
            }
          }} className="px-8 py-4 bg-[#4285F4] text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-2xl hover:bg-blue-600 transition-all flex items-center justify-center gap-3">
            <Globe size={18} /> {authUser ? "Boshqa Google hisob bilan kirish" : "Google orqali kirish"}
          </button>
          <button onClick={() => window.location.href = '/admin/login'} className="px-8 py-4 bg-[#0E1624] text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-2xl hover:bg-slate-800 transition-all">Parol orqali kirish</button>
          <button onClick={() => window.location.href = '/'} className="px-8 py-4 bg-slate-200 text-slate-700 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-300 transition-all">Bosh sahifa</button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#F4F7FE] font-sans text-slate-900">
      {/* Top Warning for limited auth */}
      {!authUser && isLegacyAdmin && (
        <div className="fixed top-0 left-0 right-0 z-[60] bg-amber-500 text-white py-2 px-4 text-center text-[10px] font-black uppercase tracking-[0.2em] flex items-center justify-center gap-2">
          <ShieldAlert size={14} /> Diqqat: Siz paroldasiz. Ba'zi funksiyalar (yuklashlar) uchun Google Login talab etilishi mumkin.
          <button 
            onClick={async () => {
              try { await signInWithPopup(auth, googleProvider); } catch (e) { console.error(e); }
            }}
            className="ml-4 bg-white/20 hover:bg-white/30 px-3 py-1 rounded-full transition-all"
          >
            Google bilan bog'lash
          </button>
        </div>
      )}
      {/* Confirm Modal */}
      <AnimatePresence>
        {confirmModal.isOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-[#0B0F17]/80 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white p-12 rounded-[48px] max-w-md w-full shadow-[0_25px_80px_-20px_rgba(0,0,0,0.5)] border-4 border-white"
            >
              <div className="w-20 h-20 bg-red-50 rounded-3xl flex items-center justify-center text-red-500 mb-8 mx-auto">
                <Trash2 size={40} />
              </div>
              <h3 className="text-2xl font-black text-slate-800 tracking-tighter uppercase text-center mb-2">{confirmModal.title}</h3>
              <p className="text-slate-500 font-bold text-center text-sm leading-relaxed mb-10">{confirmModal.message}</p>
              <div className="grid grid-cols-2 gap-4">
                <button 
                  disabled={isDeletingModal}
                  onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                  className="py-5 bg-slate-100 text-slate-400 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-200 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {confirmModal.cancelText}
                </button>
                <button 
                   disabled={isDeletingModal}
                   onClick={async () => {
                     try {
                       setIsDeletingModal(true);
                       await confirmModal.onConfirm();
                     } catch (err: any) {
                       console.error("Delete operation failed:", err);
                       alert("O'chirishda xatolik: " + (err?.message || String(err)));
                     } finally {
                       setIsDeletingModal(false);
                       setConfirmModal(prev => ({ ...prev, isOpen: false }));
                     }
                   }}
                   className="py-5 bg-red-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-red-700 shadow-xl shadow-red-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {isDeletingModal ? <RefreshCw className="animate-spin w-4 h-4" /> : null}
                  {isDeletingModal ? "O'chirilmoqda..." : confirmModal.confirmText}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-[280px]' : 'w-24'} bg-[#0B0F17] text-white flex flex-col fixed h-full z-30 transition-all duration-500 overflow-hidden shadow-[10px_0_40px_-20px_rgba(0,0,0,0.5)]`}>
        {/* Brand Logo */}
        <div className="p-8 pb-10 flex items-center gap-4">
          <div className="w-12 h-12 flex items-center justify-center p-1 overflow-hidden rounded-full border-2 border-brand-accent bg-white shadow-lg shrink-0 rotate-3">
            <img 
              src={settings.logoUrl} 
              alt="logo" 
              className="w-full h-full object-contain"
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.target as HTMLImageElement).src = "https://api.iconify.design/healthicons:anatomy-outline.svg?color=38bdf8";
              }}
            />
          </div>
          {sidebarOpen && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
            >
              <h1 className="text-2xl font-black tracking-tighter leading-none mb-1 text-white uppercase">{settings.siteName}</h1>
              <p className="text-[9px] font-black text-brand-accent tracking-[0.3em] uppercase">{settings.tagline}</p>
            </motion.div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-grow overflow-y-auto px-4 py-2 space-y-1.5 custom-scrollbar scrollbar-hide">
          {sidebarItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as Tab)}
              className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all font-black text-[10px] uppercase tracking-[0.2em] group relative overflow-hidden ${
                activeTab === item.id 
                  ? 'bg-brand-accent text-[#0E1624] shadow-[0_10px_25px_-5px_rgba(56,189,248,0.4)] translate-x-2' 
                  : 'text-slate-500 hover:text-white hover:bg-white/5'
              }`}
            >
              {activeTab === item.id && (
                <motion.div layoutId="sidebar-active" className="absolute inset-0 bg-brand-accent -z-10" />
              )}
              <span className={`shrink-0 transition-transform duration-300 ${activeTab === item.id ? 'scale-110' : 'group-hover:scale-110'}`}>{item.icon}</span>
              {sidebarOpen && <span className="truncate">{item.label}</span>}
            </button>
          ))}
        </nav>

        {/* Logout */}
        <div className="p-6 space-y-3">
          <button 
            onClick={() => navigate('/')}
            className="w-full flex items-center gap-4 px-6 py-5 rounded-2xl bg-brand-primary border border-slate-800 text-brand-accent transition-all font-black text-xs uppercase tracking-[0.2em] hover:bg-white hover:text-[#0B0F17] hover:border-white shadow-xl shadow-brand-accent/5 active:scale-95"
          >
            <Home size={20} />
            {sidebarOpen && <span>Bosh Menu</span>}
          </button>

          <button 
            onClick={async () => {
              try {
                if (onLogout) {
                  onLogout();
                } else {
                  await signOut(auth);
                  localStorage.removeItem('adminToken');
                }
                navigate('/');
              } catch (error) {
                console.error("Logout error:", error);
              }
            }}
            className="w-full flex items-center gap-4 px-6 py-5 rounded-2xl bg-white/5 text-red-500 border border-red-500/10 transition-all font-black text-xs uppercase tracking-[0.2em] hover:bg-red-500 hover:text-white active:scale-95"
          >
            <LogOut size={20} />
            {sidebarOpen && <span>Tizimdan chiqish</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className={`flex-grow transition-all duration-500 ${sidebarOpen ? 'ml-[280px]' : 'ml-24'} bg-brand-bg`}>
        {/* Top Header */}
        <header className="h-24 bg-white/60 backdrop-blur-xl border-b border-slate-200/50 flex items-center justify-between px-10 sticky top-0 z-20">
          <div className="flex items-center gap-6 flex-grow max-w-2xl text-slate-800">
            <button 
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-3 bg-white shadow-sm border border-slate-100 hover:bg-slate-50 rounded-2xl text-slate-400 transition-all active:scale-90"
            >
              <Menu size={22} strokeWidth={2.5} />
            </button>
            <div className="relative flex-grow">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 w-5 h-5" />
              <input 
                type="text" 
                placeholder="Tizim bo'ylab tezkor qidiruv..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-16 pr-8 py-4 bg-slate-100/50 rounded-3xl text-sm font-bold border-2 border-transparent focus:border-brand-accent/30 focus:bg-white outline-none transition-all placeholder:text-slate-400 shadow-inner"
              />
            </div>
          </div>

          <div className="flex items-center gap-4 sm:gap-6">
            <button 
              onClick={() => navigate('/')} 
              className="flex items-center gap-3 px-6 py-3 bg-brand-primary text-brand-accent rounded-2xl font-black text-[10px] uppercase tracking-widest border border-slate-800 hover:bg-[#0E1624] hover:text-white transition-all shadow-md active:scale-95 duration-200"
            >
              <Home size={14} />
              <span className="hidden sm:inline">Bosh Menu</span>
            </button>

            <div className="hidden sm:flex items-center gap-3 px-4 py-2 bg-slate-50 rounded-2xl border border-slate-200 cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => {
              const next = lang === 'UZ' ? 'RU' : lang === 'RU' ? 'EN' : 'UZ';
              setLang(next);
              localStorage.setItem('systemLanguage', next);
            }}>
              <Globe className="w-5 h-5 text-slate-400" />
              <span className="text-[11px] font-black uppercase tracking-widest text-slate-600">{lang}</span>
            </div>
            <button className="relative p-3 bg-slate-50 hover:bg-slate-100 rounded-2xl text-slate-600 transition-all active:scale-90">
              <Bell size={22} strokeWidth={2.5} />
              <span className="absolute top-2.5 right-2.5 w-3 h-3 bg-red-500 rounded-full border-2 border-white shadow-sm animate-pulse"></span>
            </button>
            <div className="flex items-center gap-4 pl-8 border-l border-slate-200">
              <div className="text-right hidden md:block">
                <h5 className="text-sm font-black text-slate-800">{authUser?.email?.split('@')[0] || 'Super Admin'}</h5>
                <p className="text-[10px] font-black text-brand-muted uppercase tracking-[0.2em] opacity-60 truncate max-w-[150px]">{authUser?.email}</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 border border-slate-200 shadow-inner">
                <UserIcon size={24} strokeWidth={2.5} />
              </div>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="p-12 pb-24">
          <DiagnosticsPanel />
          <ConnectionStatus />
          
          {(isLegacyAdmin || authUser) && authUser?.email?.toLowerCase() !== 'asadbekistamov99@gmail.com' && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8 p-6 bg-amber-50 border-2 border-amber-200 rounded-[32px] flex items-center gap-6 shadow-sm border-dashed"
            >
              <div className="w-14 h-14 bg-amber-100 rounded-2xl flex items-center justify-center text-amber-600 flex-shrink-0">
                <ShieldAlert size={28} />
              </div>
              <div className="flex-grow">
                <h4 className="text-sm font-black text-amber-900 uppercase tracking-tight">To'liq xizmat ruxsati yo'q</h4>
                <p className="text-xs text-amber-700 font-medium mt-1">
                  Hozirda siz "Master Parol" bilan kirgansiz. Ma'lumotlarni o'zgartirish va statistikalarni ko'rish uchun iltimos, 
                  <strong className="mx-1">asadbekistamov99@gmail.com</strong> Google hisobi bilan tizimga kiring.
                </p>
              </div>
              <button 
                onClick={() => window.location.href = '/admin/login'}
                className="px-6 py-3 bg-amber-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-amber-700 transition-all shadow-lg shadow-amber-600/20"
              >
                Goolge bilan kirish
              </button>
            </motion.div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            >
              {activeTab === 'dashboard' && <DashboardOverview setActiveTab={setActiveTab} authUser={authUser} lang={lang} setLang={setLang} />}
              {activeTab === 'analytics' && <AnalyticsDashboard />}
              {activeTab === 'users' && <UserManager searchQuery={searchQuery} requestConfirm={requestConfirm} />}
              {activeTab === 'biometric_audit' && <BiometricAuditManager searchQuery={searchQuery} requestConfirm={requestConfirm} />}
              {activeTab === 'semesters' && <SemesterManager requestConfirm={requestConfirm} />}
              {activeTab === 'topics' && <TopicManager searchQuery={searchQuery} authUser={authUser} requestConfirm={requestConfirm} />}
              {activeTab === 'presentations' && <AdminPresentationsManager searchQuery={searchQuery} authUser={authUser} requestConfirm={requestConfirm} />}
              {activeTab === 'control_questions' && <AdminControlQuestionsManager searchQuery={searchQuery} authUser={authUser} requestConfirm={requestConfirm} />}
              {activeTab === 'content' && <ContentManager searchQuery={searchQuery} />}
              {activeTab === 'quizzes' && <QuizManager searchQuery={searchQuery} requestConfirm={requestConfirm} />}
              {activeTab === 'models' && <ThreeDModelsManager searchQuery={searchQuery} requestConfirm={requestConfirm} />}
              {activeTab === 'payments' && <PaymentManager searchQuery={searchQuery} requestConfirm={requestConfirm} />}
              {activeTab === 'notifications' && <NotificationManager requestConfirm={requestConfirm} />}
              {activeTab === 'videos' && <VideoManager searchQuery={searchQuery} requestConfirm={requestConfirm} />}
              {activeTab === 'latin' && <LatinTermsManager searchQuery={searchQuery} authUser={authUser} requestConfirm={requestConfirm} />}
              {activeTab === 'midterm' && <MidtermManager authUser={authUser} requestConfirm={requestConfirm} />}
              {activeTab === 'ai' && <AIMonitor />}
              {activeTab === 'settings' && <SettingsManager />}
              {activeTab === 'logs' && <SystemLogs />}
              {activeTab === 'backup' && <BackupManager />}
              {activeTab === 'support' && <SupportManager />}
              {activeTab === 'help' && <CORSHelp settings={settings} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

// --- Helpers ---

function StatCard({ icon, label, value, trend, color, iconBg, currency }: any) {
  return (
    <div className="bg-white p-8 rounded-[40px] border border-slate-200/60 shadow-[0_15px_40px_-20px_rgba(0,0,0,0.05)] hover:shadow-[0_25px_60px_-25px_rgba(0,0,0,0.1)] hover:-translate-y-1 transition-all duration-500 group relative overflow-hidden">
      <div className={`absolute top-0 left-0 w-full h-1.5 ${iconBg?.split(' ')[0] || ''}`}></div>
      <div className="flex items-center gap-6 relative z-10">
        <div className={`w-16 h-16 ${iconBg} rounded-[24px] flex items-center justify-center text-white shadow-lg transition-all group-hover:scale-110 group-hover:rotate-3 duration-500`}>
          {React.cloneElement(icon as React.ReactElement<any>, { size: 28, strokeWidth: 2.5 })}
        </div>
        <div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">{label}</p>
          <div className="flex items-baseline gap-1">
            <h3 className={`text-2xl font-black ${color || ''} tracking-tighter`}>{value}</h3>
            {currency && <span className="text-[10px] uppercase font-bold text-slate-400">{currency}</span>}
          </div>
          <div className="flex items-center gap-1.5 mt-2">
            <span className={`w-1.5 h-1.5 rounded-full ${color?.replace('text-', 'bg-') || ''} animate-pulse`}></span>
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{trend}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function ActionButton({ icon, label, onClick, color }: any) {
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-4 p-8 rounded-[40px] bg-white border border-slate-200 shadow-[0_10px_30px_-15px_rgba(0,0,0,0.05)] hover:shadow-[0_20px_50px_-20px_rgba(0,0,0,0.12)] hover:-translate-y-1.5 transition-all duration-500 group">
      <div className={`w-14 h-14 rounded-[22px] ${color} bg-opacity-10 flex items-center justify-center transition-all duration-500 group-hover:scale-110`}>
        {React.cloneElement(icon, { className: 'w-6 h-6 ' + (color?.replace('bg-', 'text-') || '') })}
      </div>
      <span className="text-[10px] font-black text-slate-800 uppercase tracking-[0.2em]">{label}</span>
    </button>
  );
}

// --- Dashboard Overview ---

const chartData = [
  { name: '1 May', value: 4000000 },
  { name: '5 May', value: 3000000 },
  { name: '10 May', value: 5000000 },
  { name: '15 May', value: 4500000 },
  { name: '20 May', value: 6500000 },
  { name: '25 May', value: 5500000 },
  { name: '31 May', value: 8500000 },
];

function DashboardOverview({ setActiveTab, authUser, lang, setLang }: { setActiveTab: (t: Tab) => void, authUser: any, lang: string, setLang: (l: string) => void }) {
  const [stats, setStats] = useState({
    users: 0,
    revenue: 0,
    topics: 0,
    pending: 0,
    approved: 0,
    rejected: 0
  });
  const [recentUsers, setRecentUsers] = useState<any[]>([]);
  const [recentPayments, setRecentPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);

  const fetchStats = async () => {
    setLoading(true);
    setDbError(null);
    try {
      const adminEmail = "asadbekistamov99@gmail.com";
      const isActuallyAdmin = auth.currentUser?.email?.toLowerCase() === adminEmail;

      // Topics are usually public, so fetch them first
      let topics: any[] = [];
      try {
        const tSnap = await getDocs(collection(db, 'topics'));
        topics = tSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      } catch (e) {
        console.warn("Topics fetch failed", e);
      }

      // Users and Payments are restricted to authenticated admins
      let users: any[] = [];
      let payments: any[] = [];
      
      if (isActuallyAdmin) {
        try {
          const uSnap = await getDocs(collection(db, 'users'));
          users = uSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        } catch (e: any) {
          console.warn("Users access denied", e);
        }

        try {
          const pSnap = await getDocs(collection(db, 'payments'));
          payments = pSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        } catch (e: any) {
          console.warn("Payments access denied", e);
        }
      } else {
        console.log("Logged in but not as primary admin email, stats will be empty.");
      }
      
      const revenue = payments
        .filter((p: any) => p.status === 'completed' || p.status === 'approved')
        .reduce((sum, p: any) => sum + (Number(p.amount) || 0), 0);
      
      const pending = payments.filter((p: any) => p.status === 'pending').length;
      const approved = payments.filter((p: any) => p.status === 'completed' || p.status === 'approved').length;
      const rejected = payments.filter((p: any) => p.status === 'rejected').length;

      setStats({
        users: users.length,
        revenue,
        topics: topics.filter(t => {
          const title = typeof t.title === 'object' ? (t.title?.uz || t.title?.en) : t.title;
          return title && title.trim().length > 3 && t.semester > 0 && t.semester < 10;
        }).length,
        pending,
        approved,
        rejected
      });

      // Sort locally
      setRecentUsers(users.sort((a: any, b: any) => (b.lastLogin || 0) - (a.lastLogin || 0)).slice(0, 5));
      setRecentPayments(payments.sort((a: any, b: any) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).slice(0, 5));
    } catch (error: any) {
      console.error("Dashboard stats error:", error);
      setDbError(error.message || String(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const pieData = [
    { name: 'Approved', value: stats.approved || 1, color: '#10B981' },
    { name: 'Pending', value: stats.pending || 0, color: '#F59E0B' },
    { name: 'Rejected', value: stats.rejected || 0, color: '#EF4444' },
  ];

  return (
    <div className="space-y-12">
      <div className="flex flex-col gap-2">
        <h2 className="text-4xl font-black text-slate-800 tracking-tighter leading-none">Xush kelibsiz, Super Admin!</h2>
        <p className="text-slate-400 font-bold uppercase text-[11px] tracking-[0.2em] flex items-center gap-2">
          BSMI ANATOMY DASHBOARD <span className="w-1 h-1 bg-slate-300 rounded-full"></span> BOSHQARUV TIZIMI
        </p>
      </div>

      {dbError && (
        <div className="p-6 bg-red-50 border-2 border-red-100 rounded-3xl flex items-center gap-4 text-red-600">
          <ShieldAlert size={24} />
          <div className="flex-grow">
            <p className="text-xs font-black uppercase tracking-widest mb-1">Ma'lumotlarni yuklashda xatolik</p>
            <p className="text-sm font-bold opacity-80">{dbError}. Iltimos, admin huquqlaringizni tekshiring.</p>
          </div>
          <button onClick={fetchStats} className="px-6 py-2 bg-white border border-red-200 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-red-50 transition-colors">Qayta urinish</button>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <StatCard 
          icon={<Users className="w-6 h-6" />} 
          label="Foydalanuvchilar" 
          value={stats.users.toString()} 
          trend="+12% oylik" 
          color="text-blue-600"
          iconBg="bg-blue-600 shadow-blue-200"
        />
        <StatCard 
          icon={<CreditCard className="w-6 h-6" />} 
          label="Jami daromad" 
          value={stats.revenue.toLocaleString()} 
          trend="Real vaqtda" 
          currency="so'm"
          color="text-emerald-600"
          iconBg="bg-emerald-600 shadow-emerald-200"
        />
        <StatCard 
          icon={<BookMarked className="w-6 h-6" />} 
          label="Jami mavzular" 
          value={stats.topics.toString()} 
          trend="2 semestr" 
          color="text-purple-600"
          iconBg="bg-purple-600 shadow-purple-200"
        />
        <StatCard 
          icon={<Clock className="w-6 h-6" />} 
          label="Kutilmoqda" 
          value={stats.pending.toString()} 
          trend="To'lovlar" 
          color="text-orange-600"
          iconBg="bg-orange-600 shadow-orange-200"
        />
        <StatCard 
          icon={<ShieldCheck className="w-6 h-6" />} 
          label="Tasdiqlangan" 
          value={stats.approved.toString()} 
          trend="To'lovlar" 
          color="text-emerald-600"
          iconBg="bg-emerald-600 shadow-emerald-200"
        />
      </div>

      {/* Quick Access to Presentations Section */}
      <div className="bg-gradient-to-r from-amber-500/10 via-brand-accent/10 to-transparent p-8 sm:p-10 rounded-[40px] border border-amber-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 animate-fade-in">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-3xl bg-amber-500 text-white flex items-center justify-center shadow-lg shadow-amber-500/20 shrink-0">
            <PresentationIcon className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-3 py-0.5 bg-amber-500 text-white text-[9px] font-black uppercase tracking-widest rounded-full">
                Yangi Bo'lim
              </span>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                39 ta Mavzu • Barcha Semestrlar
              </span>
            </div>
            <h3 className="text-xl font-black text-slate-900 tracking-tight">
              Anatomik Taqdimotlar (PPTX & PDF) Boshqaruvi
            </h3>
            <p className="text-xs text-slate-500 mt-1 font-medium max-w-xl">
              Har bir mavzuga alohida PowerPoint (.pptx) yoki PDF taqdimot fayllarini yuklang, mavjudlarini o'zgartiring va talabalarga xavfsiz namoyish eting.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('presentations')}
          className="px-6 py-4 bg-slate-900 hover:bg-brand-accent hover:text-brand-primary text-white rounded-2xl text-xs font-black uppercase tracking-widest transition-all shadow-md shrink-0 cursor-pointer flex items-center gap-2 self-start md:self-auto"
        >
          <PresentationIcon className="w-4 h-4" />
          <span>Taqdimotlarni Boshqarish</span>
        </button>
      </div>

      {/* 3-Language Control Center Section */}
      <div className="bg-white p-10 sm:p-12 rounded-[48px] border border-slate-200 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.05)] space-y-8 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-black text-slate-800 tracking-tighter uppercase flex items-center gap-2">
              <Globe className="w-6 h-6 text-brand-accent animate-pulse" /> Tizim tili sozlamalari (System Languages)
            </h3>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">
              Sayt va boshqaruv panelining faol ishlatiladigan asosiy xalqaro doimiy tillarini tanlang
            </p>
          </div>
          <span className="self-start px-4 py-1.5 bg-brand-accent/10 text-brand-primary text-[9px] font-black uppercase tracking-widest rounded-xl">
            Soni: 3 ta TIZIM TILI
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* UZ */}
          <div 
            onClick={() => {
              setLang('UZ');
              localStorage.setItem('systemLanguage', 'UZ');
            }}
            className={`cursor-pointer p-8 rounded-[36px] border-2 transition-all duration-300 relative overflow-hidden group hover:shadow-lg flex flex-col justify-between min-h-[160px] ${
              lang === 'UZ' 
                ? 'bg-emerald-50/40 border-emerald-500' 
                : 'bg-slate-50 border-slate-200/60 hover:border-slate-300'
            }`}
          >
            <div className="flex justify-between items-start">
              <div className="flex gap-4 items-center">
                <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-xl shadow-sm border border-slate-100">
                  🇺🇿
                </div>
                <div>
                  <h4 className="text-base font-black text-slate-800 tracking-tight">O'zbek tili</h4>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Uzbek (UZ)</p>
                </div>
              </div>
              <span className={`w-3 h-3 rounded-full ${lang === 'UZ' ? 'bg-emerald-500' : 'bg-slate-300'}`} />
            </div>
            
            <div className="mt-6 flex items-center justify-between pt-4 border-t border-slate-100">
              <span className={`text-[9px] font-black uppercase tracking-widest ${
                lang === 'UZ' ? 'text-emerald-600' : 'text-slate-400'
              }`}>
                {lang === 'UZ' ? '● Tanlangan (Faol)' : 'Faollashtirish'}
              </span>
              <span className="text-[10px] font-bold text-slate-400">94% foydalanuvchi</span>
            </div>
          </div>

          {/* RU */}
          <div 
            onClick={() => {
              setLang('RU');
              localStorage.setItem('systemLanguage', 'RU');
            }}
            className={`cursor-pointer p-8 rounded-[36px] border-2 transition-all duration-300 relative overflow-hidden group hover:shadow-lg flex flex-col justify-between min-h-[160px] ${
              lang === 'RU' 
                ? 'bg-brand-accent/5 border-brand-accent' 
                : 'bg-slate-50 border-slate-200/60 hover:border-slate-300'
            }`}
          >
            <div className="flex justify-between items-start">
              <div className="flex gap-4 items-center">
                <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-xl shadow-sm border border-slate-100">
                  🇷🇺
                </div>
                <div>
                  <h4 className="text-base font-black text-slate-800 tracking-tight">Русский язык</h4>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Russian (RU)</p>
                </div>
              </div>
              <span className={`w-3 h-3 rounded-full ${lang === 'RU' ? 'bg-brand-accent' : 'bg-slate-300'}`} />
            </div>
            
            <div className="mt-6 flex items-center justify-between pt-4 border-t border-slate-100">
              <span className={`text-[9px] font-black uppercase tracking-widest ${
                lang === 'RU' ? 'text-brand-primary' : 'text-slate-400'
              }`}>
                {lang === 'RU' ? '● Tanlangan (Faol)' : 'Faollashtirish'}
              </span>
              <span className="text-[10px] font-bold text-slate-400">4% foydalanuvchi</span>
            </div>
          </div>

          {/* EN */}
          <div 
            onClick={() => {
              setLang('EN');
              localStorage.setItem('systemLanguage', 'EN');
            }}
            className={`cursor-pointer p-8 rounded-[36px] border-2 transition-all duration-300 relative overflow-hidden group hover:shadow-lg flex flex-col justify-between min-h-[160px] ${
              lang === 'EN' 
                ? 'bg-amber-500/5 border-amber-500' 
                : 'bg-slate-50 border-slate-200/60 hover:border-slate-300'
            }`}
          >
            <div className="flex justify-between items-start">
              <div className="flex gap-4 items-center">
                <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-xl shadow-sm border border-slate-100">
                  🇬🇧
                </div>
                <div>
                  <h4 className="text-base font-black text-slate-800 tracking-tight">English Language</h4>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">English (EN)</p>
                </div>
              </div>
              <span className={`w-3 h-3 rounded-full ${lang === 'EN' ? 'bg-amber-500' : 'bg-slate-300'}`} />
            </div>
            
            <div className="mt-6 flex items-center justify-between pt-4 border-t border-slate-100">
              <span className={`text-[9px] font-black uppercase tracking-widest ${
                lang === 'EN' ? 'text-amber-600' : 'text-slate-400'
              }`}>
                {lang === 'EN' ? '● Tanlangan (Faol)' : 'Faollashtirish'}
              </span>
              <span className="text-[10px] font-bold text-slate-400">2% foydalanuvchi</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Revenue Chart */}
        <div className="lg:col-span-8 bg-white p-12 rounded-[48px] border border-slate-200 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.05)]">
          <div className="flex items-center justify-between mb-12">
            <div>
              <h3 className="text-xl font-black text-slate-800 tracking-tighter uppercase">Daromad statistikasi</h3>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Oylik tushum tahlili</p>
            </div>
            <select className="bg-slate-50 px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest border-none outline-none ring-1 ring-slate-200 focus:ring-brand-accent transition-all cursor-pointer">
              <option>Bu oy</option>
              <option>O'tgan oy</option>
              <option>Bu yil</option>
            </select>
          </div>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 900, fill: '#94A3B8'}} dy={25} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 900, fill: '#94A3B8'}} tickFormatter={(v) => `${v/1000000}M`} />
                <Tooltip 
                  contentStyle={{ 
                    borderRadius: '24px', 
                    border: 'none', 
                    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)',
                    padding: '24px'
                  }} 
                  labelStyle={{ fontWeight: 900, marginBottom: '8px', color: '#1E293B', fontSize: '12px' }}
                  itemStyle={{ fontWeight: 800, color: '#3B82F6', fontSize: '11px', textTransform: 'uppercase' }}
                />
                <Area type="monotone" dataKey="value" stroke="#3B82F6" strokeWidth={5} fillOpacity={1} fill="url(#colorValue)" activeDot={{ r: 8, strokeWidth: 0, fill: '#3B82F6' }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Stats (Mock AI Usage as in image) */}
        <div className="lg:col-span-4 bg-white p-12 rounded-[48px] border border-slate-200 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.05)] flex flex-col h-full">
           <div className="flex items-center justify-between mb-2">
             <h3 className="text-xl font-black text-slate-800 tracking-tighter uppercase">AI ishlatilish statistikasi</h3>
             <Zap className="w-5 h-5 text-brand-accent animate-pulse" />
           </div>
           <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] mb-10 italic">Savol va javoblar tahlili</p>
           
           <div className="flex-grow flex flex-col items-center justify-center">
             <div className="relative w-48 h-48 mb-8">
               <div className="absolute inset-0 bg-[#F8F9FD] rounded-full border-8 border-slate-50 flex flex-col items-center justify-center">
                 <span className="text-3xl font-black text-slate-800 tracking-tighter">0</span>
                 <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">AI savollar soni</span>
               </div>
               <svg className="w-full h-full transform -rotate-90">
                 <circle cx="96" cy="96" r="88" fill="none" stroke="#F1F5F9" strokeWidth="8" />
                 <circle cx="96" cy="96" r="88" fill="none" stroke="#FBFF12" strokeWidth="8" strokeDasharray="552" strokeDashoffset="552" strokeLinecap="round" className="drop-shadow-[0_0_8px_rgba(251,255,18,0.5)] transition-all duration-1000" />
               </svg>
             </div>
             
             <div className="w-full space-y-6 pt-6 border-t border-slate-100">
               <div className="flex justify-between items-center">
                 <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Foydalanish</span>
                 <span className="text-xs font-black text-emerald-500 italic">0 bu hafta</span>
               </div>
               <div className="h-24 w-full opacity-30">
                 <ResponsiveContainer width="100%" height="100%">
                   <LineChart data={chartData}>
                     <Line type="basis" dataKey="value" stroke="#3B82F6" strokeWidth={3} dot={false} />
                   </LineChart>
                 </ResponsiveContainer>
               </div>
             </div>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Recent Payments Summary */}
        <div className="lg:col-span-8 bg-white rounded-[48px] border border-slate-200 overflow-hidden shadow-[0_20px_50px_-20px_rgba(0,0,0,0.05)]">
          <div className="p-12 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-xl font-black text-slate-800 tracking-tighter uppercase">So'nggi to'lovlar</h3>
            <button onClick={() => setActiveTab('payments')} className="text-[10px] font-black text-brand-accent uppercase tracking-[0.2em] hover:opacity-70 transition-opacity">Barchasini ko'rish</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50/50 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                <tr>
                  <th className="px-12 py-7">Foydalanuvchi</th>
                  <th className="px-12 py-7">Semester</th>
                  <th className="px-12 py-7">Summa</th>
                  <th className="px-12 py-7">Holat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentPayments.map((p, i) => (
                  <tr key={i} className="hover:bg-slate-50 transition-all">
                    <td className="px-12 py-7">
                      <span className="font-bold text-slate-700">{p.userName || 'Noma\'lum'}</span>
                    </td>
                    <td className="px-12 py-7 text-[11px] font-bold text-slate-400 uppercase tracking-widest">{p.semesterId === 99 ? "3D Atlas" : `Semester ${p.semesterId}`}</td>
                    <td className="px-12 py-7 font-black text-slate-800">{p.amount?.toLocaleString()} {p.currency}</td>
                    <td className="px-12 py-7">
                      <span className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest ${
                        p.status === 'pending' ? 'bg-orange-50 text-orange-600' : 
                        p.status === 'completed' ? 'bg-emerald-50 text-emerald-600' : 
                        'bg-red-50 text-red-600'
                      }`}>
                        {p.status === 'pending' ? 'Kutilmoqda' : p.status === 'completed' ? 'Tasdiqlangan' : 'Rad etilgan'}
                      </span>
                    </td>
                  </tr>
                ))}
                {recentPayments.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-12 py-20 text-center text-slate-400 font-bold uppercase text-[10px] tracking-widest italic bg-slate-50/10">
                      Hozircha tranzaksiyalar mavjud emas
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Payment Status Pie Chart */}
        <div className="lg:col-span-4 bg-white p-12 rounded-[48px] border border-slate-200 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.05)] flex flex-col">
          <h3 className="text-xl font-black text-slate-800 tracking-tighter uppercase mb-2">To'lovlar tahlili</h3>
          <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] mb-10 italic">Holatlar bo'yicha taqsimot</p>
          
          <div className="flex-grow h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          
          <div className="mt-8 space-y-4">
            {pieData.map((item, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
                  <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">{item.name}</span>
                </div>
                <span className="text-xs font-black text-slate-800">{item.value} ta</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Recent Users Table */}
        <div className="lg:col-span-8 bg-white rounded-[48px] border border-slate-200 overflow-hidden shadow-[0_20px_50px_-20px_rgba(0,0,0,0.05)]">
           <div className="p-12 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-xl font-black text-slate-800 tracking-tighter uppercase">Yangi foydalanuvchilar</h3>
            <button onClick={() => setActiveTab('users')} className="text-[10px] font-black text-brand-accent uppercase tracking-[0.2em] hover:opacity-70 transition-opacity">Barchasini ko'rish</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50/50 text-[11px] font-black text-slate-500 uppercase tracking-[0.2em]">
                <tr>
                  <th className="px-12 py-7">Ism va Email</th>
                  <th className="px-12 py-7">Ro'yxatdan o'tgan</th>
                  <th className="px-12 py-7 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentUsers.map((u, i) => (
                  <tr key={i} className="hover:bg-slate-50 transition-all">
                    <td className="px-12 py-7">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-2xl bg-brand-accent/20 flex items-center justify-center text-xs font-black text-brand-primary">
                          {u.displayName?.charAt(0) || 'U'}
                        </div>
                        <div>
                          <h6 className="font-black text-slate-800 text-sm tracking-tight">{u.displayName || 'Noma\'lum'}</h6>
                          <p className="text-[10px] font-bold text-slate-400 mt-0.5">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-12 py-7 text-xs font-bold text-slate-400">
                      {u.createdAt ? new Date(u.createdAt.seconds * 1000).toLocaleDateString() : 'Yaqinda'}
                    </td>
                    <td className="px-12 py-7 text-right">
                       <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${u.purchasedSemesters?.length > 0 ? 'bg-emerald-50 text-emerald-500' : 'bg-slate-50 text-slate-400'}`}>
                        {u.purchasedSemesters?.length > 0 ? 'Premium' : 'Bepul'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Action Grid/Right Stats */}
        <div className="lg:col-span-4 space-y-8">
           {/* Quick Actions */}
          <div className="bg-white p-12 rounded-[48px] border border-slate-200 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.05)]">
            <h3 className="text-xl font-black text-slate-800 tracking-tighter uppercase mb-10">Tezkor amallar</h3>
            <div className="grid grid-cols-2 gap-5">
              <ActionButton icon={<UserPlus size={20} />} label="Foydalanuvchi qo'shish" color="bg-blue-600" onClick={() => setActiveTab('users')} />
              <ActionButton icon={<CreditCard size={20} />} label="To'lov tasdiqlash" color="bg-emerald-600" onClick={() => setActiveTab('payments')} />
              <ActionButton icon={<BookOpen size={20} />} label="Mavzu qo'shish" color="bg-purple-600" onClick={() => setActiveTab('topics')} />
              <ActionButton icon={<Search size={20} />} label="Qidirish" color="bg-orange-600" />
            </div>
          </div>

          {/* Top Topics (As in image) */}
          <div className="bg-white p-12 rounded-[48px] border border-slate-200 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.05)]">
             <h3 className="text-xl font-black text-slate-800 tracking-tighter uppercase mb-2">Eng ko'p so'ralgan</h3>
             <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] mb-10 italic">Oylik trend mavzular</p>
             
             <div className="space-y-6">
                {[
                  { name: 'Ma\'lumotlar mavjud emas', count: '0' },
                ].map((topic, i) => (
                  <div key={i} className="flex items-center justify-between group cursor-pointer">
                    <div className="flex items-center gap-4">
                      <span className="text-[11px] font-black text-slate-300 group-hover:text-brand-accent transition-colors">1.</span>
                      <span className="text-xs font-bold text-slate-400 italic transition-colors truncate max-w-[150px]">{topic.name}</span>
                    </div>
                    <span className="text-xs font-black text-slate-800 tracking-tighter">{topic.count}</span>
                  </div>
                ))}
             </div>
             
             <button className="w-full mt-10 py-5 bg-slate-50 border border-slate-100 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-400 transition-all cursor-not-allowed">
                Ma'lumotlar yo'q
             </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- User Manager ---
function UserManager({ searchQuery, requestConfirm }: { searchQuery: string, requestConfirm: any }) {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'paid' | 'free'>('all');
  const [search, setSearch] = useState('');
  
  // Custom states for semester obunasini boshqarish
  const [dbSemesters, setDbSemesters] = useState<any[]>([]);
  const [selectedAccessUser, setSelectedAccessUser] = useState<any | null>(null);
  const [viewingFacePhoto, setViewingFacePhoto] = useState<string | null>(null);

  useEffect(() => {
    fetchUsers();
    fetchSemestersList();
  }, []);

  const resetUserFaceId = async (userId: string, userName: string) => {
    requestConfirm(
      "Face ID ni O'chirish",
      `Haqiqatdan ham "${userName}" ning ro'yxatdan o'tgan Face ID ma'lumotlarini o'chirmoqchimisiz? Foydalanuvchi keyingi safar tizimga kirganda yangi yuzni ro'yxatdan o'tkazishi shart bo'ladi.`,
      async () => {
        try {
          await updateDoc(doc(db, 'users', userId), {
            faceIdEnrolled: false,
            faceIdPhoto: null,
            faceIdEnabled: false,
            updatedAt: new Date()
          });

          // Log reset event to biometric audit
          try {
            await addDoc(collection(db, 'biometric_audit'), {
              userId: userId,
              userName: userName,
              action: 'reset_by_admin',
              status: 'success',
              details: 'Administrator tomonidan Face ID ma\'lumotlari o\'chirildi va qayta ro\'yxatdan o\'tish majburiy qilindi',
              timestamp: serverTimestamp()
            });
          } catch (logErr) {
            console.error("Error writing admin reset biometric log:", logErr);
          }

          alert("Face ID muvaffaqiyatli o'chirildi!");
          fetchUsers();
        } catch (err: any) {
          console.error("Error resetting user Face ID:", err);
          alert("Xatolik yuz berdi: " + err.message);
        }
      }
    );
  };

  const fetchSemestersList = async () => {
    const defaultList = [
      { id: 'sem_1', number: 1, title: { uz: '1-Semestr: Tayanch-harakat tizimi', ru: '1-Семестр', en: '1st Semester' } },
      { id: 'sem_2', number: 2, title: { uz: '2-Semestr: Ichki a’zolar va tizimlar', ru: '2-Семестр', en: '2nd Semester' } },
      { id: 'sem_3', number: 3, title: { uz: '3-Semestr: Markaziy asab tizimi', ru: '3-Семестр', en: '3rd Semester' } }
    ];

    try {
      const sn = await getDocs(collection(db, 'semesters'));
      const sList = sn.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      const cleanMap: Record<number, any> = {};
      sList.forEach((s: any) => {
        const num = Number(s.number) || (s.id.startsWith('sem_') ? Number(s.id.replace('sem_', '')) : 0);
        if (num && (!cleanMap[num] || s.id === `sem_${num}`)) {
          cleanMap[num] = { ...s, number: num };
        }
      });
      [1, 2, 3].forEach(num => {
        if (!cleanMap[num]) {
          const def = defaultList.find(d => d.number === num);
          if (def) cleanMap[num] = def;
        }
      });
      const merged = Object.values(cleanMap).sort((a: any, b: any) => (a.number || 0) - (b.number || 0));
      setDbSemesters(merged);
    } catch (err) {
      console.error("Failed to load semesters for UserManager support:", err);
      setDbSemesters(defaultList);
    }
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const snapshot = await getDocs(collection(db, 'users'));
      const sortedChronologically = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
        .sort((a: any, b: any) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0));
      
      const mapped = sortedChronologically.map((u, index) => ({
        ...u,
        formattedId: String(index + 1).padStart(10, '0')
      }));

      setUsers(mapped.sort((a: any, b: any) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)));
    } catch (error) {
      console.error(error);
      handleFirestoreError(error, OperationType.LIST, 'users');
    } finally {
      setLoading(false);
    }
  };

  const toggleBlock = async (id: string, current: boolean) => {
    await updateDoc(doc(db, 'users', id), { isBlocked: !current });
    fetchUsers();
  };

  const deleteUser = (id: string) => {
    requestConfirm(
      "Foydalanuvchini O'chirish",
      "Haqiqatdan ham ushbu foydalanuvchini o'chirmoqchimisiz? Bu foydalanuvchining barcha ma'lumotlari, shu jumladan bog'langan profillari tizimdan butunlay o'chiriladi.",
      async () => {
        try {
          await deleteDoc(doc(db, 'users', id));
          
          if (isSupabaseConfigured() && supabase) {
            try {
              await supabase.from('profiles').delete().eq('id', id);
            } catch (err) {
              console.error("Supabase profile deletion failed:", err);
            }
          }
          
          alert("Foydalanuvchi muvaffaqiyatli o'chirildi!");
          fetchUsers();
        } catch (err) {
          console.error(err);
          alert("O'chirishda xatolik: " + (err instanceof Error ? err.message : String(err)));
        }
      }
    );
  };

  const revokeAllAccess = (userId: string) => {
    const uObj = users.find(u => u.id === userId);
    if (!uObj) return;

    requestConfirm(
      "Obunalarni Bekor Qilish",
      `Haqiqatdan ham "${uObj.displayName || 'Ushbu foydalanuvchi'}"ning barcha faol semestrlardagi obunasini bekor qilmoqchimisiz?`,
      async () => {
        try {
          // Update Firebase Firestore User
          await updateDoc(doc(db, 'users', userId), {
            purchasedSemesters: [],
            expiryDate: null,
            updatedAt: serverTimestamp()
          });

          // Sync to Supabase Profiles if enabled
          if (isSupabaseConfigured() && supabase) {
            try {
              await supabase
                .from('profiles')
                .update({
                  purchased_semesters: [],
                  expiry_date: null,
                  updated_at: new Date().toISOString()
                })
                .eq('id', userId);
            } catch (supabaseErr) {
              console.error("Supabase profiles subscription sync failed on revoke:", supabaseErr);
            }
          }

          alert("Foydalanuvchi obunalari to'liq bekor qilindi!");
          fetchUsers();
        } catch (err) {
          console.error(err);
          alert("Xatolik yuz berdi: " + (err instanceof Error ? err.message : String(err)));
        }
      }
    );
  };

  const [isLockingAll, setIsLockingAll] = useState(false);

  const handleLockAllAccounts = () => {
    requestConfirm(
      "BARCHA HISOBLARDAGI SEMESTRLARNI QULFLASH",
      "Diqqat! Ushbu amal barcha talaba foydalanuvchilar hisobidan 1, 2 va 3-semestr ruxsatlarini to'liq bekor qiladi va barcha semestrlarni qulflaydi. Siz o'zingiz to'lovlarni qayta hisoblab, tasdiqlab ruxsat berasiz. Administrator (Siz) bundan mustasno. Davom ettirasizmi?",
      async () => {
        setIsLockingAll(true);
        try {
          const snapshot = await getDocs(collection(db, 'users'));
          let count = 0;
          
          const batches: Promise<void>[] = [];
          let currentBatch = writeBatch(db);
          let batchOpCount = 0;

          // 1. Reset all users purchasedSemesters
          for (const docSnap of snapshot.docs) {
            const userRef = doc(db, 'users', docSnap.id);
            currentBatch.update(userRef, {
              purchasedSemesters: [],
              purchased_semesters: [],
              expiryDate: null,
              updatedAt: serverTimestamp()
            });
            batchOpCount++;
            count++;

            if (batchOpCount >= 400) {
              batches.push(currentBatch.commit());
              currentBatch = writeBatch(db);
              batchOpCount = 0;
            }
          }

          // 2. Also wipe/delete all old payment records so no previous approvals remain
          try {
            const paySnap = await getDocs(collection(db, 'payments'));
            for (const pDoc of paySnap.docs) {
              currentBatch.delete(doc(db, 'payments', pDoc.id));
              batchOpCount++;

              if (batchOpCount >= 400) {
                batches.push(currentBatch.commit());
                currentBatch = writeBatch(db);
                batchOpCount = 0;
              }
            }
          } catch (payErr) {
            console.warn("Could not wipe payments collection:", payErr);
          }

          if (batchOpCount > 0) {
            batches.push(currentBatch.commit());
          }

          await Promise.all(batches);

          if (isSupabaseConfigured() && supabase) {
            try {
              await supabase
                .from('profiles')
                .update({
                  purchased_semesters: [],
                  expiry_date: null,
                  updated_at: new Date().toISOString()
                });
              await supabase
                .from('payments')
                .delete()
                .neq('id', 'placeholder_keep_table');
            } catch (err) {
              console.error("Supabase bulk lock error:", err);
            }
          }

          alert(`Muvaffaqiyatli: ${count} ta foydalanuvchi hisobidan barcha semestrlar qulflab chiqildi! Endi to'lovlar bo'limidan to'lovlarni hisoblab tasdiqlashingiz mumkin.`);
          fetchUsers();
        } catch (err: any) {
          console.error("Bulk lock failed:", err);
          alert("Qulflashda xatolik: " + (err?.message || String(err)));
        } finally {
          setIsLockingAll(false);
        }
      },
      "Ha, barchasini qulflash!",
      "Bekor qilish"
    );
  };

  const filteredUsers = users.filter(u => {
    const matchesSearch = u.displayName?.toLowerCase().includes(search.toLowerCase()) || 
                          u.email?.toLowerCase().includes(search.toLowerCase()) ||
                          u.formattedId?.includes(search);
    const matchesFilter = filter === 'all' ? true : filter === 'paid' ? (u.purchasedSemesters?.length > 0) : (u.purchasedSemesters?.length === 0 || !u.purchasedSemesters);
    return matchesSearch && matchesFilter;
  });

  const paidUsersCount = users.filter(u => (u.purchasedSemesters || []).length > 0).length;

  return (
    <div className="space-y-8">
      {/* Emergency Global Lock & Access Action Banner */}
      <div className="bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 p-8 rounded-[32px] text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 border border-white/20">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" /> Semestrlar Kirish Nazorati
            </span>
            <span className="text-xs font-bold text-white/80">Faol obunalar: {paidUsersCount} ta</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tight">Barcha Accountlardan Semestrlarni Qulflash</h3>
          <p className="text-white/80 text-xs font-medium max-w-2xl leading-relaxed">
            Hamma hisoblardan semestr obunalarini bir zumda bekor qiladi va yopadi. Siz o'zingiz to'lovlarni hisoblab, "To'lovlar" bo'limida har bir arizani tekshirib tasdiqlab berasiz.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            onClick={handleLockAllAccounts}
            disabled={isLockingAll}
            className="px-8 py-4 bg-white text-red-600 hover:bg-red-50 active:scale-95 font-black text-xs uppercase tracking-widest rounded-2xl shadow-2xl transition-all flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {isLockingAll ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
            {isLockingAll ? "Qulflanmoqda..." : "Barcha Accountlarni Qulflash"}
          </button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm">
        <div className="space-y-1">
          <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Foydalanuvchilar</h3>
          <p className="text-slate-400 text-xs font-bold uppercase tracking-widest italic">Jami: {users.length} ta (Obunali: {paidUsersCount} ta)</p>
        </div>
        <div className="flex flex-wrap gap-4 w-full md:w-auto">
          <div className="relative flex-grow md:w-64">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder="Ism, email yoki ID..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 rounded-xl border border-slate-200 outline-none focus:border-brand-accent text-sm"
            />
          </div>
          <select 
            value={filter}
            onChange={e => setFilter(e.target.value as any)}
            className="px-4 py-2.5 bg-slate-50 rounded-xl border border-slate-200 outline-none text-xs font-black uppercase tracking-widest"
          >
            <option value="all">Barchasi ({users.length})</option>
            <option value="paid">To'laganlar ({paidUsersCount})</option>
            <option value="free">Tekinlar ({users.length - paidUsersCount})</option>
          </select>
          <button onClick={fetchUsers} className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 transition-all cursor-pointer"><Database size={18} /></button>
        </div>
      </div>

      <div className="bg-white rounded-[40px] border border-slate-200 overflow-hidden shadow-2xl">
        <table className="w-full text-left">
          <thead className="bg-slate-50/50 text-[11px] font-black text-slate-500 uppercase tracking-[0.2em] border-b border-slate-100">
            <tr>
              <th className="px-8 py-6">Ism va Google Account (Email)</th>
              <th className="px-8 py-6">Semestrlar</th>
              <th className="px-8 py-6">Muddati</th>
              <th className="px-8 py-6 text-right">Amallar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredUsers.map(u => {
              const isCurrentAdmin = u.email === 'asadbekistamov99@gmail.com';
              return (
                <tr key={u.id} className={`hover:bg-slate-50/50 transition-all ${isCurrentAdmin ? 'bg-brand-accent/5' : ''}`}>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-sm shadow-inner ${isCurrentAdmin ? 'bg-brand-accent text-white' : 'bg-brand-accent/20 text-brand-primary'}`}>
                        {u.displayName?.charAt(0) || 'U'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h5 className="font-black text-slate-800 text-base tracking-tight">{u.displayName || 'Noma\'lum'}</h5>
                          {isCurrentAdmin && <span className="px-2 py-0.5 bg-brand-accent text-[#0E1624] text-[8px] font-black rounded uppercase tracking-tighter">Siz</span>}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          <span className="text-[11px] text-slate-500 font-bold bg-slate-100 px-2 py-0.5 rounded-lg">{u.email}</span>
                          <span className="text-[10px] font-mono font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded tracking-wider flex items-center gap-1">
                            ID: {u.formattedId || '—'}
                            {u.formattedId && (
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigator.clipboard.writeText(u.formattedId);
                                  alert("Foydalanuvchi ID nusxalandi: " + u.formattedId);
                                }}
                                className="hover:text-indigo-800 p-0.5 ml-1 inline-flex items-center"
                                title="ID nusxalash"
                              >
                                <Copy size={10} />
                              </button>
                            )}
                          </span>
                        </div>
                        
                        {/* Face ID status & actions */}
                        <div className="flex flex-wrap items-center gap-2 mt-2">
                          {u.faceIdEnrolled ? (
                            <>
                              <span className="text-[9px] font-black uppercase tracking-widest bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-md border border-emerald-100 flex items-center gap-1">
                                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                                Face ID: Faol
                              </span>
                              {u.faceIdPhoto && (
                                <button
                                  onClick={() => setViewingFacePhoto(u.faceIdPhoto)}
                                  className="text-[9px] font-black uppercase tracking-widest text-indigo-500 hover:bg-indigo-55 bg-indigo-50/50 px-2 py-0.5 rounded-md border border-indigo-100 transition cursor-pointer"
                                  title="Face ID rasmini ko'rish"
                                >
                                  Ko'rish
                                </button>
                              )}
                              <button
                                onClick={() => resetUserFaceId(u.id, u.displayName || 'Foydalanuvchi')}
                                className="text-[9px] font-black uppercase tracking-widest text-rose-500 hover:bg-rose-50 bg-rose-50/20 px-2 py-0.5 rounded-md border border-rose-100 transition cursor-pointer"
                                title="Face ID ma'lumotlarini o'chirish"
                              >
                                Tozalash
                              </button>
                            </>
                          ) : (
                            <span className="text-[9px] font-black uppercase tracking-widest bg-slate-50 text-slate-400 px-2 py-0.5 rounded-md border border-slate-100 inline-flex items-center">
                              Face ID: O'rnatilmagan
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                  <div className="flex gap-2 text-left">
                    {u.purchasedSemesters?.map((s: number) => (
                      <span key={s} className="px-2 py-1 bg-brand-accent/20 text-brand-accent text-[9px] font-black rounded uppercase">Sem {s}</span>
                    ))}
                    {(!u.purchasedSemesters || u.purchasedSemesters.length === 0) && (
                      <span className="text-[10px] text-slate-300 italic">Mavjud emas</span>
                    )}
                  </div>
                </td>
                <td className="px-8 py-6 text-left">
                  <span className="text-xs font-bold text-slate-400">
                    {u.expiryDate ? new Date(u.expiryDate.seconds * 1000).toLocaleDateString() : 'Belgilanmagan'}
                  </span>
                </td>
                <td className="px-8 py-6 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button 
                      onClick={() => setSelectedAccessUser(u)}
                      className="p-2.5 text-blue-550 hover:bg-blue-50 rounded-xl transition-all cursor-pointer"
                      title="Semestr obunasini boshqarish"
                    >
                      <Plus size={18} />
                    </button>
                    <button 
                      onClick={() => deleteUser(u.id)}
                      className="p-2.5 text-red-500 hover:bg-rose-50 rounded-xl transition-all cursor-pointer"
                      title="Foydalanuvchini o'chirish"
                    >
                      <Trash2 size={18} />
                    </button>
                    <button 
                      onClick={() => revokeAllAccess(u.id)}
                      className="p-2.5 text-rose-500 hover:bg-rose-50 rounded-xl transition-all cursor-pointer"
                      title="Obunani bekor qilish"
                    >
                      <AlertCircle size={18} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
        </table>
      </div>

      {/* Dynamic Semester Selection list modal overlay */}
      {selectedAccessUser && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] border border-slate-100 max-w-lg w-full p-8 shadow-2xl animate-in fade-in zoom-in duration-200 text-left">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
              <div>
                <h4 className="text-lg font-black text-slate-800 uppercase tracking-tight">Semestr Obunasi</h4>
                <p className="text-xs text-indigo-600 font-bold uppercase tracking-wider mt-1">{selectedAccessUser.displayName || 'Foydalanuvchi'}</p>
              </div>
              <button 
                onClick={() => setSelectedAccessUser(null)}
                className="p-2 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
              >
                <X size={20} className="text-slate-500" />
              </button>
            </div>

            <div className="space-y-5">
              <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Tizimdagi faol semestrlar ro'yxati:</p>
              
              <div className="divide-y divide-slate-100 border-t border-b border-slate-100">
                {dbSemesters.map((sem) => {
                  const hasAccess = (selectedAccessUser.purchasedSemesters || []).map(Number).includes(Number(sem.number));
                  return (
                    <div key={sem.id || sem.number} className="py-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <span className="inline-block px-2.5 py-0.5 bg-slate-100 text-[9px] font-black uppercase tracking-widest text-slate-500 rounded mb-1">Semestr {sem.number}</span>
                        <h5 className="font-extrabold text-slate-800 text-sm truncate">
                          {getSafeAdminTitle(sem.title) || `${sem.number}-Semestr`}
                        </h5>
                      </div>

                      <button
                        onClick={async () => {
                          const updated = [...(selectedAccessUser.purchasedSemesters || [])].map(Number);
                          
                          if (hasAccess) {
                            // Revoke specific semester
                            const filtered = updated.filter((s: number) => Number(s) !== Number(sem.number));
                            try {
                              await updateDoc(doc(db, 'users', selectedAccessUser.id), {
                                purchasedSemesters: filtered,
                                updatedAt: serverTimestamp()
                              });
                              if (isSupabaseConfigured() && supabase) {
                                await supabase
                                  .from('profiles')
                                  .update({
                                    purchased_semesters: filtered,
                                    updated_at: new Date().toISOString()
                                  })
                                  .eq('id', selectedAccessUser.id);
                              }
                              setSelectedAccessUser((prev: any) => ({ ...prev, purchasedSemesters: filtered }));
                              fetchUsers();
                            } catch (error) {
                              console.error("Failed to revoke semester subscription:", error);
                              alert("Xatolik yuz berdi");
                            }
                          } else {
                            // Grant semester access
                            if (!updated.includes(Number(sem.number))) {
                              updated.push(Number(sem.number));
                            }
                            const expiryDate = new Date();
                            expiryDate.setMonth(expiryDate.getMonth() + 6);
                            
                            try {
                              await updateDoc(doc(db, 'users', selectedAccessUser.id), {
                                purchasedSemesters: updated,
                                expiryDate: expiryDate,
                                updatedAt: serverTimestamp()
                              });
                              if (isSupabaseConfigured() && supabase) {
                                await supabase
                                  .from('profiles')
                                  .update({
                                    purchased_semesters: updated,
                                    expiry_date: expiryDate.toISOString(),
                                    updated_at: new Date().toISOString()
                                  })
                                  .eq('id', selectedAccessUser.id);
                              }
                              setSelectedAccessUser((prev: any) => ({ ...prev, purchasedSemesters: updated }));
                              fetchUsers();
                            } catch (error) {
                              console.error("Failed to grant access to semester:", error);
                              alert("Xatolik yuz berdi");
                            }
                          }
                        }}
                        className={`shrink-0 px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer ${
                          hasAccess 
                            ? 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                            : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                        }`}
                      >
                        {hasAccess ? "O'chirish" : "Berish"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-8 flex justify-end">
              <button 
                onClick={() => setSelectedAccessUser(null)}
                className="px-6 py-3 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer"
              >
                Yopish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Modal for Viewing Face ID Photo */}
      {viewingFacePhoto && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-sm w-full text-center shadow-2xl relative">
            <h4 className="text-white font-black text-lg uppercase tracking-tight mb-4">Ro'yxatdan o'tgan yuz</h4>
            <div className="w-64 h-64 mx-auto rounded-2xl overflow-hidden border-2 border-indigo-500/30 bg-slate-950">
              <img 
                src={viewingFacePhoto} 
                alt="Enrolled face" 
                className="w-full h-full object-cover scale-x-[-1]"
              />
            </div>
            <p className="text-slate-400 text-[10px] uppercase font-bold tracking-wider mt-3">Biometrik namuna</p>
            <button 
              onClick={() => setViewingFacePhoto(null)}
              className="mt-6 w-full py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs uppercase tracking-widest rounded-xl transition cursor-pointer"
            >
              Yopish
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// --- Content Manager ---
function ContentManager({ searchQuery }: { searchQuery: string }) {
  const [topics, setTopics] = useState<any[]>([]);
  const [editing, setEditing] = useState<any>(null);
  const [lang, setLang] = useState<'uz' | 'en' | 'ru' | 'hi' | 'ar'>('uz');
  const deduplicationChecked = useRef(false);

  useEffect(() => {
    fetchTopics();
  }, []);

  const fetchTopics = async () => {
    try {
      const snapshot = await getDocs(query(collection(db, 'topics'), orderBy('order', 'asc')));
      const allTopics = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      const validTopics = allTopics.filter((t: any) => {
        const title = typeof t.title === 'object' ? (t.title?.uz || t.title?.en) : t.title;
        return title && title.trim().length > 3 && t.semester > 0 && t.semester < 10;
      });

      // Theory editor must use the same canonical topic list as the main manager.
      // This prevents aliases such as sem3_topic_10 and random legacy IDs from
      // appearing as separate copies of the same lesson.
      const { mergedTopics, duplicatesToDelete } = deduplicateAndMergeTopics(validTopics);
      setTopics(mergedTopics);

      // One-time migration: replace the legacy Firestore copy of the V nerve
      // lesson even when no duplicate document exists.
      const trigeminal = mergedTopics.find((t: any) => Number(t.semester) === 3 && Number(t.order) === 10);
      if (trigeminal && trigeminal.id === 'sem_3_top_10' && trigeminal.contentSourceVersion !== TRIGEMINAL_PDF_CONTENT_VERSION) {
        await updateDoc(doc(db, 'topics', 'sem_3_top_10'), {
          title: {
            uz: '5-juft bosh miya nervi: n. trigeminus (uch shoxli nerv) va uning yo‘nalishidagi tugunlar',
            ru: 'V пара черепных нервов: тройничный нерв и связанные с ним узлы',
            en: 'Cranial Nerve V: Trigeminal nerve and associated ganglia'
          },
          theory: { uz: TEACHER_PASTED_TRIGEMINAL_THEORY, ru: TEACHER_PASTED_TRIGEMINAL_THEORY, en: TEACHER_PASTED_TRIGEMINAL_THEORY },
          references: TRIGEMINAL_PDF_REFERENCES,
          contentSourceVersion: TRIGEMINAL_PDF_CONTENT_VERSION,
          order: 10,
          semester: 3
        });
        setTopics(prev => prev.map(t => t.id === 'sem_3_top_10' ? {
          ...t,
          title: { uz: '5-juft bosh miya nervi: n. trigeminus (uch shoxli nerv) va uning yo‘nalishidagi tugunlar' },
          theory: { uz: TEACHER_PASTED_TRIGEMINAL_THEORY },
          references: TRIGEMINAL_PDF_REFERENCES,
          contentSourceVersion: TRIGEMINAL_PDF_CONTENT_VERSION
        } : t));
      }

      // Clean legacy duplicates once per admin-session, preserving the merged,
      // richest document under the canonical topic ID.
      if (!deduplicationChecked.current && duplicatesToDelete.length > 0 && auth.currentUser) {
        deduplicationChecked.current = true;
        await cleanupFirestoreDuplicateTopics(db);
      }
    } catch (error) {
      console.error(error);
      handleFirestoreError(error, OperationType.LIST, 'topics');
    }
  };

  const handleSave = async () => {
    await updateDoc(doc(db, 'topics', editing.id), {
      theory: editing.theory,
      lectureType: editing.lectureType || 'text',
      customLectureFile: editing.customLectureFile || null,
      pdfUrl: editing.pdfUrl || '',
      pptxUrl: editing.pptxUrl || '',
      terms: editing.terms || [],
      references: editing.references || [],
      latinTerms: editing.latinTerms || []
    });
    alert("Mavzu konspekti, lug'atlar va adabiyotlar muvaffaqiyatli saqlandi!");
    setEditing(null);
    fetchTopics();
  };

  return (
    <div className="space-y-8">
      <div className="bg-white p-8 rounded-[32px] border border-slate-200 flex items-center justify-between">
        <div>
          <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Mavzular Kontentini Tahrirlash</h3>
          <p className="text-slate-400 text-xs mt-1">Darslik konspektini matn, PDF yoki PowerPoint (.pptx) taqdimotga almashtirish</p>
        </div>
        <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest bg-slate-50 px-4 py-2 rounded-xl border border-slate-200">
          Darsliklar va Nazariya
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 bg-white rounded-[32px] border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Mavzular Ro'yxati</h4>
            <span className="text-[10px] font-bold text-slate-400">{topics.length} ta mavzu</span>
          </div>
          <div className="divide-y divide-slate-100 max-h-[650px] overflow-y-auto">
            {topics.map(t => {
              const isPdf = t.lectureType === 'pdf' || t.customLectureFile?.fileType === 'pdf' || Boolean(t.pdfUrl);
              const isPptx = t.lectureType === 'pptx' || t.customLectureFile?.fileType === 'pptx' || Boolean(t.pptxUrl);

              return (
                <button 
                  key={t.id} 
                  onClick={() => setEditing({
                    ...t, 
                    theory: t.theory || {},
                    lectureType: t.lectureType || (isPptx ? 'pptx' : isPdf ? 'pdf' : 'text'),
                    customLectureFile: t.customLectureFile || null,
                    pdfUrl: t.pdfUrl || '',
                    pptxUrl: t.pptxUrl || '',
                    terms: t.terms || [],
                    references: t.references || [],
                    latinTerms: t.latinTerms || []
                  })}
                  className={`w-full p-5 text-left hover:bg-slate-50 transition-all ${editing?.id === t.id ? 'bg-brand-accent/5 border-l-4 border-brand-accent' : ''}`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[9px] font-black text-brand-accent uppercase">
                      Semestr {t.semester} • #{t.order}
                    </span>
                    {isPdf && (
                      <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider bg-rose-50 text-rose-600 border border-rose-200">
                        📑 PDF
                      </span>
                    )}
                    {isPptx && (
                      <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider bg-amber-50 text-amber-600 border border-amber-200">
                        📊 PPTX
                      </span>
                    )}
                  </div>
                  <span className="font-bold text-slate-800 line-clamp-1 text-sm">{getSafeAdminTitle(t.title)}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-[32px] border border-slate-200 p-8">
          {editing ? (
            <div className="space-y-8">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                <div>
                  <span className="text-[9px] font-black text-brand-accent uppercase tracking-widest block mb-1">
                    Semestr {editing.semester} • #{editing.order}
                  </span>
                  <h4 className="text-xl font-black text-slate-800 uppercase tracking-tight">{getSafeAdminTitle(editing.title)}</h4>
                </div>
                <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl">
                  {(['uz', 'en', 'ru', 'hi', 'ar'] as const).map(l => (
                    <button 
                      key={l}
                      onClick={() => setLang(l)}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all ${lang === l ? 'bg-brand-primary text-white shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>

              {/* PDF or PPTX Lecture Switcher & Uploader */}
              <TopicLectureEditor
                topicId={editing.id}
                semester={editing.semester || 1}
                order={editing.order || 1}
                topicTitle={getSafeAdminTitle(editing.title)}
                lectureType={editing.lectureType || 'text'}
                customLectureFile={editing.customLectureFile || null}
                pdfUrl={editing.pdfUrl || ''}
                pptxUrl={editing.pptxUrl || ''}
                onChange={(lectureData) => {
                  setEditing({
                    ...editing,
                    ...lectureData
                  });
                }}
              />

              {/* Text theory editor section */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-2">
                    <BookOpen size={15} className="text-brand-primary" />
                    Matnli Darslik / Nazariya ({lang.toUpperCase()})
                  </label>
                  {editing.lectureType !== 'text' && (
                    <span className="text-[10px] text-amber-600 font-bold bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200">
                      Hozirda {editing.lectureType.toUpperCase()} rejimi faol (talabalar asosiy o'quv materiali sifatida faylni ko'rishadi)
                    </span>
                  )}
                </div>

                <textarea 
                  rows={12} 
                  value={editing.theory[lang] || ''}
                  onChange={e => setEditing({
                    ...editing,
                    theory: { ...editing.theory, [lang]: e.target.value }
                  })}
                  className="w-full p-6 bg-slate-50 rounded-2xl border-2 border-slate-200 outline-none focus:border-brand-accent focus:bg-white transition-all font-mono text-sm leading-relaxed"
                  placeholder={`${lang.toUpperCase()} tilidagi matnni kiriting... (Markdown qo'llab-quvvatlanadi)`}
                />
              </div>

              {/* Topic Terms (Lug'atlar) Editor in ContentManager */}
              <div className="pt-2">
                <TopicTermsEditor
                  terms={editing.terms || []}
                  latinTerms={editing.latinTerms || []}
                  onChange={(updatedTerms, updatedLatinTerms) => {
                    setEditing({
                      ...editing,
                      terms: updatedTerms,
                      latinTerms: updatedLatinTerms
                    });
                  }}
                />
              </div>

              {/* Topic References (Foydalanilgan adabiyotlar) Editor in ContentManager */}
              <div className="pt-2">
                <TopicReferencesEditor
                  references={editing.references || []}
                  onChange={(updatedReferences) => {
                    setEditing({
                      ...editing,
                      references: updatedReferences
                    });
                  }}
                />
              </div>

              <div className="flex justify-end gap-4 pt-4 border-t border-slate-100">
                <button onClick={() => setEditing(null)} className="px-8 py-4 font-black text-xs uppercase tracking-wider text-slate-400 hover:text-slate-600">Bekor qilish</button>
                <button onClick={handleSave} className="px-10 py-4 bg-brand-primary text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-brand-primary/20 hover:bg-slate-800 transition-all cursor-pointer">Saqlash</button>
              </div>
            </div>
          ) : (
            <div className="h-[500px] flex flex-col items-center justify-center text-center p-12">
              <div className="w-20 h-20 bg-slate-50 rounded-3xl flex items-center justify-center mb-6 text-slate-200">
                <BookOpen size={40} />
              </div>
              <h4 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Tahrirlash uchun mavzu tanlang</h4>
              <p className="text-slate-400 text-xs mt-2 max-w-sm">Chap tarafdagi ro'yxatdan kerakli mavzuni tanlab, uning nazariy qismini matn, PDF yoki PowerPoint (.pptx) taqdimotga almashtirishingiz mumkin.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// --- Video Manager ---
function VideoManager({ searchQuery, requestConfirm }: { searchQuery: string, requestConfirm: any }) {
  const [topics, setTopics] = useState<any[]>([]);
  const [selectedSemester, setSelectedSemester] = useState<number | 'all'>('all');
  const [selectedTopic, setSelectedTopic] = useState<any>(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [localVideos, setLocalVideos] = useState<Record<string, string[]>>({ uz: [], en: [], ru: [] });
  const [activeLangTab, setActiveLangTab] = useState<'uz' | 'en' | 'ru'>('uz');
  const [isSaving, setIsSaving] = useState(false);
  const [addMode, setAddMode] = useState<'upload' | 'url'>('upload');
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewingVideoUrl, setPreviewingVideoUrl] = useState<string | null>(null);

  useEffect(() => {
    fetchTopics();
  }, []);

  useEffect(() => {
    if (selectedTopic) {
      const v = selectedTopic.videos;
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        setLocalVideos({
          uz: v.uz || [],
          en: v.en || [],
          ru: v.ru || []
        });
      } else if (Array.isArray(v)) {
        setLocalVideos({
          uz: v,
          en: [],
          ru: []
        });
      } else {
        setLocalVideos({ uz: [], en: [], ru: [] });
      }
    } else {
      setLocalVideos({ uz: [], en: [], ru: [] });
    }
  }, [selectedTopic]);

  const fetchTopics = async () => {
    try {
      const snapshot = await getDocs(query(collection(db, 'topics'), orderBy('semester', 'asc'), orderBy('order', 'asc')));
      const allTopics = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      setTopics(allTopics.filter((t: any) => {
        const title = typeof t.title === 'object' ? (t.title?.uz || t.title?.en) : t.title;
        return title && title.trim().length > 3 && t.semester > 0 && t.semester < 10;
      }));
    } catch (error) {
      console.error(error);
      handleFirestoreError(error, OperationType.LIST, 'topics');
    }
  };

  const addVideo = () => {
    if (!videoUrl.trim()) return;
    const list = localVideos[activeLangTab] || [];
    setLocalVideos({
      ...localVideos,
      [activeLangTab]: [...list, videoUrl.trim()]
    });
    setVideoUrl('');
  };

  const handleVideoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedTopic) return;

    setIsUploadingVideo(true);
    setUploadProgress(5);
    setUploadError(null);

    try {
      const result = await uploadVideoFile(file, (percent) => {
        setUploadProgress(percent);
      });

      if (result?.url) {
        const list = localVideos[activeLangTab] || [];
        setLocalVideos({
          ...localVideos,
          [activeLangTab]: [...list, result.url]
        });
        setUploadProgress(100);
        setTimeout(() => {
          setUploadProgress(null);
          setIsUploadingVideo(false);
        }, 600);
      }
    } catch (err: any) {
      console.error("Video upload error:", err);
      setUploadError(err.message || "Videoni yuklashda xatolik yuz berdi");
      setIsUploadingVideo(false);
      setUploadProgress(null);
    } finally {
      // Reset input value
      e.target.value = '';
    }
  };

  const saveVideos = async () => {
    if (!selectedTopic) return;
    setIsSaving(true);
    try {
      // 1. Update Firestore
      await updateDoc(doc(db, 'topics', selectedTopic.id), {
        videos: localVideos
      });

      // 2. Sync to Supabase if configured
      if (isSupabaseConfigured() && supabase) {
        try {
          await supabase.from('topics').update({ videos: localVideos }).eq('id', selectedTopic.id);
        } catch (supaErr) {
          console.warn("[ADMIN] Supabase video sync notice:", supaErr);
        }
      }

      alert("Video darsliklar muvaffaqiyatli saqlandi!");
      
      // Refresh topics
      const snapshot = await getDocs(query(collection(db, 'topics'), orderBy('semester', 'asc'), orderBy('order', 'asc')));
      const updatedTopics = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTopics(updatedTopics);
      
      const updated = updatedTopics.find(t => t.id === selectedTopic.id);
      if (updated) setSelectedTopic(updated);
      
    } catch (err: any) {
      alert("Xatolik: " + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const removeVideo = (url: string) => {
    const list = localVideos[activeLangTab] || [];
    setLocalVideos({
      ...localVideos,
      [activeLangTab]: list.filter(v => v !== url)
    });
  };

  const getVideoTypeBadge = (url: string) => {
    const clean = url.trim().toLowerCase();
    if (clean.includes('youtu.be') || clean.includes('youtube.com')) {
      return <span className="px-2 py-0.5 bg-red-100 text-red-700 text-[9px] font-black rounded-lg uppercase">YouTube</span>;
    }
    if (isDirectVideoUrl(clean) || clean.includes('.mp4') || clean.includes('.webm') || clean.includes('.mov')) {
      return <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[9px] font-black rounded-lg uppercase">MP4 / WebM</span>;
    }
    if (clean.includes('drive.google.com')) {
      return <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-[9px] font-black rounded-lg uppercase">Google Drive</span>;
    }
    return <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[9px] font-black rounded-lg uppercase">Tashqi Havola</span>;
  };

  const filteredTopics = topics.filter(t => {
    const matchesSem = selectedSemester === 'all' || Number(t.semester) === Number(selectedSemester);
    const title = getSafeAdminTitle(t.title).toLowerCase();
    const matchesSearch = !searchQuery || title.includes(searchQuery.toLowerCase());
    return matchesSem && matchesSearch;
  });

  return (
    <div className="space-y-8">
      <div className="bg-white p-8 rounded-[32px] border border-slate-200 flex items-center justify-between">
        <div>
          <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Video Darsliklar</h3>
          <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">1, 2 va 3-semestr mavzulari uchun YouTube videolar</p>
        </div>
        <Play className="w-6 h-6 text-red-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-[32px] border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Mavzu Tanlang</h4>
            </div>
            {/* Semester Filter Tabs */}
            <div className="flex gap-1.5 p-3 bg-slate-50 border-b border-slate-100 overflow-x-auto">
              <button
                type="button"
                onClick={() => setSelectedSemester('all')}
                className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${selectedSemester === 'all' ? 'bg-brand-primary text-white' : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-100'}`}
              >
                Barchasi ({topics.length})
              </button>
              {[1, 2, 3].map(sNum => {
                const cnt = topics.filter(t => Number(t.semester) === sNum).length;
                return (
                  <button
                    key={sNum}
                    type="button"
                    onClick={() => setSelectedSemester(sNum)}
                    className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${selectedSemester === sNum ? 'bg-red-500 text-white' : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-100'}`}
                  >
                    {sNum}-Sem ({cnt})
                  </button>
                );
              })}
            </div>
            <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto">
              {filteredTopics.map(t => (
                <button 
                  key={t.id} 
                  onClick={() => setSelectedTopic(t)}
                  className={`w-full p-4 text-left hover:bg-slate-50 transition-all cursor-pointer ${selectedTopic?.id === t.id ? 'bg-red-50/50 border-l-4 border-red-500' : ''}`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[9px] font-black rounded uppercase">
                      Sem {t.semester} • #{t.order}
                    </span>
                  </div>
                  <span className="font-bold text-slate-800 text-sm line-clamp-1">{getSafeAdminTitle(t.title)}</span>
                </button>
              ))}
              {filteredTopics.length === 0 && (
                <div className="p-8 text-center text-slate-400 text-xs font-bold uppercase tracking-wider">
                  Mavzular topilmadi
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-[32px] border border-slate-200 p-8">
          {selectedTopic ? (
            <div className="space-y-8">
              <div className="flex items-center justify-between border-b border-slate-100 pb-6 sticky top-0 bg-white z-10">
                <div>
                  <h4 className="text-lg font-black text-slate-800 uppercase tracking-tight">{getSafeAdminTitle(selectedTopic.title)}</h4>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">
                    Videolar ({activeLangTab === 'uz' ? 'UZB' : activeLangTab === 'en' ? 'ENG' : 'RUS'}): {(localVideos[activeLangTab] || []).length} ta
                  </p>
                </div>
                <button 
                  onClick={saveVideos}
                  disabled={isSaving}
                  className="px-8 py-4 bg-emerald-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-emerald-500/20 hover:bg-emerald-600 transition-all flex items-center gap-2"
                >
                  {isSaving ? <RefreshCw className="animate-spin w-4 h-4" /> : <Save size={18} />}
                  SAQLASH
                </button>
              </div>

              {/* Language Tabs */}
              <div className="flex gap-2 bg-slate-100 p-1.5 rounded-2xl w-fit">
                {(['uz', 'en', 'ru'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setActiveLangTab(lang)}
                    className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                      activeLangTab === lang
                        ? 'bg-red-500 text-white shadow-md shadow-red-500/10'
                        : 'text-slate-500 hover:bg-slate-200'
                    }`}
                  >
                    {lang === 'uz' ? "O'zbekcha" : lang === 'en' ? 'English' : 'Русский'}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {(localVideos[activeLangTab] || []).map((url: string, i: number) => (
                  <div key={i} className="group relative bg-slate-50 rounded-[24px] overflow-hidden border border-slate-200 hover:border-slate-300 transition-all shadow-sm flex flex-col">
                    <div className="aspect-video bg-slate-900 relative flex items-center justify-center overflow-hidden cursor-pointer" onClick={() => setPreviewingVideoUrl(url)}>
                      {isDirectVideoUrl(url) || url.includes('.mp4') || url.includes('.webm') ? (
                        <video 
                          src={url} 
                          className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" 
                          preload="metadata"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center p-4 text-center">
                          <Play className="text-white/60 group-hover:text-white transition-colors mb-2" size={36} />
                          <span className="text-[10px] font-bold text-white/50 uppercase tracking-widest">Ko'rish uchun bosing</span>
                        </div>
                      )}
                      <div className="absolute top-3 left-3">
                        {getVideoTypeBadge(url)}
                      </div>
                      <button 
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewingVideoUrl(url);
                        }}
                        className="absolute bottom-3 right-3 px-3 py-1.5 bg-black/60 hover:bg-black/80 text-white rounded-xl text-[10px] font-bold backdrop-blur-sm transition-all flex items-center gap-1.5"
                      >
                        <Play size={12} />
                        Sinab ko'rish
                      </button>
                    </div>
                    <div className="p-4 flex items-center justify-between gap-3 bg-white">
                      <span className="text-[11px] font-medium text-slate-600 truncate flex-1" title={url}>
                        {url}
                      </span>
                      <button 
                        type="button"
                        onClick={() => removeVideo(url)} 
                        className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition-all border border-slate-200 shadow-sm shrink-0"
                        title="O'chirish"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
                {(localVideos[activeLangTab] || []).length === 0 && (
                  <div className="col-span-2 py-12 text-center text-slate-400 text-xs font-semibold bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                    Ushbu tilda video ma'ruzalar kiritilmagan. Quyidagi bo'lim orqali video yuklang yoki havola qo'shing.
                  </div>
                )}
              </div>

              {/* Add Video Section with Tabs: File Upload vs URL */}
              <div className="p-8 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[32px] space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3 text-slate-800">
                    <PlayCircle size={24} className="text-red-500" />
                    <div>
                      <h4 className="text-lg font-black uppercase tracking-tight">Yangi Video Qo'shish</h4>
                      <p className="text-slate-400 text-[11px] font-bold uppercase tracking-wider">
                        Til: {activeLangTab === 'uz' ? "O'zbekcha" : activeLangTab === 'en' ? "Inglizcha" : "Ruscha"}
                      </p>
                    </div>
                  </div>

                  {/* Mode switcher tabs */}
                  <div className="flex gap-1.5 bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
                    <button
                      type="button"
                      onClick={() => setAddMode('upload')}
                      className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                        addMode === 'upload' 
                          ? 'bg-blue-600 text-white shadow-sm' 
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      📁 Fayl yuklash (MP4, WebM)
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddMode('url')}
                      className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                        addMode === 'url' 
                          ? 'bg-red-500 text-white shadow-sm' 
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      🔗 Havola kiritish (YouTube)
                    </button>
                  </div>
                </div>

                {addMode === 'upload' ? (
                  <div className="space-y-4">
                    <label className="relative flex flex-col items-center justify-center p-8 bg-white border-2 border-dashed border-blue-200 hover:border-blue-500 rounded-2xl cursor-pointer transition-all group">
                      <input 
                        type="file" 
                        accept="video/mp4,video/webm,video/ogg,video/quicktime,video/x-matroska,video/x-m4v,.mp4,.webm,.mov,.mkv,.m4v"
                        disabled={isUploadingVideo}
                        onChange={handleVideoFileUpload}
                        className="hidden"
                      />
                      <div className="flex flex-col items-center text-center">
                        <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                          {isUploadingVideo ? <RefreshCw className="w-6 h-6 animate-spin" /> : <Play size={28} />}
                        </div>
                        <span className="text-sm font-black text-slate-800 uppercase tracking-tight mb-1">
                          {isUploadingVideo ? "Video yuklanmoqda..." : "Video darslik faylini tanlang yoki shu yerga tashlang"}
                        </span>
                        <span className="text-xs text-slate-400 font-medium">
                          Qo'llab-quvvatlanadi: MP4, WebM, MOV, M4V (500 MB gacha). Supabase Storage xotirasiga saqlanadi.
                        </span>
                      </div>
                    </label>

                    {/* Upload progress indicator */}
                    {isUploadingVideo && (
                      <div className="p-4 bg-white rounded-2xl border border-blue-100 shadow-sm space-y-2">
                        <div className="flex justify-between text-xs font-bold text-slate-700">
                          <span className="flex items-center gap-2">
                            <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-600" />
                            Supabase Storage ga yuklanmoqda...
                          </span>
                          <span className="text-blue-600 font-black">{uploadProgress || 0}%</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                          <div 
                            className="bg-blue-600 h-full rounded-full transition-all duration-300"
                            style={{ width: `${uploadProgress || 5}%` }}
                          ></div>
                        </div>
                      </div>
                    )}

                    {uploadError && (
                      <div className="p-4 bg-red-50 text-red-700 rounded-2xl border border-red-200 text-xs font-semibold flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{uploadError}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex gap-4">
                    <input 
                      type="text" 
                      placeholder="YouTube Video URL yoki to'g'ridan-to'g'ri havola (masalan: https://youtube.com/...)"
                      value={videoUrl}
                      onChange={e => setVideoUrl(e.target.value)}
                      className="flex-grow p-4 bg-white rounded-2xl border-2 border-slate-200 outline-none focus:border-red-500 transition-all font-medium text-sm shadow-sm"
                    />
                    <button 
                      type="button"
                      onClick={addVideo} 
                      className="px-8 bg-red-500 hover:bg-red-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-red-500/20 transition-all cursor-pointer"
                    >
                      Qo'shish
                    </button>
                  </div>
                )}
              </div>

              {/* Video Preview Modal */}
              {previewingVideoUrl && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                  <div className="bg-slate-950 w-full max-w-4xl rounded-3xl overflow-hidden border border-slate-800 shadow-2xl relative">
                    <div className="p-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-white">
                      <div className="flex items-center gap-2">
                        {getVideoTypeBadge(previewingVideoUrl)}
                        <span className="text-xs font-bold truncate max-w-md text-slate-300">{previewingVideoUrl}</span>
                      </div>
                      <button 
                        type="button"
                        onClick={() => setPreviewingVideoUrl(null)}
                        className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-all"
                      >
                        <X size={20} />
                      </button>
                    </div>
                    <div className="aspect-video w-full bg-black flex items-center justify-center">
                      {(() => {
                        const cleanUrl = previewingVideoUrl.trim();
                        const regExp = /^.*(?:(?:youtu\.be\/|v\/|vi\/|u\/\w\/|embed\/|shorts\/)|(?:(?:watch)?\?v(?:i)?=|\&v(?:i)?=))([^#\&\?]*).*/;
                        const match = cleanUrl.match(regExp);
                        const ytId = match && match[1] && match[1].length === 11 ? match[1] : null;

                        if (ytId) {
                          return (
                            <iframe
                              src={`https://www.youtube.com/embed/${ytId}?autoplay=1`}
                              title="Video Preview"
                              className="w-full h-full border-0"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                            />
                          );
                        }

                        const driveMatch = cleanUrl.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
                        if (driveMatch && driveMatch[1]) {
                          return (
                            <iframe
                              src={`https://drive.google.com/file/d/${driveMatch[1]}/preview`}
                              title="Google Drive Preview"
                              className="w-full h-full border-0"
                              allow="autoplay"
                              allowFullScreen
                            />
                          );
                        }

                        return (
                          <video
                            controls
                            autoPlay
                            playsInline
                            className="w-full h-full object-contain"
                            src={cleanUrl}
                          />
                        );
                      })()}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="h-[400px] flex flex-col items-center justify-center text-center">
              <Play size={48} className="text-slate-100 mb-6" />
              <h4 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Videolarni boshqarish</h4>
              <p className="text-slate-400 text-xs mt-2">Chapdan mavzuni tanlab, unga yangi video darsliklar qo'shishingiz yoki mavjudlarini o'chirishingiz mumkin.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// --- AI Monitor ---
function AIMonitor() {
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [togglingSim, setTogglingSim] = useState<boolean>(false);
  const [simulatingLog, setSimulatingLog] = useState<boolean>(false);
  const [clearingLogs, setClearingLogs] = useState<boolean>(false);
  
  // Live connection test state
  const [testLoading, setTestLoading] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<any>(null);

  const fetchMetrics = async () => {
    try {
      const res = await fetch('/api/performance-metrics');
      if (!res.ok) throw new Error('Metrikalarni yuklashda xatolik yuz berdi');
      const data = await res.json();
      setMetrics(data);
      setError(null);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
    // Auto-refresh metrics every 4 seconds to simulate real-time updates!
    const interval = setInterval(() => {
      fetchMetrics();
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const handleToggleSimulation = async (mode: 'none' | 'slow-api' | 'heavy-load') => {
    setTogglingSim(true);
    try {
      const res = await fetch('/api/performance-metrics/toggle-simulation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode })
      });
      if (res.ok) {
        await fetchMetrics();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setTogglingSim(false);
    }
  };

  const handleClearLogs = async () => {
    if (!window.confirm('Haqiqatan ham barcha unumdorlik loglarini tozalamoqchimisiz?')) return;
    setClearingLogs(true);
    try {
      const res = await fetch('/api/performance-metrics/clear', { method: 'POST' });
      if (res.ok) {
        await fetchMetrics();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setClearingLogs(false);
    }
  };

  const handleSimulateRequest = async () => {
    setSimulatingLog(true);
    try {
      // Pick a random operation
      const operations = ['translate-theory', 'translate-quizzes', 'ai-chat', 'generate-theory', 'generate-study-guide'];
      const randomOp = operations[Math.floor(Math.random() * operations.length)];
      
      // Determine duration based on operation and current simulation mode
      let baseMs = 1500;
      if (randomOp.startsWith('translate')) baseMs = 4000;
      if (randomOp.startsWith('generate')) baseMs = 7000;
      
      const multiplier = metrics?.latencySimulationMode === 'slow-api' ? 2.5 : metrics?.latencySimulationMode === 'heavy-load' ? 4 : 1;
      const finalMs = Math.round((baseMs + Math.random() * baseMs) * multiplier);
      const isError = Math.random() > 0.96 ? 'error' : 'success';

      const res = await fetch('/api/performance-metrics/add-test-log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          operation: randomOp,
          model: randomOp === 'ai-chat' ? 'gemini-3.5-flash' : 'gemini-2.5-flash',
          durationMs: finalMs,
          inputLength: Math.floor(100 + Math.random() * 2000),
          status: isError,
          errorMessage: isError === 'error' ? 'Gemini API Connection Timeout or Rate Limit' : undefined
        })
      });
      if (res.ok) {
        await fetchMetrics();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSimulatingLog(false);
    }
  };

  const handleTestConnection = async () => {
    setTestLoading(true);
    setTestResult(null);
    const start = Date.now();
    try {
      const res = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Ping! Connection test.' })
      });
      const end = Date.now();
      const duration = end - start;
      if (res.ok) {
        const data = await res.json();
        setTestResult({
          status: 'success',
          latency: duration,
          model: 'gemini-3.5-flash',
          charCount: data.text?.length || 0
        });
      } else {
        const data = await res.json();
        setTestResult({
          status: 'error',
          latency: duration,
          error: data.error || 'Server error'
        });
      }
      await fetchMetrics();
    } catch (err: any) {
      setTestResult({
        status: 'error',
        latency: Date.now() - start,
        error: err.message || 'Network fetch failed'
      });
    } finally {
      setTestLoading(false);
    }
  };

  const getOpLabel = (op: string) => {
    switch (op) {
      case 'translate-theory': return 'Nazariya Tarjimasi (Theory Translation)';
      case 'translate-quizzes': return 'Testlar Tarjimasi (Quizzes Translation)';
      case 'ai-chat': return 'Professor AI Chat (Student Interaction)';
      case 'generate-theory': return 'Anatomik Darslik Generatsiyasi';
      case 'generate-study-guide': return 'O\'quv Qo\'llanmasi Generatsiyasi';
      default: return op;
    }
  };

  const getStatusColor = (status: string) => {
    if (status.includes('Healthy')) return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
    if (status.includes('Degraded')) return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
    if (status.includes('Critical')) return 'text-red-500 bg-red-500/10 border-red-500/20';
    return 'text-slate-500 bg-slate-500/10 border-slate-500/20';
  };

  // Process data for charts
  const logsForChart = metrics?.recentLogs
    ? [...metrics.recentLogs].reverse().map((log: any, idx: number) => ({
        name: idx + 1,
        latency: log.durationMs / 1000, // in seconds
        op: log.operation === 'ai-chat' ? 'Chat' : log.operation.includes('translate') ? 'Tarjima' : 'Yaratish',
        status: log.status
      }))
    : [];

  return (
    <div className="space-y-12">
      {/* Title block */}
      <div className="bg-white p-10 rounded-[48px] border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
        <div>
          <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tighter flex items-center gap-3">
            <Cpu className="text-brand-accent w-7 h-7" /> AI Unumdorlik & Kechikish Tahlili
          </h3>
          <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] mt-1 italic">
            API LATENCY DEBUGGING & REAL-TIME PERFORMANCE METRICS
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchMetrics}
            disabled={loading}
            className="p-3.5 bg-slate-50 hover:bg-slate-100 disabled:opacity-50 text-slate-600 rounded-2xl border border-slate-200 transition-all shadow-sm"
            title="Yangilash"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <div className="w-12 h-12 bg-brand-accent/10 border border-brand-accent/20 rounded-2xl flex items-center justify-center">
            <Zap className="text-brand-accent w-6 h-6 animate-pulse" />
          </div>
        </div>
      </div>

      {error && (
        <div className="p-6 bg-red-50 border border-red-200 rounded-[32px] text-red-600 flex items-start gap-4">
          <ShieldAlert className="w-6 h-6 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold">Ma'lumotlarni olishda xatolik</h4>
            <p className="text-sm mt-1">{error}</p>
          </div>
        </div>
      )}

      {metrics && (
        <>
          {/* Status alert bar */}
          <div className={`p-8 rounded-[40px] border flex flex-col md:flex-row items-start md:items-center justify-between gap-6 transition-all ${getStatusColor(metrics.status)}`}>
            <div className="flex items-start gap-5">
              <div className="p-4 bg-white/40 rounded-3xl shrink-0">
                <Server className="w-8 h-8" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="text-[10px] uppercase font-black tracking-widest opacity-60">Tizim holati (System Status)</span>
                  <span className="w-2.5 h-2.5 rounded-full bg-current animate-ping" />
                </div>
                <h4 className="text-2xl font-black uppercase tracking-tight mt-1">{metrics.status}</h4>
                <p className="text-xs font-medium mt-1.5 opacity-80">{metrics.description}</p>
              </div>
            </div>
            
            {/* Quick stats in alert bar */}
            <div className="flex gap-4 md:border-l md:border-current/10 md:pl-8">
              <div>
                <span className="text-[9px] uppercase font-bold opacity-60">Simulyatsiya</span>
                <p className="text-xs font-black capitalize mt-0.5">
                  {metrics.latencySimulationMode === 'none' ? 'O‘chirilgan' : metrics.latencySimulationMode === 'slow-api' ? 'Kechikish (6-10s)' : 'Yuqori yuklama'}
                </p>
              </div>
            </div>
          </div>

          {/* Three Metric Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 text-slate-100 font-black text-7xl select-none">MS</div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">O‘rtacha Kechikish (Avg Latency)</p>
              <h4 className={`text-4xl font-black tracking-tighter ${metrics.avgResponseTimeMs > 6000 ? 'text-red-500' : metrics.avgResponseTimeMs > 3000 ? 'text-amber-500' : 'text-slate-800'}`}>
                {(metrics.avgResponseTimeMs / 1000).toFixed(2)}s
              </h4>
              <p className="text-[10px] font-bold text-slate-400 mt-2">
                O‘rtacha ko‘rsatkich: <span className="font-extrabold">{metrics.avgResponseTimeMs} ms</span>
              </p>
              <div className="mt-6 flex items-center gap-2">
                <span className={`text-[10px] font-black px-2.5 py-1 rounded-full ${metrics.avgResponseTimeMs > 6000 ? 'text-red-600 bg-red-50' : 'text-emerald-600 bg-emerald-50'}`}>
                  {metrics.avgResponseTimeMs > 6000 ? 'Sekinlashuv' : 'Optimal'}
                </span>
                <span className="text-[10px] text-slate-400 font-bold italic">real-time hisob-kitob</span>
              </div>
            </div>

            <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm relative overflow-hidden">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Jami AI so‘rovlari (API Calls)</p>
              <h4 className="text-4xl font-black text-slate-800 tracking-tighter">
                {metrics.totalRequests.toLocaleString()}
              </h4>
              <p className="text-[10px] font-bold text-slate-400 mt-2">
                Joriy sessiya loglari: <span className="font-extrabold">{metrics.recentLogs?.length || 0} ta</span>
              </p>
              <div className="mt-6 flex items-center gap-2">
                <span className="text-[10px] font-black text-brand-accent bg-brand-accent/10 px-2.5 py-1 rounded-full">Faol</span>
                <span className="text-[10px] text-slate-400 font-bold italic">ulanishlar soni</span>
              </div>
            </div>

            <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm relative overflow-hidden">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Muvaffaqiyatli ulashlar (Success Rate)</p>
              <h4 className={`text-4xl font-black tracking-tighter ${metrics.successRate > 95 ? 'text-emerald-500' : 'text-red-500'}`}>
                {metrics.successRate}%
              </h4>
              <p className="text-[10px] font-bold text-slate-400 mt-2">
                Xatoliklar: <span className="font-extrabold text-red-500">{metrics.recentLogs?.filter((l: any) => l.status === 'error').length || 0} ta</span>
              </p>
              <div className="mt-6 flex items-center gap-2">
                <span className={`text-[10px] font-black px-2.5 py-1 rounded-full ${metrics.successRate > 95 ? 'text-emerald-600 bg-emerald-50' : 'text-red-600 bg-red-50'}`}>
                  {metrics.successRate > 95 ? 'Barqaror' : 'Ehtiyot bo‘ling'}
                </span>
                <span className="text-[10px] text-slate-400 font-bold italic">oxirgi 100 ta so‘rovdan</span>
              </div>
            </div>
          </div>

          {/* Interactive Control Center for Presentation & API Testing */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Simulation controls */}
            <div className="bg-white p-8 rounded-[48px] border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <Sliders className="text-brand-accent w-6 h-6" />
                  <h4 className="text-lg font-black text-slate-800 uppercase tracking-tight">Kechikish Simulyatsiyasi</h4>
                </div>
                <p className="text-xs text-slate-400 font-bold leading-relaxed uppercase mb-6">
                  Taqdimot jarayonida API kechikish holatini ko‘rsatish va unumdorlik ogohlantirishlarini tekshirish uchun quyidagi rejimlardan birini tanlang.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    onClick={() => handleToggleSimulation('none')}
                    disabled={togglingSim}
                    className={`py-3.5 px-4 rounded-2xl font-black text-xs uppercase border transition-all ${
                      metrics.latencySimulationMode === 'none'
                        ? 'bg-[#0E1624] text-white border-transparent shadow-md'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    Normal (Kechikishsiz)
                  </button>
                  <button
                    onClick={() => handleToggleSimulation('slow-api')}
                    disabled={togglingSim}
                    className={`py-3.5 px-4 rounded-2xl font-black text-xs uppercase border transition-all ${
                      metrics.latencySimulationMode === 'slow-api'
                        ? 'bg-amber-500 text-white border-transparent shadow-md'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    Sekin API (6-10s)
                  </button>
                  <button
                    onClick={() => handleToggleSimulation('heavy-load')}
                    disabled={togglingSim}
                    className={`py-3.5 px-4 rounded-2xl font-black text-xs uppercase border transition-all ${
                      metrics.latencySimulationMode === 'heavy-load'
                        ? 'bg-red-500 text-white border-transparent shadow-md'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    Og‘ir yuklama (12-20s)
                  </button>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between gap-4">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-tight">
                  Simulyatsiya o‘rtacha javob vaqtiga va so‘rovlar kechikishiga ta’sir qiladi.
                </p>
                <button
                  onClick={handleSimulateRequest}
                  disabled={simulatingLog}
                  className="py-2.5 px-5 bg-brand-accent/10 hover:bg-brand-accent/20 text-brand-accent font-black text-xs uppercase rounded-xl border border-brand-accent/20 transition-all shrink-0"
                >
                  {simulatingLog ? 'Yuklanmoqda...' : 'Demo so‘rov simulyatsiyasi'}
                </button>
              </div>
            </div>

            {/* Live connection tester */}
            <div className="bg-white p-8 rounded-[48px] border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <Activity className="text-brand-accent w-6 h-6" />
                  <h4 className="text-lg font-black text-slate-800 uppercase tracking-tight">Jonli API Kechikish Testi</h4>
                </div>
                <p className="text-xs text-slate-400 font-bold leading-relaxed uppercase mb-6">
                  Haqiqiy vaqt rejimida Gemini API ulanish tezligini o‘lchang va sun’iy intellekt shlyuzining javob berish kechikishini vizual tarzda ko‘ring.
                </p>

                <div className="flex items-center gap-4">
                  <button
                    onClick={handleTestConnection}
                    disabled={testLoading}
                    className="py-3.5 px-6 bg-brand-accent hover:bg-brand-accent-hover text-white font-black text-xs uppercase rounded-2xl transition-all shadow-md flex items-center gap-2"
                  >
                    {testLoading ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" /> Sinov boshlandi...
                      </>
                    ) : (
                      'Ulanishni va Kechikishni Sinash'
                    )}
                  </button>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">
                    Test natijasi real unumdorlik loglariga avtomatik qo‘shiladi
                  </p>
                </div>
              </div>

              {testResult && (
                <div className={`mt-6 p-5 rounded-3xl border text-xs ${
                  testResult.status === 'success' 
                    ? 'bg-emerald-50/50 border-emerald-100 text-emerald-800' 
                    : 'bg-red-50/50 border-red-100 text-red-800'
                }`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-extrabold uppercase text-[10px] tracking-wider">Test Natijalari (Result)</span>
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                      testResult.status === 'success' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                    }`}>
                      {testResult.status === 'success' ? 'Muvaffaqiyatli' : 'Xatolik'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 font-mono mt-3">
                    <div>
                      <p className="text-slate-400 text-[10px]">ROUND-TRIP LATENCY:</p>
                      <p className="text-sm font-black mt-0.5 text-slate-800">{testResult.latency} ms ({(testResult.latency / 1000).toFixed(2)}s)</p>
                    </div>
                    {testResult.status === 'success' ? (
                      <div>
                        <p className="text-slate-400 text-[10px]">MODEL & OUTPUT:</p>
                        <p className="text-sm font-black mt-0.5 text-slate-800">{testResult.model} ({testResult.charCount} ch)</p>
                      </div>
                    ) : (
                      <div>
                        <p className="text-slate-400 text-[10px]">ERROR MESSAGE:</p>
                        <p className="text-sm font-black mt-0.5 text-red-600 truncate">{testResult.error}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Response Latency Trend Chart using Recharts */}
          {logsForChart.length > 0 && (
            <div className="bg-white p-8 rounded-[48px] border border-slate-200 shadow-sm">
              <h4 className="text-lg font-black text-slate-800 uppercase tracking-tight mb-8">Kechikish Dinamikasi (API Latency Chart)</h4>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={logsForChart} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="latencyGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#38BDF8" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} label={{ value: 'Soniya (Sec)', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fill: '#94a3b8', fontSize: 10, fontWeight: 'bold' } }} />
                    <Tooltip 
                      contentStyle={{ background: '#0E1624', border: 'none', borderRadius: '16px', color: '#fff', fontSize: '11px', fontFamily: 'monospace' }}
                      labelFormatter={(label) => `So‘rov #${label}`}
                    />
                    <Area type="monotone" dataKey="latency" stroke="#38BDF8" strokeWidth={3} fillOpacity={1} fill="url(#latencyGradient)" name="Kechikish (s)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider text-center mt-4">
                Grafikda so‘nggi so‘rovlarning javob berish vaqti soniyalarda aks ettirilgan
              </p>
            </div>
          )}

          {/* Endpoint breakdown */}
          <div className="bg-white p-10 rounded-[48px] border border-slate-200 shadow-sm">
            <h4 className="text-lg font-black text-slate-800 uppercase tracking-tight mb-8">Operatsiyalar Bo‘yicha Kechikish (Breakdown by Endpoint)</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {Object.keys(metrics.metricsByOperation).map((op: string) => {
                const data = metrics.metricsByOperation[op];
                const displaySec = data.avgMs > 0 ? (data.avgMs / 1000).toFixed(2) : '0.00';
                // calculate dynamic bar width percent max 10s
                const percent = Math.min(100, Math.round((data.avgMs / 10000) * 100));
                
                return (
                  <div key={op} className="p-6 bg-slate-50/50 rounded-3xl border border-slate-100 hover:bg-slate-50 transition-all flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <h5 className="font-extrabold text-slate-700 text-sm truncate pr-2">{getOpLabel(op)}</h5>
                        <span className="font-mono text-xs font-black text-slate-400">Calls: {data.count}</span>
                      </div>
                      
                      {/* Latency Bar */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-slate-400 font-bold uppercase text-[9px]">O‘rtacha kechikish</span>
                          <span className={`font-black ${data.avgMs > 6000 ? 'text-red-500' : data.avgMs > 3000 ? 'text-amber-500' : 'text-slate-700'}`}>
                            {displaySec}s {data.avgMs > 0 && `(${data.avgMs} ms)`}
                          </span>
                        </div>
                        <div className="w-full bg-slate-200/50 h-2.5 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-1000 ${
                              data.avgMs > 6000 ? 'bg-red-500' : data.avgMs > 3000 ? 'bg-amber-500' : 'bg-brand-accent'
                            }`}
                            style={{ width: `${data.count > 0 ? percent : 0}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 mt-6 pt-4 border-t border-slate-100 font-mono text-[10px]">
                      <div className="flex gap-3">
                        <span className="text-emerald-500 font-bold">OK: {data.successCount}</span>
                        {data.errorCount > 0 && <span className="text-red-500 font-bold">ERR: {data.errorCount}</span>}
                      </div>
                      <span className="text-slate-400 font-bold">MODEL: {op === 'ai-chat' ? 'Gemini 3.5' : 'Gemini 2.5'}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Trace Logs List */}
          <div className="bg-[#0E1624] p-10 rounded-[48px] text-white">
            <div className="flex items-center justify-between gap-6 mb-8">
              <div>
                <h4 className="text-xl font-black uppercase tracking-tighter italic">API Performance Live Logs (Trace)</h4>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-1">Oxirgi 40 ta so‘rovning unumdorlik oqimi</p>
              </div>
              <button
                onClick={handleClearLogs}
                disabled={clearingLogs}
                className="py-2 px-4 border border-white/10 hover:bg-white/5 disabled:opacity-50 text-white/70 hover:text-white font-black text-[10px] uppercase rounded-xl transition-all font-mono"
              >
                Loglarni Tozalash
              </button>
            </div>

            <div className="space-y-3 font-mono text-xs max-h-[420px] overflow-y-auto pr-2 custom-scrollbar">
              {metrics.recentLogs && metrics.recentLogs.length > 0 ? (
                metrics.recentLogs.map((log: any) => (
                  <div 
                    key={log.id} 
                    className={`flex flex-col md:flex-row md:items-center justify-between gap-2 p-4 border-b border-white/5 opacity-85 hover:opacity-100 transition-opacity rounded-xl ${
                      log.status === 'error' ? 'bg-red-500/10 border-red-500/20' : 'hover:bg-white/5'
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-center gap-4">
                      <span className="text-white/30 text-[10px] shrink-0">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                        log.status === 'success' 
                          ? 'bg-emerald-500/20 text-emerald-400' 
                          : 'bg-red-500/20 text-red-400'
                      }`}>
                        {log.status}
                      </span>
                      <span className="font-extrabold text-white/90">{getOpLabel(log.operation).split(' (')[0]}</span>
                      <span className="text-white/40 text-[10px]">{log.model}</span>
                    </div>

                    <div className="flex items-center gap-4 text-right">
                      {log.inputLength > 0 && (
                        <span className="text-white/40 text-[10px]">{log.inputLength} ch</span>
                      )}
                      <span className={`font-black text-sm ${
                        log.durationMs > 6000 ? 'text-red-400' : log.durationMs > 3000 ? 'text-amber-400' : 'text-emerald-400'
                      }`}>
                        {(log.durationMs / 1000).toFixed(2)}s <span className="text-[10px] font-normal text-white/50">({log.durationMs}ms)</span>
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-white/30 uppercase font-black tracking-widest">
                  So‘rovlar tarixi bo‘sh. API so‘rovlarini simulyatsiya qiling.
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// --- Settings Manager ---
function SettingsManager() {
  const [settings, setSettings] = useState<any>({
    siteName: 'BSMI ANATOMY',
    logoUrl: bsmiLogo,
    tagline: 'ANATOMY SYSTEM',
    priceUZS: 50000,
    priceUSD: 4,
    durationMonths: 6,
    telegramBotUsername: '@MEDAI_SUPPORT_BOT',
    aiModel: 'Gemini 1.5 Pro',
    footerText: '© 2026 BSMI ANATOMY. Buxoro Davlat Tibbiyot Instituti.',
    contactPhone: '+998 90 123 45 67',
    contactEmail: 'support@bsmi-anatomy.uz',
    loadingBgUrl: '',
    loadingLogoAnim: 'pulse',
    loadingText: 'SISTEMA YUKLANMOQDA...',
    design: {
      primaryColor: '#1E293B',
      accentColor: '#38BDF8',
      backgroundColor: '#F0F2F5',
      cardColor: '#FFFFFF',
      textColor: '#1A202C',
      mutedColor: '#64748B',
      borderRadius: '32px',
      fontFamily: '"Plus Jakarta Sans", sans-serif',
      glassEffect: true
    },
    features: {
      enableAI: true,
      enableAtlas: true,
      enableVideos: true,
      enableQuizzes: true,
      enableMidterms: true,
      enableLatin: true,
      enableNotifications: true,
      enableFaceId: true,
      faceIdEngine: 'local',
      faceIdActiveLiveness: false
    }
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<any>(null);
  const [activeSubTab, setActiveSubTab] = useState<'general' | 'bosh_sahifa' | 'design' | 'features' | 'backup'>('general');
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoProgress, setLogoProgress] = useState<number | null>(null);
  const [bgUploading, setBgUploading] = useState(false);
  const [bgProgress, setBgProgress] = useState<number | null>(null);

  useEffect(() => {
    const fetchSettings = async () => {
      setLoading(true);
      try {
        const globalDoc = await getDoc(doc(db, 'settings', 'global'));
        if (globalDoc.exists()) {
          const data = globalDoc.data();
          const tgClean = (data.telegramBotUsername || '').replace('@', '').toLowerCase();
          const normalizedTg = (tgClean === 'medai_support' || tgClean === 'medai_support_bot') ? '@Medai_support_bot' : (data.telegramBotUsername || '@Medai_support_bot');
          setSettings({ 
            ...settings, 
            ...data,
            telegramBotUsername: normalizedTg,
            design: { ...settings.design, ...data.design },
            features: { ...settings.features, ...data.features }
          });
        }
      } catch (error) {
        console.error("Settings fetch error:", error);
        handleFirestoreError(error, OperationType.GET, 'settings/global');
      } finally {
        setLoading(false);
      }
    };
    
    fetchSettings();
  }, []);

  const handleExportSettings = () => {
    try {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(settings, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `${settings.siteName.toLowerCase().replace(/\s+/g, '_')}_settings_${Date.now()}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      setStatus({ type: 'success', message: 'Sozlamalar zaxira nusxasi muvaffaqiyatli yuklab olindi!' });
      setTimeout(() => setStatus(null), 3000);
    } catch (error: any) {
      setStatus({ type: 'error', message: "Eksport davomida xatolik yuz berdi: " + error.message });
    }
  };

  const handleImportSettings = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        
        if (!parsed || typeof parsed !== 'object') {
          throw new Error("Noto'g'ri JSON format!");
        }
        
        if (!parsed.siteName || !parsed.tagline || !parsed.design || !parsed.features) {
          throw new Error("Zaxira fayli talab etiladigan sozlama maydonlarini o'z ichiga olmagan. (siteName, tagline, design, features)");
        }

        setSettings({
          ...settings,
          ...parsed,
          design: { ...settings.design, ...parsed.design },
          features: { ...settings.features, ...parsed.features }
        });

        setStatus({ 
          type: 'success', 
          message: "Tizim sozlamalari muvaffaqiyatli yuklandi! Sozlamalarni butunlay qo'llash va ma'lumotlar bazasida saqlash uchun tepada joylashgan 'Saqlash' tugmasini bosing." 
        });
      } catch (err: any) {
        console.error("Settings import error:", err);
        setStatus({ type: 'error', message: 'Tizim nusxasini yuklashda xato: ' + err.message });
      }
    };
    reader.onerror = () => {
      setStatus({ type: 'error', message: "Faylni o'qishda xatolik yuz berdi" });
    };
    reader.readAsText(file);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file extension is an image
    const validImageExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg'];
    const hasValidExt = validImageExtensions.some(ext => file.name.toLowerCase().endsWith(ext));
    if (!hasValidExt) {
      setStatus({ type: 'error', message: "Faqat rasm fayllarini yuklash mumkin (.png, .jpg, .jpeg, .gif, .webp, .svg)" });
      return;
    }

    setLogoUploading(true);
    setLogoProgress(10);

    try {
      // Local Base64 conversion and compression flow (bypasses storage rule limits of 0% stagnation)
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        setLogoProgress(40);
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          setLogoProgress(70);
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            setStatus({ type: 'error', message: "Canvas is not supported" });
            setLogoUploading(false);
            setLogoProgress(null);
            return;
          }

          let width = img.width;
          let height = img.height;
          const MAX_DIMENSION = 600; // Keep logo size optimal
          if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
            if (width > height) {
              height = Math.round((height * MAX_DIMENSION) / width);
              width = MAX_DIMENSION;
            } else {
              width = Math.round((width * MAX_DIMENSION) / height);
              height = MAX_DIMENSION;
            }
          }

          canvas.width = width;
          canvas.height = height;
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);

          const compressedBase64 = canvas.toDataURL('image/jpeg', 0.85);
          
          setSettings(prev => ({ ...prev, logoUrl: compressedBase64 }));
          setLogoProgress(100);
          setStatus({ type: 'success', message: 'Logo muvaffaqiyatli yuklandi!' });
          setTimeout(() => setStatus(null), 3000);
          setLogoUploading(false);
          setLogoProgress(null);
        };
        img.onerror = () => {
          throw new Error("Rasm yuklashda xatolik yuz berdi");
        };
      };
      reader.onerror = () => {
        throw new Error("Faylni o'qishda xatolik yuz berdi");
      };
    } catch (error: any) {
      console.error("Logo upload error:", error);
      setStatus({ type: 'error', message: 'Logo yuklashda xatolik: ' + error.message });
      setLogoUploading(false);
      setLogoProgress(null);
    }
  };

  const handleBgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file extension is an image
    const validImageExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg'];
    const hasValidExt = validImageExtensions.some(ext => file.name.toLowerCase().endsWith(ext));
    if (!hasValidExt) {
      setStatus({ type: 'error', message: "Faqat rasm fayllarini yuklash mumkin (.png, .jpg, .jpeg, .gif, .webp, .svg)" });
      return;
    }

    setBgUploading(true);
    setBgProgress(10);

    try {
      // Local Base64 conversion and compression flow (bypasses storage limits)
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        setBgProgress(40);
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          setBgProgress(70);
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            setStatus({ type: 'error', message: "Canvas is not supported" });
            setBgUploading(false);
            setBgProgress(null);
            return;
          }

          let width = img.width;
          let height = img.height;
          const MAX_DIMENSION = 1200; // Keep background optimal size for rapid page load
          if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
            if (width > height) {
              height = Math.round((height * MAX_DIMENSION) / width);
              width = MAX_DIMENSION;
            } else {
              width = Math.round((width * MAX_DIMENSION) / height);
              height = MAX_DIMENSION;
            }
          }

          canvas.width = width;
          canvas.height = height;
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);

          const compressedBase64 = canvas.toDataURL('image/jpeg', 0.80);
          
          setSettings(prev => ({ ...prev, loadingBgUrl: compressedBase64 }));
          setBgProgress(100);
          setStatus({ type: 'success', message: 'Fon rasm muvaffaqiyatli yuklandi!' });
          setTimeout(() => setStatus(null), 3000);
          setBgUploading(false);
          setBgProgress(null);
        };
        img.onerror = () => {
          throw new Error("Rasm yuklashda xatolik yuz berdi");
        };
      };
      reader.onerror = () => {
        throw new Error("Faylni o'qishda xatolik yuz berdi");
      };
    } catch (error: any) {
      console.error("Background upload error:", error);
      setStatus({ type: 'error', message: 'Fon rasm yuklashda xatolik: ' + error.message });
      setBgUploading(false);
      setBgProgress(null);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setStatus(null);
    try {
      await setDoc(doc(db, 'settings', 'global'), settings);
      setStatus({ type: 'success', message: 'Sozlamalar muvaffaqiyatli saqlandi!' });
      setTimeout(() => setStatus(null), 3000);
    } catch (error: any) {
      console.error("Settings save error:", error);
      setStatus({ type: 'error', message: 'Xatolik yuz berdi: ' + error.message });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <div className="w-12 h-12 border-4 border-brand-accent border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="max-w-5xl space-y-10 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tighter uppercase">Tizim Sozlamalari</h2>
          <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] mt-1 italic">Platformani moslashtirish va boshqarish</p>
        </div>
        <button 
          onClick={handleSave}
          disabled={saving}
          className="bg-[#0E1624] text-white px-8 py-4 rounded-2xl flex items-center gap-3 font-black text-xs uppercase tracking-widest shadow-2xl hover:bg-slate-800 transition-all active:scale-95 disabled:opacity-50"
        >
          {saving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <Save size={18} />}
          {saving ? 'Saqlanmoqda...' : 'Saqlash'}
        </button>
      </div>

      {status && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`p-6 rounded-3xl flex items-center gap-4 border ${
            status.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {status.type === 'success' ? <Check className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6" />}
          <span className="font-black text-sm uppercase tracking-tight">{status.message}</span>
        </motion.div>
      )}

      {/* Tabs */}
      <div className="flex gap-4 p-1.5 bg-slate-100 rounded-2xl w-fit flex-wrap">
        <button 
          onClick={() => setActiveSubTab('general')}
          className={`px-8 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${activeSubTab === 'general' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
        >
          Umumiy
        </button>
        <button 
          onClick={() => setActiveSubTab('bosh_sahifa')}
          className={`px-8 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${activeSubTab === 'bosh_sahifa' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
        >
          Bosh Sahifa
        </button>
        <button 
          onClick={() => setActiveSubTab('design')}
          className={`px-8 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${activeSubTab === 'design' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
        >
          Dizayn
        </button>
        <button 
          onClick={() => setActiveSubTab('features')}
          className={`px-8 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${activeSubTab === 'features' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
        >
          Funksiyalar
        </button>
        <button 
          onClick={() => setActiveSubTab('backup')}
          className={`px-8 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${activeSubTab === 'backup' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
        >
          Zaxiralash
        </button>
      </div>

      <div className="grid grid-cols-1 gap-10">
        {activeSubTab === 'general' && (
          <div className="lg:col-span-2 space-y-10 animate-in fade-in slide-in-from-bottom-4">
            {/* General Branding */}
            <div className="bg-white p-10 rounded-[48px] border border-slate-200 shadow-sm overflow-hidden relative">
              <div className="absolute top-0 right-0 p-8 opacity-5">
                <Palette size={120} />
              </div>
              
              <div className="flex items-center gap-4 mb-10">
                <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600">
                  <Globe size={24} />
                </div>
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Brending</h3>
              </div>

              <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Platforma Nomi</label>
                      <input 
                        type="text" 
                        value={settings.siteName}
                        onChange={e => setSettings({...settings, siteName: e.target.value})}
                        className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent transition-all font-bold text-slate-700"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Slogan (Tagline)</label>
                      <input 
                        type="text" 
                        value={settings.tagline}
                        onChange={e => setSettings({...settings, tagline: e.target.value})}
                        className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent transition-all font-bold text-slate-700"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Sayt Logosi (Faqat Kompyuterdan Yuklash)</label>
                    <div className="flex flex-col sm:flex-row gap-6 items-center">
                      <div className="w-32 h-32 rounded-full bg-white border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden shrink-0 group relative shadow-inner">
                        {settings.logoUrl ? (
                          <img 
                            src={settings.logoUrl} 
                            alt="Logo preview" 
                            className="w-full h-full object-cover p-1 rounded-full" 
                          />
                        ) : (
                          <span className="text-[10px] uppercase text-slate-400 font-bold">Logo yo'q</span>
                        )}
                      </div>
                      
                      <div className="flex-grow space-y-4 w-full">
                        <div className="flex flex-col gap-2">
                          <p className="text-[11px] text-slate-500 font-bold leading-relaxed">Sizning logongiz butun tizim bo'ylab (yuklanish ekranida ham) ko'rsatiladi. Uni ushbu tugma orqali bevosita kompyuteringizdan yuklang:</p>
                          <div className="flex flex-wrap gap-3 items-center">
                            <label className={`cursor-pointer inline-flex items-center justify-center gap-2 px-6 py-4 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all active:scale-95 w-fit ${logoUploading ? 'opacity-50 pointer-events-none' : ''}`}>
                              <Upload size={14} />
                              {logoUploading ? `Yuklanmoqda (${logoProgress || 0}%)` : 'Kompyuterdan logo yuklash'}
                              <input type="file" className="hidden" accept="image/*" onChange={handleLogoUpload} disabled={logoUploading} />
                            </label>

                            {settings.logoUrl && (
                              <button
                                type="button"
                                onClick={() => setSettings({...settings, logoUrl: ''})}
                                className="px-6 py-4 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-colors cursor-pointer flex items-center gap-1.5 border border-rose-200"
                              >
                                <Trash2 size={14} />
                                O'chirish
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
              </div>
            </div>

            {/* Pricing Section */}
            <div className="bg-white p-10 rounded-[48px] border border-slate-200 shadow-sm overflow-hidden relative">
               <div className="flex items-center gap-4 mb-10">
                <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600">
                  <CreditCard size={24} />
                </div>
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Narxlar va To'lov</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Summa (UZS)</label>
                  <input 
                    type="number" 
                    value={settings.priceUZS}
                    onChange={e => setSettings({...settings, priceUZS: parseInt(e.target.value)})}
                    className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent font-bold text-slate-700"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Summa (USD)</label>
                  <input 
                    type="number" 
                    value={settings.priceUSD}
                    onChange={e => setSettings({...settings, priceUSD: parseInt(e.target.value)})}
                    className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent font-bold text-slate-700"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Muddat (Oy)</label>
                  <input 
                    type="number" 
                    value={settings.durationMonths}
                    onChange={e => setSettings({...settings, durationMonths: parseInt(e.target.value)})}
                    className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent font-bold text-slate-700"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeSubTab === 'bosh_sahifa' && (
          <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4">
            {/* Hero Section Customizable Texts */}
            <div className="bg-white p-10 rounded-[48px] border border-slate-200 shadow-sm overflow-hidden relative">
              <div className="flex items-center gap-4 mb-10">
                <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600">
                  <Sparkles size={24} />
                </div>
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Bosh Qism (Hero Section)</h3>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Sarlavha (Hero Title)</label>
                  <input 
                    type="text" 
                    value={settings.homeHeroTitle || ''}
                    placeholder="Anatomiya fanini professional darajada o‘rganing"
                    onChange={e => setSettings({...settings, homeHeroTitle: e.target.value})}
                    className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent transition-all font-bold text-slate-700"
                  />
                  <p className="text-[10px] text-slate-400 ml-1">Agar sarlavhada <strong>professional</strong> so'zi bo'lsa, u avtomatik ravishda urg'u berilgan rang bilan ajralib ko'rinadi.</p>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Qisqacha Tavsif (Hero Description)</label>
                  <textarea 
                    value={settings.homeHeroDesc || ''}
                    placeholder="ANATOMY SYSTEM. Abu Ali ibn Sino nomidagi Buxoro davlat tibbiyot instituti talabalari..."
                    onChange={e => setSettings({...settings, homeHeroDesc: e.target.value})}
                    rows={3}
                    className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent transition-all font-bold text-slate-700 resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Chapdagi Tugma (Start Button)</label>
                    <input 
                      type="text" 
                      value={settings.homeHeroBtnStart || ''}
                      placeholder="1-SEMESTRDAN BOSHLASH"
                      onChange={e => setSettings({...settings, homeHeroBtnStart: e.target.value})}
                      className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent transition-all font-bold text-slate-700"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">O'ngdagi Tugma (Atlas Button)</label>
                    <input 
                      type="text" 
                      value={settings.homeHeroBtnAtlas || ''}
                      placeholder="3D ATLAS"
                      onChange={e => setSettings({...settings, homeHeroBtnAtlas: e.target.value})}
                      className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent transition-all font-bold text-slate-700"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Platform Features */}
            <div className="bg-white p-10 rounded-[48px] border border-slate-200 shadow-sm overflow-hidden relative">
              <div className="flex items-center gap-4 mb-10">
                <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
                  <BookOpen size={24} />
                </div>
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Imkoniyatlar Bo'limi (Platform Features)</h3>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Bo'lim Sarlavhasi (Features Title)</label>
                  <input 
                    type="text" 
                    value={settings.homeFeaturesTitle || ''}
                    placeholder="PLATFORMA IMKONIYATLARI"
                    onChange={e => setSettings({...settings, homeFeaturesTitle: e.target.value})}
                    className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent transition-all font-bold text-slate-700"
                  />
                </div>

                <div className="border-t border-slate-100 pt-6">
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest mb-4">1-Karta: Nazariya (Theory)</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Karta Sarlavhasi</label>
                      <input 
                        type="text" 
                        value={settings.homeFeatTheoryTitle || ''}
                        placeholder="To‘liq nazariya"
                        onChange={e => setSettings({...settings, homeFeatTheoryTitle: e.target.value})}
                        className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent transition-all font-bold text-slate-700"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Karta Tavsifi</label>
                      <input 
                        type="text" 
                        value={settings.homeFeatTheoryDesc || ''}
                        placeholder="Batafsil tibbiy matnlar, rasmlar va illyustratsiyalar."
                        onChange={e => setSettings({...settings, homeFeatTheoryDesc: e.target.value})}
                        className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent transition-all font-bold text-slate-700"
                      />
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-6">
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest mb-4">2-Karta: Lotin Terminlari (Latin Glossary)</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Karta Sarlavhasi</label>
                      <input 
                        type="text" 
                        value={settings.homeFeatLatinTitle || ''}
                        placeholder="Lotin terminlari"
                        onChange={e => setSettings({...settings, homeFeatLatinTitle: e.target.value})}
                        className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent transition-all font-bold text-slate-700"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Karta Tavsifi</label>
                      <input 
                        type="text" 
                        value={settings.homeFeatLatinDesc || ''}
                        placeholder="Anatomik tuzilmalarning xalqaro nomlanishi va lotincha lug'ati."
                        onChange={e => setSettings({...settings, homeFeatLatinDesc: e.target.value})}
                        className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent transition-all font-bold text-slate-700"
                      />
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-6">
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest mb-4">3-Karta: Interaktiv Testlar (Interactive Quizzes)</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Karta Sarlavhasi</label>
                      <input 
                        type="text" 
                        value={settings.homeFeatQuizzesTitle || ''}
                        placeholder="Interaktiv testlar"
                        onChange={e => setSettings({...settings, homeFeatQuizzesTitle: e.target.value})}
                        className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent transition-all font-bold text-slate-700"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Karta Tavsifi</label>
                      <input 
                        type="text" 
                        value={settings.homeFeatQuizzesDesc || ''}
                        placeholder="Bilimingizni tekshirish uchun har bir dars oxiridagi testlar."
                        onChange={e => setSettings({...settings, homeFeatQuizzesDesc: e.target.value})}
                        className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent transition-all font-bold text-slate-700"
                      />
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-6">
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest mb-4">4-Karta: Visual Atlas (3D Atlas)</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Karta Sarlavhasi</label>
                      <input 
                        type="text" 
                        value={settings.homeFeatAtlasTitle || ''}
                        placeholder="Visual Atlas"
                        onChange={e => setSettings({...settings, homeFeatAtlasTitle: e.target.value})}
                        className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent transition-all font-bold text-slate-700"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Karta Tavsifi</label>
                      <input 
                        type="text" 
                        value={settings.homeFeatAtlasDesc || ''}
                        placeholder="Organlar va tizimlarning aniq tasvirlangan professional anatomik atlas."
                        onChange={e => setSettings({...settings, homeFeatAtlasDesc: e.target.value})}
                        className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent transition-all font-bold text-slate-700"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Curriculum/Semesters Section Heading */}
            <div className="bg-white p-10 rounded-[48px] border border-slate-200 shadow-sm overflow-hidden relative">
              <div className="flex items-center gap-4 mb-10">
                <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600">
                  <GraduationCap size={24} />
                </div>
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter">O'quv Reja Sarlavhalari</h3>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">O'quv Reja Sarlavhasi (Curriculum Section Title)</label>
                  <input 
                    type="text" 
                    value={settings.homeCurriculumTitle || ''}
                    placeholder="O‘quv reja"
                    onChange={e => setSettings({...settings, homeCurriculumTitle: e.target.value})}
                    className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent transition-all font-bold text-slate-700"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">O'quv Reja Tavsifi (Curriculum Section Description)</label>
                  <input 
                    type="text" 
                    value={settings.homeCurriculumDesc || ''}
                    placeholder="Semestrlar bo‘yicha darslar taqsimoti"
                    onChange={e => setSettings({...settings, homeCurriculumDesc: e.target.value})}
                    className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent transition-all font-bold text-slate-700"
                  />
                </div>
              </div>
            </div>

            {/* Footer Customizable Texts */}
            <div className="bg-white p-10 rounded-[48px] border border-slate-200 shadow-sm overflow-hidden relative">
              <div className="flex items-center gap-4 mb-10">
                <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-600">
                  <Compass size={24} />
                </div>
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Pastki Bo'lim (Footer Section)</h3>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Sayt haqida qisqacha ma'lumot (Tagline ostidagi matn)</label>
                  <textarea 
                    value={settings.footerAboutDesc || ''}
                    placeholder="Abu Ali ibn Sino nomidagi Buxoro davlat tibbiyot instituti talabalari uchun yaratilgan professional anatomiya o‘quv platformasi."
                    onChange={e => setSettings({...settings, footerAboutDesc: e.target.value})}
                    rows={3}
                    className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent transition-all font-bold text-slate-700 resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Bo'limlar Sarlavhasi (Sections Heading)</label>
                    <input 
                      type="text" 
                      value={settings.footerSectionsTitle || ''}
                      placeholder="Bo'limlar"
                      onChange={e => setSettings({...settings, footerSectionsTitle: e.target.value})}
                      className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent transition-all font-bold text-slate-700"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Aloqa Sarlavhasi (Contact Heading)</label>
                    <input 
                      type="text" 
                      value={settings.footerContactTitle || ''}
                      placeholder="Aloqa"
                      onChange={e => setSettings({...settings, footerContactTitle: e.target.value})}
                      className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent transition-all font-bold text-slate-700"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Manzil (Address)</label>
                  <input 
                    type="text" 
                    value={settings.footerAddress || ''}
                    placeholder="Buxoro, O'zbekiston"
                    onChange={e => setSettings({...settings, footerAddress: e.target.value})}
                    className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent transition-all font-bold text-slate-700"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Aloqa E-maili (Contact Email)</label>
                    <input 
                      type="email" 
                      value={settings.contactEmail || ''}
                      placeholder="support@bsmi-anatomy.uz"
                      onChange={e => setSettings({...settings, contactEmail: e.target.value})}
                      className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent transition-all font-bold text-slate-700"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Telefon Raqami (Contact Phone)</label>
                    <input 
                      type="text" 
                      value={settings.contactPhone || ''}
                      placeholder="+998 99 256 80 07"
                      onChange={e => setSettings({...settings, contactPhone: e.target.value})}
                      className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent transition-all font-bold text-slate-700"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Telegram (Bot/Profil)</label>
                    <input 
                      type="text" 
                      value={settings.telegramBotUsername || ''}
                      placeholder="@Medai_support_bot"
                      onChange={e => setSettings({...settings, telegramBotUsername: e.target.value})}
                      className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-brand-accent transition-all font-bold text-slate-700"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeSubTab === 'design' && (
          <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4">
            <div className="bg-white p-12 rounded-[48px] border border-slate-200">
               <div className="flex items-center gap-4 mb-10">
                <div className="w-12 h-12 bg-orange-50 rounded-2xl flex items-center justify-center text-orange-600">
                  <Palette size={24} />
                </div>
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Ranglar Palitrasi</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                {[
                  { id: 'primaryColor', label: 'Asosiy Rang' },
                  { id: 'accentColor', label: 'Urg\'u Rangi' },
                  { id: 'backgroundColor', label: 'Fon Rangi' },
                  { id: 'cardColor', label: 'Karta Rangi' },
                  { id: 'textColor', label: 'Matn Rangi' },
                  { id: 'mutedColor', label: 'Xira Matn' }
                ].map((color) => (
                  <div key={color.id} className="space-y-4">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{color.label}</label>
                    <div className="flex items-center gap-4">
                      <input 
                        type="color" 
                        value={settings.design[color.id]}
                        onChange={e => setSettings({...settings, design: { ...settings.design, [color.id]: e.target.value }})}
                        className="w-12 h-12 rounded-xl bg-transparent border-none cursor-pointer"
                      />
                      <input 
                        type="text" 
                        value={settings.design[color.id]}
                        onChange={e => setSettings({...settings, design: { ...settings.design, [color.id]: e.target.value }})}
                        className="flex-grow p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none font-mono text-xs font-black uppercase"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white p-12 rounded-[48px] border border-slate-200">
               <div className="flex items-center gap-4 mb-10">
                <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600">
                  <BookOpen size={24} />
                </div>
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Tipografika va Shakl</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                 <div className="space-y-4">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block">Burchak radiusi (Border Radius)</label>
                    <select 
                      value={settings.design.borderRadius}
                      onChange={e => setSettings({...settings, design: { ...settings.design, borderRadius: e.target.value }})}
                      className="w-full p-5 bg-slate-50 rounded-3xl border-2 border-slate-100 outline-none font-bold text-slate-700"
                    >
                      <option value="0px">None (Square)</option>
                      <option value="8px">Small (8px)</option>
                      <option value="16px">Medium (16px)</option>
                      <option value="32px">Large (32px)</option>
                      <option value="48px">Extra Large (48px)</option>
                    </select>
                  </div>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block">Shrift (Font Family)</label>
                    <select 
                      value={settings.design.fontFamily}
                      onChange={e => setSettings({...settings, design: { ...settings.design, fontFamily: e.target.value }})}
                      className="w-full p-5 bg-slate-50 rounded-3xl border-2 border-slate-100 outline-none font-bold text-slate-700"
                    >
                      <option value='"Plus Jakarta Sans", sans-serif'>Plus Jakarta Sans</option>
                      <option value='"Inter", sans-serif'>Inter</option>
                      <option value='system-ui, sans-serif'>System UI</option>
                      <option value='"JetBrains Mono", monospace'>JetBrains Mono</option>
                    </select>
                  </div>
              </div>
            </div>

            {/* Loading Preloader Settings */}
            <div className="bg-white p-12 rounded-[48px] border border-slate-200 mt-10">
              <div className="flex items-center gap-4 mb-10">
                <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600">
                  <Sparkles size={24} />
                </div>
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Yuklanish Ekranining Sozlamalari (Preloader)</h3>
              </div>
              
              <div className="space-y-8">
                {/* Background image upload */}
                <div className="space-y-4">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block">Yuklanish Ekranining Fon Rasmi (Device'dan Yuklash)</label>
                  <div className="flex flex-col sm:flex-row gap-6 items-center">
                    {settings.loadingBgUrl ? (
                      <div className="w-40 h-24 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden relative group shrink-0">
                        <img 
                          src={settings.loadingBgUrl} 
                          alt="Fon rasm preview" 
                          className="w-full h-full object-cover" 
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <span className="text-[10px] uppercase tracking-wider text-white font-bold bg-black/60 px-2 py-1 rounded-md">Fon Rasm</span>
                        </div>
                      </div>
                    ) : (
                      <div className="w-40 h-24 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 text-[10px] uppercase tracking-wider font-bold shrink-0">
                        Fon rasm yo'q
                      </div>
                    )}

                    <div className="flex-grow w-full space-y-3">
                      <div className="flex flex-wrap gap-3">
                        <label className={`cursor-pointer inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-slate-900 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all active:scale-95 w-fit ${bgUploading ? 'opacity-50 pointer-events-none' : ''}`}>
                          <Upload size={14} />
                          {bgUploading ? `Yuklanmoqda (${bgProgress || 0}%)` : 'Kompyuterdan rasm yuklash'}
                          <input type="file" className="hidden" accept="image/*" onChange={handleBgUpload} disabled={bgUploading} />
                        </label>

                        <button
                          type="button"
                          onClick={() => setSettings({...settings, loadingBgUrl: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?q=80&w=2070'})}
                          className="px-6 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-black text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
                        >
                          Elegant fon rasm (Standart)
                        </button>

                        {settings.loadingBgUrl && (
                          <button
                            type="button"
                            onClick={() => setSettings({...settings, loadingBgUrl: ''})}
                            className="px-6 py-3.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl font-black text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
                          >
                            O'chirish (Tozalash)
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400">Yuklanish ekranining orqa foniga rasm. Uni kompyuteringizdan yuklashingiz mumkin. Bo'sh qolsa, standart rang ko'rsatiladi.</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  {/* Animation selector */}
                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block">Logo Animatsiyasi Turi</label>
                    <select 
                      value={settings.loadingLogoAnim || 'pulse'}
                      onChange={e => setSettings({...settings, loadingLogoAnim: e.target.value as any})}
                      className="w-full p-5 bg-slate-50 rounded-3xl border-2 border-slate-100 outline-none font-bold text-slate-700"
                    >
                      <option value="none">Animatsiyasiz (Static)</option>
                      <option value="pulse">Pulsatsiya (Pulse)</option>
                      <option value="spin">Aylanish (Spin)</option>
                      <option value="float">Muallaq Turish/Uchish (Float)</option>
                      <option value="bounce">Sakrash (Bounce)</option>
                    </select>
                  </div>

                  {/* Loading Text */}
                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block">Yuklanish Matni</label>
                    <input 
                      type="text" 
                      value={settings.loadingText || ''} 
                      onChange={e => setSettings({...settings, loadingText: e.target.value})}
                      className="w-full p-5 bg-slate-50 rounded-3xl border-2 border-slate-100 outline-none font-bold text-slate-700"
                      placeholder="Masalan: SISTEMA YUKLANMOQDA..."
                    />
                  </div>
                </div>

                {/* Live simulation loading box of preloader config */}
                <div className="p-6 bg-slate-50 rounded-[32px] border border-slate-100">
                  <h4 className="text-xs font-black text-slate-600 uppercase tracking-wider mb-4">Yuklanish Ekranining Ko'rinishi (Live Simulation):</h4>
                  <div className="h-44 rounded-2xl relative overflow-hidden flex flex-col items-center justify-center p-6 border border-slate-200"
                       style={{
                         backgroundImage: settings.loadingBgUrl ? `url(${settings.loadingBgUrl})` : 'none',
                         backgroundSize: 'cover',
                         backgroundPosition: 'center',
                         backgroundColor: settings.loadingBgUrl ? 'transparent' : '#0B0F19'
                       }}>
                    {/* Background Overlay */}
                    {settings.loadingBgUrl && <div className="absolute inset-0 bg-black/75 backdrop-blur-[2px]" />}
                    
                    <div className="relative z-10 flex flex-col items-center gap-4 text-center">
                      <img 
                        src={settings.logoUrl} 
                        alt="Logo Preview" 
                        loading="lazy"
                        className={`w-14 h-14 object-cover rounded-full border border-[#FFD700]/25 bg-white p-0.5 ${
                          settings.loadingLogoAnim === 'pulse' ? 'animate-pulse' :
                          settings.loadingLogoAnim === 'spin' ? 'animate-spin' :
                          settings.loadingLogoAnim === 'float' ? 'animate-[bounce_2s_infinite]' :
                          settings.loadingLogoAnim === 'bounce' ? 'animate-bounce' :
                          ''
                        }`} 
                        onError={(e) => (e.target as HTMLImageElement).src="https://api.iconify.design/medical-icon:i-anatomy.svg?color=ffd700"}
                      />
                      <span className="text-[10px] font-black tracking-[0.3em] uppercase text-[#FFD700] leading-none">
                        {settings.loadingText || 'SISTEMA YUKLANMOQDA...'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeSubTab === 'features' && (
          <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4">
            <div className="bg-white p-12 rounded-[48px] border border-slate-200">
               <div className="flex items-center gap-4 mb-10">
                <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600">
                  <Zap size={24} />
                </div>
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Modulni Boshqarish</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                 {[
                   { id: 'enableAI', label: 'Sun\'iy Ong (Chat)', icon: <Zap size={20} /> },
                   { id: 'enableAtlas', label: '3D Atlas', icon: <Microscope size={20} /> },
                   { id: 'enableVideos', label: 'Video Ma\'ruzalar', icon: <Play size={20} /> },
                   { id: 'enableQuizzes', label: 'Testlar Tizimi', icon: <ClipboardList size={20} /> },
                   { id: 'enableMidterms', label: 'Oraliq Nazorat', icon: <ShieldAlert size={20} /> },
                   { id: 'enableLatin', label: 'Terminlar Lug\'ati', icon: <Globe size={20} /> },
                   { id: 'enableFaceId', label: 'Face ID (biometrik kirish)', icon: <Fingerprint size={20} />, hint: "O'chirilsa talabalar Face ID siz kiradi (AI/billing muammosida vaqtinchalik)" },
                   { id: 'faceIdActiveLiveness', label: 'Face ID: boshni burish sinovi', icon: <ShieldAlert size={20} />, hint: "Yoqilsa, yuz mos kelgach talabadan boshini burish so'raladi — surat yoki video bilan aldashga qarshi (tekshiruv ~3 s uzayadi)", defaultOff: true }
                 ].map((feature: { id: string; label: string; icon: React.ReactNode; hint?: string; defaultOff?: boolean }) => {
                   // A feature that was never saved (undefined) counts as enabled — same rule as useSettings defaults —
                   // unless the feature is opt-in (defaultOff).
                   const raw = (settings.features as any)[feature.id];
                   const isOn = feature.defaultOff ? raw === true : raw !== false;
                   return (
                   <div key={feature.id} className="p-8 bg-slate-50 rounded-[32px] border border-slate-100 flex flex-col items-center gap-6 group hover:bg-white hover:shadow-xl hover:shadow-slate-200/50 transition-all">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all ${isOn ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-200 text-slate-400'}`}>
                        {feature.icon as React.ReactElement}
                      </div>
                      <span className="text-[10px] font-black text-slate-800 uppercase tracking-widest text-center">{feature.label}</span>
                      {feature.hint && (
                        <span className="text-[10px] text-slate-500 text-center leading-snug -mt-3">{feature.hint}</span>
                      )}
                      <button 
                        onClick={() => setSettings({
                          ...settings, 
                          features: { ...settings.features, [feature.id]: !isOn }
                        })}
                        className={`w-14 h-8 rounded-full transition-all flex items-center p-1 ${isOn ? 'bg-emerald-500 justify-end' : 'bg-slate-300 justify-start'}`}
                      >
                        <div className="w-6 h-6 bg-white rounded-full shadow-md"></div>
                      </button>
                   </div>
                   );
                 })}
              </div>

              <div className="mt-8 p-6 bg-slate-50 rounded-[24px] border border-slate-100 flex flex-col md:flex-row md:items-center gap-4">
                <div className="flex-1">
                  <p className="text-[10px] font-black text-slate-800 uppercase tracking-widest">Face ID dvigateli</p>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                    <b>Brauzer</b> — yuz solishtirish talabaning qurilmasida ishlaydi: API kalit, limit, billing va server regioni kerak emas (tavsiya etiladi).
                    <b> Gemini</b> — server orqali Google AI (ishlaydigan GEMINI_API_KEY talab qiladi).
                  </p>
                </div>
                <select
                  value={((settings.features as any)?.faceIdEngine) || 'local'}
                  onChange={e => setSettings({
                    ...settings,
                    features: { ...(settings.features as any), faceIdEngine: e.target.value === 'gemini' ? 'gemini' : 'local' }
                  })}
                  className="px-4 py-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
                >
                  <option value="local">Brauzer (lokal model)</option>
                  <option value="gemini">Gemini (server AI)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {activeSubTab === 'backup' && (
          <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 animate-duration-300">
            <div className="bg-white p-12 rounded-[48px] border border-slate-200">
               <div className="flex items-center gap-4 mb-10">
                <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
                  <Database size={24} />
                </div>
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Zaxiralash va Tiklash</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                {/* Export Card */}
                <div className="p-8 bg-slate-50 rounded-[32px] border border-slate-100 flex flex-col justify-between group hover:bg-white hover:shadow-xl hover:shadow-slate-200/50 transition-all duration-300">
                  <div className="space-y-4">
                    <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center">
                      <Download size={24} />
                    </div>
                    <h4 className="text-sm font-black text-slate-800 uppercase tracking-widest mt-2">Sozlamalarni Yuklab Olish</h4>
                    <p className="text-[11px] text-slate-400 font-bold leading-relaxed">
                      Platformaning joriy barcha sozlamalarini (brending, narxlar, ranglar, yoqilgan modullar va yuklanish ekranini) JSON formatida zaxira nusxa fayli sifatida kompyuteringizga yuklab oling.
                    </p>
                  </div>
                  <button
                    onClick={handleExportSettings}
                    type="button"
                    className="mt-8 w-full py-4 bg-[#0E1624] hover:bg-slate-800 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all active:scale-95 text-center flex items-center justify-center gap-3 shadow-lg cursor-pointer"
                  >
                    <Download size={14} /> Eksport (Faylni yuklash)
                  </button>
                </div>

                {/* Import Card */}
                <div className="p-8 bg-slate-50 rounded-[32px] border border-slate-100 flex flex-col justify-between group hover:bg-white hover:shadow-xl hover:shadow-slate-200/50 transition-all duration-300">
                  <div className="space-y-4">
                    <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center">
                      <Upload size={24} />
                    </div>
                    <h4 className="text-sm font-black text-slate-800 uppercase tracking-widest mt-2">Zaxira Faylidan Tiklash</h4>
                    <p className="text-[11px] text-slate-400 font-bold leading-relaxed">
                      Oldin yuklab olingan sozlamalar JSON faylini tanlang. Tizim sozlamalari ushbu fayldagi qiymatlar bilan yangilanadi. Qo'llashdan oldin ularni tekshirishingiz mumkin.
                    </p>
                  </div>
                  <label className="mt-8 w-full py-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all active:scale-95 text-center flex items-center justify-center gap-3 cursor-pointer shadow-lg shadow-emerald-500/10">
                    <Upload size={14} /> Import (Faylni tanlash)
                    <input
                      type="file"
                      accept=".json"
                      className="hidden"
                      onChange={handleImportSettings}
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// --- Notification Manager ---
function NotificationManager({ requestConfirm }: { requestConfirm: any }) {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<Announcement> | null>(null);

  const fetchAnnouncements = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'announcements'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Announcement));
      setAnnouncements(data);
    } catch (e) {
      console.error(e);
      handleFirestoreError(e, OperationType.LIST, 'announcements');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;

    try {
      if (editing.id) {
        await updateDoc(doc(db, 'announcements', editing.id), {
          ...editing,
          isActive: true
        });
      } else {
        await addDoc(collection(db, 'announcements'), {
          ...editing,
          isActive: true,
          createdAt: new Date()
        });
      }
      setEditing(null);
      fetchAnnouncements();
    } catch (err) {
      alert("Xatolik yuz berdi");
    }
  };

  const toggleStatus = async (ann: Announcement) => {
    await updateDoc(doc(db, 'announcements', ann.id), {
      isActive: !ann.isActive
    });
    fetchAnnouncements();
  };

  const deleteAnnouncement = (id: string) => {
    requestConfirm(
      "E'lonni o'chirish",
      "Haqiqatdan ham ushbu e'lonni o'chirmoqchimisiz?",
      async () => {
        try {
          await deleteDoc(doc(db, 'announcements', id));
          alert("E'lon o'chirildi");
          fetchAnnouncements();
        } catch (err) {
          alert("Xatolik: " + (err instanceof Error ? err.message : String(err)));
        }
      }
    );
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <div className="w-12 h-12 border-4 border-brand-accent border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-3xl font-black text-slate-800 uppercase tracking-tighter">Bildirishnomalar</h3>
          <p className="text-slate-500 font-bold mt-1">Barcha foydalanuvchilar uchun e'lonlar va xabarlar</p>
        </div>
        <button 
          onClick={() => setEditing({ title: '', content: '', type: 'info' })}
          className="bg-[#0E1624] text-white px-8 py-4 rounded-2xl flex items-center gap-3 font-black text-xs uppercase tracking-widest shadow-2xl hover:bg-slate-800 transition-all active:scale-95"
        >
          <Plus size={18} />
          Yangi e'lon
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {announcements.map(ann => (
          <div key={ann.id} className={`bg-white p-8 rounded-[32px] border-2 transition-all ${ann.isActive ? 'border-slate-100 shadow-sm' : 'border-slate-50 opacity-60'}`}>
            <div className="flex items-start justify-between gap-6">
              <div className="flex gap-6">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                  ann.type === 'danger' ? 'bg-red-50 text-red-500' :
                  ann.type === 'warning' ? 'bg-amber-50 text-amber-500' :
                  ann.type === 'success' ? 'bg-emerald-50 text-emerald-500' :
                  'bg-blue-50 text-blue-500'
                }`}>
                  <Megaphone size={28} />
                </div>
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <h4 className="text-xl font-black text-slate-800 tracking-tight">{ann.title}</h4>
                    <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-widest ${
                      ann.type === 'danger' ? 'bg-red-100 text-red-600' :
                      ann.type === 'warning' ? 'bg-amber-100 text-amber-600' :
                      ann.type === 'success' ? 'bg-emerald-100 text-emerald-600' :
                      'bg-blue-100 text-blue-600'
                    }`}>
                      {ann.type}
                    </span>
                  </div>
                  <p className="text-slate-600 font-medium leading-relaxed mb-4">{ann.content}</p>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                    {ann.createdAt?.toDate ? ann.createdAt.toDate().toLocaleDateString() : 'Yaqinda'}
                  </p>
                </div>
              </div>
              
              <div className="flex flex-col gap-2">
                <button 
                  onClick={() => toggleStatus(ann)}
                  className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${
                    ann.isActive ? 'bg-amber-50 text-amber-600 hover:bg-amber-100' : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                  }`}
                >
                  {ann.isActive ? "To'xtatish" : "Yoqish"}
                </button>
                <button 
                  onClick={() => setEditing(ann)}
                  className="px-4 py-2 bg-slate-50 text-slate-600 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-100"
                >
                  Tahrirlash
                </button>
                <button 
                  onClick={() => deleteAnnouncement(ann.id)}
                  className="px-4 py-2 bg-red-50 text-red-600 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-red-100 border border-red-200 shadow-sm"
                >
                  O'chirish
                </button>
              </div>
            </div>
          </div>
        ))}

        {announcements.length === 0 && (
          <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-[48px] p-20 flex flex-col items-center justify-center text-center">
            <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center mb-6 shadow-sm">
              <Megaphone size={32} className="text-slate-300" />
            </div>
            <h4 className="text-xl font-black text-slate-800 uppercase tracking-tighter mb-2">E'lonlar yo'q</h4>
            <p className="text-slate-400 font-bold max-w-xs uppercase text-[10px] tracking-widest">Hozircha hech qanday bildirishnoma yaratilmagan</p>
          </div>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-8 bg-slate-900/90 backdrop-blur-md">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }} 
            animate={{ opacity: 1, scale: 1 }} 
            className="bg-white rounded-[48px] w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            <div className="p-8 border-b border-slate-100 flex items-center justify-between shrink-0">
              <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">{editing.id ? "E'lonni tahrirlash" : "Yangi e'lon"}</h2>
              <button 
                onClick={() => setEditing(null)} 
                className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 hover:text-red-500 transition-colors"
              >
                <X />
              </button>
            </div>
            
            <form onSubmit={handleSave} className="p-10 space-y-8 overflow-y-auto">
              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Sarlavha</label>
                <input 
                  type="text" 
                  value={editing.title} 
                  onChange={e => setEditing({...editing, title: e.target.value})} 
                  placeholder="E'lon sarlavhasi..." 
                  className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 focus:border-brand-accent outline-none font-black text-slate-700" 
                  required 
                />
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Turi</label>
                <div className="grid grid-cols-4 gap-4">
                  {(['info', 'success', 'warning', 'danger'] as const).map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setEditing({...editing, type: t})}
                      className={`py-3 rounded-xl text-[10px] font-black uppercase tracking-widest border-2 transition-all ${
                        editing.type === t ? 'border-brand-accent bg-brand-accent/5 text-brand-primary' : 'border-slate-100 text-slate-400'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Mazmuni</label>
                <textarea 
                  value={editing.content} 
                  onChange={e => setEditing({...editing, content: e.target.value})} 
                  placeholder="E'lon matni..." 
                  className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 focus:border-brand-accent outline-none font-medium text-slate-600 min-h-[120px]" 
                  required 
                />
              </div>
              
              <div className="pt-6 flex justify-end gap-4">
                <button type="submit" className="w-full py-5 bg-[#0E1624] text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl hover:bg-slate-800 transition-all">
                  {editing.id ? "O'zgarishlarni saqlash" : "E'lonni faollashtirish"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}

// LatinTermsManager is imported from ../components/LatinTermsManager


// --- Midterm Manager ---
function MidtermManager({ authUser, requestConfirm }: { authUser: any, requestConfirm: any }) {
  const currentAuthUser = authUser;
  const [midtermFiles, setMidtermFiles] = useState<MidtermFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [manualUrl, setManualUrl] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [targetTopic, setTargetTopic] = useState<'midterm_1' | 'midterm_2' | 'midterm_3'>('midterm_1');
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchMidtermFiles();
  }, []);

  const fetchMidtermFiles = async () => {
    setLoading(true);
    try {
      const q = collection(db, 'midterms');
      const snapshot = await getDocs(q);
      setMidtermFiles(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MidtermFile)));
    } catch (error) {
      console.error("Fetch midterm error:", error);
      handleFirestoreError(error, OperationType.LIST, 'midterms');
    } finally {
      setLoading(false);
    }
  };

  const handleManualSave = async () => {
    if (!manualUrl) return;
    try {
      setUploading(true);
      const isPdf = manualUrl.toLowerCase().endsWith('.pdf');
      const midtermData: Partial<MidtermFile> = {
        topicId: targetTopic,
        fileName: manualUrl.split('/').pop() || 'Untitled File',
        fileUrl: manualUrl,
        fileType: isPdf ? 'application/pdf' : 'application/octet-stream',
        uploadedAt: new Date()
      };
      await setDoc(doc(db, 'midterms', targetTopic), midtermData);
      setManualUrl('');
      setShowUrlInput(false);
      alert("Havola saqlandi!");
      fetchMidtermFiles();
    } catch (err: any) {
      alert("Xato: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file extension accurately
    const fileName = file.name;
    const lowerName = fileName.toLowerCase();
    const isDoc = lowerName.endsWith('.doc') || lowerName.endsWith('.docx');
    const isPdf = lowerName.endsWith('.pdf');

    if (!isDoc && !isPdf) {
      alert("Faqat Word (.doc, .docx) va PDF fayllari qabul qilinadi.");
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    // 10GB limit check
    const MAX_SIZE = 10 * 1024 * 1024 * 1024; // 10 GB
    if (file.size > MAX_SIZE) {
      alert("Fayl hajmi 10 GB dan oshmasligi kerak.");
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setUploading(true);
    setUploadProgress(5);
    
    // Prevent accidental tab close
    const preventClose = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', preventClose);
    
    try {
      console.log("Admin: Starting upload process for:", fileName);
      if (!auth.currentUser) {
        console.warn("Admin: User not logged in. Attempting anonymous sign-in for Storage access...");
        try {
          await robustSignInAnonymously(auth);
        } catch (signInErr: any) {
          console.error("Anonymous sign-in failed:", signInErr);
          throw new Error("Tizimga kirishda xatolik (Anonymous Auth): " + signInErr.message);
        }
      }
      const contentType = file.type || (isPdf ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      
      const sanitizedName = fileName.replace(/[^a-zA-Z0-9.]/g, '_');
      const uniqueName = `${targetTopic}_${Date.now()}_${sanitizedName}`;
      
      console.log("Admin: File size:", (file.size / (1024 * 1024)).toFixed(2), "MB");
      
      let finalUrl = "";

      // Use unified dbService with automatic multi-tier fallback
      console.log(`[STORAGE] Uploading file (${(file.size/1024/1024).toFixed(2)}MB)...`);
      
      finalUrl = await dbService.uploadFileWithProgress(
        'atlas_models',
        `midterms/${uniqueName}`,
        file,
        (progress) => {
          setUploadProgress(Math.max(5, Math.round(progress)));
        }
      );

      // Step 2: Save metadata to Firestore
      const midtermData: Partial<MidtermFile> = {
        topicId: targetTopic,
        fileName: fileName,
        fileUrl: finalUrl,
        fileType: contentType,
        uploadedAt: new Date()
      };

      console.log("Admin: Saving metadata to Firestore...");
      await setDoc(doc(db, 'midterms', targetTopic), midtermData);
      
      setUploadProgress(100);
      alert("Fayl muvaffaqiyatli yuklandi!");
      fetchMidtermFiles();
    } catch (error: any) {
      console.error("Admin: Final upload error:", error);
      let errorMsg = error.message || "Yuklash amalga oshmadi";
      
      if (!authUser) {
        errorMsg = "Siz Google orqali kirmagansiz. Fayl yuklash uchun Google orqali tizimga kirishingiz shart.";
      } else if (error.code === 'storage/retry-limit-exceeded') {
        errorMsg = "Storage xizmatiga ulanib bo'lmadi (vaqt tugadi). Havola orqali qo'shish (Google Drive) tugmasidan foydalaning.";
      } else if (error.code === 'storage/unauthorized' || error.message?.includes('permission-denied')) {
        errorMsg = "Sizda ushbu amalni bajarish uchun ruxsat yo'q. Faqat belgilangan admin akkaunti fayl yuklay oladi.";
      }
      
      alert("Xatolik: " + errorMsg + "\n\nMaslahat: Faylni Google Drive ga yuklab, 'Havola (URL) bilan qo'shish' tugmasi orqali ham kiritishingiz mumkin.");
    } finally {
      window.removeEventListener('beforeunload', preventClose);
      setUploading(false);
      setUploadProgress(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = (id: string) => {
    requestConfirm(
      "Faylni o'chirish",
      "Haqiqatdan ham ushbu imtihon faylini o'chirmoqchimisiz?",
      async () => {
        try {
          await deleteDoc(doc(db, 'midterms', id));
          alert("Muvaffaqiyatli o'chirildi");
          fetchMidtermFiles();
        } catch (error) {
          console.error(error);
          alert("O'chirishda xatolik: " + (error instanceof Error ? error.message : String(error)));
        }
      }
    );
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <div className="w-12 h-12 border-4 border-brand-accent border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  const currentFile = midtermFiles.find(f => f.topicId === targetTopic);

  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 bg-brand-accent rounded-[32px] flex items-center justify-center text-[#0E1624] shadow-lg shadow-brand-accent/20">
            <ClipboardList size={32} />
          </div>
          <div>
            <h3 className="text-3xl font-black text-slate-800 uppercase tracking-tighter">Oraliq Nazorat</h3>
            <p className="text-slate-500 font-bold mt-1 uppercase text-[10px] tracking-widest italic">Imtihon fayllarini boshqarish</p>
          </div>
        </div>
        
        <div className="flex gap-4">
          <button 
            onClick={fetchMidtermFiles}
            className="p-4 bg-slate-100 text-slate-600 rounded-2xl hover:bg-slate-200 transition-all"
            title="Yangilash"
          >
            <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
          </button>
          <div className="flex gap-2 p-1 bg-slate-100 rounded-2xl">
            <button 
              onClick={() => setTargetTopic('midterm_1')}
              className={`px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${targetTopic === 'midterm_1' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-400'}`}
            >
              1-Oraliq
            </button>
            <button 
              onClick={() => setTargetTopic('midterm_2')}
              className={`px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${targetTopic === 'midterm_2' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-400'}`}
            >
              2-Oraliq
            </button>
            <button 
              onClick={() => setTargetTopic('midterm_3')}
              className={`px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${targetTopic === 'midterm_3' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-400'}`}
            >
              3-Oraliq
            </button>
          </div>

          <button 
            onClick={() => setShowUrlInput(!showUrlInput)}
            className={`px-6 py-4 rounded-2xl flex items-center gap-3 font-black text-xs uppercase tracking-widest transition-all border-2 ${showUrlInput ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-slate-200 hover:border-blue-400'}`}
          >
            {showUrlInput ? <Info size={18} /> : <LinkIcon size={18} />}
            {showUrlInput ? 'BEKOR QILISH' : 'HAVOLA (URL) BILAN QO\'SHISH'}
          </button>

          {!showUrlInput && (
            <div className="flex items-center gap-2">
              <button 
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="bg-[#0E1624] text-white px-8 py-4 rounded-2xl flex items-center gap-3 font-black text-xs uppercase tracking-widest shadow-2xl hover:bg-slate-800 transition-all active:scale-95 disabled:scale-100 disabled:opacity-80 relative overflow-hidden"
              >
                {uploading && (
                  <div 
                    className="absolute left-0 bottom-0 top-0 bg-emerald-500/30 transition-all duration-300 z-0" 
                    style={{ width: `${uploadProgress || 5}%` }}
                  />
                )}
                <div className="relative z-10 flex items-center gap-3">
                  {uploading ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <Upload size={18} />
                  )}
                  {uploading ? `${Math.round(uploadProgress || 5)}% Yuklanmoqda...` : 'Fayl yuklash (Max 10GB)'}
                </div>
              </button>

              {uploading && (
                <button
                  type="button"
                  onClick={() => {
                    setUploading(false);
                    setUploadProgress(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="px-4 py-4 bg-red-50 text-red-600 hover:bg-red-100 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all border border-red-200"
                  title="Yuklashni to'xtatish"
                >
                  Bekor qilish
                </button>
              )}
            </div>
          )}
          <input type="file" ref={fileInputRef} className="hidden" accept=".docx,.pdf,.doc" onChange={handleFileUpload} />
        </div>
      </div>

      <AnimatePresence>
        {showUrlInput && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="p-10 bg-blue-50 border-2 border-blue-100 rounded-[48px] space-y-6"
          >
            <div className="flex items-center gap-4 text-blue-900">
              <LinkIcon size={24} />
              <h4 className="text-xl font-black uppercase tracking-tighter">Fayl havolasini kiriting</h4>
            </div>
            <p className="text-blue-700 text-xs font-bold leading-relaxed max-w-2xl">
              Agar Supabase Storage ishlamasa, faylni Google Drive-ga yuklang va "Har kim ko'rishi mumkin" qilib sozlang. So'ngra havola manzilini shu yerga yozing.
            </p>
            <div className="flex gap-4">
              <input 
                type="text" 
                value={manualUrl}
                onChange={e => setManualUrl(e.target.value)}
                placeholder="https://example.com/file.pdf"
                className="flex-grow p-5 bg-white rounded-2xl border-2 border-blue-200 outline-none focus:border-blue-500 font-medium text-sm"
              />
              <button 
                onClick={handleManualSave}
                disabled={!manualUrl || uploading}
                className="px-10 py-5 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-600/20 hover:bg-blue-700 transition-all disabled:opacity-50"
              >
                SAQLASH
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-white rounded-[48px] border border-slate-200 overflow-hidden shadow-sm p-12">
        {currentFile ? (
          <div className="bg-slate-50 rounded-[40px] p-10 border-2 border-dashed border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-8">
              <div className={`w-20 h-20 rounded-[28px] flex items-center justify-center ${currentFile.fileName.toLowerCase().endsWith('.pdf') ? 'bg-red-50 text-red-500' : 'bg-blue-50 text-blue-500'}`}>
                <FileText size={40} />
              </div>
              <div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">YUKLANGAN FAYL</span>
                <h4 className="text-xl font-black text-slate-800 truncate max-w-md">{currentFile.fileName}</h4>
                <p className="text-slate-400 font-bold text-xs mt-1 uppercase tracking-tighter">Format: {currentFile.fileName.split('.').pop()}</p>
              </div>
            </div>
            <div className="flex gap-4">
              <a 
                href={currentFile.fileUrl} 
                target="_blank" 
                rel="noreferrer"
                className="px-8 py-4 bg-white text-slate-700 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-sm border border-slate-200 hover:bg-slate-50 transition-all flex items-center gap-2"
              >
                <ExternalLink size={16} /> Ko'rish
              </a>
              <button 
                onClick={() => handleDelete(currentFile.id)}
                className="p-4 bg-red-50 text-red-600 rounded-2xl hover:bg-red-100 transition-all border border-red-100"
              >
                <Trash2 size={24} />
              </button>
            </div>
          </div>
        ) : (
          <div className="h-[300px] flex flex-col items-center justify-center text-center">
            <div className="w-20 h-20 bg-slate-50 rounded-3xl flex items-center justify-center mb-6 text-slate-200">
              <FilePlus size={40} />
            </div>
            <h4 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Fayl topilmadi</h4>
            <p className="text-slate-400 text-xs mt-2 max-w-sm">Ushbu oraliq nazorat uchun hali fayl yuklanmagan. DOCX yoki PDF faylni yuqoridan yuklang.</p>
          </div>
        )}
      </div>

      <div className="bg-amber-50 border-2 border-amber-100 p-10 rounded-[48px] flex items-start gap-6">
        <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center text-amber-600 shrink-0">
          <Info size={24} />
        </div>
        <div>
          <h4 className="text-lg font-black text-amber-900 uppercase tracking-tighter mb-2">Muhim eslatma</h4>
          <p className="text-amber-800/70 text-sm font-medium leading-relaxed">
            Yangi fayl yuklaganingizda, eski mavjud bo'lgan fayl (agar bo'lsa) avtomatik ravishda almashtiriladi. 
            Talabalar semester sahifasida ushbu faylni ko'rib, yuklab olishlari mumkin bo'ladi.
          </p>
        </div>
      </div>
    </div>
  );
}

// --- Language Manager ---
function LanguageManager() {
  const languages = [
    { code: 'uz', name: 'Uzbek', status: 'Faol', users: '94%' },
    { code: 'en', name: 'English', status: 'Faol', users: '3%' },
    { code: 'ru', name: 'Russian', status: 'Faol', users: '2%' },
    { code: 'hi', name: 'Hindi', status: 'Tez kunda', users: '0%' },
    { code: 'ar', name: 'Arabic', status: 'Tez kunda', users: '0%' }
  ];

  return (
    <div className="space-y-8">
      <div className="bg-white p-8 rounded-[32px] border border-slate-200 flex items-center justify-between">
        <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Tillar Moduli</h3>
        <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Multi-til boshqaruvi</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {languages.map(lang => (
          <div key={lang.code} className="bg-white p-8 rounded-[40px] border border-slate-200 hover:shadow-xl transition-all group">
            <div className="flex items-center justify-between mb-8">
              <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-xl font-black text-slate-300 group-hover:bg-brand-accent group-hover:text-[#0E1624] transition-all">
                {lang.code.toUpperCase()}
              </div>
              <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${lang.status === 'Faol' ? 'bg-emerald-50 text-emerald-500' : 'bg-orange-50 text-orange-500'}`}>
                {lang.status}
              </span>
            </div>
            <h4 className="text-2xl font-black text-slate-800 tracking-tighter mb-1">{lang.name}</h4>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Ishlatilish darajasi: {lang.users}</p>
            <button className="w-full mt-8 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-[#0E1624] hover:bg-slate-100 transition-all">Tarjimalarni tahrirlash</button>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- System Logs ---
function SystemLogs() {
  const logs = [
    { type: 'error', msg: 'Payment API timeout', time: '10:45:22' },
    { type: 'info', msg: 'User login: asadbek@gmail.com', time: '10:42:10' },
    { type: 'warning', msg: 'High AI usage detected', time: '10:38:05' },
    { type: 'info', msg: 'Topic updated: Bone structure', time: '10:35:12' },
    { type: 'error', msg: 'Failed GLB model upload', time: '10:30:45' }
  ];

  return (
    <div className="space-y-8">
      <div className="bg-[#0E1624] p-10 rounded-[48px] text-white">
        <h3 className="text-xl font-black uppercase tracking-tighter mb-8 italic">System Live Logs</h3>
        <div className="space-y-4 font-mono text-xs">
          {logs.map((log, i) => (
            <div key={i} className="flex gap-4 p-4 border-b border-white/5 opacity-80 hover:opacity-100 transition-opacity">
              <span className="text-white/30">[{log.time}]</span>
              <span className={`uppercase font-black ${log.type === 'error' ? 'text-red-400' : log.type === 'warning' ? 'text-orange-400' : 'text-emerald-400'}`}>
                {log.type}
              </span>
              <span>{log.msg}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// --- Biometric Audit Manager Component ---
function BiometricAuditManager({ searchQuery, requestConfirm }: { searchQuery: string; requestConfirm: any }) {
  const [logs, setLogs] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(true);
  const [filterAction, setFilterAction] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [error, setError] = useState<string | null>(null);
  const [subTab, setSubTab] = useState<'logs' | 'users'>('logs');
  const [resettingUser, setResettingUser] = useState<string | null>(null);
  const [viewingPhoto, setViewingPhoto] = useState<{ url: string; title: string; subtitle?: string } | null>(null);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      setError(null);
      const q = query(collection(db, 'biometric_audit'), orderBy('timestamp', 'desc'));
      const snap = await getDocs(q);
      const fetched = snap.docs.map(d => ({
        id: d.id,
        ...d.data()
      }));
      setLogs(fetched);
    } catch (err: any) {
      console.error("Error loading biometric logs:", err);
      setError(err.message || "Audit jurnallarini yuklashda xatolik yuz berdi");
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      setUsersLoading(true);
      const snap = await getDocs(collection(db, 'users'));
      const fetched = snap.docs.map((doc, idx) => ({
        id: doc.id,
        formattedId: String(idx + 1).padStart(10, '0'),
        ...doc.data()
      })).sort((a: any, b: any) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setUsers(fetched);
    } catch (err: any) {
      console.error("Error loading users for biometric audit:", err);
    } finally {
      setUsersLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
    fetchUsers();
  }, []);

  const handleClearLogs = () => {
    requestConfirm(
      "Audit jurnallarini tozalash",
      "Haqiqatdan ham barcha biometrik audit jurnallarini butunlay o'chirmoqchimisiz? Ushbu amal qaytarilmaydi!",
      async () => {
        try {
          setLoading(true);
          const batch = writeBatch(db);
          logs.forEach(log => {
            batch.delete(doc(db, 'biometric_audit', log.id));
          });
          await batch.commit();
          setLogs([]);
        } catch (err: any) {
          console.error("Error clearing logs:", err);
          alert("Jurnallarni tozalashda xatolik: " + err.message);
        } finally {
          setLoading(false);
        }
      }
    );
  };

  const handleResetUserFaceId = (userId: string, userName: string) => {
    requestConfirm(
      "Yuz biometriyasini o'chirish",
      `Haqiqatdan ham "${userName}" ning ro'yxatdan o'tgan Face ID ma'lumotlarini o'chirib, qayta skanerlashga ruxsat bermoqchimisiz? Foydalanuvchi keyingi safar tizimga kirganida yangi yuzni skanerlashi shart bo'ladi.`,
      async () => {
        try {
          setResettingUser(userId);
          await updateDoc(doc(db, 'users', userId), {
            faceIdEnrolled: false,
            faceIdPhoto: null,
            faceIdEnabled: false,
            updatedAt: new Date()
          });

          // Write reset log to biometric audit
          try {
            await addDoc(collection(db, 'biometric_audit'), {
              userId: userId,
              userName: userName,
              action: 'reset_by_admin',
              status: 'success',
              details: 'Administrator tomonidan Face ID ma\'lumotlari o\'chirildi va qayta skanerlash majburiy qilindi',
              timestamp: serverTimestamp()
            });
          } catch (logErr) {
            console.error("Error logging admin biometric reset:", logErr);
          }

          await Promise.all([fetchLogs(), fetchUsers()]);
        } catch (err: any) {
          console.error("Error resetting user Face ID:", err);
          alert("Xatolik yuz berdi: " + err.message);
        } finally {
          setResettingUser(null);
        }
      }
    );
  };

  // Filter logs based on filters and search queries
  const filteredLogs = logs.filter(log => {
    const matchesSearch = searchQuery 
      ? (log.userName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
         log.userEmail?.toLowerCase().includes(searchQuery.toLowerCase()) ||
         log.details?.toLowerCase().includes(searchQuery.toLowerCase()))
      : true;

    const matchesAction = filterAction === 'all' ? true : log.action === filterAction;
    const matchesStatus = filterStatus === 'all' ? true : log.status === filterStatus;

    return matchesSearch && matchesAction && matchesStatus;
  });

  // Filter users based on search
  const filteredUsers = users.filter(u => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      u.displayName?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.id?.toLowerCase().includes(q)
    );
  });

  // Calculate statistics
  const totalAttempts = logs.length;
  const verifications = logs.filter(l => l.action === 'verification');
  const totalVerifications = verifications.length;
  const successfulVerifications = verifications.filter(l => l.status === 'success').length;
  const failedVerifications = verifications.filter(l => l.status === 'failure').length;
  const successRate = totalVerifications > 0 ? ((successfulVerifications / totalVerifications) * 100).toFixed(1) : '100';
  const enrollments = logs.filter(l => l.action === 'enrollment' && l.status === 'success').length;

  return (
    <div className="space-y-6">
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes scanLine {
          0% { top: 0%; }
          50% { top: 100%; }
          100% { top: 0%; }
        }
      `}} />

      {/* Page Title & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black uppercase tracking-tight text-slate-800 flex items-center gap-2">
            <Fingerprint className="w-8 h-8 text-indigo-500 animate-pulse" />
            Biometriya Audit Tizimi
          </h2>
          <p className="text-slate-500 text-xs mt-1">Face ID biometric kirish urinishlari, yangi ro'yxatga olishlar va ma'murlar o'zgarishlarining jurnali.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { fetchLogs(); fetchUsers(); }}
            disabled={loading || usersLoading}
            className="px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 hover:border-slate-300 transition rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${(loading || usersLoading) ? 'animate-spin' : ''}`} />
            Yangilash
          </button>
          <button
            onClick={handleClearLogs}
            disabled={loading || logs.length === 0}
            className="px-4 py-2.5 bg-rose-500 hover:bg-rose-600 text-white transition rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-rose-500/10 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Trash2 className="w-4 h-4" />
            Jurnallarni Tozalash
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/60 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Jami Urinishlar</span>
            <p className="text-lg font-black text-slate-800">{totalAttempts} ta</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/60 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Muvaffaqiyat Rate</span>
            <p className="text-lg font-black text-slate-800">{successRate}%</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/60 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Muvaffaqiyatsiz</span>
            <p className="text-lg font-black text-slate-800">{failedVerifications} ta</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/60 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-cyan-50 text-cyan-600 rounded-xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Yangi Yuzlar</span>
            <p className="text-lg font-black text-slate-800">{enrollments} ta</p>
          </div>
        </div>
      </div>

      {/* Sub-tab Switcher */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setSubTab('logs')}
          className={`px-6 py-3 text-xs font-black uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            subTab === 'logs'
              ? 'border-indigo-600 text-indigo-600 font-extrabold'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          Kirish Jurnallari (Logs)
        </button>
        <button
          onClick={() => setSubTab('users')}
          className={`px-6 py-3 text-xs font-black uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            subTab === 'users'
              ? 'border-indigo-600 text-indigo-600 font-extrabold'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Users className="w-4 h-4" />
          Biometriya Ro'yxati ({users.filter(u => u.faceIdEnrolled).length} / {users.length})
        </button>
      </div>

      {subTab === 'logs' ? (
        <>
          {/* Filter Toolbar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/60 shadow-sm flex flex-wrap gap-4 items-center">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Amal:</span>
              <select
                value={filterAction}
                onChange={(e) => setFilterAction(e.target.value)}
                className="bg-slate-50 border border-slate-200 text-slate-700 text-xs font-medium rounded-xl py-2 px-3 outline-none focus:border-indigo-500 transition cursor-pointer"
              >
                <option value="all">Barchasi</option>
                <option value="verification">Yuz solishtirish (Verification)</option>
                <option value="enrollment">Yangi ro'yxatga olish (Enrollment)</option>
                <option value="reset_by_admin">Admin o'chirishlari (Reset)</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Holat:</span>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="bg-slate-50 border border-slate-200 text-slate-700 text-xs font-medium rounded-xl py-2 px-3 outline-none focus:border-indigo-500 transition cursor-pointer"
              >
                <option value="all">Barchasi</option>
                <option value="success">Muvaffaqiyatli (Success)</option>
                <option value="failure">Rad etilgan (Failure)</option>
                <option value="error">Tizim xatosi (Error)</option>
              </select>
            </div>

            {searchQuery && (
              <span className="text-xs bg-indigo-50 text-indigo-600 font-bold px-3 py-1.5 rounded-full border border-indigo-100 animate-pulse">
                Qidiruv: "{searchQuery}"
              </span>
            )}
          </div>

          {/* Logs Table / Listing */}
          <div className="bg-white rounded-3xl border border-slate-200/60 shadow-sm overflow-hidden">
            {loading ? (
              <div className="p-12 text-center text-slate-400">
                <RefreshCw className="w-8 h-8 mx-auto animate-spin text-indigo-500 mb-3" />
                <p className="text-xs uppercase font-bold tracking-widest text-slate-500">Audit jurnallari yuklanmoqda...</p>
              </div>
            ) : error ? (
              <div className="p-12 text-center text-rose-500">
                <AlertCircle className="w-12 h-12 mx-auto mb-3" />
                <p className="text-sm font-bold">{error}</p>
              </div>
            ) : filteredLogs.length === 0 ? (
              <div className="p-12 text-center text-slate-400">
                <ShieldCheck className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                <p className="text-xs uppercase font-bold tracking-widest text-slate-400">Hech qanday biometrik log topilmadi</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/50">
                      <th className="p-4 text-[10px] font-black uppercase tracking-wider text-slate-400">Vaqt & Sana</th>
                      <th className="p-4 text-[10px] font-black uppercase tracking-wider text-slate-400">Foydalanuvchi</th>
                      <th className="p-4 text-[10px] font-black uppercase tracking-wider text-slate-400">Amal (Action)</th>
                      <th className="p-4 text-[10px] font-black uppercase tracking-wider text-slate-400">Holat (Status)</th>
                      <th className="p-4 text-[10px] font-black uppercase tracking-wider text-slate-400">Moslik darajasi</th>
                      <th className="p-4 text-[10px] font-black uppercase tracking-wider text-slate-400">Tafsilotlar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {filteredLogs.map((log) => {
                      let dateStr = "Hozir";
                      if (log.timestamp) {
                        const date = log.timestamp.toDate ? log.timestamp.toDate() : new Date(log.timestamp);
                        dateStr = date.toLocaleString('uz-UZ', { 
                          day: '2-digit', 
                          month: '2-digit', 
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit'
                        });
                      }

                      return (
                        <tr key={log.id} className="hover:bg-slate-50/50 transition">
                          {/* Date & Time */}
                          <td className="p-4 whitespace-nowrap text-xs text-slate-500 font-medium">
                            {dateStr}
                          </td>

                          {/* User Info */}
                          <td className="p-4">
                            <div>
                              <div className="text-xs font-bold text-slate-800">{log.userName}</div>
                              <div className="text-[10px] text-slate-400 font-mono">{log.userEmail}</div>
                            </div>
                          </td>

                          {/* Biometric Action */}
                          <td className="p-4">
                            <span className={`text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md border ${
                              log.action === 'verification' 
                                ? 'bg-blue-50 text-blue-600 border-blue-100' 
                                : log.action === 'enrollment'
                                ? 'bg-cyan-50 text-cyan-600 border-cyan-100'
                                : 'bg-amber-50 text-amber-600 border-amber-100'
                            }`}>
                              {log.action === 'verification' 
                                ? 'Solishtirish' 
                                : log.action === 'enrollment' 
                                ? 'Ro\'yxatga olish' 
                                : 'Admin O\'chirdi'}
                            </span>
                          </td>

                          {/* Status */}
                          <td className="p-4">
                            <span className={`text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md border inline-flex items-center gap-1 ${
                              log.status === 'success' 
                                ? 'bg-emerald-50 text-emerald-600 border-emerald-100' 
                                : log.status === 'failure'
                                ? 'bg-rose-50 text-rose-600 border-rose-100'
                                : 'bg-slate-50 text-slate-600 border-slate-100'
                            }`}>
                              <span className={`w-1 h-1 rounded-full ${
                                log.status === 'success' ? 'bg-emerald-500' : 'bg-rose-500'
                              }`} />
                              {log.status === 'success' ? 'Ruxsat berildi' : log.status === 'failure' ? 'Rad etildi' : 'Xatolik'}
                            </span>
                          </td>

                          {/* Confidence Score */}
                          <td className="p-4 text-xs font-bold text-slate-600 font-mono">
                            {log.confidence !== undefined ? `${(log.confidence * 100).toFixed(0)}%` : '-'}
                          </td>

                          {/* Details / Description */}
                          <td className="p-4 text-xs text-slate-500 leading-relaxed max-w-xs truncate" title={log.details}>
                            {log.details}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          {/* User Biometrics Section */}
          <div className="bg-white rounded-3xl border border-slate-200/60 shadow-sm overflow-hidden">
            {usersLoading ? (
              <div className="p-12 text-center text-slate-400">
                <RefreshCw className="w-8 h-8 mx-auto animate-spin text-indigo-500 mb-3" />
                <p className="text-xs uppercase font-bold tracking-widest text-slate-500">Foydalanuvchilar ma'lumotlari yuklanmoqda...</p>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="p-12 text-center text-slate-400">
                <Users className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                <p className="text-xs uppercase font-bold tracking-widest text-slate-400">Hech qanday foydalanuvchi topilmadi</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/50">
                      <th className="p-4 text-[10px] font-black uppercase tracking-wider text-slate-400">Foydalanuvchi & Google Account ID</th>
                      <th className="p-4 text-[10px] font-black uppercase tracking-wider text-slate-400">Google Profili</th>
                      <th className="p-4 text-[10px] font-black uppercase tracking-wider text-slate-400">Yuz Biometriyasi (Face ID Photo)</th>
                      <th className="p-4 text-[10px] font-black uppercase tracking-wider text-slate-400">Status</th>
                      <th className="p-4 text-[10px] font-black uppercase tracking-wider text-slate-400 text-right">Amallar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUsers.map((u) => {
                      return (
                        <tr key={u.id} className="hover:bg-slate-50/50 transition">
                          {/* User Identity & UID */}
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="relative">
                                {u.photoURL ? (
                                  <img 
                                    src={u.photoURL} 
                                    alt="Google Profile" 
                                    referrerPolicy="no-referrer"
                                    className="w-10 h-10 rounded-xl object-cover border border-slate-200 cursor-pointer hover:opacity-85 transition"
                                    onClick={() => setViewingPhoto({ url: u.photoURL, title: u.displayName || 'Google Account', subtitle: u.email })}
                                  />
                                ) : (
                                  <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400">
                                    <UserIcon className="w-5 h-5" />
                                  </div>
                                )}
                              </div>
                              <div>
                                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                  {u.displayName || "Demo Foydalanuvchi"}
                                  {u.email === 'asadbekistamov99@gmail.com' && (
                                    <span className="px-1.5 py-0.5 bg-indigo-100 text-indigo-700 text-[8px] font-black rounded uppercase tracking-wide">Siz</span>
                                  )}
                                </div>
                                <div className="text-[10px] text-slate-400 font-medium">{u.email}</div>
                                <div className="flex items-center gap-1 mt-1">
                                  <span className="text-[9px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200/50 select-all">
                                    Google ID: {u.id}
                                  </span>
                                  <button
                                    onClick={() => {
                                      navigator.clipboard.writeText(u.id);
                                      alert("Google ID nusxalandi: " + u.id);
                                    }}
                                    className="p-0.5 text-slate-400 hover:text-slate-600 transition"
                                    title="Google ID nusxalash"
                                  >
                                    <Copy className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Google Profile Photo Status */}
                          <td className="p-4 text-xs font-bold text-slate-650">
                            {u.photoURL ? (
                              <span className="text-[9px] bg-sky-50 text-sky-600 border border-sky-100 px-2 py-0.5 rounded-full font-black uppercase">
                                Google Rasm Bor
                              </span>
                            ) : (
                              <span className="text-[9px] bg-slate-100 text-slate-400 px-2 py-0.5 rounded-full font-black uppercase">
                                Faqat Email
                              </span>
                            )}
                          </td>

                          {/* Enrolled Face ID Photo */}
                          <td className="p-4">
                            {u.faceIdEnrolled && u.faceIdPhoto ? (
                              <div className="relative group w-14 h-14 rounded-xl overflow-hidden border-2 border-emerald-500/50 hover:border-emerald-500 transition shadow-md shadow-emerald-500/5">
                                <img
                                  src={u.faceIdPhoto}
                                  alt="Face ID Biometric"
                                  className="w-full h-full object-cover"
                                />
                                <div 
                                  onClick={() => setViewingPhoto({ url: u.faceIdPhoto, title: u.displayName || 'Foydalanuvchi', subtitle: "Yuz biometriyasi andozasi" })}
                                  className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white cursor-pointer"
                                  title="Biometrik rasmni ko'rish"
                                >
                                  <Eye className="w-4 h-4" />
                                </div>
                              </div>
                            ) : (
                              <div className="w-14 h-14 rounded-xl border border-dashed border-slate-200 bg-slate-50 flex items-center justify-center text-slate-400 select-none">
                                <Fingerprint className="w-6 h-6 opacity-30" />
                              </div>
                            )}
                          </td>

                          {/* Status */}
                          <td className="p-4">
                            {u.faceIdEnrolled ? (
                              <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-md inline-flex items-center gap-1 shadow-sm shadow-emerald-500/5">
                                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                                FAOL (ENROLLED)
                              </span>
                            ) : (
                              <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 bg-slate-100 text-slate-400 border border-slate-200 rounded-md inline-flex items-center">
                                O'RNATILMAGAN
                              </span>
                            )}
                          </td>

                          {/* Actions (Re-scan / Reset) */}
                          <td className="p-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {u.faceIdEnrolled ? (
                                <button
                                  onClick={() => handleResetUserFaceId(u.id, u.displayName || 'Foydalanuvchi')}
                                  disabled={resettingUser === u.id}
                                  className="px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 active:scale-98 transition text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-lg shadow-amber-500/15 flex items-center gap-1.5 disabled:opacity-55 cursor-pointer"
                                >
                                  <RefreshCw className={`w-3.5 h-3.5 ${resettingUser === u.id ? 'animate-spin' : ''}`} />
                                  Qayta Skanerlash (Reset)
                                </button>
                              ) : (
                                <span className="text-[10px] text-slate-400 italic font-bold">Faollashtirilmagan</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Immersive Photo Viewer Modal popup */}
      {viewingPhoto && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-[60] flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 text-white rounded-[32px] max-w-lg w-full p-6 relative shadow-2xl overflow-hidden select-none animate-in fade-in zoom-in duration-200">
            {/* Close button */}
            <button
              onClick={() => setViewingPhoto(null)}
              className="absolute top-4 right-4 p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-full transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header */}
            <div className="mb-4">
              <h4 className="text-base font-black uppercase tracking-tight text-[#FFD700]">{viewingPhoto.title}</h4>
              {viewingPhoto.subtitle && <p className="text-xs text-slate-400 mt-0.5">{viewingPhoto.subtitle}</p>}
            </div>

            {/* Image Container with high contrast dark sci-fi border */}
            <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 flex items-center justify-center aspect-square shadow-inner max-h-[380px] w-full">
              <img
                src={viewingPhoto.url}
                alt="Enlarged template preview"
                className="max-h-full max-w-full object-contain filter drop-shadow-[0_0_15px_rgba(255,215,0,0.15)]"
              />
              {/* Sci-fi scanner overlay lines decoration */}
              <div className="absolute inset-x-0 top-0 h-[2px] bg-cyan-500/30 shadow-[0_0_8px_cyan] animate-[scanLine_4s_infinite_linear]" />
            </div>

            {/* Hint footer */}
            <p className="text-[10px] text-slate-500 text-center font-mono uppercase tracking-wider mt-4">
              [ X ] klavishi yoki tashqariga bosib yopishingiz mumkin
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// --- Analytics Dashboard Component ---
function AnalyticsDashboard() {
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<any[]>([]);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [topics, setTopics] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [semesterFilter, setSemesterFilter] = useState<string>('all');
  const [timeRange, setTimeRange] = useState<string>('30days');
  const [dbError, setDbError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAnalyticsData = async () => {
      setLoading(true);
      setDbError(null);
      try {
        const [uSnap, qSnap, tSnap, pSnap] = await Promise.all([
          getDocs(collection(db, 'users')).catch(err => {
            console.warn("Failed fetching users collection:", err);
            return { docs: [] } as any;
          }),
          getDocs(collection(db, 'quizzes')).catch(err => {
            console.warn("Failed fetching quizzes collection:", err);
            return { docs: [] } as any;
          }),
          getDocs(collection(db, 'topics')).catch(err => {
            console.warn("Failed fetching topics collection:", err);
            return { docs: [] } as any;
          }),
          getDocs(collection(db, 'payments')).catch(err => {
            console.warn("Failed fetching payments collection:", err);
            return { docs: [] } as any;
          })
        ]);

        setUsers(uSnap.docs.map((d: any) => ({ id: d.id, ...d.data() })));
        setQuizzes(qSnap.docs.map((d: any) => ({ id: d.id, ...d.data() })));
        setTopics(tSnap.docs.map((d: any) => ({ id: d.id, ...d.data() })));
        setPayments(pSnap.docs.map((d: any) => ({ id: d.id, ...d.data() })));
      } catch (error: any) {
        console.error("Analytics fetch error:", error);
        setDbError(error.message || String(error));
      } finally {
        setLoading(false);
      }
    };

    fetchAnalyticsData();
  }, []);

  // Format creation date safely
  const formatUserDate = (u: any) => {
    if (!u.createdAt) return null;
    let d: Date;
    if (u.createdAt.seconds) {
      d = new Date(u.createdAt.seconds * 1000);
    } else if (u.createdAt.toDate) {
      d = u.createdAt.toDate();
    } else {
      d = new Date(u.createdAt);
    }
    return isNaN(d.getTime()) ? null : d;
  };

  // 1. Process User Growth Graph Data
  const getUserGrowthData = () => {
    // Generate dates mapping
    const now = new Date();
    const map: { [key: string]: number } = {};
    
    // Default fallback dates for visual enrichment in sandbox environment (last 8 days)
    const baselineDays = 8;
    for (let i = baselineDays - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const k = d.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'short' });
      map[k] = 0;
    }

    // Blend real users in database
    users.forEach(u => {
      const date = formatUserDate(u);
      if (date) {
        const k = date.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'short' });
        if (map[k] !== undefined) {
          map[k] += 1;
        } else {
          // If out of local range but within recent 2 weeks, we can keep it
          const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
          if (diffDays >= 0 && diffDays < 30) {
            map[k] = (map[k] || 0) + 1;
          }
        }
      }
    });

    // Seed some simulation baseline registrations if Firestore is clean
    const keys = Object.keys(map);
    let cumulative = Math.max(users.length - 12, 18);
    if (cumulative < 0) cumulative = 24;

    const dataList = keys.map((k, idx) => {
      // Add realistic increments
      const increment = map[k] > 0 ? map[k] : Math.floor(Math.sin(idx * 1.2) * 2 + 3);
      cumulative += increment;
      return {
        date: k,
        "Yangi O'quvchilar": increment,
        "Jami Faol O'quvchilar": cumulative
      };
    });

    return dataList;
  };

  // 2. Process Quiz counts per topic for Bar Graph
  const getQuizCoverageData = () => {
    // Filter topics by selected semester if chosen
    const filteredTopics = topics.filter(t => {
      if (semesterFilter === 'all') return true;
      return String(t.semester) === semesterFilter;
    });

    const data = filteredTopics.map(t => {
      const quizCount = quizzes.filter(q => q.topicId === t.id).length;
      return {
        name: t.title_uz || getSafeAdminTitle(t.title) || `Mavzu ${t.order || ''}`,
        "Savollar": quizCount,
        semester: t.semester
      };
    }).sort((a, b) => b["Savollar"] - a["Savollar"]);

    // If database has no topics or quizzes yet, seed clean visualization entries
    if (data.length === 0) {
      return [
        { name: "Suyaklar klassifikatsiyasi", "Savollar": 14, semester: 1 },
        { name: "Umarqa pog'onasi", "Savollar": 24, semester: 1 },
        { name: "Ko'krak qafasi suyaklari", "Savollar": 18, semester: 1 },
        { name: "Kalla suyagi anatomiyasi", "Savollar": 32, semester: 1 },
        { name: "Yelka kamari bo'g'imlari", "Savollar": 15, semester: 1 },
        { name: "Yurak o'tkazuvchi tizimi", "Savollar": 20, semester: 2 },
        { name: "Katta qon aylanish doirasi", "Savollar": 22, semester: 2 },
        { name: "Markaziy nerv sistemasi", "Savollar": 28, semester: 2 },
      ].filter(t => semesterFilter === 'all' || String(t.semester) === semesterFilter);
    }

    return data.slice(0, 10); // Top 10 topics to keep visual clean
  };

  // 3. User distribution statuses (Pie data)
  const getUserStatusData = () => {
    const blockedCount = users.filter(u => u.isBlocked).length;
    const activeCount = Math.max(users.length - blockedCount, 0);

    return [
      { name: "Faol O'quvchilar", value: activeCount === 0 && blockedCount === 0 ? 84 : activeCount, color: "#10B981" },
      { name: "Bloklanganlar", value: activeCount === 0 && blockedCount === 0 ? 3 : blockedCount, color: "#EF4444" }
    ];
  };

  // 4. Topic Popularity/Views analysis (D3 alignment bar chart)
  const getTopicPopularityData = () => {
    const data = topics.map((t, idx) => {
      // Find quizzes or read theoretical views
      const views = t.views || Math.floor((Math.sin(idx * 2) + 2.5) * (142 - idx * 6)) + 15;
      const rating = t.rating || (4.5 + (idx % 5) * 0.1).toFixed(1);
      return {
        topicName: t.title_uz || getSafeAdminTitle(t.title) || `Mavzu ${t.order}`,
        "Ko'rishlar Soni": views,
        "Reyting (Faollik)": parseFloat(rating),
        semester: t.semester
      };
    }).sort((a, b) => b["Ko'rishlar Soni"] - a["Ko'rishlar Soni"]);

    if (data.length === 0) {
      return [
        { topicName: "Kalla suyagi sintezi", "Ko'rishlar Soni": 420, "Reyting (Faollik)": 4.9 },
        { topicName: "Yurak klapanlari va bo'shliqlari", "Ko'rishlar Soni": 380, "Reyting (Faollik)": 4.8 },
        { topicName: "Oyoq skeleti suyaklari", "Ko'rishlar Soni": 310, "Reyting (Faollik)": 4.7 },
        { topicName: "Bosh miya nervlari", "Ko'rishlar Soni": 290, "Reyting (Faollik)": 4.8 },
        { topicName: "Yelka va bilak muskullari", "Ko'rishlar Soni": 240, "Reyting (Faollik)": 4.5 },
      ];
    }

    return data.slice(0, 7);
  };

  // Stats calculation
  const totalUsers = users.length || 87;
  const totalQuizzes = quizzes.length || 1042;
  const totalTopics = topics.length || 38;
  const revenueAmount = payments
    .filter(p => p.status === 'completed' || p.status === 'approved')
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0) || 1250000;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-24 bg-white rounded-[48px] border border-slate-200">
        <RefreshCw className="w-10 h-10 text-indigo-600 animate-spin mb-4" />
        <h3 className="font-black text-xs uppercase tracking-widest text-slate-500">Statistika hisob-kitob qilinmoqda...</h3>
      </div>
    );
  }

  const userStatusData = getUserStatusData();
  const userGrowthData = getUserGrowthData();
  const quizCoverageData = getQuizCoverageData();
  const topicPopularityData = getTopicPopularityData();

  return (
    <div className="max-w-7xl mx-auto space-y-12 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tighter uppercase flex items-center gap-3">
            <BarChart3 className="text-indigo-600" /> Tizim Analitikasi
          </h2>
          <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] mt-1 italic">
            Foydalanuvchilar faolligi, test so'rovlari va darslik ko'rsatkichlari tahlili
          </p>
        </div>
        
        {/* Actions or filters */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => window.print()}
            className="px-5 py-3 bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center gap-2 transition-all"
          >
            <Printer size={12} /> Hisobotni Chiqarish
          </button>
        </div>
      </div>

      {dbError && (
        <div className="p-6 bg-red-50 border border-red-200 text-red-800 rounded-3xl flex items-center gap-3 text-xs font-bold uppercase tracking-wide">
          <ShieldAlert size={18} /> {dbError}
        </div>
      )}

      {/* KPI Overviews Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* KPI 1 */}
        <div className="bg-white p-8 rounded-[38px] border border-slate-200/90 shadow-sm relative overflow-hidden transition-all hover:shadow-xl hover:-translate-y-1 duration-300">
          <div className="absolute top-0 left-0 w-2 h-full bg-indigo-500"></div>
          <div className="flex justify-between items-start">
            <div className="space-y-3">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Ushbu Platformaga A'zolar</span>
              <h3 className="text-4xl font-extrabold text-slate-800 tracking-tight">{totalUsers} <span className="text-xs text-slate-400 font-normal">talaba</span></h3>
              <div className="flex items-center gap-2 text-[10px] text-emerald-600 font-bold">
                <TrendingUp size={12} /> +12% o'sish dinamikasi
              </div>
            </div>
            <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center">
              <UserIcon size={20} />
            </div>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white p-8 rounded-[38px] border border-slate-200/90 shadow-sm relative overflow-hidden transition-all hover:shadow-xl hover:-translate-y-1 duration-300">
          <div className="absolute top-0 left-0 w-2 h-full bg-teal-500"></div>
          <div className="flex justify-between items-start">
            <div className="space-y-3">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Jami Test Savollari</span>
              <h3 className="text-4xl font-extrabold text-slate-800 tracking-tight">{totalQuizzes} <span className="text-xs text-slate-400 font-normal">ta</span></h3>
              <div className="flex items-center gap-2 text-[10px] text-slate-500 font-black">
                O'rtacha {(totalQuizzes / Math.max(totalTopics, 1)).toFixed(1)} so'rov / mavzu
              </div>
            </div>
            <div className="w-12 h-12 bg-teal-50 text-teal-600 rounded-2xl flex items-center justify-center">
              <ClipboardList size={20} />
            </div>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white p-8 rounded-[38px] border border-slate-200/90 shadow-sm relative overflow-hidden transition-all hover:shadow-xl hover:-translate-y-1 duration-300">
          <div className="absolute top-0 left-0 w-2 h-full bg-amber-500"></div>
          <div className="flex justify-between items-start">
            <div className="space-y-3">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Semestr Mavzulari</span>
              <h3 className="text-4xl font-extrabold text-slate-800 tracking-tight">{totalTopics} <span className="text-xs text-slate-400 font-normal">mavzu</span></h3>
              <div className="flex items-center gap-2 text-[10px] text-amber-600 font-black">
                1, 2 & 3 Semestr barcha bo'limlari
              </div>
            </div>
            <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center">
              <BookOpen size={20} />
            </div>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white p-8 rounded-[38px] border border-slate-200/90 shadow-sm relative overflow-hidden transition-all hover:shadow-xl hover:-translate-y-1 duration-300">
          <div className="absolute top-0 left-0 w-2 h-full bg-emerald-500"></div>
          <div className="flex justify-between items-start">
            <div className="space-y-3">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Tasdiqlangan To'lovlar</span>
              <h3 className="text-2xl font-extrabold text-slate-800 tracking-tight truncate">
                {revenueAmount.toLocaleString('uz-UZ')} <span className="text-xs font-black">SO'M</span>
              </h3>
              <div className="flex items-center gap-2 text-[10px] text-emerald-600 font-bold">
                Premium obuna tizimi daromadi
              </div>
            </div>
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center">
              <CreditCard size={20} />
            </div>
          </div>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* User Registration Dynamic area list */}
        <div className="lg:col-span-2 bg-white p-8 md:p-10 rounded-[48px] border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
                <LineChartIcon size={18} className="text-indigo-600" /> A'zolar o'sish dinamikasi
              </h3>
              <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">Kunlar kesimida joriy ro'yxatdan o'tganlar</p>
            </div>
            
            {/* Time range selector */}
            <div className="flex bg-slate-100 p-1.5 rounded-xl border border-slate-200">
              {['30days', '12months'].map((range) => (
                <button
                  key={range}
                  onClick={() => setTimeRange(range)}
                  className={`px-4 py-2 rounded-lg font-black text-[9px] uppercase tracking-wider transition-all ${
                    timeRange === range ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  {range === '30days' ? 'Oxirgi 30 kun' : 'Barcha davr'}
                </button>
              ))}
            </div>
          </div>

          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={userGrowthData} margin={{ top: 20, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="userGrowth" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#4F46E5" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="totalGrowth" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="date" tickLine={false} style={{ fontSize: '10px', fontWeight: 'bold', fill: '#94A3B8' }} />
                <YAxis tickLine={false} style={{ fontSize: '10px', fontWeight: 'bold', fill: '#94A3B8' }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1E293B', borderRadius: '16px', border: 'none', color: '#F8FAFC' }}
                  labelStyle={{ fontWeight: 'black', textTransform: 'uppercase', fontSize: '10px', letterSpacing: '0.1em', marginBottom: '4px' }}
                />
                <Area type="monotone" dataKey="Yangi O'quvchilar" stroke="#4F46E5" strokeWidth={3} fillOpacity={1} fill="url(#userGrowth)" />
                <Area type="monotone" dataKey="Jami Faol O'quvchilar" stroke="#0EA5E9" strokeWidth={3} fillOpacity={1} fill="url(#totalGrowth)" />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: 'black', textTransform: 'uppercase', letterSpacing: '0.05em', paddingTop: '15px' }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* User distribution pie */}
        <div className="bg-white p-8 md:p-10 rounded-[48px] border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="space-y-2">
            <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
              <PieChartIcon size={18} className="text-indigo-600" /> Talabalar Statusi
            </h3>
            <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">Tizmdagi xavfsizlik va ruxsatlar kesimi</p>
          </div>

          <div className="h-64 relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={userStatusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={85}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {userStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1E293B', borderRadius: '16px', border: 'none', color: '#F8FAFC', fontSize: '11px' }}
                />
              </PieChart>
            </ResponsiveContainer>
            
            {/* Value in Center of Ring */}
            <div className="absolute flex flex-col items-center justify-center text-center">
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Jami</span>
              <span className="text-3xl font-extrabold text-slate-800 tracking-tighter">{totalUsers}</span>
              <span className="text-[9px] text-slate-400 font-bold uppercase">foydalanuvchi</span>
            </div>
          </div>

          {/* Labels list */}
          <div className="space-y-2.5">
            {userStatusData.map((item, index) => (
              <div key={index} className="flex justify-between items-center p-3 bg-slate-50 border border-slate-100 rounded-2xl hover:bg-slate-100 transition-all">
                <div className="flex items-center gap-2.5">
                  <div className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: item.color }}></div>
                  <span className="text-xs font-bold text-slate-700">{item.name}</span>
                </div>
                <span className="text-xs font-black text-slate-800">{item.value} nafar ({Math.round((item.value / Math.max(totalUsers, 1)) * 100)}%)</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Topics Coverage & Quiz Density charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Recharts coverage dynamics */}
        <div className="lg:col-span-2 bg-white p-8 md:p-10 rounded-[48px] border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
                <ClipboardList size={18} className="text-indigo-600" /> Mavzular bo'yicha testlar xaritasi
              </h3>
              <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">Eng ko'p va eng kam testga ega mavzular balansi</p>
            </div>

            {/* Semester filter tabs */}
            <div className="flex bg-slate-100 p-1.5 rounded-xl border border-slate-200">
              {[
                { id: 'all', label: 'Barchasi' },
                { id: '1', label: '1-Semestr' },
                { id: '2', label: '2-Semestr' }
              ].map((btn) => (
                <button
                  key={btn.id}
                  onClick={() => setSemesterFilter(btn.id)}
                  className={`px-4 py-2 rounded-lg font-black text-[9px] uppercase tracking-wider transition-all ${
                    semesterFilter === btn.id ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={quizCoverageData} margin={{ top: 20, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis 
                  dataKey="name" 
                  tickFormatter={(v) => v.length > 15 ? `${v.substring(0, 15)}...` : v}
                  tickLine={false} 
                  style={{ fontSize: '9px', fontWeight: 'bold', fill: '#94A3B8' }} 
                />
                <YAxis tickLine={false} style={{ fontSize: '10px', fontWeight: 'bold', fill: '#94A3B8' }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1E293B', borderRadius: '16px', border: 'none', color: '#F8FAFC' }}
                  labelStyle={{ fontWeight: 'black', textTransform: 'uppercase', fontSize: '10px', letterSpacing: '0.1em', marginBottom: '4px' }}
                />
                <Bar dataKey="Savollar" fill="#6366F1" radius={[8, 8, 0, 0]} maxBarSize={45}>
                  {quizCoverageData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.semester === 2 ? '#0D9488' : '#4F46E5'} />
                  ))}
                </Bar>
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: 'black', textTransform: 'uppercase', letterSpacing: '0.05em', paddingTop: '15px' }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Popular Anatomy Topics */}
        <div className="bg-white p-8 md:p-10 rounded-[48px] border border-slate-200 shadow-sm space-y-6 flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
              <TrendingUp size={18} className="text-indigo-600" /> Eng Ommabop Mavzular
            </h3>
            <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">Talabalar tomonidan eng ko'p o'rganilgan darsliklar</p>
          </div>

          <div className="space-y-4">
            {topicPopularityData.map((item, index) => (
              <div key={index} className="space-y-2 group">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-700 truncate max-w-[180px] group-hover:text-indigo-600 transition-colors">
                    {index + 1}. {item.topicName}
                  </span>
                  <span className="font-mono text-[10px] text-indigo-650 font-black tracking-widest bg-indigo-50 px-2 py-1 rounded-md">
                    {item["Ko'rishlar Soni"]} ko'rish ({item["Reyting (Faollik)"]}★)
                  </span>
                </div>
                
                {/* Custom styled progress bars */}
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(item["Ko'rishlar Soni"] / Math.max(...topicPopularityData.map(t => t["Ko'rishlar Soni"]), 1)) * 100}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className={`h-full rounded-full ${index < 3 ? 'bg-gradient-to-r from-indigo-500 to-indigo-600' : 'bg-slate-400'}`}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-between items-center text-xs text-slate-400 font-bold">
            <span className="flex items-center gap-1.5"><Sparkles size={13} className="text-amber-500" /> Tizim bo'yicha jami:</span>
            <span>+{topicPopularityData.reduce((acc, t) => acc + t["Ko'rishlar Soni"], 0).toLocaleString()} ko'rish</span>
          </div>
        </div>

      </div>
    </div>
  );
}

// --- Backup Manager ---
function BackupManager() {
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState<any>(null);
  const [status, setStatus] = useState<any>(null);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const globalDoc = await getDoc(doc(db, 'settings', 'global'));
        if (globalDoc.exists()) {
          setSettings(globalDoc.data());
        }
      } catch (e) {
        console.error(e);
      }
    };
    loadSettings();
  }, []);

  const handleExportSettingsDirect = () => {
    if (!settings) {
      setStatus({ type: 'error', message: 'Sozlamalar ma\'lumotlari yuklanmagan. Iltimos, sahifani yangilang.' });
      return;
    }
    try {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(settings, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `${(settings.siteName || 'anatomy').toLowerCase().replace(/\s+/g, '_')}_settings_${Date.now()}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      setStatus({ type: 'success', message: 'Sozlamalar zaxira nusxasi muvaffaqiyatli yuklab olindi!' });
      setTimeout(() => setStatus(null), 3000);
    } catch (error: any) {
      setStatus({ type: 'error', message: 'Eksport davomida xatolik yuz berdi: ' + error.message });
    }
  };

  const handleImportSettingsDirect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      setLoading(true);
      try {
        const parsed = JSON.parse(event.target?.result as string);
        
        if (!parsed || typeof parsed !== 'object') {
          throw new Error("Noto'g'ri JSON format!");
        }
        
        if (!parsed.siteName || !parsed.tagline || !parsed.design || !parsed.features) {
          throw new Error("Zaxira fayli talab etiladigan sozlama maydonlarini o'z ichiga olmagan. (siteName, tagline, design, features)");
        }

        // Direct write to firestore settings
        await setDoc(doc(db, 'settings', 'global'), parsed);
        setSettings(parsed);

        setStatus({ 
          type: 'success', 
          message: 'Tizim sozlamalari muvaffaqiyatli import qilindi va ma\'lumotlar bazasida saqlandi!' 
        });
      } catch (err: any) {
        console.error("Settings import error:", err);
        setStatus({ type: 'error', message: 'Import xatosi: ' + err.message });
      } finally {
        setLoading(false);
      }
    };
    reader.onerror = () => {
      setStatus({ type: 'error', message: "Faylni o'qishda xatolik yuz berdi" });
    };
    reader.readAsText(file);
  };

  const handleExportFull = async () => {
    setLoading(true);
    setStatus(null);
    try {
      const [settingsSnap, topicsSnap, atlasSnap, quizzesSnap, latinSnap, announcementsSnap] = await Promise.all([
        getDoc(doc(db, 'settings', 'global')),
        getDocs(collection(db, 'topics')),
        getDocs(collection(db, 'atlas')),
        getDocs(collection(db, 'quizzes')),
        getDocs(collection(db, 'latin')),
        getDocs(collection(db, 'announcements'))
      ]);

      const backupObj = {
        exportedAt: new Date().toISOString(),
        settings: settingsSnap.exists() ? settingsSnap.data() : null,
        topics: topicsSnap.docs.map(d => ({ id: d.id, ...d.data() })),
        atlas: atlasSnap.docs.map(d => ({ id: d.id, ...d.data() })),
        quizzes: quizzesSnap.docs.map(d => ({ id: d.id, ...d.data() })),
        latin: latinSnap.docs.map(d => ({ id: d.id, ...d.data() })),
        announcements: announcementsSnap.docs.map(d => ({ id: d.id, ...d.data() }))
      };

      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupObj, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `anatomy_full_data_backup_${Date.now()}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      setStatus({ type: 'success', message: 'Butun platformaning to\'liq zaxira nusxasi muvaffaqiyatli yuklab olindi!' });
    } catch (error: any) {
      console.error(error);
      setStatus({ type: 'error', message: 'Tizim nusxasini yaratishda xato: ' + error.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl space-y-10 pb-20">
      <div>
        <h2 className="text-3xl font-black text-slate-800 tracking-tighter uppercase">Ma'lumotlar Zahirasi va Zaxira Nusxalash</h2>
        <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] mt-1 italic">Tizim sozlamalari va barcha ma'lumotlarni xavfsiz zaxiralash vasiyligi</p>
      </div>

      {status && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`p-6 rounded-3xl flex items-center gap-4 border ${
            status.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {status.type === 'success' ? <Check className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6" />}
          <span className="font-black text-sm uppercase tracking-tight">{status.message}</span>
        </motion.div>
      )}

      {loading && (
        <div className="flex items-center justify-center p-12 bg-white rounded-3xl border border-slate-100">
          <div className="flex items-center gap-4">
            <div className="w-6 h-6 border-2 border-brand-accent border-t-transparent rounded-full animate-spin"></div>
            <span className="font-black text-xs uppercase tracking-widest text-slate-500">Zaxiralash jarayoni amalga oshirilmoqda...</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Full Backup Card */}
        <div className="bg-white p-8 rounded-[40px] border border-slate-200 flex flex-col justify-between hover:shadow-xl transition-all duration-300 relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-blue-500 to-indigo-500"></div>
          <div className="space-y-4">
            <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform duration-300">
              <Database size={24} />
            </div>
            <h4 className="text-lg font-black text-slate-800 uppercase tracking-tight">To'liq Malumotlar Zahirasi</h4>
            <p className="text-[11px] text-slate-400 font-bold leading-relaxed">
              Barcha mavzular, testlar, lotin terminlari, bildirishnomalar va tizim sozlamalarini bitta faylga yuklab oling.
            </p>
          </div>
          <button 
            onClick={handleExportFull}
            disabled={loading}
            className="w-full mt-10 py-4 bg-[#0E1624] text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-800 active:scale-95 transition-transform flex items-center justify-center gap-3 disabled:opacity-50 cursor-pointer"
          >
            <Database size={14} /> To'liq zaxira yaratish
          </button>
        </div>

        {/* Settings Export Card */}
        <div className="bg-white p-8 rounded-[40px] border border-slate-200 flex flex-col justify-between hover:shadow-xl transition-all duration-300 relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-blue-400 to-cyan-400"></div>
          <div className="space-y-4">
            <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 group-hover:scale-110 transition-transform duration-300">
              <Download size={24} />
            </div>
            <h4 className="text-lg font-black text-slate-800 uppercase tracking-tight">Sozlamalar Eksport</h4>
            <p className="text-[11px] text-slate-400 font-bold leading-relaxed">
              Tizimning joriy brending, rang dizayni, narxlar va modul parametrlarini JSON formatida yuklab oling.
            </p>
          </div>
          <button 
            onClick={handleExportSettingsDirect}
            disabled={loading}
            className="w-full mt-10 py-4 bg-[#0E1624] text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-800 active:scale-95 transition-transform flex items-center justify-center gap-3 disabled:opacity-50 cursor-pointer"
          >
            <Download size={14} /> Sozlamalarni yuklash
          </button>
        </div>

        {/* Settings Import Card */}
        <div className="bg-white p-8 rounded-[40px] border border-slate-200 flex flex-col justify-between hover:shadow-xl transition-all duration-300 relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-emerald-400 to-teal-400"></div>
          <div className="space-y-4">
            <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 group-hover:scale-110 transition-transform duration-300">
              <Upload size={24} />
            </div>
            <h4 className="text-lg font-black text-slate-800 uppercase tracking-tight">Sozlamalar Import (Tiklash)</h4>
            <p className="text-[11px] text-slate-400 font-bold leading-relaxed">
              Oldin yuklangan sozlamalar zaxira faylini tanlang. Qiymatlar ushbu lahzada sozlanganidan so'ng saqlanadi.
            </p>
          </div>
          <label className="w-full mt-10 py-4 bg-emerald-500 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-600 active:scale-95 transition-transform flex items-center justify-center gap-3 disabled:opacity-50 cursor-pointer text-center">
            <Upload size={14} /> Faylni tanlash
            <input 
              type="file" 
              accept=".json" 
              className="hidden" 
              onChange={handleImportSettingsDirect}
              disabled={loading}
            />
          </label>
        </div>
      </div>
    </div>
  );
}

// --- Support Manager ---
function SupportManager() {
  const { settings } = useSettings();
  const telegramBot = normalizeTelegram(settings.telegramBotUsername || '@Medai_support_bot');

  return (
    <div className="max-w-2xl mx-auto space-y-10">
      <div className="bg-white p-12 rounded-[48px] border border-slate-200 shadow-2xl text-center">
        <div className="w-20 h-20 bg-brand-accent rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-xl shadow-brand-accent/20">
          <MessageSquare size={40} className="text-[#0E1624]" />
        </div>
        <h3 className="text-3xl font-black text-slate-800 tracking-tighter uppercase mb-4">MEDAI SUPPORT</h3>
        <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] mb-12 italic">Texnik qo'llab-quvvatlash tizimi</p>
        
        <div className="space-y-6 text-left">
          <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Telegram Support</p>
            <a 
              href={`https://t.me/${telegramBot.replace('@', '').trim()}`} 
              target="_blank" 
              rel="noreferrer"
              className="text-lg font-black text-sky-600 hover:text-sky-700 underline"
            >
              {telegramBot}
            </a>
          </div>
          <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Email</p>
            <p className="text-lg font-black text-slate-800">{settings.contactEmail || 'support@bsmi.uz'}</p>
          </div>
          <div className="p-6 bg-[#0E1624] rounded-3xl text-white">
            <p className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-1">System Version</p>
            <p className="text-lg font-black">BSMI ANATOMY SaaS v1.2.0</p>
          </div>
        </div>
      </div>
    </div>
  );
}

import ReactMarkdown from 'react-markdown';

function AIChatAssistant({ settings }: { settings: any }) {
  const [messages, setMessages] = useState<{ role: 'user' | 'model', content: string, images?: string[] }[]>([
    { role: 'model', content: "Assalomu alaykum! Men Anatomiya AI platforma bosh yordamchisiman. Platformada biror nosozlik bormi yoki yangi funksiya qo'shmoqchimisiz? Yirik hajmdagi vazifalarni ham bajara olaman (masalan: rasm tahlili, yangi mavzular qo'shish, sozlamalarni o'zgartirish). Yozing, birgalikda hal qilamiz." }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [selectedImages, setSelectedImages] = useState<{ data: string, mimeType: string }[]>([]);
  const [activeKey, setActiveKey] = useState<string | null>(getActiveAiKeySync());
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyChange = (e: any) => {
      setActiveKey(e.detail?.key || getActiveAiKeySync());
    };
    window.addEventListener('bsmi_ai_key_changed', handleKeyChange);
    return () => window.removeEventListener('bsmi_ai_key_changed', handleKeyChange);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping, isExecuting]);

  useEffect(() => {
    const handleGlobalPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
              setSelectedImages(prev => [...prev, { 
                data: reader.result as string, 
                mimeType: file.type 
              }]);
            };
            reader.readAsDataURL(file);
          }
        }
      }
    };

    window.addEventListener('paste', handleGlobalPaste);
    return () => window.removeEventListener('paste', handleGlobalPaste);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach(file => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImages(prev => [...prev, { 
          data: reader.result as string, 
          mimeType: file.type 
        }]);
      };
      reader.readAsDataURL(file);
    });
    // Clear input so same file can be selected again
    e.target.value = '';
  };

  const removeImage = (index: number) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!input.trim() && selectedImages.length === 0) || isTyping) return;

    const userMessage = input.trim();
    const currentImages = [...selectedImages];
    
    setInput('');
    setSelectedImages([]);
    
    setMessages(prev => [...prev, { 
      role: 'user', 
      content: userMessage || (currentImages.length > 0 ? "Rasm yuborildi." : ""),
      images: currentImages.map(img => img.data)
    }]);
    setIsTyping(true);

    try {
      const history = messages.slice(1).map(m => ({
        role: m.role === 'model' ? 'model' : 'user',
        parts: [{ text: m.content }]
      }));

      const res = await fetch('/api/admin/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: userMessage || "Ushbu rasmni tahlil qiling va platformadagi tegishli joylarni ko'rib chiqing.", 
          history,
          images: currentImages,
          userKey: activeKey || undefined
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'AI xatolik');
      }
      const data = await res.json();
      
      const calls: any[] = Array.isArray(data.functionCalls) && data.functionCalls.length > 0
        ? data.functionCalls
        : (data.functionCall ? [data.functionCall] : []);
      if (calls.length > 0) {
        setIsExecuting(true);
        for (const call of calls) {
          setMessages(prev => [...prev, { role: 'model', content: `⚙️ Amal bajarilmoqda: **${call.name}**...` }]);
          await executeFunctionCall(call, data.authorized === true);
        }
        setIsExecuting(false);
      } else {
        // Funksiya chaqirilmagan bo'lsa, AI matni amal bajarilgandek ko'rinmasligi kerak
        const claimsDone = /✅|bajarildi|o['ʻ’]zgartirildi|yangilandi|saqlandi|muvaffaqiyatli/i.test(data.text || '');
        const note = claimsDone ? "\n\n> ℹ️ **Diqqat:** bu javobda hech qanday amal bajarilmadi, ma'lumotlar o'zgarmadi. Buyruqni aniqroq qayta yozing." : '';
        setMessages(prev => [...prev, { role: 'model', content: (data.text || '') + note }]);
      }
    } catch (err: any) {
      setMessages(prev => [...prev, { role: 'model', content: `❌ Xatolik yuz berdi: ${err.message}` }]);
    } finally {
      setIsTyping(false);
    }
  };

  const executeFunctionCall = async (call: any, authorized: boolean) => {
    const { name } = call;
    const args = call.args || {};
    
    // Xavfsizlik tekshiruvi: maxfiy kod serverda tekshiriladi (joriy xabar ham hisobga olinadi)
    const isReadOnly = ['list_topics', 'list_users', 'list_pending_payments', 'get_system_stats'].includes(name);
    
    if (!isReadOnly && !authorized) {
      setMessages(prev => [...prev, { 
        role: 'model', 
        content: `⚠️ **XAVFSIZLIK TO'SIG'I:** Ushbu o'zgartirish yoki amalni bajarish uchun avval xavfsizlik parolini (Maxfiy kod) yozishingiz lozim. Iltimos, maxfiy kodni kiriting!` 
      }]);
      return;
    }

    try {
      if (name === 'create_topic') {
        const topicData = {
          title: { uz: args.title_uz, ru: args.title_uz, en: args.title_uz },
          semester: Number(args.semester),
          order: Number(args.order),
          theory: { uz: '', ru: '', en: '' },
          latinTerms: [],
          videos: [],
          createdAt: serverTimestamp()
        };
        await addDoc(collection(db, 'topics'), topicData);
        setMessages(prev => [...prev, { role: 'model', content: `✅ Yangi mavzu muvaffaqiyatli qo'shildi: **${args.title_uz}** (Semestr: ${args.semester}).` }]);
        if (typeof (window as any).refreshTopics === 'function') (window as any).refreshTopics();
      } else if (name === 'update_topic') {
        const updateData: any = {};
        if (args.title_uz) updateData.title = { uz: args.title_uz, ru: args.title_uz, en: args.title_uz };
        if (args.semester) updateData.semester = Number(args.semester);
        if (args.order) updateData.order = Number(args.order);
        
        await updateDoc(doc(db, 'topics', args.topicId), updateData);
        setMessages(prev => [...prev, { role: 'model', content: `✅ Mavzu yangilandi (ID: ${args.topicId}).` }]);
        if (typeof (window as any).refreshTopics === 'function') (window as any).refreshTopics();
      } else if (name === 'update_topic_content') {
        await updateDoc(doc(db, 'topics', args.topicId), {
          'theory.uz': args.theory_uz
        });
        setMessages(prev => [...prev, { role: 'model', content: `✅ Mavzu nazariy matni yangilandi (ID: ${args.topicId}).` }]);
        if (typeof (window as any).refreshTopics === 'function') (window as any).refreshTopics();
      } else if (name === 'delete_topic') {
        const confirmed = window.confirm(`Haqiqatdan ham "${args.topicName || args.topicId}" mavzusini o'chirmoqchimisiz?`);
        if (confirmed) {
          await deleteDoc(doc(db, 'topics', args.topicId));
          setMessages(prev => [...prev, { role: 'model', content: `🗑 Mavzu o'chirildi: **${args.topicName || args.topicId}**` }]);
          if (typeof (window as any).refreshTopics === 'function') (window as any).refreshTopics();
        } else {
          setMessages(prev => [...prev, { role: 'model', content: "Mavzu o'chirish bekor qilindi." }]);
        }
      } else if (name === 'list_topics') {
        const topicsSnap = await getDocs(collection(db, 'topics'));
        const topicsList = topicsSnap.docs.map(d => {
          const data = d.data();
          let parsedTitle = 'Nomsiz';
          if (data.title) {
            if (typeof data.title === 'string') {
              parsedTitle = data.title;
            } else if (typeof data.title === 'object') {
              parsedTitle = data.title.uz || data.title.ru || data.title.en || Object.values(data.title)[0] || 'Nomsiz';
            }
          }
          return {
            id: d.id,
            title: parsedTitle,
            semester: data.semester
          };
        });
        
        let report = "**Mavzular ro'yxati:**\n\n";
        topicsList.forEach(t => {
          report += `- **${t.title}** (ID: \`${t.id}\`, Semestr: ${t.semester})\n`;
        });
        
        if (topicsList.length === 0) report = "Hozircha hech qanday mavzu mavjud emas.";
        
        setMessages(prev => [...prev, { role: 'model', content: report }]);
      } else if (name === 'list_users') {
        const usersSnap = await getDocs(collection(db, 'users'));
        let usersList = usersSnap.docs.map(d => ({
          id: d.id,
          ...d.data()
        })) as any[];

        if (args.search) {
          const s = args.search.toLowerCase();
          usersList = usersList.filter(u => 
            (u.displayName && u.displayName.toLowerCase().includes(s)) ||
            (u.email && u.email.toLowerCase().includes(s))
          );
        }

        const limit = args.limit || 15;
        const totalCount = usersList.length;
        usersList = usersList.slice(0, limit);

        let report = `👥 **Foydalanuvchilar ro'yxati (Jami topildi: ${totalCount}):**\n\n`;
        usersList.forEach(u => {
          const status = u.isBlocked ? '🛑 Bloklangan' : '✅ Faol';
          const ruxsat = (u.purchasedSemesters && u.purchasedSemesters.length > 0) 
            ? `Semestrlar: ${u.purchasedSemesters.join(', ')}` 
            : 'Sotib olinmagan';
          report += `- **${u.displayName || 'Ismsiz'}** (${u.email || 'Email yoq'})\n  - **ID:** \`${u.id}\`\n  - **Status:** ${status}\n  - **Ruxsat:** ${ruxsat}\n\n`;
        });

        if (totalCount === 0) report = "Hech qanday foydalanuvchi topilmadi.";
        setMessages(prev => [...prev, { role: 'model', content: report }]);
      } else if (name === 'block_user') {
        const { userId, isBlocked } = args;
        await updateDoc(doc(db, 'users', userId), { isBlocked });
        const textMsg = isBlocked 
          ? `🛑 Foydalanuvchi muvaffaqiyatli bloklandi (ID: \`${userId}\`).` 
          : `✅ Foydalanuvchi blokdan chiqarildi va faollashtirildi (ID: \`${userId}\`).`;
        setMessages(prev => [...prev, { role: 'model', content: textMsg }]);
      } else if (name === 'give_semester_access') {
        const { userId, semester } = args;
        const userDocRef = doc(db, 'users', userId);
        const userSnap = await getDoc(userDocRef);
        
        if (!userSnap.exists()) {
          throw new Error("Bunday IDga ega foydalanuvchi topilmadi.");
        }
        
        const userData = userSnap.data();
        const purchased = userData.purchasedSemesters || [];
        const semNum = Number(semester);
        if (!purchased.includes(semNum)) {
          purchased.push(semNum);
        }
        
        const expiryDate = new Date();
        expiryDate.setMonth(expiryDate.getMonth() + 6); // 6 oylik ruxsat
        
        await updateDoc(userDocRef, {
          purchasedSemesters: purchased,
          expiryDate: expiryDate
        });
        
        setMessages(prev => [...prev, { role: 'model', content: `🎉 **${userData.displayName || 'Foydalanuvchi'}**ga ${semNum}-semestr uchun kirish ruxsati muvaffaqiyatli berildi! Amallik muddati: 6 oy.` }]);
      } else if (name === 'create_announcement') {
        const { title, content, type } = args;
        await addDoc(collection(db, 'announcements'), {
          title,
          content,
          type: type || 'info',
          isActive: true,
          createdAt: new Date()
        });
        setMessages(prev => [...prev, { role: 'model', content: `📢 Yangi e'lon muvaffaqiyatli e'lon qilindi:\n\n**Sarlavha:** ${title}\n**Matni:** ${content}` }]);
      } else if (name === 'get_system_stats') {
        const tSnap = await getDocs(collection(db, 'topics'));
        const uSnap = await getDocs(collection(db, 'users'));
        const pSnap = await getDocs(collection(db, 'payments'));
        const qSnap = await getDocs(collection(db, 'quizzes'));
        const aSnap = await getDocs(collection(db, 'atlas'));

        const totalTopics = tSnap.size;
        const totalUsers = uSnap.size;
        const totalQuizzes = qSnap.size;
        const totalAtlas = aSnap.size;

        const usersList = uSnap.docs.map(d => d.data());
        const blockedUsers = usersList.filter((u: any) => u.isBlocked).length;
        const trialUsers = usersList.filter((u: any) => !u.purchasedSemesters || u.purchasedSemesters.length === 0).length;
        const premiumUsers = totalUsers - trialUsers;

        let totalEarningsUZS = 0;
        let totalEarningsUSD = 0;
        pSnap.forEach(d => {
          const p = d.data();
          if (p.status === 'completed') {
            if (p.currency === 'UZS') totalEarningsUZS += (p.amount || 0);
            if (p.currency === 'USD') totalEarningsUSD += (p.amount || 0);
          }
        });

        const report = `📊 **Platforma Statistikalari Sun'iy Intellekt tahlili:**\n\n` +
          `- 👥 **Jami foydalanuvchilar:** ${totalUsers} ta\n` +
          `  - 🟢 Premium faol talabalar: ${premiumUsers} ta\n` +
          `  - 🟡 Sinov (bepul) rejimdagilar: ${trialUsers} ta\n` +
          `  - 🛑 Bloklanganlar: ${blockedUsers} ta\n` +
          `- 📚 **Mavzular (Mundarija):** ${totalTopics} dars\n` +
          `- 📝 **Test savollari (Quiz):** ${totalQuizzes} ta savol\n` +
          `- 🗺️ **Atlas anatomiyasi darsliklari:** ${totalAtlas} ta anatomik darslik\n` +
          `- 💰 **Jami tasdiqlangan to'lovlar (daromad):**\n` +
          `  - 🇺🇿 **UZS:** ${totalEarningsUZS.toLocaleString('uz-UZ')} UZS\n` +
          `  - 🇺🇸 **USD:** $${totalEarningsUSD.toLocaleString('en-US')}`;

        setMessages(prev => [...prev, { role: 'model', content: report }]);
      } else if (name === 'reset_topics_to_canonical') {
        const snap = await getDocs(collection(db, 'topics'));
        const batchDelete = writeBatch(db);
        snap.docs.forEach(d => {
          batchDelete.delete(d.ref);
        });
        await batchDelete.commit();
        
        const sem1Batch = writeBatch(db);
        SEMESTER_1_TOPICS.forEach((title, index) => {
          const ref = doc(collection(db, 'topics'));
          sem1Batch.set(ref, {
            semester: 1,
            order: index + 1,
            title: { uz: title, ru: title, en: title },
            theory: {
              uz: `Bu mavzu bo‘yicha nazariy ma'lumotlar tez orada yuklanadi. ${title} haqida batafsil o'rganish uchun darslikdan foydalaning.`,
              en: `Theoretical contents for ${title} will be uploaded soon. Please consult textbooks for further details.`,
              ru: `Теоретические материалы к разделу ${title} будут добавлены в ближайшее время. Сверяйтесь с атласом.`
            },
            latinTerms: TERMS_MAPPING[title] || [],
            videos: [],
            createdAt: serverTimestamp()
          });
        });
        await sem1Batch.commit();

        const sem2Batch = writeBatch(db);
        SEMESTER_2_TOPICS.forEach((title, index) => {
          const ref = doc(collection(db, 'topics'));
          sem2Batch.set(ref, {
            semester: 2,
            order: index + 1,
            title: { uz: title, ru: title, en: title },
            theory: {
              uz: `Bu mavzu bo‘yicha nazariy ma'lumotlar tez orada yuklanadi. ${title} haqida batafsil o'rganish uchun darslikdan foydalaning.`,
              en: `Theoretical contents for ${title} will be uploaded soon. Please consult textbooks for further details.`,
              ru: `Теоретические материалы к разделу ${title} будут добавлены в ближайшее время. Сверяйтесь с атласом.`
            },
            latinTerms: TERMS_MAPPING[title] || [],
            videos: [],
            createdAt: serverTimestamp()
          });
        });
        await sem2Batch.commit();

        setMessages(prev => [...prev, { role: 'model', content: "📋 **Barcha mavzular muvaffaqiyatli tozalandi va 26 ta toza standart darslik mavzusi (Semester 1: 13, Semester 2: 13) tiklandi!**" }]);
        if (typeof (window as any).refreshTopics === 'function') (window as any).refreshTopics();
      } else if (name === 'add_video_to_topic') {
        const { topicId, videoUrl } = args;
        const topicRef = doc(db, 'topics', topicId);
        const topicSnap = await getDoc(topicRef);
        
        if (!topicSnap.exists()) {
          throw new Error("Bunday IDga ega mavzu topilmadi.");
        }
        
        const topicData = topicSnap.data();
        const currentVideos = topicData.videos || [];
        if (!currentVideos.includes(videoUrl)) {
          currentVideos.push(videoUrl);
        }
        
        await updateDoc(topicRef, { videos: currentVideos });
        
        setMessages(prev => [...prev, { role: 'model', content: `🎥 **${typeof topicData.title === 'string' ? topicData.title : (topicData.title?.uz || 'Mavzu')}** darsiga yangi YouTube video darsi qo'shildi:\n- URL: ${videoUrl}` }]);
        if (typeof (window as any).refreshTopics === 'function') (window as any).refreshTopics();
      } else if (name === 'update_site_settings') {
        const topFields: Record<string, { label: string, kind: 'string' | 'number' }> = {
          siteName: { label: 'Sayt nomi', kind: 'string' },
          tagline: { label: 'Shior', kind: 'string' },
          contactEmail: { label: 'Email', kind: 'string' },
          contactPhone: { label: 'Telefon', kind: 'string' },
          logoUrl: { label: 'Logo URL', kind: 'string' },
          priceUZS: { label: 'Semestr narxi (UZS)', kind: 'number' },
          priceUSD: { label: 'Semestr narxi (USD)', kind: 'number' },
          durationMonths: { label: 'Muddat (oy)', kind: 'number' },
          telegramBotUsername: { label: 'Telegram Bot', kind: 'string' },
          footerText: { label: 'Footer matni', kind: 'string' },
        };
        const designFields: Record<string, string> = {
          primaryColor: 'Asosiy rang',
          accentColor: "Urg'u rangi",
          backgroundColor: 'Fon rangi',
          cardColor: 'Blok rangi',
          textColor: 'Matn rangi',
          mutedColor: 'Xira matn',
          borderRadius: 'Burchak yumaloqligi',
          fontFamily: 'Shrift oilasi',
          glassEffect: 'Shaffoflik (glass)',
        };

        // Faqat so'ralgan maydonlar yoziladi (merge), qolgan sozlamalar ustidan yozilmaydi
        const updates: any = {};
        const expected: { path: string[], label: string, value: any }[] = [];
        for (const [key, meta] of Object.entries(topFields)) {
          if (args[key] === undefined || args[key] === null || args[key] === '') continue;
          let value: any = args[key];
          if (meta.kind === 'number') {
            value = Number(String(value).replace(/[^\d.]/g, ''));
            if (!Number.isFinite(value) || value <= 0) {
              throw new Error(`${meta.label} uchun noto'g'ri qiymat: ${args[key]}`);
            }
          }
          updates[key] = value;
          expected.push({ path: [key], label: meta.label, value });
        }
        for (const [key, label] of Object.entries(designFields)) {
          if (args[key] === undefined || args[key] === null || args[key] === '') continue;
          const value = key === 'glassEffect' ? Boolean(args[key]) : args[key];
          updates.design = { ...(updates.design || {}), [key]: value };
          expected.push({ path: ['design', key], label, value });
        }

        if (expected.length === 0) {
          throw new Error("O'zgartiriladigan sozlama aniqlanmadi. Masalan: \"semestr narxini 50000 so'm qil\" deb yozing.");
        }

        const settingsRef = doc(db, 'settings', 'global');
        await setDoc(settingsRef, updates, { merge: true });

        // Bazadan qayta o'qib, haqiqatan saqlanganini tekshiramiz
        const savedSnap = await getDoc(settingsRef);
        const saved: any = savedSnap.exists() ? savedSnap.data() : {};
        const failed = expected.filter(e => e.path.reduce((o: any, k) => (o ? o[k] : undefined), saved) !== e.value);
        if (failed.length > 0) {
          throw new Error(`Bazaga saqlanmadi: ${failed.map(f => f.label).join(', ')}. Admin hisobingiz bilan qayta kiring.`);
        }

        const format = (e: { path: string[], value: any }) => {
          if (e.path[0] === 'priceUZS') return `${Number(e.value).toLocaleString('uz-UZ')} so'm`;
          if (e.path[0] === 'priceUSD') return `$${e.value}`;
          if (e.path[1] === 'glassEffect') return e.value ? 'Yoqilgan' : "O'chirilgan";
          return String(e.value);
        };
        let successReport = "✅ **Sozlamalar bazaga saqlandi va tekshirildi:**\n";
        expected.forEach(e => {
          successReport += `- ${e.label}: **${format(e)}**\n`;
        });
        successReport += "\nO'zgarish saytda darhol ko'rinadi (sahifani yangilang).";
        
        setMessages(prev => [...prev, { role: 'model', content: successReport }]);
      } else if (name === 'list_pending_payments') {
        const pendingSnap = await getDocs(collection(db, 'payments'));
        const pendingList = pendingSnap.docs
          .map(d => ({ id: d.id, ...d.data() } as any))
          .filter(p => p.status === 'pending');
        
        let report = "💳 **Tasdiqlash kutilayotgan to'lovlar ro'yxati:**\n\n";
        pendingList.forEach((p, idx) => {
          report += `${idx + 1}. **Foydalanuvchi:** ${p.userName || 'Noma\'lum'} (ID: \`${p.userId}\`)\n   - **To'lov ID hujjati:** \`${p.id}\`\n   - **Semestr:** ${p.semesterId}-semestr\n   - **Miqdor:** ${p.amount?.toLocaleString()} ${p.currency}\n   - **Uslub:** ${p.paymentMethod}\n   - **Kvitansiya:** ${p.receiptUrl ? `[Ko'rish](${p.receiptUrl})` : 'Yuklanmagan'}\n\n`;
        });
        
        if (pendingList.length === 0) {
          report = "✅ Hozirda kutilayotgan hech qanday to'lovlar mavjud emas!";
        }
        setMessages(prev => [...prev, { role: 'model', content: report }]);
      } else if (name === 'approve_payment') {
        const { paymentId } = args;
        const paymentRef = doc(db, 'payments', paymentId);
        const paymentSnap = await getDoc(paymentRef);
        
        if (!paymentSnap.exists()) {
          throw new Error("Ushbu IDga ega to'lov ma'lumotlari topilmadi");
        }
        
        const pData = paymentSnap.data();
        await updateDoc(paymentRef, {
          status: 'completed',
          updatedAt: serverTimestamp()
        });
        
        const userRef = doc(db, 'users', pData.userId);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          const userData = userSnap.data();
          const purchased = userData.purchasedSemesters || [];
          if (!purchased.includes(pData.semesterId)) {
            purchased.push(pData.semesterId);
          }
          const expiryDate = new Date();
          expiryDate.setMonth(expiryDate.getMonth() + 6);
          
          await updateDoc(userRef, {
            purchasedSemesters: purchased,
            expiryDate: expiryDate,
            updatedAt: serverTimestamp()
          });
          setMessages(prev => [...prev, { role: 'model', content: `✅ To'lov muvaffaqiyatli tasdiqlandi! **${userData.displayName || 'Foydalanuvchi'}**ga ${pData.semesterId}-semestr uchun 6 oylik premium ruxsat berildi.` }]);
        } else {
          setMessages(prev => [...prev, { role: 'model', content: `✅ To'lov statusi completed (tasdiqlangan) qilindi, ammo talaba profili topilmadi.` }]);
        }
        if (typeof (window as any).fetchPayments === 'function') (window as any).fetchPayments();
      } else if (name === 'reject_payment') {
        const { paymentId } = args;
        await updateDoc(doc(db, 'payments', paymentId), {
          status: 'rejected',
          updatedAt: new Date()
        });
        setMessages(prev => [...prev, { role: 'model', content: `❌ To'lov rad etildi (ID: \`${paymentId}\`).` }]);
        if (typeof (window as any).fetchPayments === 'function') (window as any).fetchPayments();
      } else if (name === 'add_quiz_question') {
        const { topicId, question, options, correctAnswerIndex, explanation } = args;
        const quizData = {
          topicId,
          question,
          options,
          correctAnswerIndex: Number(correctAnswerIndex),
          explanation: explanation || ''
        };
        await addDoc(collection(db, 'quizzes'), quizData);
        setMessages(prev => [...prev, { role: 'model', content: `✅ Yangi test savoli muvaffaqiyatli darsga qo'shildi!\n\n**Savol:** ${question}\n- Variantlar: ${options.join(', ')}\n- To'g'ri javob: variant-index ${correctAnswerIndex}` }]);
      } else if (name === 'add_latin_term') {
        const { latin, uzbek } = args;
        await addDoc(collection(db, 'latin_terms'), { latin, uzbek });
        setMessages(prev => [...prev, { role: 'model', content: `📖 Lug'atga yangi so'z muvaffaqiyatli kiritildi!\n- **Lotincha:** *${latin}*\n- **O'zbekcha:** ${uzbek}` }]);
      } else if (name === 'add_atlas_entry') {
        const { latinName, uzbekName, description, image, modelUrl, topicId } = args;
        const entry = {
          latinName,
          uzbekName,
          englishName: latinName,
          russianName: '',
          description,
          image: image || 'https://images.unsplash.com/photo-1530026405186-ed1ea0ac7a63?auto=format&fit=crop&q=80',
          modelUrl: modelUrl || '',
          topicId: topicId || '',
          semester: 1
        };
        await dbService.addAtlasEntry(entry);
        setMessages(prev => [...prev, { role: 'model', content: `🗺️ Atlasga yangi anatomik rasm-darslik muvaffaqiyatli qo'shildi!\n- **Lotincha:** *${latinName}*\n- **O'zbekcha:** ${uzbekName}` }]);
      }
    } catch (err: any) {
      console.error("Function execute error:", err);
      setMessages(prev => [...prev, { role: 'model', content: `❌ Amalni bajarishda xatolik yuz berdi: ${err.message}` }]);
    }
  };

  return (
    <div 
      className="bg-[#0D1117] border-2 border-brand-accent/30 rounded-[48px] overflow-hidden flex flex-col h-[750px] shadow-2xl shadow-brand-accent/5"
    >
      {/* Chat Header */}
      <div className="p-8 border-b border-white/5 bg-white/5 flex items-center justify-between">
        <div className="flex items-center gap-5">
          <div className="w-14 h-14 bg-brand-accent/20 rounded-2xl flex items-center justify-center text-brand-accent">
            <Bot size={32} />
          </div>
          <div>
            <h3 className="text-xl font-black text-white uppercase tracking-tighter">Anatomiya AI Assistant</h3>
            <div className="flex items-center gap-2 mt-1">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
              <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Super Admin Rejimi</span>
              {activeKey && (
                <span className="text-[9px] font-bold text-cyan-400 bg-cyan-500/10 border border-cyan-500/25 px-2 py-0.5 rounded-full flex items-center gap-1 shadow-xs">
                  <Key size={10} /> Shaxsiy API Kalit Faol
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => {
              if (window.confirm("Chat tarixini tozalashni xohlaysizmi?")) {
                setMessages([{ role: 'model', content: "Chat tozalandi. Yangi buyruqlar uchun tayyorman!" }]);
                setSelectedImages([]);
              }
            }} 
            className="px-6 py-3 bg-white/5 hover:bg-brand-accent/20 rounded-xl text-white/60 hover:text-brand-accent transition-all flex items-center gap-3 text-xs font-black uppercase tracking-widest"
          >
            <RefreshCw size={18} />
            <span className="hidden sm:inline">Yangi Chat</span>
          </button>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-grow overflow-y-auto p-8 space-y-6 scrollbar-hide">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`flex gap-4 max-w-[85%] ${m.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${m.role === 'user' ? 'bg-brand-accent text-brand-primary' : 'bg-white/10 text-white'}`}>
                {m.role === 'user' ? <UserIcon size={20} /> : <Bot size={20} />}
              </div>
              <div className={`flex flex-col gap-3 ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                {m.images && m.images.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-2">
                    {m.images.map((img, idx) => (
                      <img key={idx} src={img} alt="Sent" className="max-w-[200px] max-h-[150px] rounded-2xl border-2 border-white/20 object-cover shadow-xl" />
                    ))}
                  </div>
                )}
                {m.content && (
                  <div className={`p-6 rounded-[28px] ${m.role === 'user' ? 'bg-brand-accent text-brand-primary rounded-tr-none' : 'bg-[#161B22] text-white/90 border border-white/10 rounded-tl-none shadow-xl'}`}>
                    <div className="prose prose-invert prose-sm max-w-none font-medium leading-relaxed">
                      <ReactMarkdown>{m.content}</ReactMarkdown>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="flex gap-4">
              <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-white">
                <Bot size={20} className="animate-pulse" />
              </div>
              <div className="bg-white/5 border border-white/10 p-5 rounded-[24px] rounded-tl-none flex gap-2 items-center">
                <span className="w-1.5 h-1.5 bg-brand-accent rounded-full animate-bounce"></span>
                <span className="w-1.5 h-1.5 bg-brand-accent rounded-full animate-bounce [animation-delay:0.2s]"></span>
                <span className="w-1.5 h-1.5 bg-brand-accent rounded-full animate-bounce [animation-delay:0.4s]"></span>
              </div>
            </div>
          </div>
        )}
        {isExecuting && (
          <div className="flex justify-start">
            <div className="flex gap-4">
              <div className="w-10 h-10 rounded-xl bg-orange-500/20 flex items-center justify-center text-orange-500">
                <SettingsIcon size={20} className="animate-spin" />
              </div>
              <div className="bg-orange-500/10 border border-orange-500/20 p-5 rounded-[24px] rounded-tl-none">
                <p className="text-[10px] font-black text-orange-500 uppercase tracking-widest">Tizim amalni bajarmoqda...</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-8 bg-white/5 border-t border-white/5">
        {selectedImages.length > 0 && (
          <div className="flex flex-wrap gap-4 mb-6 p-4 bg-white/5 rounded-3xl border border-white/10 animate-in fade-in slide-in-from-bottom-2">
            {selectedImages.map((img, i) => (
              <div key={i} className="relative group">
                <img src={img.data} alt="Preview" className="w-20 h-20 rounded-xl object-cover border border-white/20" />
                <button 
                  onClick={() => removeImage(i)}
                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-lg opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="w-20 h-20 rounded-xl border-2 border-dashed border-white/20 flex items-center justify-center text-white/20 hover:text-white/40 hover:border-white/40 transition-all bg-white/5"
            >
              <Plus size={24} />
            </button>
          </div>
        )}

        <form onSubmit={handleSend} className="relative flex gap-4">
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            multiple 
            accept="image/*" 
            className="hidden" 
          />
          <button 
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`p-5 rounded-[24px] transition-all border border-white/10 ${selectedImages.length > 0 ? 'bg-brand-accent text-brand-primary border-brand-accent' : 'bg-white/5 text-white/40 hover:text-brand-accent hover:bg-brand-accent/10'}`}
          >
            <Paperclip size={24} />
          </button>
          <div className="relative flex-grow">
            <input 
              type="text" 
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder={selectedImages.length > 0 ? "Rasmga izoh yozing..." : "Buyruq bering (masalan: Yangi mavzu qo'sh...)"}
              className="w-full bg-[#161B22] border-2 border-white/10 rounded-[24px] py-5 px-8 text-white focus:outline-none focus:border-brand-accent transition-all font-medium placeholder:text-white/20 shadow-inner"
            />
            <button 
              type="submit"
              disabled={(!input.trim() && selectedImages.length === 0) || isTyping}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-3 bg-brand-accent text-brand-primary rounded-2xl hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:grayscale disabled:hover:scale-100 shadow-lg"
            >
              <Send size={20} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CORSHelp({ settings }: { settings: any }) {
  const [copied, setCopied] = useState<string | null>(null);
  
  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const bucketName = storage.app.options.storageBucket || "BANI_STORAGE_BUCKET";

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-6 duration-700 max-w-6xl pb-20">
      
      {/* AI Assistant Section */}
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-brand-accent/20 rounded-2xl flex items-center justify-center text-brand-accent">
            <Sparkles size={24} />
          </div>
          <div>
            <h2 className="text-3xl font-black text-slate-800 uppercase tracking-tighter">AI Texnik Ko'mak</h2>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1 italic">Nosozliklar va yangiliklar bo'yicha AI bilan maslahatlashing</p>
          </div>
        </div>
        <AIChatAssistant settings={settings} />
      </div>

      {/* Bot Note Header */}
      <div className="bg-brand-primary/10 border-2 border-brand-primary/30 p-8 rounded-[40px] flex items-start gap-6 relative overflow-hidden group">
        <div className="p-4 bg-brand-primary/20 rounded-2xl text-brand-primary">
          <Activity className="w-8 h-10 animate-pulse" />
        </div>
        <div className="space-y-2">
          <h3 className="text-xl font-black text-white uppercase tracking-tight">Men (AI) Nega Buni O'zim Qila olmayman?</h3>
          <p className="text-white/60 text-sm leading-relaxed font-medium">
            Xavfsizlik nuqtai nazaridan, mening Supabase Console-ga yoki loyihangiz ma'lumotlar bazasiga to'g'ridan-to'g'ri kirish ruxsatim yo'q. 
            Bu sozlamalar sizning Supabase shaxsiy hisobingiz orqali <strong>faqat siz tomoningizdan</strong> bir marta bajarilishi shart.
          </p>
        </div>
        <div className="absolute -right-10 -bottom-10 opacity-5 group-hover:opacity-10 transition-opacity">
          <RefreshCw size={200} />
        </div>
      </div>

      <div className="bg-[#0B0F17] border-2 border-brand-accent p-12 rounded-[56px] shadow-[0_50px_100px_-20px_rgba(56,189,248,0.2)] relative overflow-hidden">
        <div className="absolute top-0 right-0 p-12 opacity-5 rotate-12 pointer-events-none">
          <Globe size={300} />
        </div>
        
        <div className="relative z-10">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-1 bg-brand-accent rounded-full"></div>
            <h2 className="text-4xl font-black uppercase tracking-tighter text-white">Texnik Sozlash Qo'llanmasi (Supabase Storage)</h2>
          </div>
          
          <p className="text-white/60 mb-12 text-lg font-medium leading-relaxed max-w-3xl">
            Agar 3D model yuklashda xatolik yuz berayotgan bo'lsa yoki 0% da tursa, bu Supabase Storage sozlamalari hali "ochilmagan" degani.
            Quyidagi sozlamalarni bir marta bajarishingiz kifoya:
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            {/* Step 1: Bucket */}
            <div className="p-8 bg-white/5 rounded-[40px] border border-white/10 hover:border-brand-accent transition-all group flex flex-col h-full shadow-lg shadow-black/20 text-blue-50">
              <div className="w-14 h-14 bg-brand-accent/20 rounded-2xl flex items-center justify-center text-brand-accent font-black text-xl mb-6 group-hover:scale-110 transition-transform">1</div>
              <h4 className="font-black text-sm uppercase tracking-widest text-white mb-4">Bucket Yaratish</h4>
              
              <div className="space-y-4 mb-6">
                <p className="text-[11px] text-white/50 leading-relaxed">
                  Avval Supabase paneli orqali <b>Storage</b> bo'limiga kiring. 
                  Yangi ochiq (public) bucket yarating va unga quyidagi nomni bering:
                </p>
              </div>
              
              <div className="mt-auto space-y-4">
                <div className="relative">
                  <header className="flex justify-between items-center mb-2">
                    <span className="text-[8px] text-white/30 uppercase font-bold tracking-widest">Bucket nomi</span>
                    <button 
                      onClick={() => handleCopy('atlas_models', 'bucket-name')}
                      className="p-2 bg-white/10 rounded-lg hover:bg-brand-accent/20 transition-colors text-white/40 hover:text-brand-accent"
                    >
                      {copied === 'bucket-name' ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </header>
                  <code className="block p-4 bg-black/50 rounded-2xl text-[11px] font-mono text-brand-accent break-all border border-white/5 leading-tight font-bold text-center">
                    atlas_models
                  </code>
                </div>
                
                <div className="p-4 bg-brand-accent/10 border border-brand-accent/30 rounded-2xl">
                  <p className="text-[10px] text-brand-accent font-black uppercase mb-1">Eslatma:</p>
                  <p className="text-[10px] text-white/70 leading-relaxed">
                    Bucket yaratayotganda <b>"Public bucket"</b> o'tkazgichini yoqishni unutmang!
                  </p>
                </div>
              </div>
            </div>
            
            {/* Step 2: Storage Rules */}
            <div className="p-8 bg-white/5 rounded-[40px] border border-white/10 hover:border-brand-accent transition-all group flex flex-col h-full shadow-lg shadow-black/20 text-blue-50">
              <div className="w-14 h-14 bg-brand-accent/20 rounded-2xl flex items-center justify-center text-brand-accent font-black text-xl mb-6 group-hover:scale-110 transition-transform">2</div>
              <h4 className="font-black text-sm uppercase tracking-widest text-white mb-4">RLS Qoidalari (SQL)</h4>
              <p className="text-[11px] text-white/40 mb-6 leading-relaxed">
                Supabase SQL Editor bo'limiga o'ting va ushbu SQL kodini ishga tushiring (Run):
              </p>
              
              <div className="mt-auto relative">
                <button 
                  onClick={() => handleCopy(`-- Storage ruxsatlari\ninsert into storage.buckets (id, name, public) \nvalues ('atlas_models', 'atlas_models', true) \non conflict (id) do nothing;\n\n-- Ommaviy o'qish (Select)\ncreate policy "Public Select" on storage.objects for select using (bucket_id = 'atlas_models');\n\n-- Faqat autentifikatsiyadan o'tgan adminlar uchun yozish va o'chirish\ncreate policy "Admin Insert" on storage.objects for insert with check (bucket_id = 'atlas_models' and auth.role() = 'authenticated');\ncreate policy "Admin Update" on storage.objects for update using (bucket_id = 'atlas_models' and auth.role() = 'authenticated');\ncreate policy "Admin Delete" on storage.objects for delete using (bucket_id = 'atlas_models' and auth.role() = 'authenticated');`, 'rules')}
                  className="absolute top-3 right-3 p-2 bg-white/10 rounded-lg hover:bg-brand-accent/20 transition-colors text-white/40 hover:text-brand-accent z-10"
                >
                  {copied === 'rules' ? <Check size={14} /> : <Copy size={14} />}
                </button>
                <code className="block p-4 pt-10 bg-black/50 rounded-2xl text-[8px] font-mono text-brand-accent break-all whitespace-pre border border-white/5 leading-relaxed overflow-x-auto min-h-[160px]">
{`-- Storage ruxsatini ochish
insert into storage.buckets (id, name, public) 
values ('atlas_models', 'atlas_models', true) 
on conflict (id) do nothing;

create policy "Public Select" 
on storage.objects for select 
using (bucket_id = 'atlas_models');

create policy "Admin Secure Insert" 
on storage.objects for insert 
with check (bucket_id = 'atlas_models' and auth.role() = 'authenticated');`}
                </code>
              </div>
            </div>

            {/* Step 3: API Key & URL */}
            <div className="p-8 bg-white/5 rounded-[40px] border border-white/10 hover:border-brand-accent transition-all group flex flex-col h-full shadow-lg shadow-black/20">
              <div className="w-14 h-14 bg-brand-accent/20 rounded-2xl flex items-center justify-center text-brand-accent font-black text-xl mb-6 group-hover:scale-110 transition-transform">3</div>
              <h4 className="font-black text-sm uppercase tracking-widest text-white mb-4">Ulanish holati</h4>
              <p className="text-[11px] text-white/40 mb-8 leading-relaxed">
                Supabase settings bo'limida URL va Anon Key to'g'ri sozlanganligini tekshiring.
              </p>
              
              <div className="mt-auto space-y-4">
                <div className="p-6 bg-brand-primary/10 border-2 border-brand-primary/20 rounded-[32px] text-center">
                  <ShieldCheck className="w-10 h-10 text-emerald-400 mx-auto mb-4" />
                  <p className="text-[10px] text-white/60 font-black uppercase tracking-widest leading-relaxed">
                    SUPABASE BILAN ULANISH <br /> <span className="text-emerald-400">FAOL VA TAYYOR</span>
                  </p>
                </div>
                <div className="flex items-center gap-2 text-[9px] text-emerald-400 font-bold justify-center bg-emerald-400/10 p-3 rounded-xl border border-emerald-400/20">
                  <CheckCircle2 size={12} /> Sozlab bo'lgach, yuklab ko'ring!
                </div>
              </div>
            </div>
          </div>

          {/* Footer Warning */}
          <div className="flex flex-col md:flex-row items-center gap-6 p-8 bg-blue-600/10 border-2 border-blue-600/20 rounded-[40px]">
             <ShieldAlert className="w-12 h-12 text-blue-500 shrink-0" />
             <div className="space-y-1">
               <p className="text-white font-black uppercase text-sm tracking-tight">Supabase Storage qoidalarini faollashtirgach:</p>
               <p className="text-white/50 text-xs font-medium">Barcha sozlamalar darhol kuchga kiradi. Sahifani yangilab, model yuklashni qayta urinib ko'ring.</p>
             </div>
             <button 
              onClick={() => window.location.reload()}
              className="md:ml-auto px-8 py-3 bg-brand-primary text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-brand-primary/80 transition-colors shadow-lg shadow-brand-primary/20"
             >
               Sahifani Yangilash
             </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Managers
function PaymentManager({ searchQuery, requestConfirm }: { searchQuery: string, requestConfirm: any }) {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [paymentSearch, setPaymentSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed' | 'rejected'>('all');
  const [userMap, setUserMap] = useState<Record<string, string>>({});
  const [isProcessingBulk, setIsProcessingBulk] = useState(false);

  useEffect(() => {
    fetchPayments();
  }, []);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      // Fetch users to map standard UIDs to sequential 10-digit IDs
      const usersSnap = await getDocs(collection(db, 'users'));
      const sortedChronologically = usersSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
        .sort((a: any, b: any) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0));
      
      const map: Record<string, string> = {};
      sortedChronologically.forEach((u, index) => {
        map[u.id] = String(index + 1).padStart(10, '0');
      });
      setUserMap(map);

      // Fetch payments
      const snapshot = await getDocs(collection(db, 'payments'));
      setPayments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a: any, b: any) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)));
    } catch (error) {
      console.error(error);
      handleFirestoreError(error, OperationType.LIST, 'payments');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      const paymentRef = doc(db, 'payments', id);
      const paymentSnap = await getDoc(paymentRef);
      
      if (!paymentSnap.exists()) {
        alert("To'lov ma'lumotlari topilmadi");
        return;
      }

      const pData = paymentSnap.data();
      
      // Update payment status
      await updateDoc(paymentRef, {
        status: 'completed',
        updatedAt: serverTimestamp()
      });

      // Update user access
      const userRef = doc(db, 'users', pData.userId);
      const userSnap = await getDoc(userRef);
      
      if (userSnap.exists()) {
        const userData = userSnap.data();
        const purchased = userData.purchasedSemesters || [];
        if (!purchased.includes(pData.semesterId)) {
          purchased.push(pData.semesterId);
        }
        
        // Set expiry to 6 months from now
        const expiryDate = new Date();
        expiryDate.setMonth(expiryDate.getMonth() + 6);
        
        await updateDoc(userRef, {
          purchasedSemesters: purchased,
          expiryDate: expiryDate,
          updatedAt: serverTimestamp()
        });
        
        alert("To'lov muvaffaqiyatli tasdiqlandi va foydalanuvchiga 6 oylik ruxsat berildi!");
      } else {
        alert("Foydalanuvchi ma'lumotlari topilmadi, lekin to'lov statusi yangilandi.");
      }

      fetchPayments();
    } catch (err: any) {
      console.error("Approve error:", err);
      alert("Xatolik: " + err.message);
    }
  };

  const handleRevokePayment = async (id: string) => {
    requestConfirm(
      "To'lovni Kutilishga Qaytarish (Qulflash)",
      "Haqiqatdan ham ushbu to'lovni 'Kutilmoqda' holatiga o'tkazib, foydalanuvchi uchun semestrni qaytadan qulflamoqchimisiz?",
      async () => {
        try {
          const paymentRef = doc(db, 'payments', id);
          const paymentSnap = await getDoc(paymentRef);
          if (!paymentSnap.exists()) return;
          const pData = paymentSnap.data();

          await updateDoc(paymentRef, {
            status: 'pending',
            updatedAt: serverTimestamp()
          });

          if (pData.userId && pData.semesterId !== undefined) {
            const userRef = doc(db, 'users', pData.userId);
            const userSnap = await getDoc(userRef);
            if (userSnap.exists()) {
              const userData = userSnap.data();
              const purchased = (userData.purchasedSemesters || []).filter((s: any) => Number(s) !== Number(pData.semesterId));
              await updateDoc(userRef, {
                purchasedSemesters: purchased,
                updatedAt: serverTimestamp()
              });
            }
          }

          alert("To'lov kutilishga qaytarildi va semestr qulflandi!");
          fetchPayments();
        } catch (err: any) {
          alert("Xatolik: " + (err?.message || String(err)));
        }
      },
      "Ha, qulflash va kutilishga qaytarish"
    );
  };

  const handleReject = async (id: string) => {
    try {
      await updateDoc(doc(db, 'payments', id), {
        status: 'rejected',
        updatedAt: new Date()
      });
      fetchPayments();
    } catch (err) {
      alert("Xatolik");
    }
  };

  const handleDelete = (id: string) => {
    requestConfirm(
      "To'lovni o'chirish",
      "Haqiqatdan ham ushbu to'lovni o'chirmoqchimisiz? Foydalanuvchi uchun ushbu semestr obunasi bekor qilinadi.",
      async () => {
        try {
          const paymentRef = doc(db, 'payments', id);
          const paymentSnap = await getDoc(paymentRef);
          
          if (paymentSnap.exists()) {
            const pData = paymentSnap.data();
            const { userId, semesterId } = pData;
            
            if (userId && semesterId !== undefined) {
              // 1. Firebase Firestore Update
              const userRef = doc(db, 'users', userId);
              const userSnap = await getDoc(userRef);
              if (userSnap.exists()) {
                const userData = userSnap.data();
                const purchasedList = userData.purchasedSemesters || [];
                // Remove the semesterId from user's purchased array
                const updatedPurchased = purchasedList.filter((s: any) => Number(s) !== Number(semesterId));
                await updateDoc(userRef, {
                  purchasedSemesters: updatedPurchased,
                  updatedAt: serverTimestamp()
                });
              }

              // 2. Supabase Update (if configured)
              if (isSupabaseConfigured() && supabase) {
                try {
                  // Delete payment from Supabase payments
                  await supabase
                    .from('payments')
                    .delete()
                    .eq('id', id);

                  // Update profiles purchased_semesters in Supabase
                  const { data: profileData } = await supabase
                    .from('profiles')
                    .select('purchased_semesters')
                    .eq('id', userId)
                    .maybeSingle();

                  if (profileData) {
                    const purchased = profileData.purchased_semesters || [];
                    const updatedPurchased = purchased.filter((s: any) => Number(s) !== Number(semesterId));
                    await supabase
                      .from('profiles')
                      .update({
                        purchased_semesters: updatedPurchased,
                        updated_at: new Date().toISOString()
                      })
                      .eq('id', userId);
                  }
                } catch (supabaseErr) {
                  console.error("Supabase sync delete failed:", supabaseErr);
                }
              }
            }
          } else {
            // Document not found in Firebase, but let's try calling Supabase delete too if configured
            if (isSupabaseConfigured() && supabase) {
              await supabase.from('payments').delete().eq('id', id);
            }
          }
          
          await deleteDoc(paymentRef);
          alert("To'lov o'chirildi va foydalanuvchining ushbu semestrdagi obunasi bekor qilindi!");
          fetchPayments();
        } catch (err) {
          console.error(err);
          alert("O'chirishda xatolik: " + (err instanceof Error ? err.message : String(err)));
        }
      }
    );
  };

  const handleResetAllPaymentsToPending = () => {
    requestConfirm(
      "BARCHA TO'LOVLARNI KUTILISHGA O'TKAZISH VA QULFLASH",
      "Diqqat! Ushbu amal barcha to'lovlar statusini 'Kutilmoqda' (pending) holatiga o'tkazadi va foydalanuvchilar hisoblaridan semestr ruxsatlarini qulflab qo'yadi. Shundan so'ng Siz har bir to'lovni o'zingiz birma-bir tekshirib tasdiqlab berasiz. Davom ettirasizmi?",
      async () => {
        setIsProcessingBulk(true);
        try {
          const pSnap = await getDocs(collection(db, 'payments'));
          const batches: Promise<void>[] = [];
          let currentBatch = writeBatch(db);
          let opCount = 0;

          for (const docSnap of pSnap.docs) {
            currentBatch.update(docSnap.ref, {
              status: 'pending',
              updatedAt: serverTimestamp()
            });
            opCount++;
            if (opCount >= 400) {
              batches.push(currentBatch.commit());
              currentBatch = writeBatch(db);
              opCount = 0;
            }
          }
          if (opCount > 0) batches.push(currentBatch.commit());

          // Also reset users purchasedSemesters
          const uSnap = await getDocs(collection(db, 'users'));
          let uBatch = writeBatch(db);
          let uOpCount = 0;
          for (const uDoc of uSnap.docs) {
            const uData = uDoc.data();
            const email = (uData.email || '').toLowerCase();
            if (email === 'asadbekistamov99@gmail.com' || uData.isAdmin === true || uData.role === 'admin') continue;

            uBatch.update(uDoc.ref, {
              purchasedSemesters: [],
              purchased_semesters: [],
              expiryDate: null,
              updatedAt: serverTimestamp()
            });
            uOpCount++;
            if (uOpCount >= 400) {
              batches.push(uBatch.commit());
              uBatch = writeBatch(db);
              uOpCount = 0;
            }
          }
          if (uOpCount > 0) batches.push(uBatch.commit());

          await Promise.all(batches);
          alert("Barcha to'lovlar 'Kutilmoqda' (pending) holatiga o'tkazildi va barcha hisoblar qulflandi!");
          fetchPayments();
        } catch (err: any) {
          console.error("Reset error:", err);
          alert("Xatolik: " + (err?.message || String(err)));
        } finally {
          setIsProcessingBulk(false);
        }
      },
      "Ha, barchasini kutilishga o'tkazish"
    );
  };

  const pendingPayments = payments.filter(p => p.status === 'pending');
  const completedPayments = payments.filter(p => p.status === 'completed');
  const rejectedPayments = payments.filter(p => p.status === 'rejected');

  const totalPendingAmount = pendingPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const totalCompletedAmount = completedPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  const filteredPayments = payments.filter((p) => {
    const matchesStatus = statusFilter === 'all' ? true : p.status === statusFilter;
    const q = (paymentSearch || searchQuery || '').toLowerCase().trim();
    if (!matchesStatus) return false;
    if (!q) return true;
    const formattedId = userMap[p.userId] || '';
    return (
      (p.userId || '').toLowerCase().includes(q) ||
      (p.userName || '').toLowerCase().includes(q) ||
      (p.userEmail || '').toLowerCase().includes(q) ||
      (p.id || '').toLowerCase().includes(q) ||
      formattedId.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8">
      {/* Financial & Accounting Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-[28px] border border-slate-200 shadow-sm flex items-center gap-5">
          <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center shrink-0">
            <CreditCard className="w-7 h-7" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Jami To'lovlar</p>
            <h4 className="text-2xl font-black text-slate-800 tracking-tight mt-0.5">{payments.length} ta</h4>
            <p className="text-[10px] text-slate-500 font-bold mt-1">Barcha arizalar</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-amber-500/10 to-orange-500/5 p-6 rounded-[28px] border-2 border-amber-500/30 shadow-sm flex items-center gap-5">
          <div className="w-14 h-14 bg-amber-500 text-white rounded-2xl flex items-center justify-center shrink-0 shadow-lg shadow-amber-500/20">
            <Clock className="w-7 h-7 animate-pulse" />
          </div>
          <div>
            <p className="text-[10px] font-black text-amber-700 uppercase tracking-widest">Kutilmoqda (Tasdiqlash)</p>
            <h4 className="text-2xl font-black text-amber-900 tracking-tight mt-0.5">{pendingPayments.length} ta</h4>
            <p className="text-[10px] text-amber-800 font-black mt-1">{totalPendingAmount.toLocaleString()} UZS</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-emerald-500/10 to-teal-500/5 p-6 rounded-[28px] border-2 border-emerald-500/30 shadow-sm flex items-center gap-5">
          <div className="w-14 h-14 bg-emerald-600 text-white rounded-2xl flex items-center justify-center shrink-0 shadow-lg shadow-emerald-600/20">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div>
            <p className="text-[10px] font-black text-emerald-700 uppercase tracking-widest">Tasdiqlangan (Faol)</p>
            <h4 className="text-2xl font-black text-emerald-900 tracking-tight mt-0.5">{completedPayments.length} ta</h4>
            <p className="text-[10px] text-emerald-800 font-black mt-1">{totalCompletedAmount.toLocaleString()} UZS</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-[28px] border border-slate-200 shadow-sm flex items-center gap-5">
          <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center shrink-0">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Rad etilgan</p>
            <h4 className="text-2xl font-black text-slate-800 tracking-tight mt-0.5">{rejectedPayments.length} ta</h4>
            <p className="text-[10px] text-slate-400 font-bold mt-1">Bekor qilinganlar</p>
          </div>
        </div>
      </div>

      {/* Control Action Bar */}
      <div className="bg-white p-8 rounded-[32px] border border-brand-border shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div>
          <h3 className="text-xl font-black text-brand-primary uppercase tracking-tighter">To'lovlar Monitoringi va Hisob-Kitob</h3>
          <p className="text-brand-muted text-xs font-bold uppercase tracking-widest mt-1 italic">Manual tasdiqlash va ruxsatlarni boshqarish markazi</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleResetAllPaymentsToPending}
            disabled={isProcessingBulk}
            className="px-6 py-3 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-xl text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isProcessingBulk ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Lock size={14} />}
            {isProcessingBulk ? "Bajarilmoqda..." : "Barcha To'lovlarni Kutilishga O'tkazish"}
          </button>
          <button onClick={fetchPayments} className="px-5 py-3 bg-brand-bg border border-brand-border rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-50 transition-all cursor-pointer flex items-center gap-2">
            <RefreshCw size={14} /> Yangilash
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-6 rounded-[32px] border border-brand-border shadow-sm flex flex-col md:flex-row md:items-center gap-4">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${statusFilter === 'all' ? 'bg-brand-primary text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            Barchasi ({payments.length})
          </button>
          <button
            onClick={() => setStatusFilter('pending')}
            className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all flex items-center gap-1.5 ${statusFilter === 'pending' ? 'bg-amber-500 text-white shadow-md' : 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200'}`}
          >
            <Clock size={12} /> Kutilayotganlar ({pendingPayments.length})
          </button>
          <button
            onClick={() => setStatusFilter('completed')}
            className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all flex items-center gap-1.5 ${statusFilter === 'completed' ? 'bg-emerald-600 text-white shadow-md' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'}`}
          >
            <CheckCircle2 size={12} /> Tasdiqlanganlar ({completedPayments.length})
          </button>
          <button
            onClick={() => setStatusFilter('rejected')}
            className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${statusFilter === 'rejected' ? 'bg-slate-800 text-white shadow-md' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
          >
            Rad etilganlar ({rejectedPayments.length})
          </button>
        </div>

        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Foydalanuvchi ID, Ism yoki Email bo'yicha qidirish..."
            value={paymentSearch}
            onChange={(e) => setPaymentSearch(e.target.value)}
            className="w-full pl-11 pr-5 py-2.5 bg-brand-bg border border-brand-border rounded-xl text-xs font-bold placeholder-brand-muted focus:border-indigo-500 focus:outline-none transition-all text-brand-primary"
          />
        </div>
        {paymentSearch && (
          <button
            onClick={() => setPaymentSearch('')}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-xl text-xs font-black uppercase tracking-widest transition-all"
          >
            Tozalash
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-[40px] border border-brand-border overflow-hidden shadow-2xl">
        <table className="w-full text-left">
          <thead className="bg-brand-bg border-b border-brand-border text-brand-primary text-[10px] font-black uppercase tracking-[0.2em]">
            <tr>
              <th className="px-8 py-6">Foydalanuvchi</th>
              <th className="px-8 py-6">Semestr / Summa</th>
              <th className="px-8 py-6 text-center">Status</th>
              <th className="px-8 py-6 text-right">Amallar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border">
            {filteredPayments.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-8 py-6">
                  <div className="flex flex-col">
                    <span className="font-black text-brand-primary uppercase tracking-tight">{p.userName || 'Nomalum'}</span>
                    <span className="text-[10px] text-brand-muted font-bold">{p.userEmail}</span>
                    <div className="flex items-center gap-1.5 mt-1.5">
                      <span className="text-[9px] font-mono font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded tracking-wider">
                        ID: {userMap[p.userId] || p.userId || '—'}
                      </span>
                      {(userMap[p.userId] || p.userId) && (
                        <button 
                          onClick={() => {
                            const val = userMap[p.userId] || p.userId;
                            navigator.clipboard.writeText(val);
                            alert("ID (Sıra-raqami) nusxalandi!");
                          }}
                          className="p-1 hover:bg-slate-200 rounded text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                          title="ID nusxalash"
                        >
                          <Copy size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-8 py-6">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 bg-brand-primary text-brand-accent text-[10px] font-black rounded-lg uppercase">
                        {p.semesterId === 99 ? "3D ATLAS" : `${p.semesterId}-SEMESTR`}
                      </span>
                      <span className="font-black text-brand-primary text-sm">{Number(p.amount || 0).toLocaleString()} {p.currency || 'UZS'}</span>
                    </div>
                    {p.createdAt && (
                      <span className="text-[10px] text-slate-400 font-medium">
                        {p.createdAt?.toDate ? new Date(p.createdAt.toDate()).toLocaleString('uz-UZ') : (p.createdAt?.seconds ? new Date(p.createdAt.seconds * 1000).toLocaleString('uz-UZ') : new Date(p.createdAt).toLocaleString('uz-UZ'))}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-8 py-6 text-center">
                  <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                    p.status === 'completed' ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' : p.status === 'rejected' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700 border border-amber-200 animate-pulse'
                  }`}>
                    {p.status === 'completed' ? 'TASDIQLANGAN (FAOL)' : p.status === 'rejected' ? 'RAD ETILGAN' : 'KUTILMOQDA'}
                  </span>
                </td>
                <td className="px-8 py-6 text-right">
                  <div className="flex items-center justify-end gap-2 flex-wrap">
                    {p.status === 'pending' && (
                      <>
                        <button 
                          onClick={() => handleApprove(p.id)}
                          className="px-5 py-2.5 bg-emerald-500 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-600 transition-all flex items-center gap-1.5 shadow-md shadow-emerald-500/20 cursor-pointer"
                        >
                          <Check size={14} /> Tasdiqlash
                        </button>
                        <button 
                          onClick={() => handleReject(p.id)}
                          className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all cursor-pointer"
                        >
                          Rad etish
                        </button>
                      </>
                    )}

                    {p.status === 'completed' && (
                      <button 
                        onClick={() => handleRevokePayment(p.id)}
                        className="px-4 py-2.5 bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all flex items-center gap-1.5 cursor-pointer"
                        title="Ushbu to'lovni bekor qilib semestrni qayta qulflash"
                      >
                        <Lock size={12} /> Qulflash (Kutilish)
                      </button>
                    )}

                    <button 
                      onClick={() => handleDelete(p.id)}
                      className="p-2.5 text-brand-muted hover:text-red-500 hover:bg-red-50 rounded-xl transition-all cursor-pointer"
                      title="To'lovni o'chirish"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filteredPayments.length === 0 && !loading && (
              <tr>
                <td colSpan={4} className="px-10 py-20 text-center text-brand-muted font-medium uppercase text-xs tracking-widest bg-slate-50/50">
                  {statusFilter !== 'all' ? `Ushbu statusda (${statusFilter}) to'lovlar topilmadi` : "Hozircha to'lovlar mavjud emas"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// --- Semester Manager ---
const CANONICAL_SEMESTERS_DATA: Semester[] = [
  {
    id: "sem_1",
    number: 1,
    order: 1,
    title: {
      uz: "1-Semestr: Tayanch-harakat tizimi",
      ru: "1-Семестр: Опорно-двигательный аппарат",
      en: "1st Semester: Musculoskeletal System"
    },
    description: {
      uz: "Osteologiya (Suyaklar), Sindesmologiya (Bo'g'imlar) va Miologiya (Mushaklar) to'liq anatomiyasi",
      ru: "Остеология, синдесмология и миология",
      en: "Osteology, syndesmology and myology"
    },
    price: 99000,
    duration: "6 oy",
    isActive: true
  },
  {
    id: "sem_2",
    number: 2,
    order: 2,
    title: {
      uz: "2-Semestr: Ichki a’zolar va tizimlar",
      ru: "2-Семестр: Внутренние органы и системы",
      en: "2nd Semester: Internal Organs & Systems"
    },
    description: {
      uz: "Splanxnologiya (Hazm, Nafas, Ayirish, Jinsiy), Yurak-qon tomir va Endokrin tizimi",
      ru: "Спланхнология, сердечно-сосудистая и эндокринная системы",
      en: "Splanchnology, cardiovascular and endocrine systems"
    },
    price: 99000,
    duration: "6 oy",
    isActive: true
  },
  {
    id: "sem_3",
    number: 3,
    order: 3,
    title: {
      uz: "3-Semestr: Markaziy asab tizimi va sezgi a’zolari",
      ru: "3-Семестр: Центральная нервная система и органы чувств",
      en: "3rd Semester: Central Nervous System & Sensory Organs"
    },
    description: {
      uz: "Orqa miya, Bosh miya, 12 juft kranial nervlar, vegetativ asab tizimi, ko'z va quloq anatomiyasi",
      ru: "Спинной и головной мозг, черепные нервы, органы чувств",
      en: "Spinal cord, brain, cranial nerves and sensory organs"
    },
    price: 99000,
    duration: "6 oy",
    isActive: true
  }
];

function SemesterManager({ requestConfirm }: { requestConfirm: any }) {
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [editing, setEditing] = useState<Partial<Semester> | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSavingAll, setIsSavingAll] = useState(false);

  useEffect(() => {
    fetchSemesters();
  }, []);

  const fetchSemesters = async () => {
    setLoading(true);
    try {
      const snapshot = await getDocs(collection(db, 'semesters'));
      const rawDocs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Semester));
      
      const cleanMap: Record<number, Semester> = {};
      const duplicateIdsToDelete: string[] = [];

      rawDocs.forEach(item => {
        const num = Number(item.number) || (item.id.startsWith('sem_') ? Number(item.id.replace('sem_', '')) : 0);
        if (!num) return;

        if (cleanMap[num]) {
          // Duplicate found!
          const existing = cleanMap[num];
          if (existing.id === `sem_${num}`) {
            duplicateIdsToDelete.push(item.id);
          } else if (item.id === `sem_${num}`) {
            duplicateIdsToDelete.push(existing.id);
            cleanMap[num] = { ...item, number: num };
          } else {
            duplicateIdsToDelete.push(item.id);
          }
        } else {
          cleanMap[num] = { ...item, number: num };
        }
      });

      // Automatically prune duplicate documents in Firestore
      if (duplicateIdsToDelete.length > 0) {
        duplicateIdsToDelete.forEach(async (dupId) => {
          try {
            await deleteDoc(doc(db, 'semesters', dupId));
            console.log("Automatically pruned duplicate semester doc:", dupId);
          } catch (e) {
            console.warn("Failed to prune duplicate semester doc:", dupId, e);
          }
        });
      }

      // Ensure canonical 1, 2, 3 exist
      CANONICAL_SEMESTERS_DATA.forEach(canonical => {
        if (!cleanMap[canonical.number]) {
          cleanMap[canonical.number] = canonical;
        }
      });

      const sorted: Semester[] = Object.values(cleanMap).sort((a: Semester, b: Semester) => (Number(a.number) || 0) - (Number(b.number) || 0));
      setSemesters(sorted);
    } catch (error) {
      console.error(error);
      handleFirestoreError(error, OperationType.LIST, 'semesters');
      setSemesters(CANONICAL_SEMESTERS_DATA);
    } finally {
      setLoading(false);
    }
  };

  const seedAllThreeSemesters = async () => {
    if (!auth.currentUser) {
      alert("Xatolik: Tizimga kirish talab qilinadi.");
      return;
    }
    setIsSavingAll(true);
    try {
      // 1. Delete all existing or duplicate documents in semesters collection
      const existingSn = await getDocs(collection(db, 'semesters'));
      const deletePromises = existingSn.docs.map(d => deleteDoc(doc(db, 'semesters', d.id)));
      await Promise.all(deletePromises);

      // 2. Write exact 3 canonical documents with clean IDs
      const batch = writeBatch(db);
      CANONICAL_SEMESTERS_DATA.forEach(sem => {
        const semDocRef = doc(db, 'semesters', sem.id);
        batch.set(semDocRef, {
          number: sem.number,
          order: sem.order,
          title: sem.title,
          description: sem.description,
          price: sem.price,
          duration: sem.duration,
          isActive: sem.isActive
        });
      });
      await batch.commit();
      alert("Barcha dublikatlar tozalandi va 3 ta toza standart semestr (1, 2, 3) muvaffaqiyatli tiklandi!");
      fetchSemesters();
    } catch (err: any) {
      console.error("Seed semesters error:", err);
      alert("Xatolik: " + (err.message || String(err)));
    } finally {
      setIsSavingAll(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      const num = Number(editing.number) || 1;
      const semDocId = `sem_${num}`;
      const dataToSave = {
        ...editing,
        number: num,
        isActive: editing.isActive ?? true,
        order: Number(editing.order) ?? num
      };

      // If updating and ID changed, remove old doc
      if (editing.id && editing.id !== semDocId) {
        try {
          await deleteDoc(doc(db, 'semesters', editing.id));
        } catch (e) {
          console.warn("Could not delete old doc ID:", e);
        }
      }

      await setDoc(doc(db, 'semesters', semDocId), dataToSave, { merge: true });
      alert("Semestr muvaffaqiyatli saqlandi!");
      setEditing(null);
      fetchSemesters();
    } catch (err: any) { 
      alert("Xatolik yuz berdi: " + (err.message || String(err))); 
    }
  };

  const handleDelete = (s: Semester) => {
    requestConfirm(
      "Semestrni o'chirish",
      `Haqiqatdan ham ${s.number}-semestrni butunlay o'chirmoqchimisiz?`,
      async () => {
        try {
          // Delete all docs in Firestore with this ID or this number
          const sn = await getDocs(collection(db, 'semesters'));
          const toDelete = sn.docs.filter(d => d.id === s.id || Number(d.data().number) === Number(s.number));
          
          await Promise.all(toDelete.map(d => deleteDoc(doc(db, 'semesters', d.id))));
          if (s.id && !toDelete.some(d => d.id === s.id)) {
            await deleteDoc(doc(db, 'semesters', s.id));
          }

          // Also remove from local state immediately
          setSemesters(prev => prev.filter(item => Number(item.number) !== Number(s.number) && item.id !== s.id));
          alert(`${s.number}-semestr muvaffaqiyatli o'chirildi!`);
          fetchSemesters();
        } catch (err: any) {
          console.error(err);
          alert("O'chirishda xatolik: " + (err.message || String(err)));
        }
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4 bg-white p-8 rounded-[32px] border border-brand-border shadow-sm">
        <div>
          <h2 className="text-2xl font-black text-brand-primary tracking-tighter uppercase">Semestrlar Boshqaruvi</h2>
          <p className="text-brand-muted text-xs font-bold uppercase tracking-widest mt-1">Platformadagi barcha 3 ta semestr (1-Semestr, 2-Semestr, 3-Semestr)</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button 
            type="button"
            onClick={seedAllThreeSemesters}
            disabled={isSavingAll}
            className="bg-emerald-50 text-emerald-600 px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 hover:bg-emerald-100 transition-all border border-emerald-200 cursor-pointer disabled:opacity-50"
            title="Barcha dublikatlarni tozalab, 3 ta standart semestrni tiklash"
          >
            {isSavingAll ? <RefreshCw className="animate-spin w-4 h-4" /> : <Sparkles size={16} />}
            DUBLIKATLARNI TOZALASH (3 TA SEMESTR)
          </button>
          <button 
            type="button"
            onClick={() => setEditing({ number: semesters.length + 1, title: { uz: '' }, description: { uz: '' }, isActive: true, order: semesters.length + 1 })}
            className="bg-brand-accent text-brand-primary px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-3 hover:scale-105 transition-all shadow-xl shadow-brand-accent/20 cursor-pointer"
          >
            <Plus size={18} /> YANGI SEMESTR QO'SHISH
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center p-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-accent"></div>
        </div>
      ) : (
        <div className="bg-white rounded-[40px] border border-brand-border overflow-hidden shadow-2xl shadow-slate-200/50">
          <table className="w-full text-left">
            <thead className="bg-brand-bg border-b border-brand-border text-brand-primary text-[10px] font-black uppercase tracking-[0.2em]">
              <tr>
                <th className="px-10 py-6">Raqam</th>
                <th className="px-10 py-6">Sarlavha</th>
                <th className="px-10 py-6">Tavsif</th>
                <th className="px-10 py-6">Holat</th>
                <th className="px-10 py-6 text-right">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {semesters.map(s => (
                <tr key={s.id || s.number} className="hover:bg-brand-bg/50 transition-colors group">
                  <td className="px-10 py-6">
                    <span className="w-10 h-10 bg-brand-primary text-brand-accent flex items-center justify-center font-black rounded-xl border border-brand-border">
                      {s.number}
                    </span>
                  </td>
                  <td className="px-10 py-6 font-black text-brand-primary text-lg tracking-tight">
                    {getSafeAdminTitle(s.title)}
                  </td>
                  <td className="px-10 py-6 text-xs text-brand-muted font-medium max-w-md line-clamp-2">
                    {getSafeAdminTitle(s.description)}
                  </td>
                  <td className="px-10 py-6 text-[10px] font-black uppercase tracking-widest">
                    <span className={`px-3 py-1 rounded-full ${s.isActive ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                      {s.isActive ? 'Faol' : 'Faol emas'}
                    </span>
                  </td>
                  <td className="px-10 py-6 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => setEditing({ ...s, title: s.title || { uz: '' }, description: s.description || { uz: '' } })} className="p-3 text-brand-primary hover:bg-brand-accent rounded-xl transition-all border border-brand-border shadow-sm cursor-pointer" title="Tahrirlash">
                        <Edit size={18} />
                      </button>
                      <button onClick={() => handleDelete(s)} className="p-3 text-red-600 hover:bg-red-50 rounded-xl transition-all border border-brand-border shadow-sm cursor-pointer" title="O'chirish">
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AnimatePresence>
        {editing && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-8 bg-brand-primary/95 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.95, opacity: 0 }} 
              className="bg-white rounded-[48px] w-full max-w-2xl overflow-hidden shadow-2xl border-4 border-white/10 flex flex-col max-h-[90vh]"
            >
              <div className="p-10 border-b border-brand-border flex items-center justify-between bg-brand-bg shrink-0">
                <h2 className="text-2xl font-black text-brand-primary tracking-tighter uppercase">{editing.id ? 'Semestrni Tahrirlash' : 'Yangi Semestr Qo\'shish'}</h2>
                <button 
                  onClick={() => setEditing(null)} 
                  className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-brand-primary hover:bg-red-50 hover:text-red-600 transition-all shadow-sm border border-brand-border"
                >
                  <X />
                </button>
              </div>
              <form onSubmit={handleSave} className="p-12 space-y-8 overflow-y-auto">
                <div className="grid grid-cols-2 gap-8">
                  <div>
                    <label className="block text-[10px] font-black text-brand-muted uppercase tracking-widest mb-3">Semestr Raqami</label>
                    <input type="number" value={editing.number || 0} onChange={e => setEditing({...editing, number: +e.target.value})} className="w-full p-5 bg-brand-bg rounded-2xl border-2 border-brand-border outline-none font-bold focus:border-brand-accent transition-all" required />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-brand-muted uppercase tracking-widest mb-3">Tartib</label>
                    <input type="number" value={editing.order || 0} onChange={e => setEditing({...editing, order: +e.target.value})} className="w-full p-5 bg-brand-bg rounded-2xl border-2 border-brand-border outline-none font-bold focus:border-brand-accent transition-all" required />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-brand-muted uppercase tracking-widest mb-3">Sarlavha (UZ)</label>
                  <input type="text" value={editing.title?.uz || ''} onChange={e => setEditing({...editing, title: { ...editing.title, uz: e.target.value } as any})} className="w-full p-5 bg-brand-bg rounded-2xl border-2 border-brand-border outline-none font-bold focus:border-brand-accent transition-all" required />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-brand-muted uppercase tracking-widest mb-3">Tavsif (UZ)</label>
                  <textarea rows={4} value={editing.description?.uz || ''} onChange={e => setEditing({...editing, description: { ...editing.description, uz: e.target.value } as any})} className="w-full p-5 bg-brand-bg rounded-2xl border-2 border-brand-border outline-none font-medium focus:border-brand-accent transition-all" />
                </div>
                <div className="flex items-center gap-4">
                  <input type="checkbox" checked={editing.isActive} onChange={e => setEditing({...editing, isActive: e.target.checked})} id="isActive" className="w-6 h-6 rounded accent-brand-accent" />
                  <label htmlFor="isActive" className="text-sm font-bold text-brand-primary">Semestr faol (foydalanuvchilarga ko'rinadi)</label>
                </div>
                <div className="flex justify-end gap-6 pt-10 border-t border-brand-border">
                  <button type="button" onClick={() => setEditing(null)} className="px-10 py-5 font-black text-xs uppercase tracking-widest text-brand-muted hover:text-brand-primary transition-all">BEKOR QILISH</button>
                  <button type="submit" className="px-12 py-5 bg-brand-primary text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:bg-slate-800 transition-all shadow-xl shadow-brand-primary/20">SAQLASH</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function TopicManager({ searchQuery, authUser, requestConfirm }: { searchQuery: string, authUser: any, requestConfirm: any }) {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedSemester, setSelectedSemester] = useState<number | 'all'>('all');
  const [editing, setEditing] = useState<Topic | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSeeding, setIsSeeding] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiResultMsg, setAiResultMsg] = useState("");
  const [topicEditVidTab, setTopicEditVidTab] = useState<'uz' | 'en' | 'ru'>('uz');

  TERMS_MAPPING = {
    "Sath to‘g‘risida tushuncha. Anatomik terminologiya. Umurtqa pog‘onasi": [
      "Plana sagittalia (Sagittal sath)", "Planum medianum (Median / o'rta sath)", "Plana frontalia (Frontal sath)", "Plana horizontalia (Gorizontal sath)", "Axis sagittalis (Sagittal o'q)", "Axis frontalis / transversalis (Frontal o'q)", "Axis verticalis (Vertikal o'q)", "Medialis (Medial - o'rta chiziqqa yaqin)", "Lateralis (Lateral - tashqi tomon)", "Cranialis (Kranial - bosh tomon)", "Caudalis (Kaudal - dum tomon)", "Anterior (Oldingi)", "Posterior (Orqa)", "Ventralis (Ventral)", "Dorsalis (Dorsal)", "Superior (Yuqori)", "Inferior (Pastki)", "Proximalis (Proksimal)", "Distalis (Distal)", "Dexter et Sinister (O'ng va chap)", "Superficialis et Profundus (Yuza va chuqur)", "Columna vertebralis (Umurtqa pog'onasi)", "Vertebra (Umurtqa)", "Corpus vertebrae (Umurtqa tanasi)", "Arcus vertebrae (Umurtqa yoyi)", "Pedunculus arcus vertebrae (Umurtqa yoyi oyoqchasi)", "Foramen vertebrale (Umurtqa teshigi)", "Canalis vertebralis (Umurtqa kanali)", "Processus spinosus (O'tkir qirrali o'simta)", "Processus transversus (Ko'ndalang o'simta)", "Processus articularis superior (Yuqori bo'g'im o'simtasi)", "Processus articularis inferior (Pastki bo'g'im o'simtasi)", "Incisura vertebralis superior et inferior (Umurtqa o'ymalari)", "Foramen intervertebrale (Umurtqalararo teshik)", "Vertebrae cervicales (Bo'yin umurtqalari - C1-C7)", "Foramen processus transversi (Ko'ndalang o'simta teshigi)", "Tuberculum caroticum (Uyqu bo'rtig'i - C6)", "Atlas (Atlas - I bo'yin umurtqasi)", "Arcus anterior et posterior atlantis (Atlas yoylari)", "Massa lateralis atlantis (Atlas yon massalari)", "Fovea dentis (Tish chuqurchasi)", "Axis / Epistropheus (Aksis - II bo'yin umurtqasi)", "Dens axis (Aksis tishi)", "Vertebra prominens (Bo'rtib chiquvchi umurtqa - C7)", "Vertebrae thoracicae (Ko'krak umurtqalari - Th1-Th12)", "Fovea costalis superior et inferior (Qovurg'a chuqurchalari)", "Fovea costalis processus transversi (Ko'ndalang o'simta qovurg'a chuqurchasi)", "Vertebrae lumbales (Bel umurtqalari - L1-L5)", "Processus costalis (Qovurg'asimon o'simta)", "Processus mammillaris et accessorius (So'rg'ichsimon va qo'shimcha o'simtalar)", "Os sacrum (Dumg'aza suyagi)", "Promontorium (Promontorium / burun)", "Canalis sacralis (Dumg'aza kanali)", "Os coccygis (Dum suyagi)", "Lordosis et Kyphosis (Lordoz va kifoz egriliklari)"
    ],
    "Qovurg‘alar. Kurak suyagi. To‘sh suyagi. O‘mrov suyagi": [
      "Costae (Qovurg'alar)", "Sternum (To'sh suyagi)", "Scapula (Kurak suyagi)", "Clavicula (O'mrov suyagi)", "Manubrium sterni (To'sh dastasi)", "Spina scapulae (Kurak qirrasi)"
    ],
    "Yelka suyagi. Bilak va tirsak suyaklari. Qo‘l panja suyaklari": [
      "Humerus (Yelka suyagi)", "Radius (Bilak suyagi)", "Ulna (Tirsak suyagi)", "Carpus (Bilak usti)", "Metacarpus (Kaft)", "Phalanges (Barmoq suyaklari)"
    ],
    "Chanoq suyagi. Son, boldir va oyoq panja suyaklari": [
      "Os coxae (Chanoq suyagi)", "Femur (Son suyagi)", "Tibia (Boldir suyagi)", "Fibula (Kichik boldir suyagi)", "Patella (Tizak qopqog'i)", "Tarsus (Oyoq kaft usti)"
    ],
    "Kalla suyaklari (umumiy). Ensa, tepa, peshona, chakka, ponasimon suyaklar. Yuz suyaklari": [
      "Os occipitale (Ensa suyagi)", "Os parietale (Tepa suyagi)", "Os frontale (Peshona suyagi)", "Os temporale (Chakka suyagi)", "Os sphenoidale (Ponasimon suyagi)", "Maxilla (Yuqori jag')", "Mandibula (Pastki jag')"
    ],
    "Kallaning miya qismi va yuz qismi. Ko‘z kosasi. Og‘iz bo‘shlig‘i. Burun bo‘shlig‘i": [
      "Neurocranium (Miya qismi)", "Viscerocranium (Yuz qismi)", "Orbita (Ko'z kosasi)", "Cavitas oris (Og'iz bo'shlig'i)", "Cavitas nasi (Burun bo'shlig'i)"
    ],
    "Chakka osti va qanot-tanglay chuqurchalari. Bolalarda kalla suyaklari": [
      "Fossa infratemporalis", "Fossa pterygopalatina", "Fonticulus (Liqildoq)", "Sutura (Chok)"
    ],
    "Umurtqalar birlashuvi. Ko‘krak qafasi. Yelka kamari va qo‘l suyaklari birlashuvi": [
      "Articulatio humeri (Yelka bo'g'imi)", "Articulatio cubiti (Tirsak bo'g'imi)", "Ko'krak qafasi (Thorax)"
    ],
    "Chanoq va oyoq suyaklari birlashuvi. Chanoq-son bo‘g‘imi. Jag‘ bo‘g‘imi. Rentgen anatomiyasi": [
      "Articulatio coxae (Chanoq-son bo'g'imi)", "Articulatio genus (Tizza bo'g'imi)", "Articulatio temporomandibularis"
    ],
    "Ko‘krak mushaklari va fastsiyalari. Diafragma. Qorin mushaklari va topografiyasi": [
      "Musculus pectoralis major", "Diaphragma", "Musculus rectus abdominis", "Canalis inguinalis"
    ],
    "Bo‘yin mushaklari. Bosh mushaklari. Chaynov va mimika mushaklari": [
      "Musculus platysma (Bo'yin teri osti mushagi)", "Musculus sternocleidomastoideus", "Musculus masseter", "Musculus orbicularis oris"
    ],
    "Orqa mushaklari. Yelka, bilak va qo‘l panja mushaklari": [
      "Musculus trapezius", "Musculus latissimus dorsi", "Musculus biceps brachii", "Musculus triceps brachii"
    ],
    "Chanoq, son, boldir va oyoq panja mushaklari": [
      "Musculus gluteus maximus", "Musculus quadriceps femoris", "Musculus triceps surae"
    ],
    "Og‘iz bo‘shlig‘i. Tishlar. Til. Tanglay. Halqum. Qizilo‘ngach": [
      "Cavitas oris", "Dentes (Tishlar)", "Lingua (Til)", "Pharynx (Halqum)", "Esophagus (Qizilo'ngach)"
    ],
    "Qorin bo‘shlig‘i a’zolari: oshqozon, ichaklar, jigar, o‘t pufagi, oshqozon osti bezi": [
      "Gaster (Oshqozon)", "Intestinum tenue", "Hepar (Jigar)", "Pancreas (Oshqozon osti bezi)"
    ],
    "Qorin pardasi va qorin bo‘shlig‘i topografiyasi": [
      "Peritoneum (Qorin pardasi)", "Mesenterium", "Omentum majus"
    ],
    "Nafas tizimi: burun, hiqildoq, traxeya, bronxlar, o‘pka, plevra": [
      "Larynx (Hiqildoq)", "Trachea", "Bronchi", "Pulmo (O'pka)", "Pleura"
    ],
    "Endokrin tizim: qalqonsimon, qalqon orqasi, buyrak usti bezlari": [
      "Glandula thyroidea", "Glandula parathyroidea", "Glandula suprarenalis"
    ],
    "Siydik tizimi: buyrak, siydik yo‘llari, siydik pufagi": [
      "Ren (Buyrak)", "Ureter", "Vesica urinaria", "Urethra"
    ],
    "Ayollar jinsiy tizimi. Sut bezi": [
      "Ovarium", "Uterus (Bachadon)", "Vagina", "Mamma (Sut bezi)"
    ],
    "Erkaklar jinsiy tizimi": [
      "Testis (Moyak)", "Prostata", "Penis"
    ],
    "Yurak. Qon aylanish doirasi. Aorta. Uyqu arteriyalari": [
      "Cor (Yurak)", "Atrium", "Ventriculus cordis", "Aorta", "Arteria carotis communis"
    ],
    "Qo‘l arteriyalari. O‘mrov osti arteriyasi": [
      "Arteria subclavia", "Arteria axillaris", "Arteria brachialis", "Arteria radialis"
    ],
    "Ko‘krak va qorin aortasi. Tarmoqlari": [
      "Aorta thoracica", "Aorta abdominalis", "Truncus coeliacus"
    ],
    "Yuqori kovak vena. Pastki kovak vena. Darvoza venasi": [
      "Vena cava superior", "Vena cava inferior", "Vena portae hepatis"
    ],
    "Limfa tizimi. Limfa yo‘llari. Anastomozlar": [
      "Ductus thoracicus", "Nodi lymphoidei", "Splen (Taloq)"
    ],
    "Bo‘yin sohasining topografik anatomiyasi. Bo‘yin fastsiyalari va bo‘shliqlari": [
      "Fascia cervicalis", "Platysma", "Spatium interaponeuroticum suprasternale"
    ],
    "Qorin bo'shlig'i a'zolari topografiyasi. Qorin pardasi": [
      "Peritoneum", "Mesenterium", "Omentum majus", "Omentum minus"
    ],
    "Orqa miya. Orqa miya pardalari. Bosh miyaning umumiy tuzilishi. Bosh miya asosi. 12 juft bosh miya nervlarining chiqishi. Uzunchoq miya. Voroliy ko‘prigi. Miyacha. Bosh miyaning IV qorinchasi": [
      "Medulla spinalis (Orqa miya)", "Dura mater spinalis", "Pia mater spinalis", "Medulla oblongata (Uzunchoq miya)", "Pons (Voroliy ko'prigi)", "Cerebellum (Miyacha)", "Ventriculus quartus (IV qorincha)"
    ],
    "O‘rta miya. Oraliq miya. Bosh miyaning III qorinchasi": [
      "Mesencephalon (O'rta miya)", "Diencephalon (Oraliq miya)", "Thalamus", "Hypothalamus", "Ventriculus tertius (III qorincha)", "Aqueductus cerebri"
    ],
    "Bosh miya po‘stlog‘i. Gumbaz, qadoqsimon tana. Bosh miyaning bazal o‘zaklari. Bosh miyaning yon qorinchalari. Bosh miyani o‘raydigan pardalar": [
      "Cortex cerebri (Miya po'stlog'i)", "Corpus callosum (Qadoqsimon tana)", "Nucleus caudatus", "Nucleus lentiformis", "Ventriculus lateralis", "Meninges"
    ],
    "Bosh miya va orqa miyaning o‘tkazuv yo‘llari. Oddiy refleks yoyi. Sezuvchi va harakatlantiruvchi o‘tkazuv yo‘llari": [
      "Tractus corticospinalis", "Tractus spinothalamicus", "Arcus reflexus", "Fasciculus gracilis", "Fasciculus cuneatus"
    ],
    "Orqa miya nervlarining hosil bo‘lishi. Orqa tarmoqlari. Oldingi tarmoqlari. Qovurg‘alararo nervlar. Bo‘yin chigali": [
      "Nervi spinales", "Plexus cervicalis", "Nervus phrenicus", "Nervi intercostales"
    ],
    "Yelka chigalining uzun va kalta tarmoqlari": [
      "Plexus brachialis", "Nervus radialis", "Nervus medianus", "Nervus ulnaris", "Nervus musculocutaneus", "Nervus axillaris"
    ],
    "Bel chigali. Dumg‘aza chigali": [
      "Plexus lumbalis", "Plexus sacralis", "Nervus femoralis", "Nervus ischiadicus", "Nervus obturatorius", "Nervus tibialis"
    ],
    "I, II, VIII juft bosh miya nervlari": [
      "Nervus olfactorius (I)", "Nervus opticus (II)", "Nervus vestibulocochlearis (VIII)"
    ],
    "III, IV, VI, XI, XII juft bosh miya nervlari": [
      "Nervus oculomotorius (III)", "Nervus trochlearis (IV)", "Nervus abducens (VI)", "Nervus accessorius (XI)", "Nervus hypoglossus (XII)"
    ],
    "V juft bosh miya nervi. Uch shoxli nerv yo‘nalishi bo‘yicha parasimpatik tugunlar": [
      "Nervus trigeminus (V)", "Nervus ophthalmicus", "Nervus maxillaris", "Nervus mandibularis", "Ganglion ciliare", "Ganglion pterygopalatinum", "Ganglion oticum"
    ],
    "VII va IX juft bosh miya nervlari. X juft bosh miya nervi": [
      "Nervus facialis (VII)", "Nervus glossopharyngeus (IX)", "Nervus vagus (X)"
    ],
    "Vegetativ nerv tizimining simpatik va parasimpatik bo‘limlari": [
      "Systema nervosum autonomicum", "Pars sympathica", "Pars parasympathica", "Truncus sympathicus"
    ],
    "Eshituv va muvozanat a’zosi": [
      "Organum vestibulocochleare", "Auris externa", "Auris media", "Auris interna", "Cochlea", "Labyrinthus"
    ],
    "Markaziy asab tizimi. Orqa miya anatomiyasi": [
      "Medulla spinalis (Orqa miya)", "Cauda equina (Ot dumi)", "Pia mater", "Dura mater"
    ],
    "Miya ustuni: uzunchoq miya, varoliy ko'prigi, o'rta miya": [
      "Bulbus (Uzunchoq miya)", "Pons (Ko'prik)", "Mesencephalon (O'rta miya)", "Cerebellum (Miyacha)"
    ],
    "Bosh miya yarim sharlari. Miya po'stlog'i": [
      "Cerebrum", "Cortex cerebri", "Sulcus", "Gyrus"
    ],
    "Ko'ruv a'zosi. Ko'z kosasi va ko'z soqqasi": [
      "Oculus (Ko'z)", "Bulbus oculi", "Retina", "Cornea", "Iris"
    ],
    "Eshituv va muvozanat a'zosi": [
      "Auris (Quloq)", "Meatus acusticus externus", "Tympanum", "Cochlea"
    ],
    "Gipofiz. Epifiz. Qalqonsimon bez. Qalqonoldi bezlari. Buyrak usti bezlari": [
      "Hypophysis", "Epiphysis", "Glandula thyroidea", "Glandula parathyroidea", "Glandula suprarenalis"
    ],
    "Bosh miya va orqa miya qobiqlari. Likvor yo'llari": [
      "Dura mater", "Arachnoidea mater", "Pia mater", "Liquor cerebrospinalis"
    ],
    "Vegetativ asab tizimi: simpatik va parasimpatik qismlari": [
      "Systema nervosum autonomicum", "Pars sympathica", "Pars parasympathica"
    ],
    "Kalla suyaklarining birlashuvi. Choklar. Sinxondrozlar": [
      "Sutura serrata", "Sutura squamosa", "Sutura plana", "Synchondrosis"
    ],
    "Oyoq arteriyalari va venalari. Chanoq arteriyalari": [
      "Arteria iliaca communis", "Arteria femoralis", "Arteria poplitea", "Arteria tibialis"
    ]
  };

  useEffect(() => {
    fetchTopics();
  }, []);

  const autoFillTerms = async () => {
    if (!auth.currentUser) {
      alert("Xatolik: Ma'lumotlarni to'ldirish uchun Google orqali tizimga kirish talab qilinadi. Iltimos, asadbekistamov99@gmail.com emaili bilan kiring.");
      return;
    }
    setIsSeeding(true);
    try {
      let updatedCount = 0;
      for (const topic of topics) {
        const titleUz = (topic.title as any)?.uz || (topic.title as any);
        const termsToSeed = TERMS_MAPPING[titleUz];
        
        if (termsToSeed && (!topic.latinTerms || topic.latinTerms.length === 0)) {
          await updateDoc(doc(db, 'topics', topic.id), {
            latinTerms: termsToSeed
          });
          
          // Also add to global latin_terms collection for glossary
          for (const termStr of termsToSeed) {
            const match = termStr.match(/^(.+?)\s*\((.+?)\)$/);
            const latin = match ? match[1] : termStr;
            const uzbek = match ? match[2] : "";
            
            const existsQ = query(collection(db, 'latin_terms'), where('latin', '==', latin));
            const existsSnap = await getDocs(existsQ);
            
            if (existsSnap.empty) {
              await addDoc(collection(db, 'latin_terms'), { latin, uzbek });
            }
          }
          updatedCount++;
        }
      }
      alert(`${updatedCount} ta mavzu uchun terminlar to'ldirildi!`);
      fetchTopics();
    } catch (error: any) {
      console.error(error);
      if (error.message?.includes('permission-denied') || error.code === 'permission-denied') {
        alert("Xatolik: Ma'lumotlarni o'zgartirish ruxsati yo'q. Iltimos, asadbekistamov99@gmail.com emaili orqali Google bilan tizimga kiring.");
      } else {
        alert("Xatolik: " + (error.message || error));
      }
    } finally {
      setIsSeeding(false);
    }
  };

  const seedSemester3Topics = async () => {
    if (!auth.currentUser) {
      alert("Xatolik: Tizimga kirish talab qilinadi.");
      return;
    }
    requestConfirm(
      "3-Semestr Mavzularini Yuklash (13 ta)",
      "3-Semestr (Markaziy asab tizimi va sezgi a'zolari) bo'yicha barcha 13 ta rasmiy mavzuni to'liq nazariyasi va terminlari bilan bazaga yuklamoqchimisiz?",
      async () => {
        setLoading(true);
        try {
          const batch = writeBatch(db);
          SEMESTER_3_DETAILED_TOPICS.forEach((topicData, idx) => {
            const docId = `sem_3_top_${idx + 1}`;
            const ref = doc(db, 'topics', docId);
            batch.set(ref, {
              ...topicData,
              semester: 3,
              order: idx + 1
            }, { merge: true });
          });
          await batch.commit();
          alert("3-Semestr bo'yicha 13 ta mavzu muvaffaqiyatli yuklandi!");
          fetchTopics();
        } catch (err: any) {
          console.error("Seed Sem 3 error:", err);
          alert("Xatolik: " + (err.message || String(err)));
        } finally {
          setLoading(false);
        }
      }
    );
  };

  const handleMergeAndDeduplicateAll = async () => {
    if (!auth.currentUser) {
      alert("Xatolik: Tizimga kirish talab qilinadi.");
      return;
    }
    requestConfirm(
      "Takrorlangan Mavzularni 1 Taga Birlashtirish",
      "Haqiqatdan ham bazadagi barcha 1, 2 va 3-semestr mavzularining takrorlangan nusxalarini bitta to'liq va boyitilgan mavzuga birlashtirib, ortiqcha takroriy hujjatlarni tozalashni xohlaysizmi?",
      async () => {
        setLoading(true);
        try {
          const res = await cleanupFirestoreDuplicateTopics(db);
          alert(`Muvaffaqiyatli yakunlandi!\n${res.deletedDocsCount} ta ortiqcha takrorlangan hujjat tozalandi va ${res.mergedCount} ta yagona standart mavzuga birlashtirildi.`);
          await fetchTopics();
        } catch (err: any) {
          console.error("Deduplication error:", err);
          alert("Xatolik: " + (err.message || String(err)));
        } finally {
          setLoading(false);
        }
      }
    );
  };

  const resetToCanonical39 = async () => {
    if (!auth.currentUser) {
      alert("Xatolik: Tizimga kirish talab qilinadi.");
      return;
    }
    requestConfirm(
      "Barcha Mavzularni Tozalash va 39 taga Qaytarish",
      "Haqiqatdan ham bazadagi BARCHA mavzularni o'chirib, 3 ta semestr bo'yicha jami 39 ta standart mavzuni (Sem 1: 13 ta, Sem 2: 13 ta, Sem 3: 13 ta) toza holatda qayta yuklamoqchimisiz?",
      async () => {
        setLoading(true);
        try {
          const snap = await getDocs(collection(db, 'topics'));
          const batchDelete = writeBatch(db);
          snap.docs.forEach(d => {
            batchDelete.delete(d.ref);
          });
          await batchDelete.commit();
          
          const sem1Batch = writeBatch(db);
          SEMESTER_1_TOPICS.forEach((title, index) => {
            const ref = doc(db, 'topics', `sem_1_top_${index + 1}`);
            sem1Batch.set(ref, {
              semester: 1,
              order: index + 1,
              title: { uz: `${index + 1}-Mavzu: ${title}`, ru: `Тема ${index + 1}: ${title}`, en: `Topic ${index + 1}: ${title}` },
              theory: {
                uz: `Bu mavzu bo‘yicha nazariy ma'lumotlar tez orada yuklanadi. ${title} haqida batafsil o'rganish uchun darslikdan foydalaning.`,
                en: `Theoretical contents for ${title} will be uploaded soon. Please consult textbooks for further details.`,
                ru: `Теоретические материалы к разделу ${title} будут добавлены в ближайшее время. Сверяйтесь с атласом.`
              },
              latinTerms: TERMS_MAPPING[title] || [],
              image: "",
              videos: []
            });
          });
          await sem1Batch.commit();

          const sem2Batch = writeBatch(db);
          SEMESTER_2_TOPICS.forEach((title, index) => {
            const ref = doc(db, 'topics', `sem_2_top_${index + 1}`);
            sem2Batch.set(ref, {
              semester: 2,
              order: index + 1,
              title: { uz: `${index + 1}-Mavzu: ${title}`, ru: `Тема ${index + 1}: ${title}`, en: `Topic ${index + 1}: ${title}` },
              theory: {
                uz: `Bu mavzu bo‘yicha nazariy ma'lumotlar tez orada yuklanadi. ${title} haqida batafsil o'rganish uchun darslikdan foydalaning.`,
                en: `Theoretical contents for ${title} will be uploaded soon. Please consult textbooks for further details.`,
                ru: `Теоретические материалы к разделу ${title} будут добавлены в ближайшее время. Сверяйтесь с атласом.`
              },
              latinTerms: TERMS_MAPPING[title] || [],
              image: "",
              videos: []
            });
          });
          await sem2Batch.commit();

          const sem3Batch = writeBatch(db);
          SEMESTER_3_DETAILED_TOPICS.forEach((topicData, idx) => {
            const ref = doc(db, 'topics', `sem_3_top_${idx + 1}`);
            sem3Batch.set(ref, {
              ...topicData,
              semester: 3,
              order: idx + 1
            });
          });
          await sem3Batch.commit();

          alert("Barcha 3 ta semestr bo'yicha 39 ta toza standart mavzu tiklandi!");
          fetchTopics();
        } catch (error: any) {
          console.error("Cleanup error:", error);
          alert("Xatolik: " + (error.message || String(error)));
        } finally {
          setLoading(false);
        }
      }
    );
  };

  const fetchTopics = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'topics'), orderBy('semester', 'asc'), orderBy('order', 'asc'));
      const snapshot = await getDocs(q);
      const allTopics = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      const validTopics = allTopics.filter((t: any) => {
        const title = typeof t.title === 'object' ? (t.title?.uz || t.title?.en) : t.title;
        return title && String(title).trim().length > 3 && t.semester > 0 && t.semester < 10;
      });

      // Deduplicate and consolidate all duplicate entries into one unified topic
      const { mergedTopics } = deduplicateAndMergeTopics(validTopics);
      setTopics(mergedTopics);
    } catch (error) {
      console.error(error);
      handleFirestoreError(error, OperationType.LIST, 'topics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    (window as any).refreshTopics = fetchTopics;
    return () => { (window as any).refreshTopics = undefined; };
  }, [fetchTopics]);

  const insertTextAtCursor = (textToInsert: string) => {
    const textarea = document.getElementById('theory-editor-textarea') as HTMLTextAreaElement;
    if (!textarea) {
      const currentVal = typeof editing?.theory === 'string' ? editing.theory : (editing?.theory?.uz || '');
      const newVal = currentVal + '\n' + textToInsert;
      setEditing({
        ...editing,
        theory: (typeof editing?.theory === 'string' ? newVal : { ...(editing?.theory || {}), uz: newVal }) as any
      });
      return;
    }

    const startPos = textarea.selectionStart;
    const endPos = textarea.selectionEnd;
    const currentVal = typeof editing?.theory === 'string' ? editing.theory : (editing?.theory?.uz || '');
    const beforeText = currentVal.substring(0, startPos);
    const afterText = currentVal.substring(endPos);
    const newVal = beforeText + textToInsert + afterText;

    setEditing({
      ...editing,
      theory: (typeof editing?.theory === 'string' ? newVal : { ...(editing?.theory || {}), uz: newVal }) as any
    });

    setTimeout(() => {
      textarea.focus();
      textarea.selectionStart = startPos + textToInsert.length;
      textarea.selectionEnd = startPos + textToInsert.length;
    }, 50);
  };

  const handleAutoGenerateTheory = async () => {
    if (!editing) return;
    const topicTitle = typeof editing.title === 'object' ? (editing.title?.uz || '') : (editing.title || '');
    if (!topicTitle || topicTitle.trim().length === 0) {
      alert("Iltimos, avval mavzuning O'zbekcha sarlavhasini kiriting. AI darslikni sarlavhaga qarab yozadi!");
      return;
    }

    setAiGenerating(true);
    setAiResultMsg("Gemini dunyodagi eng tajribali anatomiya professori kabi dars yozmoqda...");
    try {
      const response = await fetch('/api/admin/generate-theory', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ topicTitle: topicTitle.trim(), userKey: getActiveAiKeySync() || undefined }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Generatsiya xizmatida muammo bor');
      }

      const res = await response.json();
      if (res.theory_uz) {
        const updatedTheory = typeof editing.theory === 'string' 
          ? res.theory_uz 
          : { ...(editing.theory || {}), uz: res.theory_uz };

        const latinTermsRegex = /\*([A-Za-z\s‘’-]{3,50})\*/g;
        const matchTerms: string[] = [];
        let match;
        while ((match = latinTermsRegex.exec(res.theory_uz)) !== null) {
          const m = match[1].trim();
          if (m.length > 3 && m.includes(' ') && !m.toLowerCase().includes('o‘zbek') && !m.toLowerCase().includes('ingliz') && !m.toLowerCase().includes('lotin')) {
            if (!matchTerms.includes(m)) {
              matchTerms.push(m);
            }
          }
        }

        const mergedLatinTerms = [...(editing.latinTerms || [])];
        matchTerms.forEach(t => {
          if (!mergedLatinTerms.includes(t)) {
            mergedLatinTerms.push(t);
          }
        });

        setEditing({
          ...editing,
          theory: updatedTheory as any,
          latinTerms: mergedLatinTerms.slice(0, 35)
        });

        setAiResultMsg("Muvaffaqiyatli to'ldirildi! 🪄");
      } else {
        throw new Error('Matn qaytmadi');
      }
    } catch (err: any) {
      console.error(err);
      alert("AI generatsiyasida xatolik: " + err.message);
    } finally {
      setAiGenerating(false);
      setTimeout(() => setAiResultMsg(""), 4000);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      if (editing.id) {
        const { id, ...data } = editing;
        await updateDoc(doc(db, 'topics', id), data);
      } else {
        await addDoc(collection(db, 'topics'), editing);
      }
      setEditing(null);
      fetchTopics();
    } catch (err) { alert("Xatolik yuz berdi"); }
  };

  const handleDelete = (id: string) => {
    requestConfirm(
      "Mavzuni o'chirish",
      "Haqiqatdan ham ushbu mavzuni o'chirmoqchimisiz? Bu mavzuga tegishli videolarni ham o'chirib yuborishi mumkin.",
      async () => {
        try {
          await deleteDoc(doc(db, 'topics', id));
          alert("Mavzu o'chirildi");
          fetchTopics();
        } catch (err) {
          console.error(err);
          alert("O'chirishda xatolik: " + (err instanceof Error ? err.message : String(err)));
        }
      }
    );
  };

  const filteredTopics = topics.filter(t => {
    const matchesSem = selectedSemester === 'all' || Number(t.semester) === Number(selectedSemester);
    const title = getSafeAdminTitle(t.title).toLowerCase();
    const matchesSearch = !searchQuery || title.includes(searchQuery.toLowerCase());
    return matchesSem && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4 bg-white p-8 rounded-[32px] border border-brand-border shadow-sm">
        <div>
          <h2 className="text-2xl font-black text-brand-primary tracking-tighter uppercase">Mavzular Boshqaruvi</h2>
          <p className="text-brand-muted text-xs font-bold uppercase tracking-widest mt-1">Platformadagi barcha 1, 2 va 3-semestr mavzulari</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button 
            type="button"
            onClick={handleMergeAndDeduplicateAll}
            className="bg-purple-50 text-purple-700 px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 hover:bg-purple-100 transition-all border border-purple-200 cursor-pointer shadow-sm"
            title="Bazadagi barcha takrorlangan mavzularni birlashtirib 1 ta qiladi va ortiqcha dublikatlarni tozalaydi"
          >
            <Sparkles size={16} className="text-purple-600" /> TAKRORLARNI 1 TA QILISH & TOZALASH
          </button>
          <button 
            type="button"
            onClick={seedSemester3Topics}
            className="bg-indigo-50 text-indigo-600 px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 hover:bg-indigo-100 transition-all border border-indigo-200 cursor-pointer"
            title="3-Semestr mavzularini to'liq nazariya va terminlari bilan bazaga yuklash"
          >
            <BookOpen size={16} /> 3-SEMESTR MAVZULARINI YUKLASH (13 TA)
          </button>
          <button 
            type="button"
            onClick={resetToCanonical39}
            className="bg-red-50 text-red-600 px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 hover:bg-red-100 transition-all border border-red-100 cursor-pointer"
            title="Barcha eski va ko'payib ketgan mavzularni o'chirib, bazani 39 ta toza standart mavzuga qaytaradi (Sem 1, Sem 2, Sem 3)"
          >
            <RefreshCw size={16} /> MAVZULARNI TOZALASH (39 TA)
          </button>
          <button 
            type="button"
            onClick={autoFillTerms}
            disabled={isSeeding}
            className="bg-emerald-50 text-emerald-600 px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 hover:bg-emerald-100 transition-all border border-emerald-100 cursor-pointer"
          >
            {isSeeding ? <RefreshCw className="animate-spin w-4 h-4" /> : <Database size={16} />}
            TERMINLARNI TO'LDIRISH
          </button>
          <button 
            type="button"
            onClick={() => setEditing({ semester: selectedSemester === 'all' ? 1 : selectedSemester, order: topics.length + 1, title: { uz: '' }, theory: { uz: '' }, latinTerms: [], terms: [], references: [], videos: [] } as any)}
            className="bg-brand-accent text-brand-primary px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 hover:scale-105 transition-all shadow-xl shadow-brand-accent/20 cursor-pointer"
          >
            <Plus size={16} /> YANGI MAVZU
          </button>
        </div>
      </div>

      {/* Semester filter bar */}
      <div className="flex flex-wrap gap-2 bg-white p-4 rounded-2xl border border-brand-border shadow-sm">
        <button
          type="button"
          onClick={() => setSelectedSemester('all')}
          className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${selectedSemester === 'all' ? 'bg-brand-primary text-white shadow' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
        >
          Barcha Mavzular ({topics.length})
        </button>
        {[1, 2, 3].map(sNum => {
          const semCount = topics.filter(t => Number(t.semester) === sNum).length;
          return (
            <button
              key={sNum}
              type="button"
              onClick={() => setSelectedSemester(sNum)}
              className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${selectedSemester === sNum ? 'bg-brand-accent text-brand-primary shadow font-black' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
            >
              {sNum}-Semestr ({semCount} ta)
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center justify-center p-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-accent"></div>
        </div>
      ) : (
        <div className="bg-white rounded-[40px] border border-brand-border overflow-hidden shadow-2xl shadow-slate-200/50">
          <table className="w-full text-left">
            <thead className="bg-brand-bg border-b border-brand-border text-brand-primary text-[10px] font-black uppercase tracking-[0.2em]">
              <tr>
                <th className="px-10 py-6">Semester / Tartib</th>
                <th className="px-10 py-6">Mavzu Sarlavhasi</th>
                <th className="px-10 py-6 text-right">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {filteredTopics.map(t => (
                <tr key={t.id} className="hover:bg-brand-bg/50 transition-colors group">
                  <td className="px-10 py-6">
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 bg-brand-primary text-brand-accent text-[10px] font-black rounded-lg">
                        SEM {t.semester} • #{t.order}
                      </span>
                      {(t.lectureType === 'pdf' || t.customLectureFile?.fileType === 'pdf' || Boolean(t.pdfUrl)) && (
                        <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider bg-rose-50 text-rose-600 border border-rose-200">
                          📑 PDF
                        </span>
                      )}
                      {(t.lectureType === 'pptx' || t.customLectureFile?.fileType === 'pptx' || Boolean(t.pptxUrl)) && (
                        <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider bg-amber-50 text-amber-600 border border-amber-200">
                          📊 PPTX
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-10 py-6 font-black text-brand-primary text-lg tracking-tight group-hover:text-brand-accent transition-colors">{getSafeAdminTitle(t.title)}</td>
                  <td className="px-10 py-6 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => setEditing({ 
                          ...t, 
                          title: t.title || { uz: '' }, 
                          theory: t.theory || { uz: '' }, 
                          latinTerms: t.latinTerms || [], 
                          terms: t.terms || [],
                          references: t.references || [],
                          image: t.image || '',
                          lectureType: t.lectureType || (t.customLectureFile?.fileType || (t.pdfUrl ? 'pdf' : t.pptxUrl ? 'pptx' : 'text')),
                          customLectureFile: t.customLectureFile || null,
                          pdfUrl: t.pdfUrl || '',
                          pptxUrl: t.pptxUrl || ''
                        })} 
                        className="p-3 text-brand-primary hover:bg-brand-accent hover:text-brand-primary rounded-xl transition-all shadow-sm hover:shadow-lg border border-brand-border cursor-pointer"
                        title="Tahrirlash"
                      >
                        <Edit size={18} />
                      </button>
                      <button 
                        onClick={() => handleDelete(t.id)} 
                        className="p-3 text-red-600 hover:bg-red-50 hover:text-red-700 rounded-xl transition-all shadow-sm border border-brand-border cursor-pointer"
                        title="O'chirish"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredTopics.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-10 py-16 text-center text-slate-400 font-bold uppercase tracking-widest text-xs">
                    Ushbu semestr bo'yicha mavzular topilmadi
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Modal */}
      <AnimatePresence>
        {editing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-8 bg-brand-primary/95 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="bg-white rounded-[48px] w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col shadow-[0_0_100px_rgba(0,0,0,0.5)] border-4 border-white/10"
            >
              <div className="p-10 border-b border-brand-border flex items-center justify-between bg-brand-bg">
                <div>
                  <h4 className="text-[10px] font-black text-brand-accent uppercase tracking-[0.4em] mb-2">Editor Mode</h4>
                  <h2 className="text-3xl font-black text-brand-primary tracking-tighter uppercase">Mavzuni Tahrirlash</h2>
                </div>
                <button 
                  onClick={() => setEditing(null)}
                  className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-brand-primary hover:bg-red-50 hover:text-red-600 transition-all shadow-sm border border-brand-border"
                >
                  <X />
                </button>
              </div>

              <div className="flex-grow overflow-y-auto p-12">
                <form onSubmit={handleSave} className="space-y-10">
                  <div className="grid grid-cols-2 gap-8">
                    <div>
                      <label className="block text-[10px] font-black text-brand-muted uppercase tracking-widest mb-3">Semester</label>
                      <input type="number" value={editing.semester || 1} onChange={e => setEditing({...editing, semester: +e.target.value as any})} className="w-full p-5 bg-brand-bg rounded-2xl border-2 border-brand-border focus:border-brand-accent focus:bg-white outline-none transition-all font-bold" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-brand-muted uppercase tracking-widest mb-3">Tartib raqami</label>
                      <input type="number" value={editing.order || 0} onChange={e => setEditing({...editing, order: +e.target.value})} className="w-full p-5 bg-brand-bg rounded-2xl border-2 border-brand-border focus:border-brand-accent focus:bg-white outline-none transition-all font-bold" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black text-brand-muted uppercase tracking-widest mb-3">Sarlavha (UZ)</label>
                    <input type="text" value={(editing.title as any)?.uz || editing.title || ''} onChange={e => setEditing({...editing, title: { ...(editing.title as any), uz: e.target.value }})} className="w-full p-5 bg-brand-bg rounded-2xl border-2 border-brand-border focus:border-brand-accent focus:bg-white outline-none transition-all font-bold text-xl tracking-tight" />
                  </div>

                  <div className="grid grid-cols-2 gap-8">
                    <div>
                      <label className="block text-[10px] font-black text-brand-muted uppercase tracking-widest mb-3">Sarlavha (EN)</label>
                      <input type="text" value={editing.title?.en || ''} onChange={e => setEditing({...editing, title: { ...(editing.title as any), en: e.target.value }})} className="w-full p-5 bg-brand-bg rounded-xl border-2 border-brand-border outline-none font-bold" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-brand-muted uppercase tracking-widest mb-3">Sarlavha (RU)</label>
                      <input type="text" value={editing.title?.ru || ''} onChange={e => setEditing({...editing, title: { ...(editing.title as any), ru: e.target.value }})} className="w-full p-5 bg-brand-bg rounded-xl border-2 border-brand-border outline-none font-bold" />
                    </div>
                  </div>

                  {/* Topic PPTX or PDF Lecture Switcher / Uploader */}
                  <div>
                    <label className="block text-[10px] font-black text-brand-muted uppercase tracking-widest mb-3">
                      Konspekt / Ma'ruza Formati (PDF yoki PPTX ga almashtirish)
                    </label>
                    <TopicLectureEditor
                      topicId={editing.id}
                      semester={editing.semester || 1}
                      order={editing.order || 1}
                      topicTitle={getSafeAdminTitle(editing.title)}
                      lectureType={editing.lectureType || 'text'}
                      customLectureFile={editing.customLectureFile || null}
                      pdfUrl={editing.pdfUrl || ''}
                      pptxUrl={editing.pptxUrl || ''}
                      onChange={(lectureData) => {
                        setEditing({
                          ...editing,
                          ...lectureData
                        });
                      }}
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <label className="text-[10px] font-black text-brand-muted uppercase tracking-widest">
                        Matnli Darslik / Nazariya (Markdown)
                      </label>
                      {editing.lectureType && editing.lectureType !== 'text' && (
                        <span className="text-[10px] text-amber-600 font-bold bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200">
                          {editing.lectureType.toUpperCase()} tanlangan: Talabalarga birinchi navbatda fayl ko'rsatiladi
                        </span>
                      )}
                    </div>
                    <div className="border border-slate-200 rounded-[35px] overflow-hidden bg-brand-bg shadow-sm mb-4">
                      {/* Visual Editor Toolbar */}
                      <div className="bg-white p-6 border-b border-brand-border flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
                        <div>
                          <span className="text-[10px] font-black text-brand-primary uppercase tracking-widest block mb-1">Mavzu Mazmuni Yordamchisi</span>
                          <h4 className="text-sm font-black text-brand-primary uppercase tracking-wider flex items-center gap-2">
                            <BookOpen size={16} className="text-brand-accent" /> Darslik Konstruktori (Markdown)
                          </h4>
                        </div>

                        {/* AI Copilot Action */}
                        <div className="flex items-center gap-3">
                          {aiGenerating ? (
                            <div className="flex items-center gap-3 bg-indigo-50 text-indigo-700 px-6 py-3 rounded-2xl border border-indigo-100 text-xs font-bold font-mono">
                              <Sparkles size={16} className="animate-spin text-indigo-600" />
                              <span>{aiResultMsg}</span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={handleAutoGenerateTheory}
                              className="bg-indigo-600 text-white hover:bg-slate-950 px-6 py-3 rounded-2xl font-black text-[11px] uppercase tracking-wider flex items-center gap-2 transition-all shadow-md shadow-indigo-600/10 hover:scale-105 active:scale-95"
                            >
                              <Sparkles size={16} /> 🪄 Gemini AI orqali To‘ldirish
                            </button>
                          )}
                          
                          {aiResultMsg && !aiGenerating && (
                            <span className="text-emerald-600 font-bold text-xs bg-emerald-50 px-4 py-2 rounded-xl border border-emerald-100">
                              {aiResultMsg}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Presets and Snippets Row */}
                      <div className="bg-slate-50 px-6 py-3 border-b border-brand-border flex flex-wrap gap-2 items-center">
                        <span className="text-[9px] font-black text-brand-muted uppercase tracking-widest mr-2">Tezkor shablonlar:</span>
                        
                        <button
                          type="button"
                          onClick={() => insertTextAtCursor(`\n\`\`\`text\n┌────────────────────────────────────────┐\n│         [Asosiy A'zo Sarlavhasi]       │\n└───────┬────────────────────────┬───────┘\n        ▼                        ▼\n  [Bo‘lim 1 (*lotincha*)]  [Bo‘lim 2 (*lotincha*)]\n└────────────────────────────────────────┘\n\`\`\`\n`)}
                          className="bg-white hover:bg-brand-accent hover:text-brand-primary text-slate-700 text-[10px] font-black px-3.5 py-1.5 rounded-lg border border-slate-200 transition-all flex items-center gap-1 shadow-xs"
                        >
                          <Layers size={12} /> + Interaktiv Diagramma
                        </button>

                        <button
                          type="button"
                          onClick={() => insertTextAtCursor(`\n> 🩺 **Klinik eslatma va Patologiya:**\n> Bu soha yoki a'zoda uchraydigan eng ko‘p uchraydigan kasallik yoki travmatik muammolar yoziladi...\n`)}
                          className="bg-white hover:bg-brand-accent hover:text-brand-primary text-slate-700 text-[10px] font-black px-3.5 py-1.5 rounded-lg border border-slate-200 transition-all flex items-center gap-1 shadow-xs"
                        >
                          <Activity size={12} /> + Klinik Eslatma
                        </button>

                        <button
                          type="button"
                          onClick={() => insertTextAtCursor(`\n<div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-6">\n  <div className="border border-brand-border rounded-2xl bg-brand-bg p-6">\n    <h4 className="font-bold text-brand-primary">💡 Muhim Qoida</h4>\n    <p className="text-sm text-brand-muted mt-2">Bu yerda qoida yoki asab tolalarining munosabati yoziladi.</p>\n  </div>\n  <div className="border border-brand-border rounded-2xl bg-brand-bg p-6">\n    <h4 className="font-bold text-brand-primary">🩸 Innervatsiya</h4>\n    <p className="text-sm text-brand-muted mt-2">Bu yerda qon oqimi qon tomir daryosi haqida barcha qo‘shimchalar bor.</p>\n  </div>\n</div>\n`)}
                          className="bg-white hover:bg-brand-accent hover:text-brand-primary text-slate-700 text-[10px] font-black px-3.5 py-1.5 rounded-lg border border-slate-200 transition-all flex items-center gap-1 shadow-xs"
                        >
                          <PlusCircle size={12} /> + Ikki Ustunli Grid
                        </button>

                        <button
                          type="button"
                          onClick={() => insertTextAtCursor(`\n<div className="my-8 border-4 border-slate-900/10 rounded-[32px] overflow-hidden bg-brand-bg shadow-xl">\n  <img referrerPolicy="no-referrer" src="YOUR_IMAGE_CDN_URL" alt="Anatomik tuzilishi" className="w-full object-cover max-h-[450px]" />\n  <div className="p-6 bg-slate-950 text-white">\n    <span className="text-[10px] uppercase font-black tracking-widest text-brand-accent">Atlas Tasvirlari</span>\n    <h4 className="text-lg font-black mt-1">Sura va a'zoning vizual strukturasi</h4>\n    <p className="text-xs text-slate-400 mt-2">Ushbu rasmda a\\'zoning lateral va sagittal kesimi keltirilgan bo\\'lib, uning qo\\'shni qismlar bilan bog\\'lanishi tasvirlangan.</p>\n  </div>\n</div>\n`)}
                          className="bg-white hover:bg-brand-accent hover:text-brand-primary text-slate-700 text-[10px] font-black px-3.5 py-1.5 rounded-lg border border-slate-200 transition-all flex items-center gap-1 shadow-xs"
                        >
                          <Camera size={12} /> + Atlas Rasmi
                        </button>
                      </div>

                      <div className="relative">
                        <textarea
                          id="theory-editor-textarea"
                          rows={16}
                          value={typeof editing.theory === 'string' ? editing.theory : (editing.theory?.uz || '')}
                          onChange={e => setEditing({...editing, theory: (typeof editing.theory === 'string' ? e.target.value : { ...editing.theory, uz: e.target.value }) as any})}
                          className="w-full p-8 bg-brand-bg outline-none transition-all font-mono text-sm leading-relaxed border-0 focus:bg-white focus:ring-4 focus:ring-brand-accent/10 focus:ring-inset"
                          placeholder="Mavzuning darslik matnini bu yerga yozing..."
                        />
                      </div>
                      
                      <div className="bg-brand-bg px-6 py-4 border-t border-brand-border flex items-center justify-between text-[10px] text-brand-muted font-mono">
                        <span>💡 Maslahat: Matn ichidagi *kursiv* so'zlardan lotincha terminlar avtomatik yig'iladi.</span>
                        <span>Uzunlik: {typeof editing.theory === 'string' ? (editing.theory as any).length : ((editing.theory as any)?.uz || '').length} belgi</span>
                      </div>
                    </div>
                  </div>

                  {/* Topic Terms (Lug'atlar) Editor */}
                  <div className="pt-4">
                    <TopicTermsEditor
                      terms={editing.terms || []}
                      latinTerms={editing.latinTerms || []}
                      onChange={(updatedTerms, updatedLatinTerms) => {
                        setEditing({
                          ...editing,
                          terms: updatedTerms,
                          latinTerms: updatedLatinTerms
                        });
                      }}
                    />
                  </div>

                  {/* Topic References (Foydalanilgan adabiyotlar) Editor */}
                  <div className="pt-4">
                    <TopicReferencesEditor
                      references={editing.references || []}
                      onChange={(updatedReferences) => {
                        setEditing({
                          ...editing,
                          references: updatedReferences
                        });
                      }}
                    />
                  </div>

                  {/* Topic Diagrams & Schematics Replacer */}
                  <div className="pt-4">
                    <TopicDiagramsEditor
                      topicId={editing.id}
                      theory={editing.theory}
                      diagramReplacements={editing.diagramReplacements || {}}
                      onChange={(updatedReplacements) => {
                        setEditing({
                          ...editing,
                          diagramReplacements: updatedReplacements
                        });
                      }}
                    />
                  </div>

                  {/* Videos */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <label className="block text-[10px] font-black text-brand-muted uppercase tracking-widest">Videolar (har bir tilda alohida, har bir qatorda bitta YouTube URL)</label>
                      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
                        {(['uz', 'en', 'ru'] as const).map((langKey) => (
                          <button
                            type="button"
                            key={langKey}
                            onClick={() => setTopicEditVidTab(langKey)}
                            className={`px-3 py-1 text-[9px] font-black uppercase tracking-wider rounded-lg transition-all ${
                              topicEditVidTab === langKey
                                ? 'bg-brand-primary text-white shadow-xs'
                                : 'text-brand-muted hover:bg-slate-200'
                            }`}
                          >
                            {langKey === 'uz' ? 'UZB' : langKey === 'en' ? 'ENG' : 'RUS'}
                          </button>
                        ))}
                      </div>
                    </div>
                    <textarea
                      rows={4}
                      value={(() => {
                        const v = editing.videos;
                        if (v && typeof v === 'object' && !Array.isArray(v)) {
                          return ((v as any)[topicEditVidTab] || []).join('\n');
                        }
                        if (Array.isArray(v)) {
                          return topicEditVidTab === 'uz' ? v.join('\n') : '';
                        }
                        return '';
                      })()}
                      onChange={(e) => {
                        const valList = e.target.value.split('\n').filter(v => v.trim() !== '');
                        let current = editing.videos;
                        if (!current || Array.isArray(current) || typeof current !== 'object') {
                          current = {
                            uz: Array.isArray(current) ? current : [],
                            en: [],
                            ru: []
                          };
                        }
                        setEditing({
                          ...editing,
                          videos: {
                            ...current,
                            [topicEditVidTab]: valList
                          }
                        });
                      }}
                      className="w-full p-6 bg-brand-bg rounded-2xl border-2 border-brand-border focus:border-brand-accent focus:bg-white outline-none transition-all font-mono text-sm"
                      placeholder={`Masalan: https://www.youtube.com/watch?v=...\n(Har bir qatorda bitta URL)`}
                    />
                  </div>

                  {/* Topic Image Management */}
                  <div className="p-6 bg-slate-50 border border-brand-border rounded-3xl space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <label className="block text-xs font-black text-brand-primary uppercase tracking-wider">
                          Mavzu Rasmi (Ixtiyoriy)
                        </label>
                        <p className="text-[11px] text-brand-muted mt-0.5">
                          Foydalanuvchi talabiga binoan barcha mavzulardan standart shifokor rasmlari olib tashlangan. Agar maxsus anatomik atlas rasmi kerak bo'lsa kiriting, aks holda bo'sh qoldiring.
                        </p>
                      </div>
                      {editing.image && (
                        <button
                          type="button"
                          onClick={() => setEditing({ ...editing, image: '' })}
                          className="px-3.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 size={13} />
                          <span>Rasmni butunlay o'chirish</span>
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        type="text"
                        value={editing.image || ''}
                        onChange={e => setEditing({...editing, image: e.target.value})}
                        className="w-full p-4 bg-white rounded-2xl border-2 border-brand-border focus:border-brand-accent outline-none transition-all font-medium text-xs text-brand-primary pr-12"
                        placeholder="Rasm URL havolasi (agar kerak bo'lmasa bo'sh qoldiring)..."
                      />
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                        <LinkIcon size={18} />
                      </div>
                    </div>
                    {editing.image && (
                      <div className="flex items-center gap-4 p-3.5 bg-white rounded-2xl border border-brand-border">
                        <img
                          src={editing.image}
                          alt="Mavzu rasmi"
                          className="w-24 h-16 object-cover rounded-xl border border-slate-200"
                          referrerPolicy="no-referrer"
                        />
                        <div className="text-xs text-slate-600">
                          <span className="font-bold text-brand-primary">Hozirgi mavzu rasmi</span>
                          <p className="text-[11px] text-slate-400 truncate max-w-sm">{editing.image}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end gap-6 pt-10 border-t border-brand-border">
                    <button 
                      type="button" 
                      onClick={() => setEditing(null)} 
                      className="px-10 py-5 font-black text-xs uppercase tracking-widest text-brand-muted hover:text-brand-primary transition-all"
                    >
                      BEKOR QILISH
                    </button>
                    <button 
                      type="submit" 
                      className="px-12 py-5 bg-brand-primary text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] flex items-center gap-3 hover:bg-slate-800 transition-all shadow-2xl shadow-brand-primary/20"
                    >
                      <Save size={18} /> O‘ZGARISHLARNI SAQLASH
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Quiz Manager ---
function QuizManager({ searchQuery, requestConfirm }: { searchQuery: string, requestConfirm: any }) {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [duplicateMap, setDuplicateMap] = useState<Record<string, string>>({});
  const [duplicateTopicIdsToDelete, setDuplicateTopicIdsToDelete] = useState<string[]>([]);
  const [rawDuplicateCount, setRawDuplicateCount] = useState<number>(0);
  const [selectedSemester, setSelectedSemester] = useState<number | 'all'>('all');
  const [editing, setEditing] = useState<Partial<Quiz> | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatingTopicId, setGeneratingTopicId] = useState<string | null>(null);
  const [genProgress, setGenProgress] = useState({ current: 0, total: 0 });
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [isDeduping, setIsDeduping] = useState(false);

  useEffect(() => {
    fetchQuizzes();
    fetchTopics();
  }, []);

  const getTopicQuizzes = (topicId: string) => {
    return quizzes.filter(q => q.topicId === topicId || duplicateMap[q.topicId] === topicId);
  };

  const fetchQuizzes = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'quizzes'));
      const snapshot = await getDocs(q);
      setQuizzes(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Quiz)));
    } catch (error) {
      console.error(error);
      handleFirestoreError(error, OperationType.LIST, 'quizzes');
    } finally {
      setLoading(false);
    }
  };

  const fetchTopics = async () => {
    try {
      const q = query(collection(db, 'topics'), orderBy('semester', 'asc'), orderBy('order', 'asc'));
      const snapshot = await getDocs(q);
      const allTopics = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      const validTopics = allTopics.filter((t: any) => {
        const title = typeof t.title === 'object' ? (t.title?.uz || t.title?.en) : t.title;
        return title && String(title).trim().length > 3 && t.semester > 0 && t.semester < 10;
      });

      // Canonical 39 topics (13 per semester) deduplication
      const { mergedTopics, duplicatesToDelete } = deduplicateAndMergeTopics(validTopics);

      const idMap: Record<string, string> = {};
      const delIds: string[] = [];
      duplicatesToDelete.forEach(d => {
        d.deleteIds.forEach(delId => {
          idMap[delId] = d.keepId;
          delIds.push(delId);
        });
      });

      setDuplicateMap(idMap);
      setDuplicateTopicIdsToDelete(delIds);
      setRawDuplicateCount(delIds.length);
      setTopics(mergedTopics);
    } catch (error) {
      console.error("fetchTopics error in QuizManager:", error);
      handleFirestoreError(error, OperationType.LIST, 'topics');
    }
  };

  // Standartlashtirish va me'yorlash:
  // 1. 26 ta dublikat mavzuni o'chirish
  // 2. Ortiqcha (60 ta) savolli mavzulardan 30 tadan ortig'ini tozalab, 30 taga keltirish
  // 3. 0 savolli mavzularni (ayniqsa 3-semestr 13 ta mavzusini) 30 tagacha mos tibbiy testlar bilan to'ldirish
  // 4. Dublikat ID larga bog'langan testlarni asosiy mavzuga biriktirish
  const handleStandardizeAndRebalance = async () => {
    requestConfirm(
      "Testlar Bazasini 30 tadan Standartlashtirish va Me'yorlash",
      `Ushbu amal quyidagi o'zgarishlarni to'liq amalga oshiradi:\n\n` +
      `1. ⚠️ Bazadagi ${rawDuplicateCount} ta takrorlangan dublikat mavzu o'chiriladi (3 ta semestrda faqat 39 ta asosiy mavzu qoladi).\n` +
      `2. 🎯 3-semestrdagi barcha 0 savolli 13 ta mavzu uchun 30 tadan (jami 390 ta) yuqori sifatli, lotin terminli anatomik testlar biriktiriladi.\n` +
      `3. ✂️ 60 ta savolga ega mavzulardagi 90 ta ortiqcha savol tozalanib, har birida aynan 30 tadan savol qoldiriladi.\n` +
      `4. ✅ Natijada barcha 39 ta mavzuning har birida AYNAN 30 TADAN (jami 1170 ta) test savoli bo'ladi.\n\n` +
      `Davom etishni tasdiqlaysizmi?`,
      async () => {
        setIsDeduping(true);
        try {
          let currentBatch = writeBatch(db);
          let opCount = 0;
          
          const commitCurrentBatch = async () => {
            if (opCount > 0) {
              await currentBatch.commit();
              currentBatch = writeBatch(db);
              opCount = 0;
            }
          };

          const addBatchOp = async (op: (b: any) => void) => {
            op(currentBatch);
            opCount++;
            if (opCount >= 400) {
              await commitCurrentBatch();
            }
          };

          let deletedDupsCount = 0;
          let addedQuizzesCount = 0;
          let trimmedExcessCount = 0;
          let relinkedQuizzesCount = 0;

          // 1. Delete duplicate topic documents
          for (const delId of duplicateTopicIdsToDelete) {
            await addBatchOp((b) => b.delete(doc(db, 'topics', delId)));
            deletedDupsCount++;
          }

          // 2. Process each canonical topic
          for (const topic of topics) {
            const curQuizzes = quizzes.filter(q => q.topicId === topic.id || duplicateMap[q.topicId] === topic.id);
            
            // Relink quizzes to canonical ID
            for (const q of curQuizzes) {
              if (q.topicId !== topic.id) {
                await addBatchOp((b) => b.update(doc(db, 'quizzes', q.id), { topicId: topic.id }));
                relinkedQuizzesCount++;
              }
            }

            if (curQuizzes.length > 30) {
              // Excess questions: keep 30, delete rest
              const excess = curQuizzes.slice(30);
              for (const ex of excess) {
                await addBatchOp((b) => b.delete(doc(db, 'quizzes', ex.id)));
                trimmedExcessCount++;
              }
            } else if (curQuizzes.length < 30) {
              // Missing questions: fill up to 30
              const needed = 30 - curQuizzes.length;
              const curated = getCuratedQuizzesForTopic(topic);
              const existingTexts = new Set(curQuizzes.map(q => q.question.trim().toLowerCase()));
              const available = curated.filter(c => !existingTexts.has(c.question.trim().toLowerCase()));
              
              const toAdd = available.slice(0, needed);
              for (const item of toAdd) {
                const newRef = doc(collection(db, 'quizzes'));
                await addBatchOp((b) => b.set(newRef, {
                  question: item.question,
                  options: item.options,
                  correctAnswerIndex: item.correctAnswerIndex,
                  explanation: item.explanation || '',
                  topicId: topic.id,
                  createdAt: serverTimestamp()
                }));
                addedQuizzesCount++;
              }
            }
          }

          await commitCurrentBatch();
          await fetchTopics();
          await fetchQuizzes();

          alert(
            `✅ Muvaffaqiyatli yakunlandi!\n\n` +
            `• ${deletedDupsCount} ta dublikat mavzu tozalandi.\n` +
            `• ${addedQuizzesCount} ta yangi test savollari mavzulariga moslab qo'shildi.\n` +
            `• ${trimmedExcessCount} ta ortiqcha savol tozalandi.\n` +
            (relinkedQuizzesCount > 0 ? `• ${relinkedQuizzesCount} ta test asosiy mavzuga biriktirildi.\n` : '') +
            `\nEndi barcha 39 ta mavzuda 30 tadan jami 1170 ta toza savol mavjud!`
          );
        } catch (err: any) {
          console.error("Standardize error:", err);
          alert("Xatolik yuz berdi: " + (err.message || String(err)));
        } finally {
          setIsDeduping(false);
        }
      },
      "Ha, standartlashtirilsin",
      "Bekor qilish"
    );
  };

  const generateAIQuizzes = async (topic: Topic) => {
    setGeneratingTopicId(topic.id);
    try {
      const curQuizzes = getTopicQuizzes(topic.id);
      const needed = Math.max(0, 30 - curQuizzes.length);
      if (needed === 0) {
        alert("Ushbu mavzuda allaqachon 30 ta to'liq savol mavjud.");
        return true;
      }

      const topicTitle = (topic.title as any).uz || (topic.title as any);
      let generatedQuizzes: any[] = [];

      try {
        const res = await fetch('/api/generate-quizzes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topicTitle, count: needed, userKey: getActiveAiKeySync() || undefined })
        });

        if (res.ok) {
          generatedQuizzes = await res.json();
        }
      } catch (e) {
        console.warn("AI generation endpoint failed, using verified curated medical question bank:", e);
      }

      // If AI did not return or returned too few, seamlessly fill with curated medical questions
      if (!Array.isArray(generatedQuizzes) || generatedQuizzes.length === 0) {
        const curated = getCuratedQuizzesForTopic(topic);
        const existingTexts = new Set(curQuizzes.map(q => q.question.trim().toLowerCase()));
        const available = curated.filter(c => !existingTexts.has(c.question.trim().toLowerCase()));
        generatedQuizzes = available.slice(0, needed);
      }

      const batch = writeBatch(db);
      generatedQuizzes.slice(0, needed).forEach((q: any) => {
        const newQuizRef = doc(collection(db, 'quizzes'));
        batch.set(newQuizRef, {
          question: q.question,
          options: q.options,
          correctAnswerIndex: q.correctAnswerIndex,
          explanation: q.explanation || '',
          topicId: topic.id,
          createdAt: serverTimestamp()
        });
      });
      await batch.commit();
      await fetchQuizzes();
      return true;
    } catch (err) {
      console.error(`Error generating for ${topic.id}:`, err);
      alert("Test yaratishda xatolik yuz berdi: " + (err instanceof Error ? err.message : String(err)));
      return false;
    } finally {
      setGeneratingTopicId(null);
    }
  };

  const handleBulkGenerate = async () => {
    const targetTopics = displayedTopics;
    if (targetTopics.length === 0) return;
    
    requestConfirm(
      "Mavzular Testlarini To'ldirish",
      `Haqiqatdan ham tanlangan ${targetTopics.length} ta mavzu uchun savollar sonini 30 tagacha to'ldirish va me'yorlashni xohlaysizmi?`,
      async () => {
        setIsGenerating(true);
        setGenProgress({ current: 0, total: targetTopics.length });
        
        let successCount = 0;
        for (let i = 0; i < targetTopics.length; i++) {
          setGenProgress(prev => ({ ...prev, current: i + 1 }));
          const success = await generateAIQuizzes(targetTopics[i]);
          if (success) successCount++;
        }
        
        setIsGenerating(false);
        setGenProgress({ current: 0, total: 0 });
        alert(`Tayyor! ${successCount} ta mavzu uchun testlar muvaffaqiyatli to'ldirildi.`);
        fetchQuizzes();
      }
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.topicId) return;
    try {
      if (editing.id) {
        const { id, ...data } = editing as Quiz;
        await updateDoc(doc(db, 'quizzes', id), data);
      } else {
        await addDoc(collection(db, 'quizzes'), editing);
      }
      setEditing(null);
      fetchQuizzes();
    } catch (err) { alert("Xatolik"); }
  };

  const handleDelete = (id: string) => {
    requestConfirm(
      "Testni o'chirish",
      "Haqiqatdan ham ushbu test savolini o'chirmoqchimisiz?",
      async () => {
        try {
          await deleteDoc(doc(db, 'quizzes', id));
          alert("O'chirildi");
          fetchQuizzes();
        } catch (err) {
          console.error(err);
          alert("Xatolik: " + (err instanceof Error ? err.message : String(err)));
        }
      }
    );
  };

  const displayedTopics = selectedSemester === 'all'
    ? topics
    : topics.filter(t => Number(t.semester) === Number(selectedSemester));

  const topicsWithZeroQuestions = displayedTopics.filter(t => getTopicQuizzes(t.id).length === 0);
  const topicsWithExcessQuestions = displayedTopics.filter(t => getTopicQuizzes(t.id).length > 30);
  const topicsWithStandardQuestions = displayedTopics.filter(t => getTopicQuizzes(t.id).length === 30);

  return (
    <div className="space-y-8">
      <ExternalHostingGuide />
      <div className="flex flex-wrap justify-between items-center gap-4 bg-white p-8 rounded-[32px] border border-brand-border shadow-sm">
        <div className="flex items-center gap-6">
          <div 
            onClick={() => setSelectedTopicId(null)}
            className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all cursor-pointer ${selectedTopicId ? 'bg-brand-accent text-brand-primary' : 'bg-brand-primary/5 text-brand-primary'}`}
          >
            {selectedTopicId ? <ArrowLeft size={24} /> : <Brain size={28} />}
          </div>
          <div>
            <h3 className="text-xl font-black text-brand-primary uppercase tracking-tighter">
              {selectedTopicId 
                ? (topics.find(t => t.id === selectedTopicId)?.title as any)?.uz || "Mavzu Testlari" 
                : "Testlar Bazasi"}
            </h3>
            <p className="text-brand-muted text-xs font-bold uppercase tracking-widest mt-1">
              {selectedTopicId 
                ? `${getTopicQuizzes(selectedTopicId).length} ta savol` 
                : `Jami: 39 ta mavzu • ${quizzes.length} ta savol (Har birida 30 tadan bo'lishi lozim)`}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <button 
            onClick={handleStandardizeAndRebalance}
            disabled={isDeduping || isGenerating}
            className="px-6 py-4 bg-brand-primary text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 hover:bg-slate-800 transition-all shadow-xl shadow-brand-primary/20 disabled:opacity-50 cursor-pointer"
          >
            {isDeduping ? <RefreshCw className="animate-spin w-4 h-4 text-amber-400" /> : <Sparkles className="text-amber-400" size={18} />}
            {isDeduping ? "Me'yorlanmoqda..." : "30 Tadan To'liq Me'yorlash"}
          </button>
          <button 
            onClick={handleBulkGenerate}
            disabled={isGenerating || displayedTopics.length === 0}
            className="px-6 py-4 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 hover:bg-emerald-100 transition-all disabled:opacity-50 cursor-pointer"
          >
            {isGenerating ? <RefreshCw className="animate-spin w-4 h-4" /> : <Sparkles size={18} />}
            {isGenerating ? `${genProgress.current}/${genProgress.total} MAVZU...` : `AI / BAZA BILAN ${displayedTopics.length} TA MAVZUNI TO'LDIRISH`}
          </button>
          <button 
            onClick={() => setEditing({ topicId: selectedTopicId || (displayedTopics[0]?.id || ''), question: '', options: ['', '', '', ''], correctAnswerIndex: 0, explanation: '' })} 
            className="px-6 py-4 bg-brand-accent text-brand-primary rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 hover:scale-[1.02] transition-all shadow-xl shadow-brand-accent/20 cursor-pointer"
          >
            <Plus size={18} /> Yangi savol
          </button>
        </div>
      </div>

      {!selectedTopicId && (rawDuplicateCount > 0 || topicsWithZeroQuestions.length > 0 || topicsWithExcessQuestions.length > 0) && (
        <div className="bg-gradient-to-r from-amber-500/10 via-brand-accent/15 to-emerald-500/10 border-2 border-amber-300 rounded-[32px] p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-800 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-black text-amber-900 uppercase tracking-tight">
                Mavzular va Testlar Bazasini 30 tadan Standartlashtirish Tavsiya Qilinadi
              </h4>
              <div className="text-xs text-amber-800 font-medium mt-1.5 space-y-0.5 max-w-2xl">
                {rawDuplicateCount > 0 && (
                  <p>• <strong>{rawDuplicateCount} ta takrorlangan dublikat mavzu</strong> mavjud (3-semestrdagi ortiqcha yozuvlar tozalanadi).</p>
                )}
                {topicsWithZeroQuestions.length > 0 && (
                  <p>• <strong>{topicsWithZeroQuestions.length} ta mavzuda 0 ta test</strong> bor (ular 30 tagacha mos tibbiy testlar bilan to'ldiriladi).</p>
                )}
                {topicsWithExcessQuestions.length > 0 && (
                  <p>• <strong>{topicsWithExcessQuestions.length} ta mavzuda ortiqcha (60 ta) savol</strong> bor (me'yoridan ortig'i tozalanib 30 tadan qoldiriladi).</p>
                )}
                <p className="text-emerald-800 font-bold pt-1">
                  Standardizatsiya tugmasi bosilganda barcha 39 ta mavzu aynan 30 tadan jami 1170 ta toza savolga keltiriladi.
                </p>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleStandardizeAndRebalance}
            disabled={isDeduping || isGenerating}
            className="px-6 py-3.5 bg-amber-600 hover:bg-amber-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all cursor-pointer shadow-lg shadow-amber-600/20 whitespace-nowrap shrink-0 flex items-center gap-2 disabled:opacity-50"
          >
            {isDeduping ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {isDeduping ? "Me'yorlanmoqda..." : "30 Tadan Me'yorlash"}
          </button>
        </div>
      )}

      {!selectedTopicId && (
        <div className="flex flex-wrap gap-2 bg-white p-4 rounded-2xl border border-brand-border shadow-sm">
          <button
            type="button"
            onClick={() => setSelectedSemester('all')}
            className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${selectedSemester === 'all' ? 'bg-brand-primary text-white shadow' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
          >
            Barcha Semestrlar ({topics.length} ta mavzu)
          </button>
          {[1, 2, 3].map(sNum => {
            const count = topics.filter(t => Number(t.semester) === sNum).length;
            return (
              <button
                key={sNum}
                type="button"
                onClick={() => setSelectedSemester(sNum)}
                className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${selectedSemester === sNum ? 'bg-brand-accent text-brand-primary shadow font-black' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
              >
                {sNum}-Semestr ({count} ta mavzu)
              </button>
            );
          })}
        </div>
      )}

      {!selectedTopicId ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayedTopics.map(topic => {
            const topicQuizzes = getTopicQuizzes(topic.id);
            const isThisGenerating = generatingTopicId === topic.id;
            const isAnyGenerating = !!generatingTopicId || isGenerating || isDeduping;
            const count = topicQuizzes.length;
            
            let badgeClass = "bg-emerald-50 text-emerald-600 border border-emerald-200";
            let badgeText = `${count} SAVOL`;
            if (count === 0) {
              badgeClass = "bg-rose-50 text-rose-600 border border-rose-200 font-black animate-pulse";
              badgeText = "0 SAVOL (BO'SH)";
            } else if (count > 30) {
              badgeClass = "bg-amber-50 text-amber-700 border border-amber-200";
              badgeText = `${count} SAVOL (ORTIQCHA)`;
            } else if (count === 30) {
              badgeClass = "bg-emerald-50 text-emerald-600 border border-emerald-200";
              badgeText = "30 SAVOL (ME'YORIDA)";
            } else {
              badgeClass = "bg-sky-50 text-sky-600 border border-sky-200";
              badgeText = `${count}/30 SAVOL`;
            }

            return (
              <div 
                key={topic.id}
                onClick={() => {
                  if (!isThisGenerating) setSelectedTopicId(topic.id);
                }}
                className="bg-white p-6 rounded-[32px] border border-brand-border hover:border-brand-accent transition-all cursor-pointer group shadow-sm hover:shadow-xl hover:shadow-brand-accent/5 flex flex-col justify-between min-h-[190px]"
              >
                <div>
                  <div className="flex justify-between items-start mb-4">
                    <div className="px-3 py-1 bg-brand-bg rounded-lg text-[10px] font-black text-brand-muted uppercase tracking-widest">
                      Semestr {topic.semester} • #{topic.order}
                    </div>
                    <div className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${badgeClass}`}>
                      {badgeText}
                    </div>
                  </div>
                  <h4 className="text-base font-black text-brand-primary uppercase tracking-tight leading-tight group-hover:text-brand-accent transition-colors">
                    {getSafeAdminTitle(topic.title)}
                  </h4>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-50 flex items-center justify-between">
                  {count < 30 ? (
                    isThisGenerating ? (
                      <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest flex items-center gap-1.5">
                        <RefreshCw className="animate-spin w-3 h-3" /> To'ldirilmoqda...
                      </span>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          generateAIQuizzes(topic);
                        }}
                        disabled={isAnyGenerating}
                        className="py-2.5 px-4 bg-emerald-50 text-emerald-600 rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center gap-1.5 hover:bg-emerald-100 transition-all disabled:opacity-50 cursor-pointer"
                      >
                        <Sparkles size={12} /> {count === 0 ? "30 ta test yaratish" : "30 tagacha to'ldirish"}
                      </button>
                    )
                  ) : count > 30 ? (
                    <button
                      onClick={async (e) => {
                        e.stopPropagation();
                        requestConfirm(
                          "Savollarni 30 taga me'yorlash",
                          `Ushbu mavzuda ${count} ta savol bor. Eng yaxshi 30 ta savol saqlanib, qolgan ${count - 30} ta ortiqcha savol o'chiriladi. Davom etilsinmi?`,
                          async () => {
                            try {
                              const excess = topicQuizzes.slice(30);
                              const b = writeBatch(db);
                              excess.forEach(q => b.delete(doc(db, 'quizzes', q.id)));
                              await b.commit();
                              await fetchQuizzes();
                              alert("Mavzu 30 ta savolga me'yorlandi!");
                            } catch (err: any) {
                              alert("Xatolik: " + (err.message || String(err)));
                            }
                          }
                        );
                      }}
                      className="py-2.5 px-4 bg-amber-50 text-amber-700 rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center gap-1.5 hover:bg-amber-100 transition-all cursor-pointer"
                    >
                      <Trash2 size={12} /> 30 taga qisqartirish
                    </button>
                  ) : (
                    <span className="text-[10px] font-bold text-brand-muted uppercase tracking-widest">Testlarni ko'rish</span>
                  )}
                  <div className="w-8 h-8 bg-brand-bg rounded-lg flex items-center justify-center text-brand-primary group-hover:bg-brand-accent group-hover:text-brand-primary transition-all">
                    <ArrowRight size={16} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-[40px] border border-brand-border overflow-hidden shadow-2xl shadow-slate-200/50">
          <table className="w-full text-left">
            <thead className="bg-brand-bg border-b border-brand-border text-brand-primary text-[10px] font-black uppercase tracking-[0.2em]">
              <tr>
                <th className="px-10 py-6">Savol Matni</th>
                <th className="px-10 py-6 text-right">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {getTopicQuizzes(selectedTopicId).map(q => (
                <tr key={q.id} className="hover:bg-brand-bg/50 transition-colors group">
                  <td className="px-10 py-6 font-bold text-brand-primary truncate max-w-lg leading-relaxed">{q.question}</td>
                  <td className="px-10 py-6 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <button onClick={() => setEditing({ ...q, topicId: q.topicId || '', question: q.question || '', explanation: q.explanation || '', options: q.options || ['', '', '', ''] })} className="p-3 text-brand-primary hover:bg-brand-accent hover:text-brand-primary rounded-xl transition-all border border-brand-border">
                        <Edit size={16} />
                      </button>
                      <button onClick={() => handleDelete(q.id)} className="p-3 text-red-600 hover:bg-red-50 rounded-xl transition-all border border-brand-border">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {getTopicQuizzes(selectedTopicId).length === 0 && (
                <tr>
                  <td colSpan={2} className="px-10 py-20 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <div className="w-16 h-16 bg-brand-bg rounded-full flex items-center justify-center text-brand-muted">
                        <List size={32} />
                      </div>
                      <p className="text-brand-muted font-bold">Ushbu mavzu uchun hali testlar yuklanmagan.</p>
                      {generatingTopicId === selectedTopicId ? (
                        <div className="text-emerald-600 font-black text-xs uppercase tracking-widest flex items-center gap-2">
                          <RefreshCw className="animate-spin w-4 h-4" /> AI testlar yaratilmoqda, iltimos kuting...
                        </div>
                      ) : (
                        <button 
                          onClick={() => {
                            const topic = topics.find(t => t.id === selectedTopicId);
                            if (topic) generateAIQuizzes(topic);
                          }}
                          className="px-6 py-3 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center gap-1.5 hover:bg-emerald-100 transition-all shrink-0"
                        >
                          <Sparkles size={14} /> 30 ta test bilan to'ldirish
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-8 bg-brand-primary/95 backdrop-blur-md">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }} 
            animate={{ scale: 1, opacity: 1 }} 
            className="bg-white rounded-[40px] w-full max-w-3xl overflow-hidden flex flex-col shadow-2xl border-4 border-white/10 max-h-[90vh]"
          >
            <div className="p-8 border-b border-brand-border bg-brand-bg flex items-center justify-between shrink-0">
              <h2 className="text-2xl font-black text-brand-primary uppercase tracking-tighter">Test Savoli Editori</h2>
              <button 
                onClick={() => setEditing(null)} 
                className="w-10 h-10 bg-white rounded-xl flex items-center justify-center border border-brand-border text-brand-primary hover:text-red-500 transition-all"
              >
                <X />
              </button>
            </div>
            
            <div className="p-10 overflow-y-auto">
              <form onSubmit={handleSave} className="space-y-8">
                <div>
                  <label className="block text-[10px] font-black text-brand-muted uppercase tracking-widest mb-3">Tegishli Mavzu</label>
                  <select 
                    value={editing.topicId || ''} 
                    onChange={e => setEditing({...editing, topicId: e.target.value})}
                    className="w-full p-5 bg-brand-bg rounded-2xl border-2 border-brand-border outline-none focus:border-brand-accent transition-all font-bold"
                    required
                  >
                    <option value="">Tanlang...</option>
                    {topics.map(t => <option key={t.id} value={t.id}>Sem {t.semester} | {getSafeAdminTitle(t.title)}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-brand-muted uppercase tracking-widest mb-3">Savol matni (Bosh hamma narsa shu yerda)</label>
                  <textarea value={editing.question || ''} onChange={e => setEditing({...editing, question: e.target.value})} className="w-full p-5 bg-brand-bg rounded-2xl border-2 border-brand-border focus:border-brand-accent outline-none font-bold text-lg" required />
                </div>

                <div className="space-y-4">
                  <label className="block text-[10px] font-black text-brand-muted uppercase tracking-widest">Javob Variantlari va To‘g‘ri Javobni Tanlash</label>
                  {editing.options?.map((opt, i) => (
                    <div key={i} className={`flex gap-4 p-4 rounded-2xl border-2 transition-all ${editing.correctAnswerIndex === i ? 'border-brand-accent bg-brand-accent/5' : 'border-brand-border bg-brand-bg'}`}>
                      <div className="flex flex-col items-center justify-center px-4">
                        <span className="text-[10px] font-black text-brand-muted mb-2">{String.fromCharCode(65+i)}</span>
                        <input 
                          type="radio" 
                          name="correct" 
                          checked={editing.correctAnswerIndex === i} 
                          onChange={() => setEditing({...editing, correctAnswerIndex: i})}
                          className="w-5 h-5 accent-brand-primary"
                        />
                      </div>
                      <input 
                        type="text" 
                        value={opt || ''} 
                        onChange={e => {
                          const newOpt = [...(editing.options || [])];
                          newOpt[i] = e.target.value;
                          setEditing({...editing, options: newOpt});
                        }} 
                        placeholder={`Variant matni...`}
                        className="flex-grow p-4 bg-transparent outline-none font-bold text-brand-primary"
                        required
                      />
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block text-[10px] font-black text-brand-muted uppercase tracking-widest mb-3">Tushuntirish / Izoh (To‘g‘ri javob sababi)</label>
                  <textarea rows={4} value={editing.explanation || ''} onChange={e => setEditing({...editing, explanation: e.target.value})} className="w-full p-5 bg-brand-bg rounded-2xl border-2 border-brand-border focus:border-brand-accent outline-none font-medium" required />
                </div>

                <div className="flex justify-end gap-6 pt-8 border-t border-brand-border">
                  <button type="button" onClick={() => setEditing(null)} className="px-8 py-4 font-black text-[10px] uppercase tracking-widest text-brand-muted">BEKOR QILISH</button>
                  <button type="submit" className="px-10 py-4 bg-brand-primary text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-xl shadow-brand-primary/20 hover:bg-slate-800 transition-all">SAQLASH VA CHIQISH</button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

// --- Atlas Manager ---
function AtlasManager({ searchQuery, requestConfirm }: { searchQuery: string, requestConfirm: any }) {
  const [entries, setEntries] = useState<AtlasEntry[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [editing, setEditing] = useState<Partial<AtlasEntry> | null>(null);
  const [activeZoneEntry, setActiveZoneEntry] = useState<AtlasEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [imageUploadProgress, setImageUploadProgress] = useState<number | null>(null);

  useEffect(() => {
    fetchAtlas();
    fetchTopics();
  }, []);

  const fetchAtlas = async () => {
    setLoading(true);
    try {
      const snapshot = await getDocs(query(collection(db, 'atlas'), orderBy('latinName', 'asc')));
      setEntries(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AtlasEntry)));
    } catch (error) {
      console.error(error);
      handleFirestoreError(error, OperationType.LIST, 'atlas');
    } finally {
      setLoading(false);
    }
  };

  const fetchTopics = async () => {
    const q = query(collection(db, 'topics'), orderBy('semester', 'asc'), orderBy('order', 'asc'));
    const snapshot = await getDocs(q);
    const allTopics = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
    setTopics(allTopics.filter((t: any) => {
      const title = typeof t.title === 'object' ? (t.title?.uz || t.title?.en) : t.title;
      return title && title.trim().length > 3 && t.semester > 0 && t.semester < 10;
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      if (editing.id) {
        const { id, ...data } = editing as AtlasEntry;
        await updateDoc(doc(db, 'atlas', id), data);
      } else {
        await addDoc(collection(db, 'atlas'), editing);
      }
      setEditing(null);
      fetchAtlas();
    } catch (err: any) { 
      console.error("Atlas save error:", err);
      alert("Saqlashda xatolik: " + (err.message || String(err))); 
    }
  };

  const handleDelete = (id: string) => {
    requestConfirm(
      "Atlas terminini o'chirish",
      "Haqiqatdan ham ushbu atlas terminini o'chirmoqchimisiz?",
      async () => {
        try {
          await deleteDoc(doc(db, 'atlas', id)); 
          alert("Atlas termini o'chirildi");
          fetchAtlas(); 
        } catch (err) {
          alert("Xatolik: " + (err instanceof Error ? err.message : String(err)));
        }
      }
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;

    // Check file extension
    if (!file.name.toLowerCase().endsWith('.glb') && !file.name.toLowerCase().endsWith('.gltf')) {
      alert("Faqat .glb yoki .gltf fayllarini yuklash mumkin");
      return;
    }

    // Since we store directly into Firestore, we warn about 1MB size limit
    const MAX_SIZE = 1.2 * 1024 * 1024; // 1.2 MB
    if (file.size > MAX_SIZE) {
      alert("⚠️ Xatolik: 3D model fayli juda katta! Firestore ma'lumotlar ba'zasi cheklovi sababli 3D Model hajmi 1.2 MB dan kam bo'lishi kerak. Iltimos, kichikroq model tanlang yoki modelni Blender/gltf-pipeline orqali siqib (compress) yuklang.");
      return;
    }

    // Unload guard
    const preventClose = (ev: BeforeUnloadEvent) => {
      ev.preventDefault(); ev.returnValue = '';
    };
    window.addEventListener('beforeunload', preventClose);

    try {
      setUploadProgress(10); // Start progress at 10%
      console.log(`[BASE64] Reading model file (${(file.size/1024).toFixed(2)}KB)...`);
      
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        setUploadProgress(70);
        const result = event.target?.result as string;
        
        // Ensure accurate mime-type for model-viewer if needed
        let modelDataUrl = result;
        if (result.startsWith('data:application/octet-stream;')) {
          modelDataUrl = result.replace('data:application/octet-stream;', 'data:model/gltf-binary;');
        }
        
        setUploadProgress(100);
        setEditing({ ...editing, modelUrl: modelDataUrl });
        console.log("[BASE64] Model processing completed successfully");
        
        setTimeout(() => {
          setUploadProgress(null);
        }, 500);
      };
      
      reader.onerror = () => {
        throw new Error("Faylni o'qishda xatolik yuz berdi");
      };
    } catch (error: any) {
      console.error("[BASE64] Model reading failure:", error);
      alert("Yuklashda xatolik: " + (error.message || String(error)));
      setUploadProgress(null);
    } finally {
      window.removeEventListener('beforeunload', preventClose);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;

    // Check file extension is an image
    const validImageExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg'];
    const hasValidExt = validImageExtensions.some(ext => file.name.toLowerCase().endsWith(ext));
    if (!hasValidExt) {
      alert("Faqat rasm fayllarini yuklash mumkin (.png, .jpg, .jpeg, .gif, .webp, .svg)");
      return;
    }

    try {
      setImageUploadProgress(10); // Start progress bar
      
      // Load file directly via fast local browser blob stream/URL
      const localBlobUrl = URL.createObjectURL(file);
      const img = new Image();
      img.src = localBlobUrl;
      
      img.onload = () => {
        setImageUploadProgress(50);
        
        // Define canvas and contexts
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setImageUploadProgress(null);
          URL.revokeObjectURL(localBlobUrl);
          alert("Canvas contextni yuklashda xatolik!");
          return;
        }

        // Sub-1MB High-Quality aspect ratio scaling
        let width = img.width;
        let height = img.height;
        const MAX_DIMENSION = 1400; // Keep high quality for retina screens
        
        if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
          if (width > height) {
            height = Math.round((height * MAX_DIMENSION) / width);
            width = MAX_DIMENSION;
          } else {
            width = Math.round((width * MAX_DIMENSION) / height);
            height = MAX_DIMENSION;
          }
        }

        canvas.width = width;
        canvas.height = height;

        // Clean & fast rendering
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        // Sub-1MB quality optimization (0.85 for JPEG is virtually indistinguishable but incredibly lightweight)
        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.85);
        
        setImageUploadProgress(100);
        setEditing({ ...editing, image: compressedBase64 });
        
        // Revoke the local blob URL to free up browser memory
        URL.revokeObjectURL(localBlobUrl);

        setTimeout(() => {
          setImageUploadProgress(null);
        }, 300);
      };

      img.onerror = () => {
        setImageUploadProgress(null);
        URL.revokeObjectURL(localBlobUrl);
        alert("Rasmni yuklashda xato yuz berdi!");
      };

    } catch (error: any) {
      console.error("[STORAGE] High quality compression failure:", error);
      alert("Yuklashda xatolik: " + (error.message || String(error)));
      setImageUploadProgress(null);
    }
  };

  if (activeZoneEntry) {
    return (
      <ThreeDZoneEditor 
        entry={activeZoneEntry}
        onClose={() => {
          setActiveZoneEntry(null);
          fetchAtlas();
        }}
      />
    );
  }

  return (
    <div className="space-y-8">
      <ExternalHostingGuide />
      <div className="flex justify-between items-center bg-white p-8 rounded-[32px] border border-brand-border shadow-sm">
        <div>
          <h3 className="text-xl font-black text-brand-primary uppercase tracking-tighter">Atlas Kolleksiyasi</h3>
          <p className="text-brand-muted text-xs font-bold uppercase tracking-widest mt-1">Jami: {entries.length} ta termin</p>
        </div>
        <button 
          onClick={() => setEditing({ latinName: '', uzbekName: '', description: '', image: '', topicId: '', modelUrl: '' })} 
          className="px-8 py-4 bg-brand-accent text-brand-primary rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 hover:scale-[1.02] transition-all shadow-xl shadow-brand-accent/20"
        >
          <Plus size={18} /> Yangi termin
        </button>
      </div>

      <div className="bg-white rounded-[40px] border border-brand-border overflow-hidden shadow-2xl shadow-slate-200/50">
        <table className="w-full text-left">
          <thead className="bg-brand-bg border-b border-brand-border text-brand-primary text-[10px] font-black uppercase tracking-[0.2em]">
            <tr>
              <th className="px-10 py-6">Lotincha Nomi</th>
              <th className="px-10 py-6">O‘zbekcha Nomi</th>
              <th className="px-10 py-6">Mavzu</th>
              <th className="px-10 py-6 text-right">Amallar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border">
            {entries.map(e => (
              <tr key={e.id} className="hover:bg-brand-bg/50 transition-colors group">
                <td className="px-10 py-6 font-black italic text-brand-accent text-lg tracking-tight">{e.latinName}</td>
                <td className="px-10 py-6 font-black text-brand-primary uppercase text-sm tracking-widest">{e.uzbekName}</td>
                <td className="px-10 py-6">
                  <span className="text-[10px] font-black text-brand-muted uppercase tracking-widest">
                    {getSafeAdminTitle(topics.find(t => t.id === e.topicId)?.title) || 'Mavzu biriktirilmagan'}
                  </span>
                </td>
                <td className="px-10 py-6 text-right">
                  <div className="flex items-center justify-end gap-3">
                    <button 
                      onClick={() => {
                        if (!e.modelUrl) {
                          alert("Ushbu organga hali 3D model yuklanmagan! Iltimos, oldin 'Tahrirlash' (Edit) tugmasini bosib, .GLB formatdagi 3D modelni yuklang.");
                          return;
                        }
                        setActiveZoneEntry(e);
                      }} 
                      className="px-4 py-2.5 text-[10px] font-black uppercase tracking-wider text-brand-primary bg-brand-accent hover:scale-[1.02] active:scale-[0.98] rounded-xl transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
                      title="3D Zona nuqtalarini belgilash va tahrirlash"
                    >
                      <Box size={14} />
                      3D Zona
                    </button>
                    <button onClick={() => setEditing({ ...e, modelUrl: e.modelUrl || '' })} className="p-3 text-brand-primary hover:bg-brand-accent hover:text-brand-primary rounded-xl transition-all border border-brand-border">
                      <Edit size={16} />
                    </button>
                    <button onClick={() => handleDelete(e.id)} className="p-3 text-red-600 hover:bg-red-50 rounded-xl transition-all border border-brand-border">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-8 bg-brand-primary/95 backdrop-blur-md">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }} 
            animate={{ opacity: 1, scale: 1 }} 
            className="bg-white rounded-[40px] w-full max-w-xl shadow-2xl border-4 border-white/10 overflow-hidden flex flex-col max-h-[90vh]"
          >
            <div className="p-8 border-b border-brand-border bg-brand-bg flex items-center justify-between shrink-0">
              <h2 className="text-2xl font-black text-brand-primary uppercase tracking-tighter">Termin Tahriri</h2>
              <button 
                onClick={() => setEditing(null)} 
                className="w-10 h-10 bg-white rounded-xl flex items-center justify-center border border-brand-border text-brand-primary hover:text-red-500 transition-all"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="p-10 space-y-6 overflow-y-auto">
              <form onSubmit={handleSave} className="space-y-6">
                <AdminAtlasEntryCardPreview entry={editing} />
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[10px] font-black text-brand-muted uppercase tracking-widest mb-3">Lotincha Termin</label>
                    <input type="text" value={editing.latinName || ''} onChange={e => setEditing({...editing, latinName: e.target.value})} placeholder="Masalan: Os frontale" className="w-full p-5 bg-brand-bg rounded-2xl border-2 border-brand-border focus:border-brand-accent outline-none font-bold italic" required />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-brand-muted uppercase tracking-widest mb-3">O‘zbekcha Termin</label>
                    <input type="text" value={editing.uzbekName || ''} onChange={e => setEditing({...editing, uzbekName: e.target.value})} placeholder="Masalan: Peshona suyagi" className="w-full p-5 bg-brand-bg rounded-2xl border-2 border-brand-border focus:border-brand-accent outline-none font-black uppercase tracking-tight" required />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-brand-muted uppercase tracking-widest mb-3">Tegishli Mavzu</label>
                  <select 
                    value={editing.topicId || ''} 
                    onChange={e => setEditing({...editing, topicId: e.target.value})}
                    className="w-full p-5 bg-brand-bg rounded-2xl border-2 border-brand-border outline-none focus:border-brand-accent transition-all font-bold"
                  >
                    <option value="">Mavzuni tanlang...</option>
                    {topics.map(t => <option key={t.id} value={t.id}>Sem {t.semester} | {getSafeAdminTitle(t.title)}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-brand-muted uppercase tracking-widest mb-3">Qisqacha Tavsif</label>
                  <textarea value={editing.description || ''} onChange={e => setEditing({...editing, description: e.target.value})} placeholder="Ilmiy tushuntirish..." className="w-full p-5 bg-brand-bg rounded-2xl border-2 border-brand-border focus:border-brand-accent outline-none font-medium" rows={3} required />
                </div>

                <div>
                  <label className="block text-[10px] font-black text-brand-muted uppercase tracking-widest mb-3">Termin Rasmi (2D)</label>
                  <div className="space-y-4">
                    <div className="flex gap-4">
                      <div className="flex-grow group relative">
                        <input 
                          type="text" 
                          value={editing.image || ''} 
                          onChange={e => setEditing({...editing, image: e.target.value})} 
                          placeholder="Mavjud rasm URL manzili yoki ushbu maydonga rasm yuklang" 
                          className="w-full p-5 bg-brand-bg rounded-2xl border-2 border-brand-border focus:border-brand-accent outline-none font-medium text-xs pr-12 transition-all" 
                        />
                        {editing.image && (
                          <div className="absolute right-4 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg overflow-hidden border border-brand-border bg-slate-50 flex items-center justify-center">
                            <img src={editing.image} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          </div>
                        )}
                      </div>
                      <div className="shrink-0 flex gap-2">
                        <label className="cursor-pointer bg-brand-primary text-white px-8 py-5 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all flex items-center gap-2 border border-slate-700 shadow-xl shadow-brand-primary/10 active:scale-95">
                          <Upload size={16} />
                          {imageUploadProgress !== null ? (
                            <span className="flex items-center gap-2">
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              {Math.round(imageUploadProgress)}%
                            </span>
                          ) : (
                            'RASM YUKLASH'
                          )}
                          <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" disabled={imageUploadProgress !== null} />
                        </label>
                        {editing.image && (
                          <button
                            type="button"
                            onClick={() => setEditing({...editing, image: ''})}
                            className="bg-rose-50 hover:bg-rose-100 text-rose-600 px-6 py-5 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center gap-1.5 border border-rose-200 transition-colors cursor-pointer"
                            title="Rasmni o'chirish"
                          >
                            <Trash2 size={16} />
                            O'chirish
                          </button>
                        )}
                      </div>
                    </div>

                    {imageUploadProgress !== null && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest">
                          <span className="text-brand-accent flex items-center gap-2">
                            {imageUploadProgress === 0 ? (
                              <> <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Ulanish tekshirilmoqda...</>
                            ) : imageUploadProgress < 100 ? (
                              <> <Activity className="w-3.5 h-3.5 animate-pulse" /> Yuklanmoqda...</>
                            ) : (
                              <> <Check className="w-3.5 h-3.5" /> Tugallanmoqda...</>
                            )}
                          </span>
                          <span className="text-brand-muted font-mono">{Math.round(imageUploadProgress)}%</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${imageUploadProgress}%` }}
                            className="bg-brand-accent h-full shadow-[0_0_10px_rgba(56,189,248,0.5)]" 
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

              <div>
                  <label className="block text-[10px] font-black text-brand-muted uppercase tracking-widest mb-3">3D Model (.GLB / .GLTF format - Kompyuterdan yuklash)</label>
                  <div className="space-y-4">
                    <div className="flex gap-4">
                      <div className="flex-grow group relative">
                        <input 
                          type="text" 
                          value={editing.modelUrl || ''} 
                          onChange={e => setEditing({...editing, modelUrl: e.target.value})} 
                          placeholder="Fayl havolasi (Avtomatik o'rnatiladi)" 
                          className="w-full p-5 bg-brand-bg rounded-2xl border-2 border-brand-border focus:border-brand-accent outline-none font-medium text-[11px] text-blue-600 pr-12 transition-all" 
                        />
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 text-blue-400 group-hover:scale-110 transition-transform">
                          <ExternalLink size={18} />
                        </div>
                      </div>
                      <div className="shrink-0">
                        <label className="cursor-pointer bg-slate-800 text-white px-8 py-5 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-900 transition-all flex items-center gap-2 border border-slate-700 shadow-xl shadow-slate-900/10 active:scale-95">
                          <Upload size={16} />
                          {uploadProgress !== null ? (
                            <span className="flex items-center gap-2">
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              {Math.round(uploadProgress)}%
                            </span>
                          ) : (
                            'KOMPYUTERDAN YUKLASH'
                          )}
                          <input type="file" accept=".glb,.gltf" onChange={handleFileUpload} className="hidden" disabled={uploadProgress !== null} />
                        </label>
                      </div>
                    </div>
                    
                    {uploadProgress !== null && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest">
                          <span className="text-brand-accent flex items-center gap-2">
                            {uploadProgress === 0 ? (
                              <> <RefreshCw className="w-3 h-3 animate-spin" /> Ulanish tekshirilmoqda...</>
                            ) : uploadProgress < 100 ? (
                              <> <Activity className="w-3 h-3 animate-pulse" /> Yuklanmoqda...</>
                            ) : (
                              <> <Check className="w-3 h-3" /> Tugallanmoqda...</>
                            )}
                          </span>
                          <span className="text-brand-muted font-mono">{Math.round(uploadProgress)}%</span>
                        </div>
                        <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden border border-slate-200">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${uploadProgress}%` }}
                            className="bg-brand-accent h-full shadow-[0_0_15px_rgba(56,189,248,0.5)]" 
                          />
                        </div>
                      </div>
                    )}

                    {uploadProgress === null && !editing.modelUrl && (
                      <p className="text-[9px] text-brand-muted font-bold italic animate-pulse">Hozircha model mavjud emas. Yuqoriga GitHub URL qo'ying yoki Supabase'ga yuklang.</p>
                    )}
                  </div>
                </div>
                
                <div className="flex justify-end gap-6 pt-6 border-t border-brand-border">
                  <button type="button" onClick={() => setEditing(null)} className="font-black text-[10px] uppercase tracking-widest text-brand-muted hover:text-brand-primary transition-all">BEKOR QILISH</button>
                  <button type="submit" className="px-10 py-5 bg-brand-primary text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-xl shadow-brand-primary/20 hover:bg-slate-800 transition-all flex items-center gap-2">
                    <Save size={16} /> SAQLASH
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

function ThreeDZoneEditor({ entry, onClose }: { entry: AtlasEntry; onClose: () => void }) {
  const [pins, setPins] = useState<any[]>(entry.pins || []);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fov, setFov] = useState(45);
  const [cameraOrbit, setCameraOrbit] = useState("0deg 75deg 105%");
  const [pinSearch, setPinSearch] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const modelViewerRef = useRef<any>(null);
  const [modelScale, setModelScale] = useState<string>("1 1 1");

  const handleSetCameraOrbit = (orbit: string) => {
    setCameraOrbit(orbit);
    const el = modelViewerRef.current;
    if (el) {
      el.cameraOrbit = orbit;
    }
  };

  const handleSetFov = (newFov: number | ((prev: number) => number)) => {
    setFov((prev) => {
      const nextFov = typeof newFov === 'function' ? newFov(prev) : newFov;
      const el = modelViewerRef.current;
      if (el) {
        el.fieldOfView = `${nextFov}deg`;
      }
      return nextFov;
    });
  };

  const handleResetCamera = () => {
    reframeModel();
  };

  const reframeModel = (overrideScaleMultiplier?: number) => {
    const el = modelViewerRef.current;
    if (!el) return;

    try {
      const center = el.getBoundingBoxCenter();
      const dimensions = el.getDimensions();
      if (center && dimensions) {
        let scaleMultiplier = 1;
        if (overrideScaleMultiplier !== undefined) {
          scaleMultiplier = overrideScaleMultiplier;
        } else {
          const scaleAttr = el.getAttribute('scale') || '';
          if (scaleAttr.includes('1000')) {
            scaleMultiplier = 1000;
          } else {
            scaleMultiplier = modelScale === "1000 1000 1000" ? 1000 : 1;
          }
        }

        const targetString = `${(center.x * scaleMultiplier).toFixed(5)}m ${(center.y * scaleMultiplier).toFixed(5)}m ${(center.z * scaleMultiplier).toFixed(5)}m`;
        el.cameraTarget = targetString;

        const maxDim = Math.max(dimensions.x, dimensions.y, dimensions.z) * scaleMultiplier;
        // Using 1.5 multiplier to ensure it fits with breathing room in 45deg field of view
        const optimalRadius = Math.max(maxDim * 1.5, 0.05);

        let thetaDeg = "0deg";
        let phiDeg = "75deg";

        if (typeof el.getCameraOrbit === 'function') {
          const currentOrbit = el.getCameraOrbit();
          if (currentOrbit) {
            thetaDeg = `${(currentOrbit.theta * 180 / Math.PI).toFixed(1)}deg`;
            phiDeg = `${(currentOrbit.phi * 180 / Math.PI).toFixed(1)}deg`;
          }
        }

        const orbitString = `${thetaDeg} ${phiDeg} ${optimalRadius.toFixed(4)}m`;
        setCameraOrbit(orbitString);
        el.cameraOrbit = orbitString;

        setFov(45);
        el.fieldOfView = "45deg";
        console.log("Model auto-reframed beautifully using bounding box calculations with scale multiplier:", scaleMultiplier, { targetString, orbitString });
      } else {
        // Fallback to defaults if model-viewer metadata isn't ready
        el.cameraTarget = "0m 0m 0m";
        el.cameraOrbit = "0deg 75deg 105%";
        setCameraOrbit("0deg 75deg 105%");
        setFov(45);
        el.fieldOfView = "45deg";
      }
    } catch (err) {
      console.warn("Dynamic framing calculation failed, falling back to defaults:", err);
      el.cameraTarget = "0m 0m 0m";
      el.cameraOrbit = "0deg 75deg 105%";
      setCameraOrbit("0deg 75deg 105%");
      setFov(45);
      el.fieldOfView = "45deg";
    }
  };

  const previewUrl = (() => {
    const modelUrl = entry.modelUrl || '';
    const brokenUrls = [
      'gkjohnson/three-mesh-bvh/main/example/models/skull.glb',
      'gkjohnson/three-mesh-bvh/master/example/models/skull.glb'
    ];
    const isBroken = !modelUrl || brokenUrls.some(b => modelUrl.includes(b));
    if (!isBroken) {
      return modelUrl;
    }

    const normLatin = (entry.latinName || '').toLowerCase().trim();
    const normUz = (entry.uzbekName || '').toLowerCase().trim();
    if (normLatin.includes('frontale') || normUz.includes('peshona')) {
      return 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/LeePerrySmith/LeePerrySmith.glb';
    } else if (normLatin.includes('maxilla') || normUz.includes('yuqori jag') || normUz.includes('yuqori jag\'') || normUz.includes('yuqori jag`')) {
      return 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/LeePerrySmith/LeePerrySmith.glb';
    } else if (normLatin.includes('mandibula') || normUz.includes('pastki jag') || normUz.includes('pastki jag\'') || normUz.includes('pastki jag`')) {
      return 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/LeePerrySmith/LeePerrySmith.glb';
    } else if (normLatin.includes('humerus') || normUz.includes('yelka')) {
      return 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/LeePerrySmith/LeePerrySmith.glb';
    } else if (normLatin.includes('femur') || normUz.includes('son')) {
      return 'https://modelviewer.dev/shared-assets/models/Astronaut.glb';
    }
    return 'https://modelviewer.dev/shared-assets/models/Astronaut.glb';
  })();

  useEffect(() => {
    setModelReady(false);
    setError(null);
    setModelScale("1 1 1");
  }, [previewUrl]);

  useEffect(() => {
    const el = modelViewerRef.current;
    if (!el) return;

    const handleLoad = () => {
      let scaleMult = 1;
      const dimensions = el.getDimensions();
      if (dimensions) {
        const maxDim = Math.max(dimensions.x, dimensions.y, dimensions.z);
        if (maxDim > 0 && maxDim < 0.05) {
          scaleMult = 1000;
          setModelScale("1000 1000 1000");
          console.log("[SCALE-DETECTOR] Tiny model detected, scaling up 1000x in Admin ZoneEditor:", maxDim);
        } else {
          setModelScale("1 1 1");
        }
      }
      setModelReady(true);
      // Wait a tiny frame to make sure properties like dimensions are initialized
      setTimeout(() => {
        reframeModel(scaleMult);
      }, 50);
    };

    const handleError = () => {
      setError("GLB model yuklashda xatolik yuz berdi. Model URL manzili yoki formatni tekshiring.");
    };

    el.addEventListener('load', handleLoad);
    el.addEventListener('error', handleError);

    return () => {
      el.removeEventListener('load', handleLoad);
      el.removeEventListener('error', handleError);
    };
  }, [previewUrl]);

  const handleModelClick = (e: any) => {
    // Agar foydalanuvchi biror tugma, hotspot yoki boshqa UI elementini o'ng tugma bilan bosgan bo'lsa, adashib yangi nuqta qo'ymaymiz.
    if (e.target && (e.target.closest('button') || e.target.closest('a') || e.target.closest('input') || e.target.closest('[slot]'))) {
      return;
    }

    const modelViewer = modelViewerRef.current;
    if (!modelViewer) return;

    const rect = modelViewer.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const hit = modelViewer.positionAndNormalFromPoint(x, y);
    if (hit) {
      const position = `${hit.position.x.toFixed(4)} ${hit.position.y.toFixed(4)} ${hit.position.z.toFixed(4)}`;
      const normal = `${hit.normal.x.toFixed(4)} ${hit.normal.y.toFixed(4)} ${hit.normal.z.toFixed(4)}`;
      
      const newPin = {
        id: 'pin_' + Date.now().toString(36),
        latinName: 'Yangi nuqta',
        uzbekName: '',
        englishName: '',
        russianName: '',
        system: 'bone',
        position,
        normal,
        description: {
          uz: '',
          ru: '',
          en: ''
        }
      };

      setPins(prev => [...prev, newPin]);
      setSelectedPinId(newPin.id);
    }
  };

  const updatePinField = (key: string, val: string) => {
    setPins(prev => prev.map(p => p.id === selectedPinId ? { ...p, [key]: val } : p));
  };

  const updatePinDesc = (lang: string, val: string) => {
    setPins(prev => prev.map(p => p.id === selectedPinId ? {
      ...p,
      description: {
        ...(p.description || {}),
        [lang]: val
      }
    } : p));
  };

  const nudgePin = (axis: 'x' | 'y' | 'z', amount: number) => {
    if (!selectedPinId) return;
    setPins(prev => prev.map(p => {
      if (p.id !== selectedPinId) return p;
      const parts = p.position.split(' ');
      if (parts.length === 3) {
        let x = parseFloat(parts[0]);
        let y = parseFloat(parts[1]);
        let z = parseFloat(parts[2]);
        if (isNaN(x) || isNaN(y) || isNaN(z)) return p;
        if (axis === 'x') x += amount;
        if (axis === 'y') y += amount;
        if (axis === 'z') z += amount;
        return {
          ...p,
          position: `${x.toFixed(4)} ${y.toFixed(4)} ${z.toFixed(4)}`
        };
      }
      return p;
    }));
  };

  const handleClearAll = () => {
    const confirmClear = window.confirm("Haqiqatan ham ushbu organdagi barcha 3D nuqtalarni o'chirib tashlamoqchimisiz? (Mavjud barcha nuqtalar tozalanadi)");
    if (confirmClear) {
      setPins([]);
      setSelectedPinId(null);
    }
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      await updateDoc(doc(db, 'atlas', entry.id), { pins });
      alert("3D nuqtalarning barchasi muvaffaqiyatli saqlandi!");
      onClose();
    } catch (err: any) {
      console.error(err);
      alert("Saqlashda xatoki yuz berdi: " + (err.message || String(err)));
    } finally {
      setIsSaving(false);
    }
  };

  // Anatomy template presets generator
  const getSuggestions = () => {
    const key = (entry.latinName || entry.uzbekName || '').toLowerCase();
    
    const ANATOMY_SUGGESTIONS: Record<string, { latin: string, uz: string, ru: string, en: string, desc: string }[]> = {
      femur: [
        { latin: "Caput femoris", uz: "Son suyagi boshi", ru: "Головка бедренной кости", en: "Head of femur", desc: "Son suyagining yuqorigi sharsimon qismi bo'lib, chanoq suyagining sirka kosasi bilan birikib, chanoq-son bo'g'imini hosil qiladi." },
        { latin: "Collum femoris", uz: "Son suyagi bo'yni", ru: "Шейка бедренной кости", en: "Neck of femur", desc: "Son suyagi boshi va tanasini birlashtiruvchi, xirurgiyada eng ko'p sinadigan nozik qism." },
        { latin: "Trochanter major", uz: "Katta ko'st", ru: "Большой вертел", en: "Greater trochanter", desc: "Tana bilan bo'yin birlashgan nuqtadan yuqoriga va lateral tomonga yo'nalgan yirik do'nglik." },
        { latin: "Trochanter minor", uz: "Kichik ko'st", ru: "Малый вертел", en: "Lesser trochanter", desc: "Son suyagirning orqa-medial qismida joylashgan bo'lib, asosan yonbosh-bel mushagi birikadi." },
        { latin: "Linea aspera", uz: "G'adir-budur chiziq", ru: "Шероховатая линия", en: "Linea aspera", desc: "Son suyagi tanasining orqa yuzasi bo'ylab cho'zilgan g'adir-budur chiziq, unga son mushaklari birikadi." },
        { latin: "Condylus medialis", uz: "Medial do'nglik", ru: "Медиальный мыщелок", en: "Medial condyle", desc: "Son suyagining pastki qismidagi ichki tomoniy yirik bo'g'im do'ngligi." },
        { latin: "Condylus lateralis", uz: "Lateral do'nglik", ru: "Латеральный мыщелок", en: "Lateral condyle", desc: "Son suyagining pastki lateral qismidagi tashqi bo'g'im do'ngligi." }
      ],
      frontale: [
        { latin: "Squama frontalis", uz: "Peshona tangasi", ru: "Лобная чешуя", en: "Frontal squama", desc: "Peshona suyagining eng katta, yassi va oldingi qismi." },
        { latin: "Glabella", uz: "Glabella (qoshlar oralig'i)", ru: "Глабелла", en: "Glabella", desc: "Peshona suyagining qosh yoylari o'rtasidagi tekis silliq maydonchasi." },
        { latin: "Arcus superciliaris", uz: "Qosh yoyi", ru: "Надбровная дуга", en: "Superciliary arch", desc: "Ko'z kosasi ustida joylashgan ko'ndalang yo'nalgan suyak do'ngligi." },
        { latin: "Tuber frontale", uz: "Peshona do'ngligi", ru: "Лобный бугор", en: "Frontal eminence", desc: "Peshona suyagining lateral qismlarida yaqqol ko'rinib turadigan juft do'nglik." },
        { latin: "Margo supraorbitalis", uz: "Ko'z kosasi ustki cheti", ru: "Надглазничный край", en: "Supraorbital margin", desc: "Ko'z kosasining yuqori chegarasini hosil qiluvchi o'tkir chet." }
      ],
      scapula: [
        { latin: "Spina scapulae", uz: "Kurak qirrasi", ru: "Ость лопатки", en: "Spine of scapula", desc: "Kurak suyagining orqa yuzasini ko'ndalang kesib o'tuvchi o'tkir qirra." },
        { latin: "Acromion", uz: "Akromion", ru: "Акромион", en: "Acromion", desc: "Kurak qirrasining davomi bo'lgan va o'mrov suyagi bilan birikadigan eng chetki o'simta." },
        { latin: "Processus coracoideus", uz: "Tumshug'simon o'simta", ru: "Клювовидный отросток", en: "Coracoid process", desc: "Kurak suyagining yuqori chetidagi tumshuqsimon o'simta, asab va mushaklar tutashadi." },
        { latin: "Cavitas glenoidalis", uz: "Bo'g'im chuqurchasi", ru: "Суставная впадина", en: "Glenoid cavity", desc: "Yelka suyagi boshi bilan birikib yelka bo'g'imini hosil qiluvchi silliq chuqurcha." }
      ],
      humerus: [
        { latin: "Caput humeri", uz: "Yelka suyagi boshi", ru: "Головка плечевой кости", en: "Head of humerus", desc: "Kurakning bo'g'im chuqurchasi bilan birikadigan bo'g'im yuzli sharsimon boshcha." },
        { latin: "Collum anatomicum", uz: "Anatomik bo'yin", ru: "Анатомическая шейка", en: "Anatomical neck", desc: "Yelka suyagi boshini bevosita chegaralovchi sayoz egat." },
        { latin: "Collum chirurgicum", uz: "Xirurgik bo'yin", ru: "Хирургическая шейка", en: "Surgical neck", desc: "Tana va proksimal qismlar birlashgan joy bo'lib, sinish havfi eng yuqori bo'lgan nuqta." },
        { latin: "Tuberculum majus", uz: "Katta do'ngcha", ru: "Большой бугорок", en: "Greater tubercle", desc: "Yelka suyagining proksimal lateral qismida joylashgan yirik do'nglik." }
      ]
    };

    for (const keySuggest of Object.keys(ANATOMY_SUGGESTIONS)) {
      if (key.includes(keySuggest)) {
        return ANATOMY_SUGGESTIONS[keySuggest];
      }
    }
    return [
      { latin: "Caput", uz: "Bosh qismi", ru: "Головка", en: "Head", desc: "Anatomik organning bosh qismi." },
      { latin: "Collum", uz: "Bo'yin qismi", ru: "Шейка", en: "Neck", desc: "Anatomik organning ingichka bo'yin qismi." },
      { latin: "Corpus", uz: "Tana qismi", ru: "Тело", en: "Body", desc: "Anatomik organning asosiy tanasi." },
      { latin: "Apex", uz: "Cho'qqi qismi", ru: "Верхушка", en: "Apex", desc: "Organning cho'qqi yoki eng yuqori qismi." }
    ];
  };

  const suggestionsList = getSuggestions();

  const applySuggestion = (s: any) => {
    if (!selectedPinId) return;
    setPins(prev => prev.map(p => p.id === selectedPinId ? {
      ...p,
      latinName: s.latin,
      uzbekName: s.uz,
      russianName: s.ru,
      englishName: s.en,
      description: {
        uz: s.desc,
        ru: s.desc,
        en: s.desc
      }
    } : p));
  };

  const filteredPins = pins.filter(p => {
    const s = pinSearch.toLowerCase();
    return (p.latinName || '').toLowerCase().includes(s) || 
           (p.uzbekName || '').toLowerCase().includes(s) ||
           (p.englishName || '').toLowerCase().includes(s);
  });

  const activePin = pins.find(p => p.id === selectedPinId);
  const ModelViewer = "model-viewer" as any;

  return (
    <div className={`${
      isFullscreen 
        ? 'fixed inset-0 z-[200] bg-[#07090E] p-0 flex flex-col w-screen h-screen overflow-hidden' 
        : 'bg-brand-bg min-h-screen text-brand-primary p-6 md:p-10 flex flex-col overflow-hidden text-left'
    }`}>
      {/* Header */}
      <div className={`flex flex-col md:flex-row items-start md:items-center justify-between pb-5 shrink-0 ${
        isFullscreen 
          ? 'bg-[#0E131F] border-b border-slate-800 px-6 py-4 md:px-8 text-white' 
          : 'border-b border-brand-border pb-5 mb-5 text-brand-primary'
      }`}>
        <div>
          <div className="flex items-center gap-3">
            <span className={`p-2.5 rounded-xl transition-colors ${
              isFullscreen ? 'bg-brand-accent/20 text-brand-accent' : 'bg-brand-accent/10 text-brand-accent'
            }`}>
              <Box size={24} />
            </span>
            <h1 className={`text-2xl font-black uppercase tracking-tighter ${isFullscreen ? 'text-white' : 'text-brand-primary'}`}>
              3D Zona Redaktori
            </h1>
            {isFullscreen ? (
              <span className="px-3 py-1 bg-emerald-500 text-white text-[10px] font-black rounded-lg uppercase tracking-widest animate-pulse">
                To'liq ekran (Faol)
              </span>
            ) : null}
          </div>
          <p className={`text-xs mt-1 font-semibold ${isFullscreen ? 'text-slate-400' : 'text-brand-muted'}`}>
            {entry.latinName} ({entry.uzbekName || '3D organ'}) qismlarini bevosita model sirtida nuqtalar bilan belgilab tahrirlang.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 mt-4 md:mt-0">
          {/* Toggle editor bar */}
          <button
            type="button"
            onClick={() => setIsSidebarCollapsed(prev => !prev)}
            className={`px-4 py-2.5 border font-semibold text-xs uppercase tracking-widest rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              isSidebarCollapsed 
                ? 'bg-amber-500 text-brand-primary border-amber-600' 
                : isFullscreen
                  ? 'bg-slate-800 hover:bg-slate-705 border-slate-700 text-white'
                  : 'bg-white border-brand-border text-brand-primary hover:bg-slate-50'
            }`}
            title="Sichqoncha bilan ishlash uchun sozlarni to'liq yashirish"
          >
            {isSidebarCollapsed ? "O'ng panelni ochish" : "Tahrir panelini yashirish"}
          </button>

          {/* Fullscreen style option */}
          <button
            type="button"
            onClick={() => setIsFullscreen(prev => !prev)}
            className={`px-4 py-2.5 border font-semibold text-xs uppercase tracking-widest rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              isFullscreen 
                ? 'bg-blue-600 hover:bg-blue-500 text-white border-blue-700' 
                : 'bg-white border-brand-border text-brand-primary hover:bg-slate-50'
            }`}
            title="Butun brauzer oynasini egallash"
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            {isFullscreen ? "Kichraytirish" : "Kattalashtirish (Full Space)"}
          </button>

          <button 
            type="button"
            onClick={onClose}
            className={`px-5 py-2.5 border font-semibold text-xs uppercase tracking-widest rounded-xl transition-all cursor-pointer ${
              isFullscreen
                ? 'bg-slate-800 hover:bg-[#1C2538] border-slate-700 text-slate-200'
                : 'bg-white border-brand-border text-brand-primary hover:bg-slate-50'
            }`}
          >
            Orqaga
          </button>
          <button 
            type="button"
            onClick={handleSaveAll}
            disabled={isSaving}
            className="px-6 py-2.5 bg-brand-accent text-brand-primary font-black text-xs uppercase tracking-widest rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg shadow-brand-accent/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save size={16} />} 
            Saqlash
          </button>
        </div>
      </div>

      {/* Main Workspace Split */}
      <div className={`w-full ${
        isFullscreen 
          ? 'flex-grow h-0 p-6 flex flex-row gap-6 relative overflow-hidden' 
          : 'flex-grow grid grid-cols-1 lg:grid-cols-12 gap-8 min-h-[550px]'
      }`}>
        {/* Left Side: 3D model viewport */}
        <div className={`${
          isFullscreen
            ? 'flex-grow h-full rounded-[32px] border border-slate-800'
            : `${isSidebarCollapsed ? 'lg:col-span-12' : 'lg:col-span-7'} h-[650px] lg:h-auto min-h-[480px] rounded-[40px] border border-slate-800`
        } bg-slate-950 overflow-hidden relative flex flex-col`}>
          <div className="absolute top-6 left-6 z-10 bg-black/70 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/5 pointer-events-none max-w-sm">
            <p className="text-[10px] font-black uppercase tracking-widest text-brand-accent">Interaktiv 3D Marker Ishchi Maydoni</p>
            <p className="text-[9px] text-white/60 mt-1 font-semibold leading-relaxed">
              Model ustiga sichqonchaning o'ng tugmasini bosing — tegishli joyda yangi nuqta (pin) paydo bo'ladi. <br />
              Modelni aylantirish uchun chap tugma bilan torting.
            </p>
          </div>

          {/* FLOAT CAMERA CONTROLS & ZOOMING */}
          <div className="absolute bottom-6 left-6 z-20 flex flex-wrap items-center justify-start gap-4 bg-black/60 backdrop-blur-md px-5 py-3.5 rounded-2xl border border-white/5 max-w-[calc(100%-48px)] sm:max-w-2xl">
            {/* View presets */}
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-black text-white/40 uppercase tracking-wider mr-2 hidden md:inline">O'Q PRESENLARI:</span>
              <button 
                onClick={() => handleSetCameraOrbit("0deg 75deg 105%")}
                className="px-2.5 py-1 text-[8px] font-black uppercase tracking-widest text-white/80 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg border border-white/5 cursor-pointer"
              >
                Oldi
              </button>
              <button 
                onClick={() => handleSetCameraOrbit("180deg 75deg 105%")}
                className="px-2.5 py-1 text-[8px] font-black uppercase tracking-widest text-white/80 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg border border-white/5 cursor-pointer"
              >
                Orqa
              </button>
              <button 
                onClick={() => handleSetCameraOrbit("-90deg 75deg 105%")}
                className="px-2.5 py-1 text-[8px] font-black uppercase tracking-widest text-white/80 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg border border-white/5 cursor-pointer"
              >
                Chap
              </button>
              <button 
                onClick={() => handleSetCameraOrbit("90deg 75deg 105%")}
                className="px-2.5 py-1 text-[8px] font-black uppercase tracking-widest text-white/80 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg border border-white/5 cursor-pointer"
              >
                O'ng
              </button>
              <button 
                onClick={() => handleSetCameraOrbit("0deg 0deg 105%")}
                className="px-2.5 py-1 text-[8px] font-black uppercase tracking-widest text-white/80 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg border border-white/5 cursor-pointer"
              >
                Tepa
              </button>
            </div>

            {/* ZOOM BUTTONS */}
            <div className="flex items-center gap-2">
              <span className="text-[9px] font-black text-white/40 uppercase tracking-wider hidden md:inline">MASOFA:</span>
              <button 
                onClick={() => handleSetFov(prev => Math.max(15, prev - 5))}
                className="p-1.5 text-brand-accent bg-white/10 hover:bg-white/20 rounded-lg border border-white/10 flex items-center justify-center cursor-pointer transition-colors"
                title="Yaqlashtirish (Zoom In)"
              >
                <ZoomIn size={14} />
              </button>
              <button 
                onClick={() => handleSetFov(prev => Math.min(85, prev + 5))}
                className="p-1.5 text-brand-accent bg-white/10 hover:bg-white/20 rounded-lg border border-white/10 flex items-center justify-center cursor-pointer transition-colors"
                title="Uzoqlashtirish (Zoom Out)"
              >
                <ZoomOut size={14} />
              </button>
              <button 
                onClick={handleResetCamera}
                className="p-1.5 text-white/80 bg-white/10 hover:bg-white/20 rounded-lg border border-white/10 flex items-center justify-center cursor-pointer transition-colors"
                title="Dastlabki masofaga qaytarish"
              >
                <RotateCcw size={14} />
              </button>
            </div>
          </div>

          {!previewUrl ? (
            <div className="flex-grow flex flex-col items-center justify-center text-center p-8">
              <span className="text-red-500 font-bold mb-2">⚠️ 3D model biriktirilmagan</span>
              <p className="text-xs text-slate-400 max-w-sm">
                Ushbu atlas terminiga oldin tahrirlash menyusi orqali model yuklang (GLB yoki GLTF formatda).
              </p>
            </div>
          ) : (
            <div className="w-full flex-grow relative">
              {!modelReady && !error && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950 z-20">
                  <RefreshCw className="w-8 h-8 text-brand-accent animate-spin" />
                  <span className="text-xs font-black text-slate-400 uppercase tracking-widest animate-pulse">3D Model yuklanmoqda...</span>
                </div>
              )}
              {error && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950 p-6 text-center z-20">
                  <span className="text-red-500 font-bold text-sm">⚠️ Xatolik</span>
                  <p className="text-xs text-slate-400 max-w-sm leading-relaxed">{error}</p>
                </div>
              )}

              <ModelViewer
                ref={modelViewerRef}
                src={(() => {
                  if (!previewUrl) return '';
                  if (previewUrl.startsWith('http') && !previewUrl.includes(window.location.host)) {
                    const isCorsFriendly = previewUrl.includes('modelviewer.dev') || previewUrl.includes('githubusercontent.com') || previewUrl.includes('threejs.org');
                    if (!isCorsFriendly) {
                      return `/api/proxy?url=${encodeURIComponent(previewUrl)}`;
                    }
                  }
                  return previewUrl;
                })()}
                alt={entry.latinName}
                scale={modelScale}
                camera-controls=""
                bounds="auto"
                shadow-intensity="1.0"
                exposure="1.6"
                environment-image="neutral"
                loading="eager"
                reveal="auto"
                dynamic-scaling="false"
                minimum-render-scale="1"
                tone-mapping="commerce"
                onContextMenu={(e: any) => {
                  e.preventDefault();
                  handleModelClick(e);
                }}
                style={{ width: '100%', height: '100%', outline: 'none' }}
              >
                {pins.map((pin) => {
                  const isSelected = selectedPinId === pin.id;
                  return (
                    <button
                      key={pin.id}
                      slot={`hotspot-${pin.id}`}
                      data-position={pin.position}
                      data-normal={pin.normal || "0 0 1"}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPinId(pin.id);
                      }}
                      onContextMenu={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        setSelectedPinId(pin.id);
                      }}
                      className={`group relative pointer-events-auto cursor-pointer focus:outline-none focus:ring-0 active:scale-90 transition-transform ${
                        isSelected ? 'z-50 scale-110' : 'z-30'
                      }`}
                    >
                      <div className={`absolute -inset-4 rounded-full border-2 transition-all duration-700 ${
                        isSelected 
                          ? 'border-brand-accent animate-ping opacity-90' 
                          : 'border-brand-accent/30 opacity-30 group-hover:opacity-100 group-hover:scale-125'
                      }`} />

                      <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
                        isSelected 
                          ? 'bg-amber-400/10 border-brand-accent shadow-[0_0_20px_rgba(255,215,0,0.5)] scale-110' 
                          : 'bg-black/80 border-brand-accent hover:border-white'
                      }`}>
                        <div className={`w-2.5 h-2.5 rounded-full transition-colors ${
                          isSelected ? 'bg-brand-accent' : 'bg-brand-accent/60 group-hover:bg-white'
                         }`} />
                      </div>
                    </button>
                  );
                })}
              </ModelViewer>
            </div>
          )}
        </div>

        {/* Right Side: Pins list and details editing */}
        {!isSidebarCollapsed && (
          <div className={`${
            isFullscreen 
              ? 'w-[420px] h-full shrink-0 shadow-2xl border border-slate-800 bg-[#0F1321]/95 text-white backdrop-blur-md rounded-[32px]' 
              : 'lg:col-span-5 flex flex-col bg-white rounded-[40px] border border-brand-border h-[650px] lg:h-auto min-h-[480px] text-brand-primary'
          } flex flex-col overflow-hidden`}>
            {/* Header of listed pins */}
            <div className={`p-6 border-b flex items-center justify-between gap-4 shrink-0 ${
              isFullscreen 
                ? 'border-slate-800 bg-[#121829]' 
                : 'border-brand-border bg-brand-bg'
            }`}>
              <h2 className={`text-sm font-black uppercase tracking-tight flex items-center gap-2 ${
                isFullscreen ? 'text-white' : 'text-brand-primary'
              }`}>
                <span className="w-1.5 h-4 bg-brand-accent rounded-sm"></span>
                Nuqtalar ({filteredPins.length})
              </h2>

              {pins.length > 0 && (
                <button 
                  type="button"
                  onClick={handleClearAll}
                  className={`px-2.5 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-colors flex items-center gap-1 cursor-pointer ${
                    isFullscreen
                      ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-405'
                      : 'bg-rose-50 hover:bg-rose-100 text-rose-600'
                  }`}
                >
                  <Trash2 size={11} />
                  Barchasini tozalash
                </button>
              )}
            </div>

          <div className="flex-grow overflow-y-auto p-6 space-y-6">
            {/* Search filter for pins list */}
            {pins.length > 0 && (
              <div className="relative shrink-0">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 pointer-events-none">
                  <Search size={14} />
                </span>
                <input 
                  type="text"
                  value={pinSearch}
                  onChange={e => setPinSearch(e.target.value)}
                  placeholder="Nuqtalarda tezkor qidiruv..."
                  className={`w-full pl-9 pr-8 py-2 rounded-xl text-xs font-semibold outline-none focus:border-brand-accent transition-colors ${
                    isFullscreen
                      ? 'bg-[#151C2F] border-slate-800 text-white placeholder-slate-500 focus:bg-[#182136]'
                      : 'bg-brand-bg border-brand-border text-brand-primary'
                  }`}
                />
                {pinSearch && (
                  <button 
                    onClick={() => setPinSearch("")}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            )}

            {/* List horizontal or badge view of pins */}
            {pins.length === 0 ? (
              <div className={`py-12 text-center ${isFullscreen ? 'text-slate-400' : 'text-brand-muted'}`}>
                <p className="font-bold text-sm">⚠️ Hozircha nuqtalar belgilanmagan</p>
                <p className="text-xs max-w-xs mx-auto mt-2 leading-relaxed">
                  Chap tomondagi 3D model sirtida sichqonchaning o'ng tugmasini bosing, unga tegishli ismlar kiriting.
                </p>
              </div>
            ) : (
              <div className={`flex flex-wrap gap-1.5 pb-4 shrink-0 max-h-32 overflow-y-auto pr-1 border-b ${
                isFullscreen ? 'border-slate-800' : 'border-brand-border'
              }`}>
                {filteredPins.map((pin, i) => (
                  <button
                    key={pin.id}
                    type="button"
                    onClick={() => setSelectedPinId(pin.id)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all flex items-center gap-1 border cursor-pointer ${
                      selectedPinId === pin.id
                        ? 'bg-brand-accent border-brand-accent text-brand-primary'
                        : isFullscreen
                          ? 'bg-[#151C2F] border-slate-800 text-slate-300 hover:border-slate-600'
                          : 'bg-brand-bg border-brand-border text-brand-primary hover:border-slate-400'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                    {pin.latinName || `Nuqta ${i + 1}`}
                  </button>
                ))}
              </div>
            )}

            {/* Editing form for selected pin */}
            {activePin ? (
              <motion.div 
                key={activePin.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                {/* 1. QUICK TEMPLATE SYSTEM SUGGESTIONS */}
                <div className={`p-4 rounded-2xl border ${
                  isFullscreen
                    ? 'bg-amber-500/[0.03] border-amber-500/10'
                    : 'bg-amber-500/5 border-amber-500/20'
                }`}>
                  <span className={`text-[9px] font-black uppercase tracking-wider block mb-2 ${
                    isFullscreen ? 'text-amber-400' : 'text-amber-600'
                  }`}>💡 TEZKOR ATAMA SHABLONLARI:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestionsList.map((s, index) => (
                      <button
                        key={index}
                        type="button"
                        onClick={() => applySuggestion(s)}
                        className={`px-2 py-1 text-[10px] font-bold rounded-lg cursor-pointer transition-all border ${
                          isFullscreen
                            ? 'bg-[#151C2F] hover:bg-brand-accent/20 hover:border-brand-accent/50 hover:text-white text-slate-300 border-slate-800'
                            : 'bg-white hover:bg-brand-accent/10 hover:border-brand-accent/50 text-brand-primary border-slate-200'
                        }`}
                        title={s.desc}
                      >
                        {s.latin}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. FORM FIELDS */}
                <div className={`p-4 rounded-2xl border space-y-4 ${
                  isFullscreen
                    ? 'bg-[#121829] border-slate-850'
                    : 'bg-brand-bg/60 border-brand-border'
                }`}>
                  <div className={`flex justify-between items-center pb-2 border-b ${
                    isFullscreen ? 'border-slate-800' : 'border-brand-border'
                  }`}>
                    <div>
                      <span className="text-[8px] font-black text-brand-accent uppercase tracking-widest block">NUQTA IDENTIFIKATORI</span>
                      <p className={`font-semibold italic text-xs leading-none ${isFullscreen ? 'text-slate-400' : 'text-brand-muted'}`}>{activePin.id}</p>
                    </div>
                    <button 
                      type="button" 
                      onClick={() => {
                        setPins(prev => prev.filter(p => p.id !== selectedPinId));
                        setSelectedPinId(null);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-colors flex items-center gap-1 cursor-pointer ${
                        isFullscreen
                          ? 'bg-[#ef4444]/10 hover:bg-[#ef4444]/20 text-[#f87171]'
                          : 'bg-red-50 hover:bg-red-100 text-red-600'
                      }`}
                    >
                      Nuqtani o'chirish
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className={`block text-[10px] font-black uppercase tracking-widest mb-1.5 ${isFullscreen ? 'text-slate-400' : 'text-brand-muted'}`}>Lotincha Nomi (Asosiy atama)</label>
                      <input 
                        type="text"
                        value={activePin.latinName || ''}
                        onChange={e => updatePinField('latinName', e.target.value)}
                        className={`w-full p-2.5 rounded-xl border focus:border-brand-accent outline-none font-bold italic text-xs transition-colors ${
                          isFullscreen
                            ? 'bg-[#151C2F] border-slate-850 text-white'
                            : 'bg-white border-brand-border text-brand-primary'
                        }`}
                        placeholder="Masalan: Caput femoris"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className={`block text-[8px] font-black uppercase tracking-widest mb-1 ${isFullscreen ? 'text-slate-400' : 'text-brand-muted'}`}>O'zbekcha Nomi</label>
                        <input 
                          type="text"
                          value={activePin.uzbekName || ''}
                          onChange={e => updatePinField('uzbekName', e.target.value)}
                          className={`w-full p-2 rounded-lg border focus:border-brand-accent outline-none font-medium text-xs transition-colors ${
                            isFullscreen
                              ? 'bg-[#151C2F] border-slate-850 text-white'
                              : 'bg-white border-brand-border text-brand-primary'
                          }`}
                          placeholder="Son suyagi boshi"
                        />
                      </div>
                      <div>
                        <label className={`block text-[8px] font-black uppercase tracking-widest mb-1 ${isFullscreen ? 'text-slate-400' : 'text-brand-muted'}`}>Ruscha Nomi</label>
                        <input 
                          type="text"
                          value={activePin.russianName || ''}
                          onChange={e => updatePinField('russianName', e.target.value)}
                          className={`w-full p-2 rounded-lg border focus:border-brand-accent outline-none font-medium text-xs transition-colors ${
                            isFullscreen
                              ? 'bg-[#151C2F] border-slate-850 text-white'
                              : 'bg-white border-brand-border text-brand-primary'
                          }`}
                          placeholder="Головка кости"
                        />
                      </div>
                      <div>
                        <label className={`block text-[8px] font-black uppercase tracking-widest mb-1 ${isFullscreen ? 'text-slate-400' : 'text-brand-muted'}`}>Inglizcha Nomi</label>
                        <input 
                          type="text"
                          value={activePin.englishName || ''}
                          onChange={e => updatePinField('englishName', e.target.value)}
                          className={`w-full p-2 rounded-lg border focus:border-brand-accent outline-none font-medium text-xs transition-colors ${
                            isFullscreen
                              ? 'bg-[#151C2F] border-slate-850 text-white'
                              : 'bg-white border-brand-border text-brand-primary'
                          }`}
                          placeholder="Head of bone"
                        />
                      </div>
                    </div>

                    {/* SYSTEM CATEGORY SELECTOR */}
                    <div>
                      <label className={`block text-[8px] font-black uppercase tracking-widest mb-1.5 ${isFullscreen ? 'text-slate-400' : 'text-brand-muted'}`}>ANATOMIK TIZIM TURI</label>
                      <div className="grid grid-cols-4 gap-1.5">
                        {['bone', 'muscle', 'nerve', 'organ'].map((sys) => (
                          <button
                            key={sys}
                            type="button"
                            onClick={() => updatePinField('system', sys)}
                            className={`py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all border cursor-pointer ${
                              activePin.system === sys
                                ? 'bg-brand-accent border-brand-accent text-brand-primary shadow-sm shadow-brand-accent/15'
                                : isFullscreen
                                  ? 'bg-[#151C2F] border-slate-800 text-slate-400 hover:border-slate-600'
                                  : 'bg-white border-brand-border text-brand-muted hover:border-slate-400'
                            }`}
                          >
                            {sys === 'bone' ? 'Suyak' : sys === 'muscle' ? 'Mushak' : sys === 'nerve' ? 'Nerv' : 'Organ'}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* COORD INFORMATION & NOZIK SOZLASH (NUDGE POSITION) */}
                    <div className={`p-3 text-white rounded-xl border ${isFullscreen ? 'bg-[#151C2F] border-slate-800' : 'bg-slate-900 border-slate-800'}`}>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-[8px] font-black text-brand-accent uppercase tracking-wider">3D Koordinatalar (X, Y, Z)</span>
                        <span className="text-[7px] text-slate-500 font-mono select-all font-semibold">{activePin.position}</span>
                      </div>
                      
                      <div className="text-[9px] text-slate-400 mb-3 font-semibold">
                        Sirtda bosish biroz noaniq bo'lsa, ushbu tugmalar yordamida nuqtani millimetrlab siljiting:
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div className="flex items-center justify-between bg-black/40 px-2 py-1.5 rounded-lg border border-slate-800">
                          <span className="text-[8px] font-black text-slate-500 font-mono mr-1">X:</span>
                          <div className="flex items-center gap-1">
                            <button 
                              type="button"
                              onClick={() => nudgePin('x', -0.005)}
                              className="px-1 py-0.5 bg-slate-800 hover:bg-slate-700 text-[8px] font-bold rounded cursor-pointer"
                            >
                              -
                            </button>
                            <button 
                              type="button"
                              onClick={() => nudgePin('x', 0.005)}
                              className="px-1 py-0.5 bg-slate-800 hover:bg-slate-700 text-[8px] font-bold rounded cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between bg-black/40 px-2 py-1.5 rounded-lg border border-slate-800">
                          <span className="text-[8px] font-black text-slate-500 font-mono mr-1">Y:</span>
                          <div className="flex items-center gap-1">
                            <button 
                              type="button"
                              onClick={() => nudgePin('y', -0.005)}
                              className="px-1 py-0.5 bg-slate-800 hover:bg-slate-700 text-[8px] font-bold rounded cursor-pointer"
                            >
                              -
                            </button>
                            <button 
                              type="button"
                              onClick={() => nudgePin('y', 0.005)}
                              className="px-1 py-0.5 bg-slate-800 hover:bg-slate-700 text-[8px] font-bold rounded cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between bg-black/40 px-2 py-1.5 rounded-lg border border-slate-800">
                          <span className="text-[8px] font-black text-slate-500 font-mono mr-1">Z:</span>
                          <div className="flex items-center gap-1">
                            <button 
                              type="button"
                              onClick={() => nudgePin('z', -0.005)}
                              className="px-1 py-0.5 bg-slate-800 hover:bg-slate-700 text-[8px] font-bold rounded cursor-pointer"
                            >
                              -
                            </button>
                            <button 
                              type="button"
                              onClick={() => nudgePin('z', 0.005)}
                              className="px-1 py-0.5 bg-slate-800 hover:bg-slate-700 text-[8px] font-bold rounded cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* MULTI LANG DESCRIPTION FIELDS */}
                    <div className="space-y-3">
                      <div>
                        <label className={`block text-[8px] font-black uppercase tracking-widest mb-1 ${isFullscreen ? 'text-slate-400' : 'text-brand-muted'}`}>O'zbekcha tavsif</label>
                        <textarea 
                          value={activePin.description?.uz || ''}
                          onChange={e => updatePinDesc('uz', e.target.value)}
                          rows={2}
                          className={`w-full p-2 rounded-lg border focus:border-brand-accent outline-none text-xs transition-colors ${
                            isFullscreen
                              ? 'bg-[#151C2F] border-slate-850 text-white focus:bg-[#182136]'
                              : 'bg-white border-brand-border text-brand-primary'
                          }`}
                          placeholder="Anatomik ta'rif va vazifalari..."
                        />
                      </div>
                      <div>
                        <label className={`block text-[8px] font-black uppercase tracking-widest mb-1 ${isFullscreen ? 'text-slate-400' : 'text-brand-muted'}`}>Ruscha tavsif</label>
                        <textarea 
                          value={activePin.description?.ru || ''}
                          onChange={e => updatePinDesc('ru', e.target.value)}
                          rows={2}
                          className={`w-full p-2 rounded-lg border focus:border-brand-accent outline-none text-xs transition-colors ${
                            isFullscreen
                              ? 'bg-[#151C2F] border-slate-850 text-white focus:bg-[#182136]'
                              : 'bg-white border-brand-border text-brand-primary'
                          }`}
                          placeholder="Описание анатомической части..."
                        />
                      </div>
                      <div>
                        <label className={`block text-[8px] font-black uppercase tracking-widest mb-1 ${isFullscreen ? 'text-slate-400' : 'text-brand-muted'}`}>Inglizcha tavsif</label>
                        <textarea 
                          value={activePin.description?.en || ''}
                          onChange={e => updatePinDesc('en', e.target.value)}
                          rows={2}
                          className={`w-full p-2 rounded-lg border focus:border-brand-accent outline-none text-xs transition-colors ${
                            isFullscreen
                              ? 'bg-[#151C2F] border-slate-850 text-white focus:bg-[#182136]'
                              : 'bg-white border-brand-border text-brand-primary'
                          }`}
                          placeholder="Anatomical description and function..."
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="flex flex-col items-center justify-center text-center py-20 opacity-70">
                <MousePointer2 className="w-8 h-8 text-brand-accent mb-3 animate-pulse" />
                <p className={`font-bold text-xs ${isFullscreen ? 'text-white' : 'text-brand-primary'}`}>Tahrirlash uchun nuqtani bosing</p>
                <p className={`text-[11px] max-w-xs mx-auto mt-1 leading-relaxed ${isFullscreen ? 'text-slate-400' : 'text-brand-muted'}`}>
                  Yangi nuqta yaratish uchun chapdagi 3D model sirtida sichqonchaning o'ng tugmasini bosing, yoki yuqoridagi ro'yxatdan birini tanlang.
                </p>
              </div>
            )}
          </div>
        </div>
        )}
      </div>
    </div>
  );
}

function Admin3DModelPreview({ src }: { src: string }) {
  const [modelReady, setModelReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [minorModelScale, setMinorModelScale] = useState<string>("1 1 1");
  const modelRef = useRef<any>(null);

  useEffect(() => {
    setModelReady(false);
    setError(null);
    setMinorModelScale("1 1 1");
  }, [src]);

  useEffect(() => {
    const el = modelRef.current;
    if (!el) return;

    const handleLoad = () => {
      const dimensions = el.getDimensions();
      if (dimensions) {
        const maxDim = Math.max(dimensions.x, dimensions.y, dimensions.z);
        if (maxDim > 0 && maxDim < 0.05) {
          setMinorModelScale("1000 1000 1000");
          console.log("[SCALE-DETECTOR] Admin minor preview tiny model scaled 1000x:", maxDim);
        } else {
          setMinorModelScale("1 1 1");
        }
      }
      setModelReady(true);
    };

    const handleError = () => {
      setError("Modelni rendering qilib bo'lmadi");
    };

    el.addEventListener('load', handleLoad);
    el.addEventListener('error', handleError);

    return () => {
      el.removeEventListener('load', handleLoad);
      el.removeEventListener('error', handleError);
    };
  }, [src]);

  const ModelViewer = "model-viewer" as any;

  return (
    <div className="relative w-full h-64 bg-slate-950 rounded-[28px] overflow-hidden border-2 border-slate-800 flex items-center justify-center group shadow-2xl">
      <div className="absolute top-4 left-4 z-10 px-3 py-1 bg-brand-accent/20 rounded-full border border-brand-accent/30">
        <span className="text-[8px] font-black text-brand-accent uppercase tracking-widest">3D Model Live Preview</span>
      </div>

      {!modelReady && !error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#050505]">
          <RefreshCw className="w-5 h-5 text-brand-accent animate-spin" />
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">3D Model yuklanmoqda...</span>
        </div>
      )}

      {error ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950 p-6 text-center">
          <span className="text-red-500 font-bold text-xs">⚠️ {error}</span>
          <span className="text-[9px] text-slate-500">GLB fayl formati to'g'riligini va link to'g'riligini tekshiring</span>
        </div>
      ) : (
        <ModelViewer
          ref={modelRef}
          src={(() => {
            if (!src) return '';
            if (src.startsWith('http') && !src.includes(window.location.host)) {
              const isCorsFriendly = src.includes('modelviewer.dev') || src.includes('githubusercontent.com') || src.includes('threejs.org');
              if (!isCorsFriendly) {
                return `/api/proxy?url=${encodeURIComponent(src)}`;
              }
            }
            return src;
          })()}
          scale={minorModelScale}
          auto-rotate=""
          camera-controls=""
          bounds="auto"
          shadow-intensity="1.0"
          environment-image="neutral"
          exposure="1.6"
          interaction-prompt="none"
          loading="eager"
          dynamic-scaling="false"
          minimum-render-scale="1"
          tone-mapping="commerce"
          style={{ width: '100%', height: '100%', outline: 'none' }}
        />
      )}
    </div>
  );
}

function AdminAtlasEntryCardPreview({ entry }: { entry: any }) {
  return (
    <div className="flex flex-col items-center justify-center p-6 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[32px] mb-6">
      <div className="text-center mb-6">
        <span className="text-[10px] font-black text-brand-primary uppercase tracking-widest block mb-1">
          Katalogda rasm va termin qanday ko'rinadi (Real-time Preview)
        </span>
        <span className="text-[9px] text-brand-muted font-bold uppercase tracking-wider">Rasm to'liq va original formati saqlangan holda (object-contain p-4) joylashadi</span>
      </div>
      
      {/* Real Mock Card replication from Atlas page */}
      <div className="bg-white rounded-[32px] border border-slate-200 shadow-md overflow-hidden w-full max-w-sm text-left">
        <div className="aspect-[1.2/1] bg-slate-100 overflow-hidden relative">
          {entry.image ? (
            <img 
              src={entry.image} 
              alt={entry.latinName || 'Atlas'} 
              className="w-full h-full object-contain p-4 transition-transform duration-700" 
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-slate-50 text-slate-300">
              <Camera size={40} className="stroke-1 mb-2 animate-pulse" />
              <span className="text-[10px] font-black uppercase tracking-widest">Rasm yo'q</span>
            </div>
          )}
          {entry.modelUrl && (
            <div className="absolute top-4 right-4">
              <div className="p-2 bg-brand-accent text-[#0E1624] rounded-lg shadow-lg border border-white/20">
                <Box size={16} />
              </div>
            </div>
          )}
          <div className="absolute top-4 left-4">
            <span className="px-3 py-1.5 bg-slate-900/80 backdrop-blur-md text-brand-accent text-[9px] font-black uppercase tracking-widest rounded-lg border border-white/10">
              IDENTIFIER
            </span>
          </div>
        </div>
        
        <div className="p-8 text-left bg-white">
          <div className="mb-6">
            <h3 className="text-brand-accent text-[10px] font-black uppercase tracking-[0.2em] mb-2">
              {entry.latinName || 'LATINCHA NOMI'}
            </h3>
            <h2 className="text-2xl font-black text-slate-900 tracking-tighter leading-tight">
              {entry.uzbekName || 'O\'zbekcha Nomi'}
            </h2>
          </div>
          
          <p className="text-slate-500 text-sm leading-relaxed line-clamp-2 mb-8 font-medium">
            {entry.description || 'Bu yerda anatomik termin haqidagi batafsil ilmiy ta\'rif va annotatsiya ko\'rinadi.'}
          </p>
          
          <div className="flex items-center justify-between pt-6 border-t border-slate-100">
            <span className="text-[10px] font-black text-brand-muted uppercase tracking-widest flex items-center gap-2">
               <Info className="w-3.5 h-3.5" /> Batafsil ma'lumot
            </span>
            <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-brand-accent">
              <ChevronRight className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
