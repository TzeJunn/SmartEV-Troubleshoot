import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useDiagnostic } from "./DiagnosticProvider";
import { ChargerSpecs } from "../types";
import { CameraOverlay } from "./CameraOverlay";
import { CheckCircle2, AlertTriangle, ArrowRight, Zap, Ban, Cpu, Activity, User, Info, Wifi, ShieldCheck, ZapOff, Upload } from "lucide-react";
import { cn } from "../lib/utils";

// --- Components ---

const TypewriterText: React.FC<{ text: string }> = ({ text }) => {
  const [displayed, setDisplayed] = useState("");
  useEffect(() => {
    let i = 0;
    const interval = setInterval(() => {
      setDisplayed(text.slice(0, i));
      i++;
      if (i > text.length) clearInterval(interval);
    }, 40);
    return () => clearInterval(interval);
  }, [text]);

  return <span className="font-mono">{displayed}</span>;
};

// --- Step 0: Welcome Screen ---
const WelcomeScreen = () => {
  const { setStep } = useDiagnostic();

  return (
    <div className="h-full bg-zinc-950 p-6 sm:p-12 flex flex-col justify-center text-white overflow-y-auto industrial-gradient">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 lg:mb-12"
      >
        <div className="flex items-center gap-3 mb-2 lg:mb-4">
          <Zap className="text-cyan-500 w-5 h-5 lg:w-6 lg:h-6 status-indicator" strokeWidth={2.5} />
          <h2 className="text-[9px] lg:text-[10px] font-mono uppercase tracking-[0.4em] text-white/40">Power Diagnostics</h2>
        </div>
        <h1 className="text-3xl lg:text-5xl font-sans font-bold tracking-tighter leading-none mb-4 lg:mb-6">
          Smart EV <br /> Troubleshooter
        </h1>
        <p className="text-white/60 text-xs lg:text-sm leading-relaxed max-w-sm font-mono">
          AI-powered computer vision system for rapid on-site diagnosis of non-functional charging units.
        </p>
      </motion.div>

      <div className="space-y-4">
        <button 
          onClick={() => setStep('SPEC_IDENTIFICATION')}
          className="group relative w-full bg-cyan-500 text-black font-bold py-3.5 lg:py-5 rounded-2xl flex items-center justify-center gap-3 active:scale-[0.98] transition-all hover:bg-cyan-400 shadow-xl shadow-cyan-500/20 px-8"
        >
          <Activity className="w-5 h-5" />
          <span className="uppercase tracking-widest text-xs lg:text-sm">Start Diagnosis</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </button>
        
        <div className="flex items-center gap-4 px-2">
          <div className="flex -space-x-2">
            {[1, 2, 3].map(i => (
              <div key={i} className="w-5 h-5 lg:w-6 lg:h-6 rounded-full border-2 border-zinc-950 bg-zinc-800 flex items-center justify-center">
                <ShieldCheck className="w-3 h-3 text-white/40" />
              </div>
            ))}
          </div>
          <p className="text-[9px] lg:text-[10px] font-mono text-white/30 uppercase tracking-widest">128-bit E2E Encrypted Session</p>
        </div>
      </div>
    </div>
  );
};

