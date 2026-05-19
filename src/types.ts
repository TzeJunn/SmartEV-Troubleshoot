export type DiagnosticStep = 
  | 'WELCOME'
  | 'SPEC_IDENTIFICATION' 
  | 'GATEWAY_DETECTION' 
  | 'DEAD_CHARER_FLOW' 
  | 'FAULT_DIAGNOSTIC_FLOW' 
  | 'RESULT';

export interface ChargerSpecs {
  brand: string;
  serial: string;
  model: string;
  power: string;
  isCharger?: boolean;
  confidence?: number;
}

export interface FaultInfo {
  code: string;
  message: string;
  cause: string;
  solution: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  recipient: 'CUSTOMER' | 'AFTER_SALES';
  errorCode?: string;
}

export interface DiagnosticState {
  step: DiagnosticStep;
  specs: ChargerSpecs | null;
  gatewayStatus: 'alive' | 'dead' | null;
  isBlinking: boolean;
  diagnosticType: 'DEAD' | 'BLINKING' | null;
  faultInfo: FaultInfo | null;
  isAnalyzing: boolean;
  capturedImage: string | null;
}
