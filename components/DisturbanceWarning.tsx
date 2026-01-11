import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface DisturbanceWarningProps {
  isActive: boolean;
  volume: number;
}

export const DisturbanceWarning: React.FC<DisturbanceWarningProps> = ({ isActive, volume }) => {
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);
  const animationFrameRef = useRef<number>(0);

  // Setup audio context and analyzer when component mounts
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        audioContextRef.current = new AudioContext();
        analyserRef.current = audioContextRef.current.createAnalyser();
        analyserRef.current.fftSize = 256;
        
        const bufferLength = analyserRef.current.frequencyBinCount;
        dataArrayRef.current = new Uint8Array(bufferLength);
        
        // Start monitoring when active
        if (isActive) {
          startMonitoring();
        }
        
        return () => {
          if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
          }
          if (audioContextRef.current?.state !== 'closed') {
            audioContextRef.current?.close();
          }
        };
      } catch (error) {
        console.error('Error initializing audio context:', error);
      }
    }
  }, [isActive]);

  const startMonitoring = () => {
    if (!navigator.mediaDevices || !audioContextRef.current) return;

    navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      .then(stream => {
        if (!audioContextRef.current) return;
        
        const source = audioContextRef.current.createMediaStreamSource(stream);
        source.connect(analyserRef.current!);
        
        const checkVolume = () => {
          if (!analyserRef.current || !dataArrayRef.current) return;
          
          analyserRef.current.getByteFrequencyData(dataArrayRef.current);
          const volume = getVolume(dataArrayRef.current);
          
          // Convert to dB (0-100 scale where 100 is -20dB)
          const db = volume > 1 ? 20 * Math.log10(volume / 255) : -100;
          const normalizedVolume = Math.max(0, Math.min(100, ((db + 100) / 80) * 100));
          
          // Update volume in parent component
          // This will be handled by the parent's state
          
          animationFrameRef.current = requestAnimationFrame(checkVolume);
        };
        
        animationFrameRef.current = requestAnimationFrame(checkVolume);
      })
      .catch(error => {
        console.error('Error accessing microphone:', error);
      });
  };

  const getVolume = (data: Uint8Array) => {
    let sum = 0;
    for (let i = 0; i < data.length; i++) {
      sum += data[i] * data[i];
    }
    return Math.sqrt(sum / data.length);
  };

  // Convert volume to dB for display
  const volumeToDb = (vol: number) => {
    return Math.round((vol / 100) * 80 - 100);
  };

  return (
    <AnimatePresence>
      {isActive && volume > 80 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className="fixed bottom-8 right-8 z-50 bg-red-600/90 text-white px-6 py-3 rounded-lg shadow-lg border-l-4 border-red-400 flex items-center gap-3"
        >
          <div className="w-3 h-3 bg-red-400 rounded-full animate-pulse"></div>
          <div>
            <div className="font-bold">POTENTIAL DISTURBANCE DETECTED</div>
            <div className="text-sm opacity-90">Analyzing sound signature... {volumeToDb(volume)}dB</div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default DisturbanceWarning;