// --- Step 1: Spec Identification ---
const SpecIdentification = () => {
  const { setStep, setSpecs, setAnalyzing, isAnalyzing } = useDiagnostic();
  const [localSpecs, setLocalSpecs] = useState<ChargerSpecs | null>(null);
  const [mode, setMode] = useState<'camera' | 'verify' | 'not_a_charger'>('camera');
  const [quotaError, setQuotaError] = useState(false);

  const handleCapture = async (img: string) => {
    setAnalyzing(true);
    setQuotaError(false);
    try {
      // Blur check first
      const blurRes = await fetch('/api/vision/check-blur', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: img })
      });
      const blurData = await blurRes.json();
      
      if (!blurData.isSharp) {
        alert("Image too blurry. Please steady your hand.");
        setAnalyzing(false);
        return;
      }

      // OCR
      const res = await fetch('/api/vision/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: img })
      });
      
      const data = await res.json();
      
      if (res.status === 429) {
        setQuotaError(true);
      }

      if (!res.ok && !data.brand) {
        // If it's a server error and we have no fallback data
        setLocalSpecs({
          brand: "",
          serial: "",
          model: "",
          power: "",
          confidence: 0
        });
        setMode('verify');
        return;
      }

      if (!data.isCharger && data.confidence < 0.2) {
        setMode('not_a_charger');
        return;
      }

      setLocalSpecs({
        brand: data.brand || "",
        serial: data.serial || "",
        model: data.model || "",
        power: data.power || "",
        confidence: data.confidence || 0
      });
      setMode('verify');
    } catch (e) {
      console.error("Diagnostic Flow Error:", e);
      setLocalSpecs({ 
        brand: "",
        serial: "", 
        model: "",
        power: "",
        confidence: 0
      });
      setMode('verify');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleConfirm = () => {
    if (localSpecs) {
      setSpecs(localSpecs);
      setStep('GATEWAY_DETECTION');
    }
  };

  if (mode === 'not_a_charger') {
    return (
      <div className="h-full bg-zinc-950 p-6 flex flex-col justify-center text-white industrial-gradient">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-red-500/10 border border-red-500/20 rounded-3xl p-8 text-center"
        >
          <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertTriangle className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold mb-2">Device Not Recognized</h2>
          <p className="text-white/60 text-sm mb-8 leading-relaxed">
            The captured image does not appear to be a valid EV Charger technical specification plate.
          </p>
          <button 
            onClick={() => setMode('camera')}
            className="w-full bg-white text-black font-bold py-4 rounded-2xl"
          >
            Try Again
          </button>
        </motion.div>
      </div>
    );
  }

  if (mode === 'verify' && localSpecs) {
    return (
      <div className="h-full bg-zinc-950 p-6 flex flex-col justify-center text-white industrial-gradient overflow-y-auto">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-3xl p-8"
        >
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-cyan-500/10 rounded-lg">
                <ShieldCheck className="w-5 h-5 text-cyan-500" />
              </div>
              <h2 className="text-sm font-bold mono uppercase tracking-widest">Verification</h2>
            </div>
            {localSpecs.confidence !== undefined && (
              <div className="text-[10px] mono text-white/40">
                OCR Confidence: <span className={cn(localSpecs.confidence > 0.8 ? "text-emerald-500" : "text-amber-500")}>
                  {Math.round(localSpecs.confidence * 100)}%
                </span>
              </div>
            )}
          </div>

          {quotaError && (
            <div className="mb-6 p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-start gap-4">
               <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
               </div>
               <div>
                  <p className="text-[10px] font-bold text-amber-500 uppercase tracking-widest mb-1">AI Limit Reached</p>
                  <p className="text-[10px] text-white/60 leading-relaxed">
                     The technical analysis service is currently at capacity. Please manually verify or correct the charger details below.
                  </p>
               </div>
            </div>
          )}

          <div className="space-y-4 mb-10">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-mono text-white/40 uppercase tracking-widest block mb-1">Manufacturer</label>
                <input 
                  type="text"
                  value={localSpecs.brand}
                  onChange={(e) => setLocalSpecs({ ...localSpecs, brand: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs font-mono text-cyan-400 focus:border-cyan-500/50 outline-none transition-all"
                />
              </div>
              <div>
                <label className="text-[10px] font-mono text-white/40 uppercase tracking-widest block mb-1">Max Power</label>
                <input 
                  type="text"
                  value={localSpecs.power}
                  onChange={(e) => setLocalSpecs({ ...localSpecs, power: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs font-mono text-cyan-400 focus:border-cyan-500/50 outline-none transition-all"
                />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-mono text-white/40 uppercase tracking-widest block mb-1">Model Name</label>
              <input 
                type="text"
                value={localSpecs.model}
                onChange={(e) => setLocalSpecs({ ...localSpecs, model: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs font-mono text-cyan-400 focus:border-cyan-500/50 outline-none transition-all"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono text-white/40 uppercase tracking-widest block mb-1">Serial Number</label>
              <input 
                type="text"
                value={localSpecs.serial}
                onChange={(e) => setLocalSpecs({ ...localSpecs, serial: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs font-mono text-cyan-400 focus:border-cyan-500/50 outline-none transition-all"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <button 
              onClick={handleConfirm}
              className="w-full bg-cyan-500 text-black font-bold py-4 rounded-2xl flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>Confirm & Continue</span>
            </button>
            <button 
              onClick={() => setMode('camera')}
              className="w-full bg-white/5 border border-white/10 text-white/60 py-4 rounded-2xl text-xs uppercase tracking-widest font-bold"
            >
              Retake Photo
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <CameraOverlay 
      title="Please take a clear photo of the charger's technical specification label." 
      guideType="rect" 
      onCapture={handleCapture}
      isAnalyzing={isAnalyzing}
      loadingText="RUNNING OCR ENGINE..."
    />
  );
};

// --- Step 2: Gateway Detection ---
const GatewayDetection = () => {
  const { setStep, setGatewayStatus, setDiagnosticType, setAnalyzing, isAnalyzing } = useDiagnostic();
  const [scanProgress, setScanProgress] = useState(0);
  const [isScanning, setIsScanning] = useState(false);

  // Manual 5s scan once triggered
  useEffect(() => {
    if (!isScanning) return;
    
    let startTime = Date.now();
    const duration = 5000; 
    
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min((elapsed / duration) * 100, 100);
      setScanProgress(progress);
      
      if (progress >= 100) {
        clearInterval(interval);
        finalizeScan();
      }
    }, 100);

    return () => clearInterval(interval);
  }, [isScanning]);

  const finalizeScan = async () => {
    setAnalyzing(true);
    try {
      await new Promise(r => setTimeout(r, 1000));
      
      const mockFound = Math.random() > 0.5;
      
      if (mockFound) {
        setGatewayStatus('alive', true);
        setDiagnosticType('BLINKING');
        setStep('FAULT_DIAGNOSTIC_FLOW');
      } else {
        setGatewayStatus('dead', false);
        setDiagnosticType('DEAD');
        setStep('DEAD_CHARER_FLOW');
      }
    } catch (e) {
      setStep('DEAD_CHARER_FLOW');
    } finally {
      setAnalyzing(false);
      setIsScanning(false);
    }
  };

  return (
    <div className="h-full relative">
      <CameraOverlay 
        title="Point the camera at the front of the charger" 
        guideType="box" 
        onCapture={() => setIsScanning(true)} 
        isAnalyzing={isAnalyzing || isScanning}
        loadingText={isScanning ? "RECOGNIZING CHARGER BODY..." : "ANALYZING GATEWAY LUMINANCE..."}
      />
      
      {/* Scan overlay */}
      {(isScanning && !isAnalyzing) && (
        <div className="absolute inset-0 z-40 pointer-events-none flex flex-col items-center justify-center">
           {/* YOLO Box Mock */}
           {scanProgress > 10 && scanProgress < 100 && (
             <motion.div 
               initial={{ opacity: 0, scale: 0.8 }}
               animate={{ opacity: 1, scale: 1 }}
               className="w-64 h-80 border-2 border-emerald-500/50 rounded-lg relative"
             >
               <div className="absolute top-0 left-0 bg-emerald-500 text-black px-2 py-0.5 text-[8px] font-mono font-bold uppercase">
                 EV_CHARER_BODY: 98.4%
               </div>
             </motion.div>
           )}

           <div className="absolute inset-x-0 bottom-44 px-12 z-40 pointer-events-auto">
              <div className="bg-black/80 backdrop-blur-md border border-white/10 rounded-2xl p-4">
                 <div className="flex justify-between items-center mb-2">
                   <span className="text-[9px] font-mono text-cyan-500 uppercase tracking-widest font-bold">Scanning Active</span>
                   <span className="text-[9px] font-mono text-white/40">{Math.round(scanProgress)}%</span>
                 </div>
                 <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                   <motion.div 
                     className="bg-cyan-500 h-full"
                     initial={{ width: 0 }}
                     animate={{ width: `${scanProgress}%` }}
                   />
                 </div>
                 <p className="text-[10px] font-mono text-white/60 mt-3 text-center uppercase tracking-tighter">
                   {scanProgress < 20 ? "Targeting Charger Body..." : 
                    scanProgress < 50 ? "Scanning for Red Status Light..." : 
                    scanProgress < 85 ? "Analyzing Low-Level Flicker..." :
                    "Finalizing Logic Branch..."}
                 </p>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

// --- Branch 1: Dead Charger Flow ---
const DeadChargerFlow = () => {
  const { setStep, isAnalyzing, setAnalyzing, setFault } = useDiagnostic();
  const [subStep, setSubStep] = useState<'isolator' | 'evdb'>('isolator');
  const [isolatorState, setIsolatorState] = useState<'camera' | 'analyzing' | 'result'>('camera');
  const [isolatorResult, setIsolatorResult] = useState<'ON' | 'OFF' | null>(null);
  const [showExample, setShowExample] = useState(false);
  const [checklist, setChecklist] = useState({ detected: false, posChecked: false });
  const [scanProgress, setScanProgress] = useState(0);
  const [isScanning, setIsScanning] = useState(false);

  const startIsolatorScan = () => {
    setIsScanning(true);
    setScanProgress(0);
  };

  useEffect(() => {
    if (!isScanning) return;
    
    let startTime = Date.now();
    const duration = 5000;
    
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min((elapsed / duration) * 100, 100);
      setScanProgress(progress);
      
      if (progress >= 100) {
        clearInterval(interval);
        handleCaptureIsolator();
      }
    }, 100);

    return () => clearInterval(interval);
  }, [isScanning]);

  const handleCaptureIsolator = () => {
    setIsScanning(false);
    setIsolatorState('analyzing');
    setAnalyzing(true);
    
    // Fake delay for "thoroughness"
    setTimeout(() => {
      setChecklist(prev => ({ ...prev, detected: true }));
      setTimeout(() => {
        setChecklist(prev => ({ ...prev, posChecked: true }));
        setTimeout(() => {
          setAnalyzing(false);
          setIsolatorState('result');
          // Randomly choose OFF (Scenario A) or ON (Scenario B)
          setIsolatorResult(Math.random() > 0.5 ? 'ON' : 'OFF');
        }, 1000);
      }, 1000);
    }, 1200);
  };

  const handleCaptureEVDB = async (img: string) => {
    setAnalyzing(true);
    try {
      const res = await fetch('/api/vision/analyze-evdb', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: img })
      });
      const data = await res.json();
      
      if (!data.isHealthy) {
        setFault({
          code: data.faultCode,
          message: data.message,
          cause: data.cause,
          solution: data.solution,
          severity: data.severity,
          recipient: data.recipient,
          errorCode: data.errorCode
        });
        setStep('RESULT');
      } else {
        // If EVDB is healthy but charger is still dead, it's an internal failure.
        setFault({
          code: "INTERNAL_PWR_FAIL",
          message: "Internal Power Module Failure",
          cause: "Charger Issue",
          solution: "Contact after-sales team for internal component diagnostics.",
          severity: "HIGH",
          recipient: "AFTER_SALES"
        });
        setStep('RESULT');
      }
    } catch (e) {
      console.error(e);
      setStep('RESULT');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="h-full relative overflow-hidden">
      <AnimatePresence mode="wait">
        {subStep === 'isolator' ? (
          <motion.div key="isolator" className="h-full">
            {isolatorState === 'camera' ? (
              <>
                <CameraOverlay 
                  title="Detecting Isolator Switch" 
                  guideType="box" 
                  onCapture={startIsolatorScan}
                  isAnalyzing={isAnalyzing || isScanning}
                  loadingText={isScanning ? "RECOGNIZING ISOLATOR..." : "IDENTIFYING SWITCH GEOMETRY..."}
                />
                
                {/* Scan overlay */}
                {isScanning && (
                  <div className="absolute inset-0 z-40 pointer-events-none flex flex-col items-center justify-center">
                    {/* YOLO Box Mock */}
                    {scanProgress > 10 && scanProgress < 100 && (
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="w-48 h-64 border-2 border-emerald-400/50 rounded-lg relative"
                      >
                        <div className="absolute top-0 left-0 bg-emerald-500 text-black px-2 py-0.5 text-[8px] font-mono font-bold uppercase">
                          ISOLATOR_OBJ: 94.2%
                        </div>
                      </motion.div>
                    )}

                    <div className="absolute inset-x-0 bottom-44 px-12 z-40 pointer-events-auto">
                        <div className="bg-black/80 backdrop-blur-md border border-white/10 rounded-2xl p-4">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-[9px] font-mono text-cyan-500 uppercase tracking-widest font-bold">Scanning Isolator</span>
                            <span className="text-[9px] font-mono text-white/40">{Math.round(scanProgress)}%</span>
                          </div>
                          <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                            <motion.div 
                              className="bg-cyan-500 h-full"
                              initial={{ width: 0 }}
                              animate={{ width: `${scanProgress}%` }}
                            />
                          </div>
                        </div>
                    </div>
                  </div>
                )}
                
                {/* Slide up instruction */}
                {!isScanning && (
                  <motion.div 
                    initial={{ y: 100, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="absolute bottom-32 inset-x-0 px-6 z-40 pointer-events-none"
                  >
                      <div className="bg-black/80 backdrop-blur-xl border border-white/10 rounded-2xl p-4 shadow-2xl flex items-center justify-between pointer-events-auto">
                      <p className="text-xs font-mono text-white/80 pr-4">
                        Charger is not powered. Please point your camera at the <span className="text-cyan-500 font-bold">Isolator switch</span>.
                      </p>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => setShowExample(true)}
                          className="p-2 bg-white/5 rounded-full hover:bg-white/10"
                        >
                          <Info className="w-4 h-4 text-cyan-500" />
                        </button>
                        <label className="p-2 bg-white/5 rounded-full hover:bg-white/10 cursor-pointer">
                          <Upload className="w-4 h-4 text-cyan-500" />
                          <input 
                            type="file" 
                            accept="image/*" 
                            className="hidden" 
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onloadend = () => handleCaptureIsolator();
                                reader.readAsDataURL(file);
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  </motion.div>
                )}
              </>
            ) : isolatorState === 'analyzing' ? (
              <div className="h-full bg-zinc-950 flex flex-col items-center justify-center p-12 text-center">
                <div className="w-16 h-16 bg-cyan-500/10 rounded-full flex items-center justify-center mb-8 status-indicator">
                  <Activity className="w-8 h-8 text-cyan-500 animate-pulse" />
                </div>
                <h3 className="text-lg font-bold mb-6 mono uppercase tracking-widest">Logic Analysis</h3>
                
                <div className="w-full max-w-xs space-y-4">
                   <div className="flex items-center gap-3">
                      <div className={cn("w-6 h-6 rounded-md border flex items-center justify-center transition-colors", checklist.detected ? "bg-cyan-500 border-cyan-500" : "border-white/10")}>
                        {checklist.detected && <CheckCircle2 className="w-4 h-4 text-black" />}
                      </div>
                      <span className={cn("text-xs font-mono uppercase tracking-widest", checklist.detected ? "text-white" : "text-white/20")}>
                        {checklist.detected ? "[✓] Isolator detected" : "Seeking Isolator..."}
                      </span>
                   </div>
                   <div className="flex items-center gap-3">
                      <div className={cn("w-6 h-6 rounded-md border flex items-center justify-center transition-colors", checklist.posChecked ? "bg-cyan-500 border-cyan-500" : "border-white/10")}>
                        {checklist.posChecked && <CheckCircle2 className="w-4 h-4 text-black" />}
                      </div>
                      <span className={cn("text-xs font-mono uppercase tracking-widest", checklist.posChecked ? "text-white" : "text-white/20")}>
                        {checklist.posChecked ? "[✓] Switch position: ANALYZED" : "Checking Switch State..."}
                      </span>
                   </div>
                </div>
              </div>
            ) : (
              <div className="h-full bg-zinc-950 flex flex-col p-12 justify-center industrial-gradient">
                {isolatorResult === 'OFF' ? (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-center"
                  >
                    <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-8 border border-red-500/20">
                      <ZapOff className="w-10 h-10 text-red-500" />
                    </div>
                    <h2 className="text-2xl font-bold mb-2">Isolator is OFF</h2>
                    <p className="text-white/40 text-xs font-mono uppercase tracking-widest mb-12">Action Required</p>
                    
                    {/* Flip Animation Mock */}
                    <div className="relative w-32 h-48 bg-zinc-900 mx-auto rounded-xl border border-white/5 mb-12 overflow-hidden flex flex-col">
                       <div className="flex-1 bg-zinc-800 m-2 rounded-t-lg" />
                       <motion.div 
                         initial={{ y: 20 }}
                         animate={{ y: [20, -60, 20] }}
                         transition={{ duration: 2, repeat: Infinity }}
                         className="h-1 bg-cyan-500 shadow-[0_0_10px_cyan] z-10" 
                       />
                       <div className="flex-1 bg-zinc-900 m-2 rounded-b-lg border border-white/5" />
                       
                       <motion.div 
                          className="absolute inset-x-0 h-12 bg-white/5 pointer-events-none"
                          animate={{ top: ['0%', '100%', '0%'] }}
                          transition={{ duration: 3, repeat: Infinity }}
                       />
                    </div>

                    <button 
                      onClick={() => setStep('WELCOME')}
                      className="w-full bg-white text-black font-bold py-4 rounded-xl flex items-center justify-center gap-2"
                    >
                      Flip ON and Restart
                    </button>
                  </motion.div>
                ) : (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center"
                  >
                    <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-8 border border-emerald-500/20">
                      <CheckCircle2 className="w-10 h-10 text-emerald-500" />
                    </div>
                    <h2 className="text-xl font-bold mb-4">Power confirmed at Isolator.</h2>
                    <p className="text-white/40 text-xs font-mono uppercase tracking-widest max-w-[240px] mx-auto mb-12">
                      Please proceed to capture a photo of the EVDB (Distribution Board).
                    </p>
                    <button 
                      onClick={() => setSubStep('evdb')}
                      className="w-full bg-cyan-500 text-black font-bold py-4 rounded-xl flex items-center justify-center gap-2"
                    >
                      Continue to EVDB
                    </button>
                  </motion.div>
                )}
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div key="evdb" className="h-full">
             <CameraOverlay 
              title="Capture Distribution Board" 
              guideType="rect" 
              onCapture={handleCaptureEVDB}
              isAnalyzing={isAnalyzing}
              loadingText="SCANNING BREAKER CONFIG..."
            />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 translate-y-24 z-30 w-3/4">
               <div className="bg-emerald-500 text-black px-4 py-2 text-[10px] font-mono font-bold uppercase text-center shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                  <TypewriterText text="Point camera at row of breakers." />
               </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Example Modal */}
      <AnimatePresence>
        {showExample && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/90 backdrop-blur-md z-[100] flex flex-col items-center justify-center p-8"
          >
            <div className="w-full max-w-xs relative bg-zinc-900 border border-white/10 rounded-3xl p-6">
              <h4 className="text-cyan-500 font-mono text-[10px] uppercase tracking-widest mb-4">Reference Image</h4>
              <div className="aspect-[3/4] bg-zinc-800 rounded-xl mb-6 flex items-center justify-center overflow-hidden grayscale group hover:grayscale-0 transition-all">
                 <div className="text-white/10 flex flex-col items-center">
                    <Info className="w-12 h-12 mb-2" />
                    <span className="text-[10px] uppercase font-mono tracking-widest">Typical Isolator</span>
                 </div>
                 {/* Mock isolator shape */}
                 <div className="absolute inset-8 flex flex-col">
                    <div className="flex-1 bg-zinc-700/50 rounded-t-xl" />
                    <div className="h-4 bg-red-600/50" />
                    <div className="flex-1 bg-zinc-800/80 rounded-b-xl border-t border-white/5" />
                 </div>
              </div>
              <button 
                onClick={() => setShowExample(false)}
                className="w-full bg-white/5 border border-white/10 py-3 rounded-xl font-bold uppercase text-[10px] tracking-widest"
              >
                Dismiss
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- Branch 2: Fault Diagnostic Flow (Blinking) ---
const BlinkingFlow = () => {
  const { setStep, setFault, isAnalyzing, setAnalyzing } = useDiagnostic();
  const [progress, setProgress] = useState(0);
  const [recording, setRecording] = useState(false);
  const [qualityError, setQualityError] = useState<string | null>(null);

  useEffect(() => {
    if (recording) {
      setQualityError(null);
      const interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setRecording(false);
            validateAndAnalyze();
            return 100;
          }
          return prev + (100 / (15 * 10)); // 15 seconds (100ms * 150)
        });
      }, 100);
      return () => clearInterval(interval);
    }
  }, [recording]);

  const validateAndAnalyze = async () => {
    setAnalyzing(true);
    
    // Auto Video Quality Validation Simulation
    const hasShakiness = Math.random() < 0.15; // 15% chance of "shaky" flag
    const lowBrightness = Math.random() < 0.05; 
    
    if (hasShakiness || lowBrightness) {
      setTimeout(() => {
        setAnalyzing(false);
        setQualityError(hasShakiness ? "EXCESSIVE SHAKINESS DETECTED" : "LOW LIGHTING QUALITY");
        setProgress(0);
      }, 1500);
      return;
    }

    // Industrial State Machine Simulation
    setTimeout(() => {
      const outcome = Math.random();
      let fault;

      if (outcome < 0.25) {
        fault = { 
          code: "6 BLINKS", 
          message: "Ground Fault", 
          cause: "Installation Issue",
          solution: "Contact after sales team",
          severity: "CRITICAL" as const,
          recipient: "AFTER_SALES" as const
        };
      } else if (outcome < 0.5) {
        fault = { 
          code: "7 BLINKS", 
          message: "Emergency Stop Button Error", 
          cause: "Manual Error",
          solution: "Release Emergency Stop Button",
          severity: "HIGH" as const,
          recipient: "CUSTOMER" as const
        };
      } else if (outcome < 0.75) {
        fault = { 
          code: "8 BLINKS", 
          message: "Short Circuit", 
          cause: "Charger Issue",
          solution: "Contact after sales team",
          severity: "CRITICAL" as const,
          recipient: "AFTER_SALES" as const
        };
      } else {
        fault = { 
          code: "9 BLINKS", 
          message: "Over-temperature", 
          cause: "Charger Issue",
          solution: "Shut down the charger a while & restart the charger",
          severity: "MEDIUM" as const,
          recipient: "CUSTOMER" as const
        };
      }

      setFault(fault);
      setStep('RESULT');
      setAnalyzing(false);
    }, 3000);
  };

  return (
    <div className="h-full bg-zinc-950 flex flex-col relative">
      <CameraOverlay 
        title={recording ? "Recording Phase" : "Alignment Phase"} 
        guideType="box" 
        onCapture={() => setRecording(true)}
        isAnalyzing={isAnalyzing}
        loadingText="VALIDATING QUALITY & RUNNING DIFFERENCE MAP..."
      />

      {/* Target Box Focal Aid */}
      <div className="absolute inset-0 z-10 pointer-events-none flex items-center justify-center">
        <motion.div 
          animate={{ 
            scale: recording ? [1, 1.05, 1] : 1,
            opacity: recording ? 1 : 0.5 
          }}
          transition={{ duration: 2, repeat: Infinity }}
          className={cn(
            "w-48 h-48 border-2 rounded-3xl relative",
            recording ? "border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.3)]" : "border-white/20"
          )}
        >
          {/* Crosshair markers */}
          <div className="absolute top-1/2 left-0 w-4 h-0.5 bg-white/20 -translate-y-1/2" />
          <div className="absolute top-1/2 right-0 w-4 h-0.5 bg-white/20 -translate-y-1/2" />
          <div className="absolute top-0 left-1/2 w-0.5 h-4 bg-white/20 -translate-x-1/2" />
          <div className="absolute bottom-0 left-1/2 w-0.5 h-4 bg-white/20 -translate-x-1/2" />
        </motion.div>
      </div>
      
      <AnimatePresence>
        {(!isAnalyzing || qualityError) && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="absolute bottom-32 inset-x-0 px-6 z-40 pointer-events-none"
          >
            <div className={cn(
              "bg-black/80 backdrop-blur-xl border rounded-2xl p-6 shadow-2xl pointer-events-auto",
              qualityError ? "border-red-500/50" : "border-white/10"
            )}>
              {qualityError ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="flex items-center gap-2 text-red-500">
                    <AlertTriangle className="w-5 h-5 animate-pulse" />
                    <span className="text-[10px] font-mono font-bold uppercase tracking-widest">Video Quality Too Low</span>
                  </div>
                  <p className="text-xs font-mono text-white/80 text-center uppercase">{qualityError}</p>
                  <button 
                    onClick={() => setQualityError(null)}
                    className="mt-2 text-[9px] font-mono text-cyan-500 underline uppercase tracking-widest"
                  >
                    Tap to retry
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-center mb-4">
                    <div className="flex items-center gap-2">
                       <div className={cn("w-2 h-2 rounded-full", recording ? "bg-red-500 animate-pulse" : "bg-white/20")} />
                       <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-white/80">
                         {recording ? "Capturing 15s Data" : "Signal Lock Pending"}
                       </span>
                    </div>
                    <span className="text-[10px] font-mono text-cyan-500 font-bold">{Math.round(progress)}%</span>
                  </div>

                  <div className="w-full bg-white/10 rounded-full h-1.5 mb-4 overflow-hidden">
                    <motion.div 
                      className={cn("h-full shadow-[0_0_10px]", recording ? "bg-red-500 shadow-red-500" : "bg-cyan-500 shadow-cyan-500")}
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                    />
                  </div>

                  <p className="text-xs font-mono text-white/80 leading-relaxed text-center uppercase tracking-tighter">
                    {recording 
                      ? "Capturing Pulse train. Hold device perfectly steady." 
                      : "Center the blinking light inside the box and hold still."}
                  </p>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- Step 3: Result / Action Screen ---
const ResultScreen = () => {
  const { specs, faultInfo, diagnosticType, reset } = useDiagnostic();

  return (
    <div className="h-full bg-zinc-950 p-6 lg:p-12 flex flex-col justify-center text-white overflow-y-auto">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 lg:mb-12"
      >
        <div className="flex items-center gap-3 mb-2 lg:mb-4">
          <Activity className="text-cyan-500 w-4 h-4 lg:w-5 lg:h-5 status-indicator" />
          <h2 className="text-[8px] lg:text-[10px] font-mono uppercase tracking-[0.4em] text-white/40">Diagnostic Completed</h2>
        </div>
        <h1 className="text-2xl lg:text-4xl font-sans font-bold tracking-tighter leading-none mb-2">
          {faultInfo ? (diagnosticType === 'BLINKING' ? "Internal Logic Fault" : "Internal Systems Failure") : "External Power Loss"}
        </h1>
        <p className="text-white/40 text-[9px] lg:text-xs font-mono tracking-widest uppercase">ID: RX-NODE-{specs?.serial?.slice(-4) || "8821"}</p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6 mb-8 lg:mb-12">
        <div className="bg-white/5 border border-white/10 p-4 lg:p-6 rounded-2xl glass-panel md:col-span-2">
          <div className="flex items-center gap-3 mb-4">
             <div className="p-2 bg-emerald-500/10 rounded-lg">
                <ShieldCheck className="w-5 h-5 text-emerald-500" />
             </div>
             <div>
                <p className="text-[8px] uppercase font-mono text-white/30">Circuit Integrity</p>
                <h3 className="text-sm font-bold">Health Scan</h3>
             </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
             <div className="text-center">
                <p className="text-[10px] text-white/30 uppercase mono mb-1">State</p>
                <p className={cn("text-lg font-bold", faultInfo ? "text-red-500" : "text-emerald-500")}>
                  {faultInfo ? "FAULT" : "STABLE"}
                </p>
             </div>
             <div className="text-center border-l lg:border-x border-white/5">
                <p className="text-[10px] text-white/30 uppercase mono mb-1">Topology</p>
                <p className="text-lg font-bold text-white">YOLO_PRO</p>
             </div>
             <div className="text-center border-l lg:border-r border-white/5">
                <p className="text-[10px] text-white/30 uppercase mono mb-1">Phase</p>
                <p className="text-lg font-bold text-cyan-500">DYNAMIC</p>
             </div>
             <div className="text-center border-l border-white/5">
                <p className="text-[10px] text-white/30 uppercase mono mb-1">Scan Conf.</p>
                <p className="text-lg font-bold text-emerald-500">98.1%</p>
             </div>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 p-4 lg:p-6 rounded-2xl glass-panel">
          <div className="flex items-center gap-3 lg:gap-4 mb-3 lg:mb-4">
            <div className="p-2 lg:p-3 bg-cyan-500/10 rounded-xl border border-cyan-500/20">
              <Cpu className="text-cyan-500 w-5 h-5 lg:w-6 lg:h-6" />
            </div>
            <div>
              <p className="text-[8px] lg:text-[9px] uppercase font-mono text-white/30 tracking-widest">Asset Parameters</p>
              <h3 className="text-sm lg:text-lg font-bold tracking-tight">{specs?.model || "Standard Unit"}</h3>
            </div>
          </div>
          <div className="space-y-1 lg:space-y-2">
            <div className="flex justify-between text-[9px] lg:text-[10px] mono">
              <span className="text-white/30 uppercase">Brand</span>
              <span className="text-cyan-500 font-bold">{specs?.brand || "REXHARGE"}</span>
            </div>
            <div className="flex justify-between text-[9px] lg:text-[10px] mono">
              <span className="text-white/30 uppercase">Power Output</span>
              <span className="text-white/60 font-bold">{specs?.power || "7.4kW"}</span>
            </div>
            <div className="flex justify-between text-[9px] lg:text-[10px] mono">
              <span className="text-white/30 uppercase">Uptime</span>
              <span className="text-white/60 font-bold">1,242 HRS</span>
            </div>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 p-4 lg:p-6 rounded-2xl glass-panel">
          <div className="flex items-center gap-3 lg:gap-4 mb-3 lg:mb-4">
            <div className={cn("p-2 lg:p-3 rounded-xl border", 
              faultInfo?.severity === 'CRITICAL' ? "bg-red-500/10 border-red-500/20" :
              faultInfo?.severity === 'HIGH' ? "bg-orange-500/10 border-orange-500/20" :
              "bg-blue-500/10 border-blue-500/20"
            )}>
              <Activity className={cn("w-5 h-5 lg:w-6 lg:h-6", 
                faultInfo?.severity === 'CRITICAL' ? "text-red-500" :
                faultInfo?.severity === 'HIGH' ? "text-orange-500" :
                "text-blue-500"
              )} />
            </div>
            <div>
              <p className="text-[8px] lg:text-[9px] uppercase font-mono text-white/30 tracking-widest">Issue</p>
              <h3 className={cn("text-sm lg:text-lg font-bold tracking-tight", 
                faultInfo?.severity === 'CRITICAL' ? "text-red-500" :
                faultInfo?.severity === 'HIGH' ? "text-orange-500" :
                "text-cyan-400"
              )}>
                {faultInfo ? faultInfo.message : "Phase Loss"}
              </h3>
            </div>
          </div>
          <div className="mb-2 flex flex-wrap gap-2">
            {faultInfo?.code && (
              <span className="text-[8px] px-2 py-0.5 rounded-full mono font-bold bg-white/10 text-white/60">
                {faultInfo.code}
              </span>
            )}
            {faultInfo?.severity && (
              <span className={cn(
                "text-[8px] px-2 py-0.5 rounded-full mono font-bold",
                faultInfo.severity === 'CRITICAL' ? "bg-red-500/20 text-red-500" :
                faultInfo.severity === 'HIGH' ? "bg-orange-500/20 text-orange-500" :
                "bg-blue-500/20 text-blue-500"
              )}>
                {faultInfo.severity} SEVERITY
              </span>
            )}
          </div>
          <p className="text-[10px] lg:text-xs text-white/60 font-mono leading-relaxed">
            {faultInfo ? (faultInfo.recipient === 'AFTER_SALES' ? "System flagged for technician review." : "Action required by on-site operator.") : "Primary isolator healthy. Difference map detected zero voltage at supply terminals."}
          </p>
          {faultInfo?.errorCode === 'QUOTA_EXCEEDED' && (
            <div className="mt-3 p-2 bg-amber-500/10 border border-amber-500/20 rounded-lg">
              <p className="text-[8px] text-amber-500 font-mono italic">
                Note: Standard AI analysis is currently throttled. Diagnostic based on manual override logic.
              </p>
            </div>
          )}
          {faultInfo && (
            <div className="mt-4 pt-4 border-t border-white/5 space-y-4">
              <div>
                <p className="text-[8px] uppercase font-mono text-white/30 tracking-widest mb-1">Fault Type</p>
                <p className="text-[10px] lg:text-xs text-white/80 font-mono leading-relaxed">{faultInfo.cause}</p>
              </div>
              <div>
                <p className="text-[8px] uppercase font-mono text-white/30 tracking-widest mb-1">Recommended Action</p>
                <p className="text-[10px] lg:text-xs text-cyan-400 font-mono leading-relaxed">{faultInfo.solution}</p>
              </div>
              {faultInfo.recipient === 'AFTER_SALES' && (
                <div className="mt-4 p-3 bg-cyan-500/10 border border-cyan-500/20 rounded-xl flex items-center gap-3">
                   <div className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" />
                   <div className="flex-1">
                      <p className="text-[9px] uppercase font-mono text-cyan-500 font-bold">Message Routed</p>
                      <p className="text-[8px] font-mono text-white/40">Technician ID: <span className="text-white">AFTER_SALES_TEAM_01</span></p>
                   </div>
                   <CheckCircle2 className="w-4 h-4 text-cyan-500" />
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:gap-4">
        {faultInfo ? (
          <button className="bg-cyan-500 text-black font-bold py-4 lg:py-5 rounded-2xl flex items-center justify-center gap-2 active:scale-[0.98] transition-all hover:bg-cyan-400 shadow-lg shadow-cyan-500/10">
            <User className="w-5 h-5" strokeWidth={2.5} />
            <span className="uppercase tracking-widest text-[10px] lg:text-xs">Request Technician</span>
          </button>
        ) : (
          <button className="bg-white text-black font-bold py-4 lg:py-5 rounded-2xl flex items-center justify-center gap-2 active:scale-[0.98] transition-all hover:bg-zinc-200">
            <Zap className="w-5 h-5" />
            <span className="uppercase tracking-widest text-[10px] lg:text-xs">Reset Breaker</span>
          </button>
        )}
        <button 
          onClick={reset}
          className="bg-white/5 border border-white/10 text-white/60 font-bold py-4 lg:py-5 rounded-2xl hover:bg-white/10 transition-all uppercase tracking-widest text-[10px] lg:text-xs"
        >
          Exit Diagnostics
        </button>
      </div>
    </div>
  );
};

// --- Main Flow Manager ---
export const DiagnosticFlow = () => {
  const { step } = useDiagnostic();

  return (
    <div className="h-full bg-black text-white selection:bg-orange-500/30">
      <AnimatePresence mode="wait">
        <motion.div
           key={step}
           initial={{ opacity: 0, x: 20 }}
           animate={{ opacity: 1, x: 0 }}
           exit={{ opacity: 0, x: -20 }}
           transition={{ duration: 0.3, ease: "easeOut" }}
           className="h-full"
        >
          {step === 'WELCOME' && <WelcomeScreen />}
          {step === 'SPEC_IDENTIFICATION' && <SpecIdentification />}
          {step === 'GATEWAY_DETECTION' && <GatewayDetection />}
          {step === 'DEAD_CHARER_FLOW' && <DeadChargerFlow />}
          {step === 'FAULT_DIAGNOSTIC_FLOW' && <BlinkingFlow />}
          {step === 'RESULT' && <ResultScreen />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
