// Fix: Add global declarations for Google APIs to prevent TypeScript errors.
declare global {
  interface Window {
    gapi: any;
    google: any;
  }
}

export enum DayOfWeek {
  Monday = 'Monday',
  Tuesday = 'Tuesday',
  Wednesday = 'Wednesday',
  Thursday = 'Thursday',
  Friday = 'Friday',
  Saturday = 'Saturday',
  Sunday = 'Sunday',
}

export enum Priority {
  High = 'High',
  Medium = 'Medium',
  Low = 'Low',
}

export interface User {
  id: string;
  name: string;
  email: string;
  imageUrl: string;
}

export interface AttendanceRecord {
  date: string; // YYYY-MM-DD
  status: 'present' | 'absent';
}

export interface Class {
  id: string;
  subjectName: string;
  facultyName: string;
  startTime: string;
  endTime: string;
  roomNumber: string;
  remarks?: string;
  day: DayOfWeek;
  color: string;
  priority: Priority;
  attendance?: AttendanceRecord[];
}

export interface Note {
  id: string;
  subjectName: string;
  title: string;
  driveFileId: string;
  webViewLink: string;
  fileName: string;
  fileType: string;
  uploadDate: string;
}

export interface Settings {
  reminderTime: 5 | 10 | 15;
  notificationType: 'vibrate-ringtone' | 'silent';
  theme: 'light' | 'dark';
}

export type View = 'timetable' | 'notes' | 'settings' | 'attendance';