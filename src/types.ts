export type MeasurePhase = 'before' | 'after' | 'recovery';

export type ReadingSource = 'screen-sensor' | 'tap-bpm' | 'smartwatch' | 'manual';

export interface HeartRateReading {
  id: string;
  phase: MeasurePhase;
  bpm: number;
  spo2?: number;
  source: ReadingSource;
  note?: string;
  timestamp: string;
}

export interface SymptomDef {
  id: string;
  label: string;
  description: string;
  severity: 'critical' | 'moderate' | 'mild';
}

export type SaltLevel = 'Düşük' | 'Orta' | 'Yüksek';

export interface LifestyleLog {
  waterMl: number;
  steps: number;
  sleepHours: number;
  sleepQuality: number;
  caffeineCups: number;
  saltLevel: SaltLevel;
  stressLevel: number;
  smoking: boolean;
  dietTags: string[];
  dietNotes: string;
  systolic: number | null;
  diastolic: number | null;
  weightKg: number | null;
}

export interface UserProfile {
  name: string;
  age: number;
  restingGoal: number;
  conditions: string;
}

export interface HourlyAlertRule {
  hour: number;
  enabled: boolean;
  title: string;
  message: string;
  focus: 'Su' | 'Hareket' | 'Nefes' | 'Duruş' | 'Beslenme' | 'Nabız' | 'Ekran Molası';
}

export interface ScreenTimeSettings {
  dailyMinutesManual: number;
  goalMinutes: number;
  breakIntervalMinutes: number;
  alertsEnabled: boolean;
}

export interface HealthReport {
  title: string;
  summary: string;
  riskLevel: 'Düşük' | 'Orta' | 'Yüksek' | 'Acil Dikkat';
  riskScore: number;
  phaseAnalysis: {
    beforeComment: string;
    afterComment: string;
    recoveryComment: string;
    hrrEvaluation: string;
  };
  symptomEvaluation: string;
  urgentWarning: string;
  dietAndLifestylePlan: Array<{
    category: string;
    action: string;
    reason: string;
  }>;
  hourlyTips: string[];
  disclaimer: string;
  generatedAt: string;
}

export type AppTab = 'measure' | 'health' | 'report' | 'alerts' | 'device';
