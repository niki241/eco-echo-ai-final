import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ForestMap } from './components/ForestMap.tsx';
import { AudioPortal } from './components/AudioPortal.tsx';
import { EchoWave } from './components/EchoWave.tsx';
import { RangerLog } from './components/RangerLog.tsx';
import { AiRangerChat } from './components/AiRangerChat.tsx';
import { DisturbanceWarning } from './components/DisturbanceWarning';
import { LoginPage } from './components/LoginPage.tsx'; // Import the new Login page
import { generateRangerObservation } from './services/gemini.ts';
import { Observation, LOCATIONS, ObservationData, SoundCategory, RawDetectionLabel } from './types.ts';
import { useAuth } from './contexts/AuthContext.tsx'; // Import useAuth hook
import { useCollection, useDocument, useFirestore } from './hooks/useFirestore.ts'; // Import Firestore hooks
import { serverTimestamp } from './firebaseConfig.ts'; // Import serverTimestamp

// Named export for App
export const App: React.FC = () => {
  const { user, loading: authLoading, logout } = useAuth(); // Use auth hook
  const { addDocument, updateDocument, deleteDocument, setDocument, loading: firestoreLoading } = useFirestore(); // Destructure setDocument

  const [currentLocKey, setCurrentLocKey] = useState<string>('amazon');
  const [isMonitoring, setIsMonitoring] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(true); // Default to Demo for safety
  const [isTeleporting, setIsTeleporting] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  
  // State for Detection Smoothing
  const [lastProcessedSoundCategory, setLastProcessedSoundCategory] = useState<SoundCategory | null>(null);

  // State for Raw Debug Feed
  const [debugRawDetections, setDebugRawDetections] = useState<RawDetectionLabel[]>([]);

  // State for Park Ranger Notification
  const [isRangerNotified, setIsRangerNotified] = useState(false);

  // State for manual threat activation
  const [isManualThreatActive, setIsManualThreatActive] = useState(false);
  const [manualThreatObservationId, setManualThreatObservationId] = useState<string | null>(null);

  // Volume monitoring state
  const [currentVolume, setCurrentVolume] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const volumeTimeoutRef = useRef<NodeJS.Timeout>();

  // Global Health Index is still client-side for now
  const [globalHealthIndex, setGlobalHealthIndex] = useState(84.2);
  
  const historyRef = useRef<ObservationData[]>([]);
  const lastCalledRef = useRef<number>(0);

  const currentLocation = LOCATIONS[currentLocKey];

  // --- Firebase Integration ---
  // Fetch observations from Firestore
  const { documents: firebaseObservations, loading: incidentsLoading } = useCollection<Observation>(
    'incidents',
    [
      // orderBy: Most recent first.
      { type: 'orderBy', field: 'createdAt', direction: 'desc' }, 
      // limit: Only retrieve the most recent 100 for health calculation and display efficiency.
      { type: 'limit', value: 100 } 
    ]
  );

  const [observations, setObservations] = useState<Observation[]>([]);

  useEffect(() => {
    // Sort observations fetched from Firebase
    const sortedObservations = [...firebaseObservations].sort((a, b) => {
      // Assuming createdAt is a Firestore Timestamp, convert to Date for comparison
      const dateA = a.createdAt instanceof Date ? a.createdAt : (a.createdAt as any)?.toDate ? (a.createdAt as any).toDate() : new Date(0);
      const dateB = b.createdAt instanceof Date ? b.createdAt : (b.createdAt as any)?.toDate ? (b.createdAt as any).toDate() : new Date(0);
      return dateB.getTime() - dateA.getTime();
    });
    setObservations(sortedObservations);
    historyRef.current = sortedObservations.map(o => o.data).slice(0, 5); // Keep a small history for AI context
  }, [firebaseObservations]);

  const { document: userStats, loading: userStatsLoading } = useDocument<{ id: string; ecoCredits: number; userId: string }>( // Added userId to type
    'user_stats',
    user?.uid || null // Only fetch if user is logged in
  );
  const [ecoCredits, setEcoCredits] = useState(0); // Initialize at 0 for display, will be updated by effect

  useEffect(() => {
    if (userStats) {
      setEcoCredits(userStats.ecoCredits || 0);
    } else if (user === null && !authLoading) { // User is a guest and auth has resolved
      setEcoCredits(0); // Guest Ranger has 0 credits
    } else if (user && !userStatsLoading && !firestoreLoading && !userStats) { // User logged in, but no stats doc (e.g., first-time login)
      const defaultCredits = 100;
      setEcoCredits(defaultCredits); // Initialize for display immediately
      if (user.uid) {
        // Auto-create user_stats document if it doesn't exist
        setDocument('user_stats', user.uid, { ecoCredits: defaultCredits, userId: user.uid });
      }
    }
  }, [userStats, user, authLoading, userStatsLoading, firestoreLoading, setDocument]); // Add setDocument to deps
  // --- End Firebase Integration ---

  // Real-time Global Health Index calculation
  useEffect(() => {
    if (observations.length === 0) {
      setGlobalHealthIndex(95.0); // Default to 95% if no observations
      return;
    }

    // Use all currently fetched observations (up to 100 due to useCollection limit)
    const relevantObservations = observations; 
    if (relevantObservations.length === 0) {
        setGlobalHealthIndex(95.0); // Fallback if still empty
        return;
    }

    const totalThreat = relevantObservations.reduce((sum, obs) => sum + obs.data.threat_level, 0);
    const averageThreat = totalThreat / relevantObservations.length;

    // Invert threat to health index: higher threat = lower health
    // Health Index = 100 - (Average Threat Level)
    const calculatedHealth = 100 - averageThreat; 
    setGlobalHealthIndex(Math.max(0, Math.min(100, calculatedHealth)));

  }, [observations]);


  // Mock data generator for Demo Mode
  const generateMockObservation = (locationName: string): ObservationData => {
    let cat: SoundCategory;
    let threat: number;
    let raw_obs_prefix: string;
    let intervention_strategy: string;
    let biodiversity_impact: string;
    let is_rare_bird_sound: boolean = Math.random() > 0.85; // Occasionally set to true for bounty
    let raw_detections: RawDetectionLabel[] = [];

    const industrialLabels = ['Chainsaw', 'Power Tool', 'Heavy Engine', 'Vehicle Hum', 'Metal Clank'];
    const natureLabels = ['Birdsong', 'Wind Rustle', 'Water Flow', 'Insect Chirp', 'Animal Call'];
    const genericLabels = ['Background Noise', 'Distant Echo', 'Ambient Sound'];


    if (locationName === 'Logging Site (Test)') {
      const industrialCategories: SoundCategory[] = ['chainsaw', 'power_tool', 'engine'];
      cat = industrialCategories[Math.floor(Math.random() * industrialCategories.length)];
      threat = 85 + Math.random() * 10; // High threat for industrial in logging site
      raw_obs_prefix = `Simulated signal: ${cat.toUpperCase()} detected. `;
      intervention_strategy = "Drone surveillance initiated.";
      biodiversity_impact = "Significant noise pollution impacting local fauna migration patterns.";

      if (Math.random() > 0.8) { // 20% chance of critical threat in Logging Site
          threat = 90 + Math.random() * 8; 
          raw_obs_prefix = `ALERT: Targeted illegal ${cat} activity detected. `;
          intervention_strategy = "EMERGENCY RESPONSE TEAM DISPATCHED.";
          biodiversity_impact = "CRITICAL: Habitat destruction and species displacement detected.";
      }

      // Generate raw detections for industrial site
      let primaryLabel = cat.replace('_', ' ').split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      let primaryScore = (threat / 100) + (Math.random() * 0.1 - 0.05);
      primaryScore = Math.min(1.0, Math.max(0.0, primaryScore));
      
      raw_detections.push({ label: primaryLabel, score: primaryScore });
      
      const otherIndustrial = industrialLabels.filter(l => l !== primaryLabel);
      if (otherIndustrial.length > 0) {
        raw_detections.push({ label: otherIndustrial[Math.floor(Math.random() * otherIndustrial.length)], score: Math.random() * 0.6 + 0.2 });
      }
      raw_detections.push({ label: natureLabels[Math.floor(Math.random() * natureLabels.length)], score: Math.random() * 0.3 + 0.1 });


    } else { // Nature sites (Amazon, Congo, Taiga)
      const natureCategories: SoundCategory[] = ['birdsong', 'nature'];
      cat = natureCategories[Math.floor(Math.random() * natureCategories.length)];
      threat = Math.floor(Math.random() * 30); // Low threat for nature sounds
      raw_obs_prefix = `Simulated signal: ${cat.toUpperCase()} trace detected`;
      intervention_strategy = "Continuous passive monitoring";
      biodiversity_impact = "Ecosystem resonance suggests healthy canopy density.";

      // Generate raw detections for nature site
      let primaryLabel = cat.replace('_', ' ').split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      let primaryScore = (threat / 100) + (Math.random() * 0.1 - 0.05);
      primaryScore = Math.min(1.0, Math.max(0.0, primaryScore));
      
      raw_detections.push({ label: primaryLabel, score: primaryScore });
      
      const otherNature = natureLabels.filter(l => l !== primaryLabel);
      if (otherNature.length > 0) {
        raw_detections.push({ label: otherNature[Math.floor(Math.random() * otherNature.length)], score: Math.random() * 0.5 + 0.1 });
      }
      raw_detections.push({ label: genericLabels[Math.floor(Math.random() * genericLabels.length)], score: Math.random() * 0.4 + 0.05 });
    }
    
    // Sort by score and take top 3
    raw_detections.sort((a, b) => b.score - a.score);
    raw_detections = raw_detections.slice(0, 3);

    return {
      threat_level: Math.floor(threat),
      intervention_strategy: intervention_strategy,
      biodiversity_impact: biodiversity_impact,
      raw_observation: raw_obs_prefix,
      is_rare_bird_sound: is_rare_bird_sound && cat === 'birdsong', // Only birdsong can be rare
      sound_category: cat,
      raw_detections: raw_detections, // Add raw detections to mock data
    };
  };

  const triggerNotification = useCallback((data: ObservationData) => {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("CRITICAL THREAT DETECTED", {
        body: `${data.raw_observation}: ${data.intervention_strategy}`,
        icon: "/favicon.ico"
      });
    }
  }, []);

  const requestNotificationPermission = () => {
    if ("Notification" in window) {
      Notification.requestPermission();
    }
  };

  const processObservation = useCallback(async (data: ObservationData, overrideType?: 'alert' | 'info' | 'critical') => {
    const newObs: Observation = {
      id: '', // Will be set by Firestore
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      data: data,
      type: overrideType || (data.threat_level > 70 ? 'critical' : data.threat_level > 40 ? 'alert' : 'info'),
      createdAt: serverTimestamp() as any // Use Firebase server timestamp
    };

    if (newObs.type === 'critical' || data.threat_level > 90) {
      triggerNotification(data);
    }
    
    // Add to Firestore instead of local state
    try {
      await addDocument('incidents', newObs);
    } catch (e) {
      console.error("Failed to add incident to Firestore:", e);
    } finally {
      // Reset processing state after a short delay to allow for animation
      setTimeout(() => setIsProcessing(false), 2000);
    }
  }, [triggerNotification, addDocument]);

  // Handle volume changes
  useEffect(() => {
    if (currentVolume > 80 && !isProcessing) {
      setIsProcessing(true);
      
      // Clear any existing timeout
      if (volumeTimeoutRef.current) {
        clearTimeout(volumeTimeoutRef.current);
      }
      
      // Set a timeout to reset the processing state if no new volume data comes in
      volumeTimeoutRef.current = setTimeout(() => {
        setIsProcessing(false);
        setCurrentVolume(0);
      }, 5000); // 5 seconds of silence before resetting
    }
    
    return () => {
      if (volumeTimeoutRef.current) {
        clearTimeout(volumeTimeoutRef.current);
      }
    };
  }, [currentVolume, isProcessing]);

  const fetchNewObservation = useCallback(async () => {
    // Check for user login and Firestore readiness implicitly via useFirestore hooks
    // No longer blocking if !user. Guest mode allows monitoring in demo.
    if (!isMonitoring) return; 
    
    // Set processing state when starting a new observation
    setIsProcessing(true);

    let rawData: ObservationData;
    if (isDemoMode) {
      rawData = generateMockObservation(currentLocation.name);
    } else {
      const now = Date.now();
      const cooldown = 25000;
      if (now - lastCalledRef.current < cooldown) {
        console.log(`[Rate Limit] Waiting ${Math.ceil((cooldown - (now - lastCalledRef.current)) / 1000)}s`);
        return;
      }
      lastCalledRef.current = now;
      try {
        rawData = await generateRangerObservation(currentLocation.name, historyRef.current);
      } catch (error) {
        console.error("Failed to fetch observation", error);
        rawData = {
          threat_level: 0,
          intervention_strategy: "Uplink Stabilizing",
          biodiversity_impact: "The silence of the void beckons as connection fades.",
          raw_observation: "NEURAL_LINK_LATENCY",
          is_rare_bird_sound: false,
          sound_category: 'nature', 
          raw_detections: [
            { label: 'ERROR', score: 0.0 },
            { label: 'CONNECTION_LOSS', score: 0.0 },
            { label: 'NO_SIGNAL', score: 0.0 }
          ]
        };
      }
    }

    setDebugRawDetections(rawData.raw_detections || []);

    const allowedCategories: SoundCategory[] = ['chainsaw', 'power_tool', 'engine', 'birdsong', 'nature'];
    if (!allowedCategories.includes(rawData.sound_category)) {
      console.log(`[Filtering] Discarding observation due to disallowed category: ${rawData.sound_category}`);
      return;
    }

    const isIndustrialCategory = ['chainsaw', 'power_tool', 'engine'].includes(rawData.sound_category);
    const isNatureCategory = ['birdsong', 'nature'].includes(rawData.sound_category);

    if (isIndustrialCategory && rawData.threat_level < 80) {
      console.log(`[Filtering] Discarding industrial observation due to low threat level (${rawData.threat_level} < 80)`);
      return;
    }
    if (isNatureCategory && rawData.threat_level > 60) {
      console.log(`[Filtering] Discarding nature observation due to high threat level (${rawData.threat_level} > 60), likely generic noise or misidentification`);
      return;
    }

    let finalObservation = { ...rawData };
    let overrideType: 'alert' | 'info' | 'critical' | undefined = undefined;

    const isPotentialCriticalIndustrial = isIndustrialCategory && rawData.threat_level >= 80;

    if (isPotentialCriticalIndustrial) {
      if (lastProcessedSoundCategory === rawData.sound_category) {
        console.log(`[Smoothing] Confirmed critical incident for ${rawData.sound_category}.`);
        setLastProcessedSoundCategory(null);
        overrideType = 'critical';
      } else {
        console.log(`[Smoothing] Initial/different critical industrial sound (${rawData.sound_category}). Processing as alert.`);
        overrideType = 'alert';
        finalObservation = {
          ...rawData,
          threat_level: 75,
          intervention_strategy: `Monitoring ${rawData.sound_category} - possible initial detection.`,
          biodiversity_impact: `Initial ${rawData.sound_category} signature detected.`
        };
        setLastProcessedSoundCategory(rawData.sound_category);
      }
    } else {
      setLastProcessedSoundCategory(null);
    }

    await processObservation(finalObservation, overrideType);

  }, [isMonitoring, isDemoMode, currentLocation.name, processObservation, lastProcessedSoundCategory]);

  useEffect(() => {
    // Start interval always, even for guest, but operations requiring user (e.g., eco-credit update) will be guarded by `user` check
    fetchNewObservation(); 
    const interval = setInterval(fetchNewObservation, isDemoMode ? 6000 : 5000); 
    return () => clearInterval(interval);
  }, [fetchNewObservation, isDemoMode]); 

  const handleTeleport = (key: string) => {
    if (key === currentLocKey) return;
    setIsTeleporting(true);
    setTimeout(() => {
      setCurrentLocKey(key);
      historyRef.current = [];
      setObservations([]); // Clear local observations, will re-populate from Firestore query
      setLastProcessedSoundCategory(null);
      setDebugRawDetections([]);
      setIsTeleporting(false);
      lastCalledRef.current = 0;
      setIsManualThreatActive(false);
      setManualThreatObservationId(null);
    }, 800);
  };

  const handleValidate = useCallback(async (obsId: string) => {
    if (!user) {
      console.warn("Attempted to validate incident as a guest. Login required for Eco-Credits.");
      return;
    }
    // Update Firestore document for incident validation
    try {
      await updateDocument('incidents', obsId, { validated: true });
      // Update user's ecoCredits
      const newEcoCredits = (userStats?.ecoCredits || 0) + 50;
      // Note: user.uid is the document ID for user_stats
      await setDocument('user_stats', user.uid, { ecoCredits: newEcoCredits, userId: user.uid }, true); // Use setDocument with merge
    } catch (e) {
      console.error("Failed to validate incident or update eco-credits:", e);
    }

    setGlobalHealthIndex(prev => Math.min(100, prev + 0.2));
  }, [updateDocument, setDocument, user, userStats]); // Added setDocument to deps

  const triggerDebugThreat = useCallback(async () => {
    if (!user) { // Only trigger if user is logged in
      console.warn("Manual threat can only be triggered by a logged-in Ranger.");
      setIsRangerNotified(true); // Still show notification for guest for UX, but don't log to firestore
      setTimeout(() => setIsRangerNotified(false), 3000);
      return;
    }

    if (isManualThreatActive) {
      setIsManualThreatActive(false);
      if (manualThreatObservationId) {
        try {
          await deleteDocument('incidents', manualThreatObservationId);
          setManualThreatObservationId(null);
        } catch (e) {
          console.error("Failed to delete manual incident from Firestore:", e);
        }
      }
    } else {
      setIsManualThreatActive(true);
      const debugData: ObservationData = {
        threat_level: 99,
        intervention_strategy: "EMERGENCY PROTOCOLS INITIATED - MANUAL OVERRIDE",
        biodiversity_impact: "SYSTEM UNDER CRITICAL STRESS - IMMEDIATE RESPONSE REQUIRED!",
        raw_observation: "MANUAL TRIGGER: IMMEDIATE THREAT (Chainsaw detected)",
        is_rare_bird_sound: false,
        sound_category: 'chainsaw',
        raw_detections: [
          { label: 'Chainsaw', score: 0.98 },
          { label: 'Engine', score: 0.95 },
          { label: 'Birdsong', score: 0.15 },
        ]
      };
      const newObs: Omit<Observation, 'id'> = { // Omit ID as Firestore generates it
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        data: debugData,
        type: 'critical',
        createdAt: serverTimestamp() as any
      };
      try {
        const docId = await addDocument('incidents', newObs);
        setManualThreatObservationId(docId);
        setIsRangerNotified(true);
        setTimeout(() => setIsRangerNotified(false), 3000);
      } catch (e) {
        console.error("Failed to add manual incident to Firestore:", e);
      }
    }
  }, [isManualThreatActive, manualThreatObservationId, addDocument, deleteDocument, user]);

  const isBioluminescentAlert = observations.some(obs => obs.type === 'critical') || isManualThreatActive;

  // This block is for *initial* authentication state.
  // It will display a loading spinner only until useAuth resolves the user state (either logged in or null/guest).
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#020617] text-[#00FF41]">
        <svg className="animate-spin h-10 w-10 text-[#00FF41]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <span className="ml-3 text-lg font-mono">AUTHENTICATING RANGER...</span>
      </div>
    );
  }

  // Once authLoading is false, if no user is found, display the login page.
  if (!user) {
    return <LoginPage />; // Render login page if not authenticated
  }

  // If user is authenticated, render the main app.
  // incidentsLoading and userStatsLoading will be handled within the components that display that data.
  return (
    <div className="h-screen w-screen bg-[#020617] text-slate-200 flex flex-col overflow-hidden select-none transition-colors duration-1000">
      
      <AnimatePresence>
        {isBioluminescentAlert && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.4, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1, repeat: Infinity }}
            className="fixed inset-0 z-[60] pointer-events-none bg-red-900"
          />
        )}
      </AnimatePresence>

      {isTeleporting && <div className="fixed inset-0 z-[100] teleport-flash pointer-events-none"></div>}

      {/* Park Ranger Notified Toast */}
      <AnimatePresence>
        {isRangerNotified && (
          <motion.div
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -50, opacity: 0 }}
            transition={{ type: 'spring', damping: 10, stiffness: 100 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-[110] bg-blue-600/70 backdrop-blur-md text-white text-xs font-bold px-4 py-2 rounded-full border border-blue-400/50 shadow-lg flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            PARK RANGER NOTIFIED!
          </motion.div>
        )}
      </AnimatePresence>


      <header className="h-16 flex items-center justify-between px-8 border-b border-white/5 glass-morphism z-50">
        <div className="flex items-center gap-4">
          <div 
            className="w-8 h-8 rounded-full border-2 flex items-center justify-center animate-pulse transition-colors duration-1000" 
            style={{ borderColor: isBioluminescentAlert ? '#ef4444' : currentLocation.primaryColor }}
          >
            <div 
              className="w-2 h-2 rounded-full shadow-[0_0_8px_currentColor]" 
              style={{ backgroundColor: isBioluminescentAlert ? '#ef4444' : currentLocation.primaryColor, color: isBioluminescentAlert ? '#ef4444' : currentLocation.primaryColor }}
            ></div>
          </div>
          <h1 className="text-xl font-bold tracking-widest transition-colors duration-1000" style={{ color: isBioluminescentAlert ? '#ef4444' : currentLocation.primaryColor }}>
            ECO ECHO <span className="text-xs font-normal text-white/50">v3.1 // {currentLocation.name.toUpperCase()}</span>
          </h1>
        </div>
        
        <div className="flex items-center gap-12">
          <div className="flex flex-col items-center">
             <span className="text-[10px] font-mono text-white/40 mb-1 uppercase tracking-tighter">Global Health Index</span>
             <div className="flex items-center gap-2">
               <span className={`text-lg font-bold font-mono ${globalHealthIndex < 40 ? 'text-red-500' : 'text-[#00FF41]'}`}>
                 {globalHealthIndex.toFixed(1)}%
               </span>
               <div className="w-24 h-1.5 bg-white/5 rounded-full overflow-hidden">
                 <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${globalHealthIndex}%` }}
                    style={{ backgroundColor: globalHealthIndex < 40 ? '#ef4444' : '#00FF41' }} // Dynamic color
                    className="h-full"
                 />
               </div>
             </div>
          </div>

          <div className="flex gap-2 p-1 bg-black/40 rounded-full border border-white/10">
            {Object.keys(LOCATIONS).map((key) => (
              <button
                key={key}
                onClick={() => handleTeleport(key)}
                className={`px-4 py-1.5 rounded-full text-[10px] font-bold tracking-tighter transition-all ${
                  currentLocKey === key 
                  ? 'bg-white text-black' 
                  : 'text-white/40 hover:text-white/70 hover:bg-white/5'
                }`}
              >
                {key.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-6 text-xs font-mono">
          <div className="flex flex-col items-end">
            <span className="text-white/40 uppercase tracking-tighter">Ranger</span>
            <span className="text-white font-bold">{user?.email || 'Guest'}</span> {/* Display user email */}
          </div>
          <div className="flex flex-col items-end">
            <span className="text-white/40 uppercase tracking-tighter">Credits</span>
            <span className="text-yellow-400 font-bold">{ecoCredits} EC</span>
          </div>
          <div className="flex flex-col items-end border-l border-white/10 pl-6 cursor-pointer" onClick={requestNotificationPermission}>
            <span className="text-white/40 uppercase tracking-tighter">Status</span>
            <span className="text-[#00FF41]">CONNECTED</span>
          </div>
          <button onClick={logout} className="ml-4 px-4 py-1.5 text-[10px] font-bold rounded-full bg-red-700/20 text-red-400 border border-red-700/40 transition-all hover:bg-red-700/30 uppercase">
            Logout
          </button>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden relative">
        <div className="flex-1 relative flex flex-col">
          <div className="absolute inset-0 z-0 flex items-center justify-center pointer-events-none">
             <div 
                style={{ transform: `rotateX(15deg) rotateY(-10deg)` }}
                className="transition-transform duration-500 ease-out"
             >
                <ForestMap location={currentLocation} />
             </div>
          </div>

          <div className="absolute top-8 left-8 z-20 w-64 p-4 glass-morphism rounded-lg border border-white/10">
            <h3 className="text-xs font-mono mb-2 uppercase tracking-tighter transition-colors duration-1000" style={{ color: currentLocation.primaryColor }}>Acoustic Relay</h3>
            <AudioPortal url={currentLocation.videoUrl} />
          </div>

          <div className="absolute bottom-8 left-8 z-20 flex items-end gap-8">
            <div className="w-48 h-48">
              <EchoWave color={isBioluminescentAlert ? '#ef4444' : currentLocation.primaryColor} />
            </div>
            
            {/* Disturbance Warning Overlay */}
            <DisturbanceWarning 
              isActive={isMonitoring && !isDemoMode} 
              volume={currentVolume} 
              onVolumeChange={setCurrentVolume} 
            />
            <div className="mb-4">
               <div className="text-[10px] font-mono text-white/30 uppercase mb-1">Status Report</div>
               <div className="text-sm font-mono flex items-center gap-2">
                 <div className={`w-2 h-2 rounded-full animate-ping transition-colors duration-1000`} style={{ backgroundColor: isBioluminescentAlert ? '#ef4444' : currentLocation.primaryColor }}></div>
                 {isBioluminescentAlert ? 'CRITICAL DISTURBANCE' : 'UPLINK STABLE'}
               </div>
            </div>
          </div>

          <div className="absolute top-8 right-8 z-20 flex flex-col gap-4">
             <div className="flex flex-col gap-2 p-1 glass-morphism rounded-2xl border border-white/10">
                <button 
                  onClick={() => setIsDemoMode(!isDemoMode)}
                  className={`px-6 py-2 text-[10px] font-bold rounded-xl transition-all flex items-center justify-between gap-4 ${isDemoMode ? 'bg-orange-500/20 text-orange-400 border border-orange-500/40' : 'bg-green-500/20 text-green-400 border border-green-500/40'}`}
                >
                  <span className="uppercase">{isDemoMode ? "Simulation Mode" : "Live Neural Link"}</span>
                  <div className={`w-2 h-2 rounded-full ${isDemoMode ? 'bg-orange-400' : 'bg-green-400 animate-pulse'}`}></div>
                </button>
                
                <button 
                  onClick={triggerDebugThreat}
                  className={`px-6 py-2 text-[10px] font-bold rounded-xl transition-all border ${isManualThreatActive ? 'bg-red-700/40 text-red-300 border-red-500/70' : 'bg-red-700/20 text-red-400 border-red-700/40 hover:bg-red-700/30'}`}
                  disabled={firestoreLoading || (user === null && isManualThreatActive)} // Disable button if guest and threat already active
                >
                  {isManualThreatActive ? "DEACTIVATE THREAT" : "TRIGGER THREAT"}
                </button>

                <button 
                  onClick={() => setIsChatOpen(true)} // Button to open the chat
                  className="px-6 py-2 text-[10px] font-bold rounded-xl bg-blue-700/20 text-blue-300 border border-blue-700/40 transition-all hover:bg-blue-700/30"
                >
                  AI RANGER CHAT
                </button>

                <button 
                  onClick={() => setIsMonitoring(!isMonitoring)}
                  className={`px-6 py-2 text-[10px] font-bold rounded-xl border transition-all ${isMonitoring ? 'bg-white/5 text-white border-white/10' : 'bg-red-500/20 text-red-500 border-red-500/40'}`}
                >
                  {isMonitoring ? "MONITORING ACTIVE" : "MONITORING PAUSED"}
                </button>
             </div>

             <div className="p-4 glass-morphism rounded-lg border border-white/10 text-[10px] font-mono max-w-[200px]">
               <div className="mb-1 transition-colors duration-1000 uppercase text-white/60" style={{ color: currentLocation.primaryColor }}>Sensor Array</div>
               <div className="flex justify-between"><span>HUMIDITY:</span> <span>{currentLocKey === 'taiga' ? '22%' : '88%'}</span></div>
               <div className="flex justify-between"><span>TEMP:</span> <span>{currentLocation.temperature}</span></div>
               <div className="flex justify-between"><span>LATENCY:</span> <span>{isDemoMode ? '0ms' : '284ms'}</span></div>
               <div className="mt-2 text-white/20 text-[8px] uppercase">Cooldown: {isDemoMode ? 'NONE' : '25s'}</div>
             </div>
          </div>
        </div>

        <RangerLog observations={observations} color={currentLocation.primaryColor} onValidate={handleValidate} />
      </main>
      
      <AnimatePresence>
        {isChatOpen && (
          <AiRangerChat
            location={currentLocation}
            observations={observations}
            ecoCredits={ecoCredits}
            globalHealthIndex={globalHealthIndex}
            onClose={() => setIsChatOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Raw Debug Feed at the bottom */}
      <div className="fixed bottom-0 left-0 right-0 h-10 bg-gray-900/80 backdrop-blur-md border-t border-white/10 flex items-center px-4 z-[65]">
        <span className="text-[10px] font-mono text-white/40 mr-4 uppercase">Raw Debug Feed:</span>
        <div className="flex gap-4">
          {debugRawDetections.map((detection, index) => (
            <span key={index} className="text-[10px] font-mono text-white">
              <span className="text-white/60">{detection.label}:</span> <span className="text-[#00FF41]">{detection.score.toFixed(2)}</span>
            </span>
          ))}
          {debugRawDetections.length === 0 && (
            <span className="text-[10px] font-mono text-white/50">Awaiting raw sensor data...</span>
          )}
        </div>
      </div>

      <div className="fixed inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(0,255,65,0.03),transparent)] pointer-events-none"></div>
    </div>
  );
};

export default App;