import {useRef} from 'react';
import {uploadAttempt} from './components/HistorySync';
import StudyClock from './components/StudyClock';
import {studentId} from './lib/study';
import { semesters } from './lib/entitlements';
import { checkAdminSession } from './lib/adminSession';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { lazy, Suspense, useState, useEffect } from 'react';
import { HelmetProvider } from 'react-helmet-async';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDocFromServer, runTransaction, onSnapshot } from 'firebase/firestore';
import { auth, db } from './lib/firebase';
const Home = lazy(() => import('./pages/Home'));
const Semester = lazy(() => import('./pages/Semester'));
const TopicDetail = lazy(() => import('./pages/TopicDetail'));
const QuizPage = lazy(() => import('./pages/QuizPage'));
const Teacher = lazy(() => import("./pages/Teacher"));
const EyeAtlas = lazy(() => import('./pages/EyeAtlas'));
const AnatomyModels = lazy(() => import('./pages/AnatomyModels'));
const Student = lazy(() => import('./pages/Student'));
const Midterm = lazy(() => import('./pages/Midterm'));
const ClinicalCases = lazy(() => import("./pages/ClinicalCases"));
const AdminLogin = lazy(() => import('./pages/AdminLogin'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const LatinGlossary = lazy(() => import('./pages/LatinGlossary'));
const AiAssistant = lazy(() => import('./pages/AiAssistant'));
const Presentation = lazy(() => import('./pages/Presentation'));
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage'));
const BoneTyping = lazy(() => import('./pages/BoneTyping'));
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AnnouncementBar from './components/AnnouncementBar';
import BiometricFaceGate from './components/BiometricFaceGate';
import { readFaceIdSession, clearFaceIdSession } from './lib/faceIdSession';
import { forgetActiveAiKey } from './lib/userAiKey';
import ActivityTracker from './components/ActivityTracker';
import DailyRevisionReminder from './components/DailyRevisionReminder';
import PomodoroTimer from './components/PomodoroTimer';
import ErrorBoundary from './components/ErrorBoundary';
import { useSettings } from './hooks/useSettings';
import { Microscope } from 'lucide-react';
import bsmiLogo from './assets/images/bsmi.webp';

function ShortcutHandler() {
  const navigate = useNavigate();
  
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl + Shift + A
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        navigate('/admin/login');
      }
    };

    const handleInput = (e: Event) => {
      const target = e.target as HTMLInputElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        const val = target.value.toLowerCase().trim();
        if (target.type!=='password' && !window.location.pathname.startsWith('/admin') && val === 'wingo') {
          target.value = '';
          target.blur();
          navigate('/admin/login');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('input', handleInput);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('input', handleInput);
    };
  }, [navigate]);

  return null;
}

function StudentGate({enabled,children}:{enabled:boolean;children:React.ReactNode}) {
  const {pathname}=useLocation();
  return enabled && (pathname==='/admin/login' || pathname==='/admin') ? null : enabled ? children : null;
}

function LayoutWrapper({ children, isAdmin, user, handleAdminLogout }: any) {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  useEffect(() => {
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if (error instanceof Error && (error.message.includes('the client is offline') || error.message.includes('offline'))) {
          console.warn("[FIREBASE] Application is running in offline mode. Local cache will be used.");
        } else {
          console.warn("[FIREBASE] Connection test info:", error);
        }
      }
    };
    testConnection();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {!isAdminRoute && <Navbar isAdmin={isAdmin} user={user} onLogout={handleAdminLogout} />}
      <main className="flex-grow">
        {children}
        <PomodoroTimer user={user} />
      </main>
      {!isAdminRoute && <AnnouncementBar />}
      {!isAdminRoute && <Footer />}
    </div>
  );
}

function AtlasRedirect() {
  const location = useLocation();
  return <Navigate to={`/models${location.search}`} replace />;
}

