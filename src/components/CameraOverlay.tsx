import React, { useRef, useState, useCallback, useEffect } from "react";
import Webcam from "react-webcam";
import { motion, AnimatePresence } from "motion/react";
import { Camera, RefreshCw, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { cn } from "../lib/utils";

interface CameraOverlayProps {
  onCapture: (image: string) => void;
  title: string;
  guideType: 'rect' | 'box' | 'full';
  loadingText?: string;
  isAnalyzing?: boolean;
}

export const CameraOverlay: React.FC<CameraOverlayProps> = ({ 
  onCapture, 
  title, 
  guideType, 
  loadingText,
  isAnalyzing 
}) => {
  const webcamRef = useRef<Webcam>(null);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');

  const toggleCamera = useCallback(() => {
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
  }, []);

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      onCapture(imageSrc);
    }
  }, [webcamRef, onCapture]);

  const videoConstraints = {
    facingMode: facingMode
  };

  return (
    <div className="relative h-full w-full bg-black overflow-hidden flex flex-col">
      {/* Status Bar Mock */}
      <div className="absolute top-0 w-full p-4 flex justify-between items-center z-20 bg-gradient-to-b from-black/80 to-transparent">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse status-indicator text-cyan-500" />
          <span className="text-[10px] font-mono text-cyan-500 uppercase tracking-widest font-bold">Live AI View</span>
        </div>
        <div className="text-[10px] font-mono text-white/50">REX-CORE v4.2</div>
      </div>

      {/* Title */}
      <div className="absolute top-12 w-full px-6 z-20 text-center">
        <h2 className="text-white font-sans font-bold tracking-widest text-xs uppercase opacity-60 font-mono tracking-[0.3em]">{title}</h2>
      </div>

      {/* Camera Feed */}
      <div className="relative flex-1 flex items-center justify-center">
        <Webcam
          audio={false}
          ref={webcamRef}
          screenshotFormat="image/jpeg"
          className="h-full w-full object-cover"
          onUserMedia={() => setHasPermission(true)}
          onUserMediaError={() => setHasPermission(false)}
          mirrored={facingMode === 'user'}
          screenshotQuality={1}
          imageSmoothing={true}
          forceScreenshotSourceSize={true}
          disablePictureInPicture={true}
          videoConstraints={videoConstraints}
        />

        {/* Guides */}
        <AnimatePresence>
          {!isAnalyzing && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 pointer-events-none flex items-center justify-center"
            >
              <div className="w-[400px] h-[300px] border-2 border-cyan-500/30 rounded-2xl relative shadow-[0_0_50px_rgba(0,240,255,0.1)]">
                {/* Corner Brackets */}
                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-cyan-500 rounded-tl-lg" />
                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-cyan-500 rounded-tr-lg" />
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-cyan-500 rounded-bl-lg" />
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-cyan-500 rounded-br-lg" />
                
                {/* Moving Scan Line */}
                <motion.div 
                  className="absolute left-0 right-0 scan-line z-10"
                  animate={{ top: ['0%', '100%', '0%'] }}
                  transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                />

                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-cyan-400 text-[10px] uppercase tracking-widest mb-2 font-bold font-mono">
                      {guideType === 'rect' ? "Place Spec Plate in Box" : "Target LED Indicator"}
                    </div>
                    <div className="mono text-2xl font-bold tracking-tighter text-white opacity-20 uppercase">
                      READY
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Scanning Overlay */}
        {isAnalyzing && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-md z-30 flex flex-col items-center justify-center p-8 text-center">
            <Loader2 className="w-12 h-12 text-cyan-500 animate-spin mb-4" />
            <motion.p 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-cyan-400 font-mono text-xs tracking-[0.2em] font-bold uppercase"
            >
              {loadingText || "PROCESSING VISION DATA..."}
            </motion.p>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="h-28 sm:h-32 bg-zinc-950 border-t border-white/10 px-8 flex items-center justify-around z-20 shrink-0">
        <button 
          onClick={toggleCamera}
          className="p-3 rounded-full bg-white/5 border border-white/10 text-white/50 hover:text-white transition-colors active:scale-90"
        >
          <RefreshCw className="w-5 h-5" />
        </button>
        
        <button 
          onClick={capture}
          disabled={isAnalyzing}
          className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border-4 border-white/20 bg-white ring-4 ring-cyan-500/20 active:scale-95 transition-transform flex items-center justify-center shrink-0"
        >
          <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full border border-zinc-900" />
        </button>

        <button className="p-3 rounded-full bg-white/5 border border-white/10 text-white/50">
          <AlertCircle className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
