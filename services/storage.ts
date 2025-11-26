import { Student, DailyLog, Subject, AttendanceStatus } from '../types';

const KEYS = {
  STUDENTS: 'jurnal_students',
  LOGS: 'jurnal_logs',
};

// Initial Mock Data
const INITIAL_STUDENTS: Student[] = [
  { id: '1', name: 'Ahmad Santoso', parentPhone: '081234567890', className: '6B' },
  { id: '2', name: 'Siti Aminah', parentPhone: '081298765432', className: '6B' },
  { id: '3', name: 'Budi Hartono', parentPhone: '081987654321', className: '6B' },
];

export const StorageService = {
  getStudents: (): Student[] => {
    const data = localStorage.getItem(KEYS.STUDENTS);
    return data ? JSON.parse(data) : INITIAL_STUDENTS;
  },

  saveStudent: (student: Student) => {
    const students = StorageService.getStudents();
    const index = students.findIndex((s) => s.id === student.id);
    if (index >= 0) {
      students[index] = student;
    } else {
      students.push(student);
    }
    localStorage.setItem(KEYS.STUDENTS, JSON.stringify(students));
  },

  deleteStudent: (id: string) => {
    const students = StorageService.getStudents().filter((s) => s.id !== id);
    localStorage.setItem(KEYS.STUDENTS, JSON.stringify(students));
  },

  getLogs: (): DailyLog[] => {
    const data = localStorage.getItem(KEYS.LOGS);
    return data ? JSON.parse(data) : [];
  },

  saveLog: (log: DailyLog) => {
    const logs = StorageService.getLogs();
    const index = logs.findIndex((l) => l.id === log.id);
    if (index >= 0) {
      logs[index] = log;
    } else {
      logs.push(log);
    }
    localStorage.setItem(KEYS.LOGS, JSON.stringify(logs));
  },

  // Helper to get logs for a specific date
  getLogsByDate: (date: string): DailyLog[] => {
    return StorageService.getLogs().filter((l) => l.date === date);
  },
  
  // Helper to find existing log for a student on a date
  findLog: (date: string, studentId: string): DailyLog | undefined => {
    return StorageService.getLogs().find(l => l.date === date && l.studentId === studentId);
  }
};