export default function App() {
  const { settings } = useSettings();
  const loggingOut=useRef(false);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [logoError, setLogoError] = useState(false);
  const [faceIdVerified, setFaceIdVerified] = useState<boolean>(false);

  useEffect(()=>{
    const uid=studentId(user);
    if(!uid) return;
    function save(event:Event){
      const detail=(event as CustomEvent).detail;
      if(uid && detail?.uid===uid) uploadAttempt(uid,detail.attempt);
    }
    window.addEventListener('bsmi-attempt',save);
    return ()=>window.removeEventListener('bsmi-attempt',save);
  },[user]);

  useEffect(() => {
    try {
      localStorage.removeItem('student_mode_active');
      localStorage.removeItem('anatomy_unlocked_semesters');
      localStorage.removeItem('virtualGuestUser');
      localStorage.removeItem('guestModeFullAccess');
    } catch (e) {}
    setFaceIdVerified(readFaceIdSession(user?.uid));
  }, [user?.uid]);

  useEffect(() => {
    // Never hold the complete application behind a remote auth request. The
    // auth listener will still update the user when it resolves, while this
    // guard keeps the public learning pages fast on slow/mobile networks.
    const authFallbackTimer = window.setTimeout(() => {
      setLoading(false);
    }, 1200);

    let generation = 0;
    let signedIn = false;
    sessionStorage.removeItem('virtualGuestUser');
    sessionStorage.removeItem('guestModeFullAccess');
    let unsubscribeUserDoc: (() => void) | null = null;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      const epoch = ++generation;
      const current = () => epoch === generation && auth.currentUser?.uid === firebaseUser?.uid;
      if (signedIn && !firebaseUser) forgetActiveAiKey();
      signedIn = !!firebaseUser;
      setUser(null);
      // Clean up any existing Firestore listener
      if (unsubscribeUserDoc) {
        unsubscribeUserDoc();
        unsubscribeUserDoc = null;
      }

      if (firebaseUser?.isAnonymous) {
        setLoading(false);
        return;
      }
      if (sessionStorage.getItem('adminToken') || window.location.pathname.startsWith('/admin')) {
        checkAdminSession()
          .then(valid => { if (current() && valid && !loggingOut.current) setIsAdmin(true); })
          .catch(() => console.warn('Admin sessiyasini tekshirib bo‘lmadi'));
      }

      if (firebaseUser) {
        const userRef = doc(db, 'users', firebaseUser.uid);
        
        // Listen to the user's Firestore document in real-time
        unsubscribeUserDoc = onSnapshot(userRef, async (docSnap) => {
          if (!current()) return;
          const adminEmail = "asadbekistamov99@gmail.com";
          const isActuallyAdminEmail = firebaseUser.emailVerified && firebaseUser?.email?.toLowerCase() === adminEmail;

          if (!docSnap.exists()) {
            const initialProfile = {
              email: firebaseUser.email || '',
              displayName: firebaseUser.displayName || 'Talaba',
              photoURL: firebaseUser.photoURL || 'https://api.iconify.design/healthicons:user-outline.svg',
              createdAt: new Date(),
              isAdmin: isActuallyAdminEmail,
              updatedAt: new Date(),
              purchasedSemesters: [],
              isBlocked: false,
              role: isActuallyAdminEmail ? 'admin' : 'user'
            };
            try {
              // Another tab can finish registration before this snapshot arrives.
              // Let the live snapshot publish the final profile.
              await runTransaction(db, async tx => {
                const existing = await tx.get(userRef);
                if (current() && !existing.exists()) tx.set(userRef, initialProfile);
              });
            } catch (err) {
              if(current()) setUser(firebaseUser);
              console.error("Error setting initial profile:", err);
            }
          } else {
            const dbData = docSnap.data();
            const existingPurchased = semesters(dbData);
            setUser({
              ...dbData,
              isAdmin: !!isActuallyAdminEmail,
              uid: firebaseUser.uid,
              isAnonymous: firebaseUser.isAnonymous,
              isGuest: false,
              purchasedSemesters: existingPurchased
            });
          }
          if (current()) setLoading(false);
        }, (error) => {
          if (!current()) return;
          console.error("Error listening to user document:", error);
          setUser(firebaseUser);
          setLoading(false);
        });
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => {
      generation++;
      window.clearTimeout(authFallbackTimer);
      unsubscribe();
      if (unsubscribeUserDoc) {
        unsubscribeUserDoc();
      }

    };
  }, []);

  const handleAdminLogin = (token: string) => {
    loggingOut.current=false;
    sessionStorage.setItem('adminToken', token);
    setIsAdmin(true);
  };

  const handleAdminLogout = async () => {
    loggingOut.current=true;
    try {
      setIsAdmin(false);
      const logout = fetch('/api/admin/logout', { method: 'POST' }).catch(() => null);
      clearFaceIdSession(user?.uid);
      await signOut(auth);
      if (!(await logout)?.ok) alert('Server sessiyasi yopilmadi. Brauzer cookie fayllarini tozalang.');
      sessionStorage.removeItem('adminToken');
      sessionStorage.removeItem('virtualGuestUser');
      sessionStorage.removeItem('guestModeFullAccess');
      localStorage.removeItem('virtualGuestUser');
      localStorage.removeItem('guestModeFullAccess');
      setIsAdmin(false);
      setUser(null);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  if (loading) {
    const loadingBgUrl = settings?.loadingBgUrl || '';
    const loadingText = settings?.loadingText || 'SISTEMA YUKLANMOQDA...';
    const anim = settings?.loadingLogoAnim || 'pulse';
    const logoUrl = settings?.logoUrl || bsmiLogo;

    return (
      <div 
        className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden p-8 select-none"
        style={{
          backgroundImage: loadingBgUrl ? `url(${loadingBgUrl})` : 'none',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundColor: loadingBgUrl ? '#0D0F14' : '#0B0F19'
        }}
      >
        {/* Subtle Backdrop overlay for beautiful readability */}
        {loadingBgUrl && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-[3px] z-0" />
        )}
        
        {/* Decorative Grid Mesh */}
        {!loadingBgUrl && (
          <div className="absolute inset-0 opacity-[0.03] bg-[linear-gradient(to_right,#ffffff_1px,transparent_1px),linear-gradient(to_bottom,#ffffff_1px,transparent_1px)] bg-[size:32px_32px] z-0" />
        )}

        {/* Elegant circular light glow effect under the logo */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-indigo-500/10 blur-[80px] pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center max-w-md w-full gap-8 text-center">
          {/* Logo container with decorative rotations */}
          <div className="relative">
            <div className="absolute -inset-4 rounded-full border border-dashed border-[#FFD700]/20 animate-[spin_30s_linear_infinite]" />
            <div className="absolute -inset-8 rounded-full border border-white/5 animate-[spin_60s_linear_infinite_reverse]" />
            
            {logoError || !logoUrl ? (
              <div 
                className={`w-28 h-28 flex items-center justify-center rounded-full bg-gradient-to-b from-slate-950 to-slate-900 border border-[#FFD700]/35 text-[#FFD700] drop-shadow-[0_0_25px_rgba(255,215,0,0.25)] relative z-10 ${
                  anim === 'pulse' ? 'animate-pulse' :
                  anim === 'spin' ? 'animate-[spin_4s_linear_infinite]' :
                  anim === 'float' ? 'animate-[bounce_2.5s_infinite]' :
                  anim === 'bounce' ? 'animate-bounce' :
                  ''
                }`}
              >
                <svg className="w-16 h-16 text-[#FFD700]" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                  {/* Pulsing background glow rings */}
                  <circle cx="50" cy="50" r="42" stroke="currentColor" strokeWidth="2" strokeDasharray="3 4" className="opacity-30" />
                  <circle cx="50" cy="50" r="36" stroke="currentColor" strokeWidth="1.5" className="opacity-50" />
                  
                  {/* Double helix DNA intertwining wave */}
                  <path d="M30 50 C 40 35, 45 35, 50 50 C 55 65, 60 65, 70 50" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="opacity-80" />
                  <path d="M30 50 C 40 65, 45 65, 50 50 C 55 35, 60 35, 70 50" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="opacity-80" />
                  
                  {/* Vertical brain & heart axis connection */}
                  <line x1="50" y1="28" x2="50" y2="72" stroke="currentColor" strokeWidth="1.5" className="opacity-60" />
                  
                  {/* Base connections */}
                  <path d="M42 35 L 58 35" stroke="currentColor" strokeWidth="1.5" className="opacity-75" />
                  <path d="M38 50 L 62 50" stroke="currentColor" strokeWidth="1.5" className="opacity-75" />
                  <path d="M42 65 L 58 65" stroke="currentColor" strokeWidth="1.5" className="opacity-75" />
                  
                  {/* Main nodes */}
                  <circle cx="50" cy="28" r="3" fill="currentColor" />
                  <circle cx="50" cy="72" r="3" fill="currentColor" />
                  <circle cx="50" cy="50" r="4" fill="currentColor" className="animate-ping" />
                  <circle cx="50" cy="50" r="2.5" fill="currentColor" />
                </svg>
              </div>
            ) : (
              <img 
                src={logoUrl} 
                alt="Logo" 
                className={`w-28 h-28 object-cover rounded-full border-2 border-[#FFD700]/30 bg-white p-0.5 shadow-xl drop-shadow-[0_0_25px_rgba(255,215,0,0.25)] relative z-10 ${
                  anim === 'pulse' ? 'animate-pulse' :
                  anim === 'spin' ? 'animate-[spin_4s_linear_infinite]' :
                  anim === 'float' ? 'animate-[bounce_2.5s_infinite]' :
                  anim === 'bounce' ? 'animate-bounce' :
                  ''
                }`}
                onError={() => {
                  setLogoError(true);
                }}
              />
            )}
          </div>

          {/* Branding */}
          <div className="space-y-2 mt-2">
            <h2 className="text-white text-lg font-black tracking-[0.25em] uppercase leading-none drop-shadow-sm font-sans">
              {settings?.siteName || 'BSMI ANATOMY'}
            </h2>
            <p className="text-[#FFD700]/50 text-[9px] font-black tracking-[0.35em] uppercase italic">
              {settings?.tagline || 'ANATOMY SYSTEM'}
            </p>
          </div>

          {/* Progress bar and loading text */}
          <div className="space-y-4 w-48 mt-4">
            <div className="h-[2px] w-full bg-white/10 rounded-full overflow-hidden relative">
              <div 
                className="absolute top-0 bottom-0 left-0 bg-gradient-to-r from-blue-500 via-[#FFD700] to-blue-500 rounded-full" 
                style={{
                  width: '60%',
                  animation: 'loadingProgress 1.8s infinite ease-in-out'
                }}
              />
            </div>
            
            <span className="text-[10px] font-black tracking-[0.3em] uppercase text-[#FFD700]/85 block">
              {loadingText}
            </span>
          </div>
        </div>

        {/* Custom CSS loader animation keyframe */}
        <style dangerouslySetInnerHTML={{__html: `
          @keyframes loadingProgress {
            0% { left: -100%; right: 100%; }
            50% { left: 0%; right: 0%; }
            100% { left: 100%; right: -100%; }
          }
        `}} />
      </div>
    );
  }

  if(user?.isBlocked && !isAdmin) return <main className="p-8 text-center">
    <h1 className="text-2xl font-bold">Hisob bloklangan</h1>
    <p>Ruxsatni tiklash uchun administratorga murojaat qiling.</p>
    <button className="p-4 underline" onClick={()=>signOut(auth)}>Hisobdan chiqish</button>
  </main>;

  // Global kill switch: Admin → Tizim Sozlamalari → Modulni Boshqarish → "Face ID".
  // Lets the administrator keep students working while the AI provider / billing
  // is being fixed. Missing setting = enabled (fail-safe default).
  const faceIdFeatureEnabled = settings?.features?.enableFaceId !== false;

  const needsFaceVerification = 
    faceIdFeatureEnabled &&
    user && 
    !isAdmin &&
    !user.isAnonymous && 
    (!user.faceIdEnrolled || !faceIdVerified);

  return (
    <HelmetProvider>
      <BrowserRouter>
        <ShortcutHandler />
        <StudyClock uid={studentId(user)} />
        <ActivityTracker user={user} />
        <DailyRevisionReminder user={user} />
        <StudentGate enabled={needsFaceVerification}>
          <BiometricFaceGate 
            user={user} 
            onVerified={() => {
              setFaceIdVerified(true);
            }} 
          />
        </StudentGate>
        <LayoutWrapper isAdmin={isAdmin} user={user} handleAdminLogout={handleAdminLogout}>
          <ErrorBoundary>
            <Suspense fallback={<div className="min-h-[40vh] flex items-center justify-center text-slate-500">Yuklanmoqda...</div>}>
            <Routes>
              <Route path="/" element={<Home isAdmin={isAdmin} user={user} />} />
              <Route path="/semester/:id" element={<Semester isAdmin={isAdmin} user={user} />} />
              <Route path="/topic/:id" element={<TopicDetail isAdmin={isAdmin} user={user} />} />
              <Route path="/quiz/:topicId" element={<QuizPage key={studentId(user)||'guest'} isAdmin={isAdmin} user={user} />} />
              <Route path="/atlas" element={<AtlasRedirect />} />
              <Route path="/models/eye" element={<EyeAtlas />} />
              <Route path="/models" element={<AnatomyModels key={studentId(user)||"guest"} isAdmin={isAdmin} user={user} />} />
              <Route path="/latin-glossary" element={<LatinGlossary isAdmin={isAdmin} user={user} />} />
              <Route path="/pin-quiz" element={<Navigate to="/models" replace />} />
              <Route path="/leaderboard" element={<LeaderboardPage user={user} />} />
              <Route path="/skelet-mashq" element={<BoneTyping />} />
              <Route path="/teacher" element={<Teacher key={studentId(user)||"guest"} uid={studentId(user)||undefined} />} />
              <Route path="/student" element={<Student key={studentId(user)||'guest'} user={user} />} />
              <Route path="/midterm" element={<Midterm key={studentId(user)||'guest'} user={user} isAdmin={isAdmin} />} />
              <Route path="/cases" element={<ClinicalCases key={studentId(user)||"guest"} uid={studentId(user)} />} />
              <Route path="/ai-assistant" element={<AiAssistant isAdmin={isAdmin} user={user} />} />
              <Route path="/presentation" element={<Presentation user={user} isAdmin={isAdmin} />} />
              <Route path="/admin/login" element={!isAdmin ? <AdminLogin onLogin={handleAdminLogin} /> : <Navigate to="/admin" />} />
              <Route path="/admin/*" element={isAdmin ? <AdminDashboard onLogout={handleAdminLogout} /> : <Navigate to="/admin/login" />} />
              <Route path="*" element={<section className="p-12 text-center">
                <h1 className="text-2xl font-bold mb-4">Sahifa topilmadi</h1>
                <a className="underline" href="/">Bosh sahifaga qaytish</a>
              </section>} />
            </Routes>
            </Suspense>
          </ErrorBoundary>
        </LayoutWrapper>
      </BrowserRouter>
    </HelmetProvider>
  );
}
