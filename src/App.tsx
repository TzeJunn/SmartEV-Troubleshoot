import { DiagnosticProvider, useDiagnostic } from "./components/DiagnosticProvider";
import { DiagnosticFlow } from "./components/DiagnosticFlow";
import { Zap, Activity, Cpu, Wifi, ShieldCheck, ZapOff } from "lucide-react";
import { cn } from "./lib/utils";

const Sidebar = () => {
  const { specs, isAnalyzing, step, faultInfo } = useDiagnostic();

  return (
    <aside className="hidden lg:flex w-80 border-r border-white/10 flex-col glass-panel shrink-0">
      <div className="p-6 border-b border-white/10 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-cyan-500 rounded flex items-center justify-center">
            <Zap className="w-5 h-5 text-black" strokeWidth={2.5} />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white uppercase">REXHARGE</h1>
        </div>
        <div className="text-[10px] bg-white/10 px-2 py-1 rounded text-white/50 tracking-widest mono uppercase">v4.2.0</div>
      </div>

      <div className="flex-1 p-6 space-y-6 overflow-y-auto min-h-0">
        <section>
          <h2 className="text-[10px] uppercase tracking-widest text-cyan-500 font-semibold mb-4">Device Identification</h2>
          <div className="space-y-3">
            <div className="bg-black/40 p-3 rounded-lg border border-white/5">
              <div className="text-[10px] text-white/40 mb-1 uppercase font-mono">Serial Number</div>
              <div className="mono text-sm font-semibold truncate">
                {specs?.serial || "PENDING SCAN..."}
              </div>
            </div>
            <div className="bg-black/40 p-3 rounded-lg border border-white/5">
              <div className="text-[10px] text-white/40 mb-1 uppercase font-mono">Model Designation</div>
              <div className="mono text-sm font-semibold truncate">
                {specs?.model || "PENDING SCAN..."}
              </div>
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-[10px] uppercase tracking-widest text-amber-500 font-semibold mb-4">Active Diagnostic</h2>
          <div className="space-y-4">
            <div className="flex justify-between items-end">
              <span className="text-xs text-white/60">Analysis Status</span>
              <span className={cn("text-xs mono", isAnalyzing ? "text-cyan-400" : "text-white/30")}>
                {isAnalyzing ? "84%" : step === "RESULT" ? "COMPLETED" : "READY"}
              </span>
            </div>
            <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
              <div 
                className={cn("h-full transition-all duration-500", isAnalyzing ? "bg-cyan-500" : "bg-white/20")} 
                style={{ width: isAnalyzing ? '84%' : step === "RESULT" ? '100%' : '5%' }}
              />
            </div>

            {faultInfo && (
              <div className="flex items-start gap-3 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                <div className="w-2 h-2 rounded-full bg-red-500 mt-1.5 status-indicator" />
                <div>
                  <div className="text-xs font-semibold text-red-400">{faultInfo.code}: Fault Detected</div>
                  <div className="text-[10px] text-red-400/70 mono leading-tight mt-1">
                    Difference map confirms {faultInfo.message}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      <div className="p-6 shrink-0">
        <button className={cn(
          "w-full py-4 font-bold text-xs uppercase tracking-widest rounded transition-all flex items-center justify-center gap-2 shadow-lg",
          faultInfo 
            ? "bg-red-500 text-white shadow-red-500/10" 
            : "bg-cyan-500 text-black shadow-cyan-500/20 hover:bg-cyan-400"
        )}>
          {faultInfo ? "Request Technician" : "System Standby"}
        </button>
      </div>
    </aside>
  );
};

const DashboardFooter = () => (
  <footer className="h-14 lg:h-16 border-t border-white/10 flex items-center px-4 lg:px-8 glass-panel justify-between shrink-0">
    <div className="hidden sm:flex gap-8">
      <div className="flex flex-col">
        <span className="text-[9px] text-white/30 uppercase font-mono">Ambient Brightness</span>
        <span className="text-xs font-semibold mono">420 LUX</span>
      </div>
      <div className="hidden md:flex flex-col">
        <span className="text-[9px] text-white/30 uppercase font-mono">Variance</span>
        <span className="text-xs font-semibold mono">HIGH CONTRAST</span>
      </div>
    </div>
    <div className="flex items-center gap-2 lg:gap-4 text-[9px] lg:text-[10px] text-white/40 font-medium font-mono uppercase tracking-tighter">
      <div className="flex items-center gap-1">
        <ShieldCheck className="w-3 h-3 text-cyan-500" />
        <span className="hidden xs:inline">AI CORE: READY</span>
      </div>
      <div className="w-1 h-1 rounded-full bg-white/20"></div>
      <span className="truncate max-w-[100px] lg:max-w-none">LOCATION: AIS_CLOUD_NODE</span>
      <div className="w-1 h-1 rounded-full bg-white/20"></div>
      <span>ENCRYPTION: AES-256</span>
    </div>
  </footer>
);

export default function App() {
  return (
    <DiagnosticProvider>
      <div className="flex h-screen w-full industrial-gradient overflow-hidden">
        <Sidebar />
        <main className="flex-1 flex flex-col relative bg-[#121419] min-w-0 min-h-0">
          {/* Grid Background Effect */}
          <div className="absolute inset-0 opacity-10 pointer-events-none" 
            style={{ 
              backgroundImage: 'radial-gradient(circle, #2a2e38 1px, transparent 1px)', 
              backgroundSize: '30px 30px' 
            }} 
          />
          
          <div className="flex-1 relative overflow-hidden min-h-0">
            <DiagnosticFlow />
          </div>

          <DashboardFooter />
        </main>
      </div>
    </DiagnosticProvider>
  );
}
