import React, { createContext, useContext, useState, useCallback } from 'react';
import { DiagnosticStep, DiagnosticState, ChargerSpecs, FaultInfo } from '../types';

interface DiagnosticContextType extends DiagnosticState {
  setStep: (step: DiagnosticStep) => void;
  setSpecs: (specs: ChargerSpecs) => void;
  setGatewayStatus: (status: 'alive' | 'dead', isBlinking: boolean) => void;
  setDiagnosticType: (type: 'DEAD' | 'BLINKING') => void;
  setFault: (fault: FaultInfo) => void;
  setAnalyzing: (loading: boolean) => void;
  setCapturedImage: (img: string | null) => void;
  reset: () => void;
}

const DiagnosticContext = createContext<DiagnosticContextType | undefined>(undefined);

export const DiagnosticProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<DiagnosticState>({
    step: 'WELCOME',
    specs: null,
    gatewayStatus: null,
    isBlinking: false,
    diagnosticType: null,
    faultInfo: null,
    isAnalyzing: false,
    capturedImage: null,
  });

  const setStep = useCallback((step: DiagnosticStep) => setState(prev => ({ ...prev, step })), []);
  const setSpecs = useCallback((specs: ChargerSpecs) => setState(prev => ({ ...prev, specs })), []);
  const setGatewayStatus = useCallback((status: 'alive' | 'dead', isBlinking: boolean) => 
    setState(prev => ({ ...prev, gatewayStatus: status, isBlinking })), []);
  const setDiagnosticType = useCallback((type: 'DEAD' | 'BLINKING') => 
    setState(prev => ({ ...prev, diagnosticType: type })), []);
  const setFault = useCallback((fault: FaultInfo) => setState(prev => ({ ...prev, faultInfo: fault })), []);
  const setAnalyzing = useCallback((loading: boolean) => setState(prev => ({ ...prev, isAnalyzing: loading })), []);
  const setCapturedImage = useCallback((img: string | null) => setState(prev => ({ ...prev, capturedImage: img })), []);
  
  const reset = useCallback(() => {
    setState({
      step: 'WELCOME',
      specs: null,
      gatewayStatus: null,
      isBlinking: false,
      diagnosticType: null,
      faultInfo: null,
      isAnalyzing: false,
      capturedImage: null,
    });
  }, []);

  return (
    <DiagnosticContext.Provider value={{ 
      ...state, 
      setStep, 
      setSpecs, 
      setGatewayStatus, 
      setDiagnosticType,
      setFault, 
      setAnalyzing, 
      setCapturedImage,
      reset 
    }}>
      {children}
    </DiagnosticContext.Provider>
  );
};

export const useDiagnostic = () => {
  const context = useContext(DiagnosticContext);
  if (!context) throw new Error('useDiagnostic must be used within a DiagnosticProvider');
  return context;
};
