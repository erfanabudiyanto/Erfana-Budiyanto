export enum AttendanceStatus {
  HADIR = 'Hadir',
  SAKIT = 'Sakit',
  IZIN = 'Izin',
  ALPHA = 'Alpha'
}

export interface Subject {
  id: string;
  name: string; // e.g., "Matematika"
  topic: string; // e.g., "FPB dan KPK"
}

export interface Student {
  id: string;
  name: string;
  parentPhone: string;
  className: string; // Defaults to "6B"
}

export interface DailyLog {
  id: string;
  date: string; // ISO Date string YYYY-MM-DD
  studentId: string;
  attendance: AttendanceStatus;
  subjects: Subject[];
  note: string;
  isSent: boolean;
}

export interface AppState {
  view: 'dashboard' | 'journal' | 'students';
}