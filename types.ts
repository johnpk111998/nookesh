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

export interface AttendanceRecord {
  date: string; // YYYY-MM-DD
  status: 'present' | 'absent';
}

export interface SubjectFolder {
  id: string;
  name: string;
}

export interface Class {
  id:string;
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
  subjectFolderId?: string;
  reminderEnabled?: boolean;
  reminderValue?: number;
  reminderUnit?: 'minutes' | 'hours' | 'days';
}

export interface ExtraClass {
  id: string;
  subjectName: string;
  facultyName: string;
  startTime: string;
  endTime: string;
  roomNumber: string;
  remarks?: string;
  date: string; // YYYY-MM-DD
  color: string;
  priority: Priority;
  isAttendanceRequired: boolean;
  attendanceStatus?: 'present' | 'absent';
  reminderEnabled?: boolean;
  reminderValue?: number;
  reminderUnit?: 'minutes' | 'hours' | 'days';
}

export interface Folder {
  id: string;
  name: string;
  subjectName: string;
}

export interface Note {
  id: string;
  subjectName: string;
  title: string;
  fileContent: string; // Data URL of the file
  fileName: string;
  fileType: string;
  uploadDate: string;
  folderId?: string;
}

export interface Settings {
  reminderTime: 5 | 10 | 15;
  notificationType: 'vibrate-ringtone' | 'silent';
  theme: 'light' | 'dark';
}

export type View = 'timetable' | 'notes' | 'settings' | 'attendance';