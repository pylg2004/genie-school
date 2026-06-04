/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'student' | 'teacher' | 'admin';

export interface ClassInfo {
  id: string;
  name: string; // e.g. "Tle S (Terminale S)", "6ème A"
  room: string;
  studentCount: number;
}

export interface Student {
  id: string;
  name: string;
  email: string;
  classId: string;
  className: string;
  parentContact: string;
  avatarUrl?: string;
  birthDate: string;
  password?: string;
  mustChangePassword?: boolean;
}

export interface Teacher {
  id: string;
  name: string;
  email: string;
  subject: string;
  classes: string[]; // array of class names, e.g., ["6ème A", "Tle S"]
  avatarUrl?: string;
  password?: string;
  mustChangePassword?: boolean;
}

export interface Grade {
  id: string;
  studentId: string;
  studentName: string;
  subject: string;
  score: number;
  maxScore: number; // usually 20 in France
  weight: number; // coefficient
  date: string;
  comments?: string;
  term: 'Trimestre 1' | 'Trimestre 2' | 'Trimestre 3' | 'Semestre 1' | 'Semestre 2';
}

export interface Homework {
  id: string;
  classId: string;
  className: string;
  subject: string;
  title: string;
  description: string;
  dueDate: string;
  isCompleted?: boolean; // dynamic client state helper
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  date: string;
  author: string;
  category: 'info' | 'important' | 'event';
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  date: string;
  status: 'present' | 'absent' | 'late';
  reason?: string;
}

export interface ScheduleItem {
  id: string;
  day: 'Lundi' | 'Mardi' | 'Mercredi' | 'Jeudi' | 'Vendredi';
  time: string; // e.g., "08:00 - 10:00"
  subject: string;
  className: string;
  room: string;
}

export interface ClassroomComment {
  id: string;
  submissionId: string;
  senderName: string;
  senderRole: 'student' | 'teacher';
  text: string;
  timestamp: string;
}

export interface ClassroomSubmission {
  id: string; // e.g. "hw_sub_s1_h1"
  homeworkId: string;
  studentId: string;
  studentName: string;
  status: 'assigned' | 'submitted' | 'graded';
  submittedAt?: string;
  answerText?: string;
  fileName?: string;
  grade?: number;
  feedback?: string;
  comments: ClassroomComment[];
}
