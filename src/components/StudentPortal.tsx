/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Student, Grade, Homework, ScheduleItem, AttendanceRecord, Announcement } from '../types';
import ProfileSettings from './ProfileSettings';
import { 
  BookOpen, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Sparkles, 
  Award, 
  Layers, 
  Activity, 
  Check, 
  ListTodo, 
  Download,
  BookMarked,
  Send,
  Upload,
  FileText,
  Lock,
  MessageSquare,
  Undo,
  Camera
} from 'lucide-react';

interface StudentPortalProps {
  currentStudent: Student;
  students: Student[];
  grades: Grade[];
  homework: Homework[];
  schedules: ScheduleItem[];
  attendance: AttendanceRecord[];
  announcements: Announcement[];
  onToggleHomework: (homeworkId: string) => void;
  onSwitchStudent: (studentId: string) => void;
  hideStudentSwitcher?: boolean;
  onUpdateAvatar?: (newUrl: string) => void;
}

export default function StudentPortal({
  currentStudent,
  students,
  grades,
  homework,
  schedules,
  attendance,
  announcements,
  onToggleHomework,
  onSwitchStudent,
  hideStudentSwitcher = false,
  onUpdateAvatar
}: StudentPortalProps) {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'grades' | 'homework' | 'schedule' | 'attendance'>('dashboard');
  const [showBulletinModal, setShowBulletinModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Classroom Google Classroom system state
  const [expandedHomeworkId, setExpandedHomeworkId] = useState<string | null>(null);
  const [submissions, setSubmissions] = useState<any[]>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('edu_classroom_submissions');
      return stored ? JSON.parse(stored) : [];
    }
    return [];
  });
  const [myAnswerText, setMyAnswerText] = useState('');
  const [selectedMockFile, setSelectedMockFile] = useState<string>('');
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [privateCommentText, setPrivateCommentText] = useState('');

  const updateSubmissions = (newSubmissions: any[]) => {
    setSubmissions(newSubmissions);
    if (typeof window !== 'undefined') {
      localStorage.setItem('edu_classroom_submissions', JSON.stringify(newSubmissions));
    }
  };

  const getSubmissionForhw = (hwId: string) => {
    return submissions.find(s => s.homeworkId === hwId && s.studentId === currentStudent.id) || {
      id: `hw_sub_${currentStudent.id}_${hwId}`,
      homeworkId: hwId,
      studentId: currentStudent.id,
      studentName: currentStudent.name,
      status: 'assigned',
      comments: []
    };
  };

  const handleSubmitDevoir = (hwId: string) => {
    const existing = getSubmissionForhw(hwId);
    const updatedSub = {
      ...existing,
      status: 'submitted',
      submittedAt: new Date().toISOString(),
      answerText: myAnswerText || "Pas de réponse écrite saisie.",
      fileName: selectedMockFile || undefined
    };
    const rest = submissions.filter(s => !(s.homeworkId === hwId && s.studentId === currentStudent.id));
    updateSubmissions([...rest, updatedSub]);
    setMyAnswerText('');
    setSelectedMockFile('');
  };

  const handleUnsubmitDevoir = (hwId: string) => {
    const existing = getSubmissionForhw(hwId);
    const updatedSub = {
      ...existing,
      status: 'assigned',
      submittedAt: undefined,
      answerText: undefined,
      fileName: undefined
    };
    const rest = submissions.filter(s => !(s.homeworkId === hwId && s.studentId === currentStudent.id));
    updateSubmissions([...rest, updatedSub]);
  };

  const handleAddPrivateComment = (hwId: string) => {
    if (!privateCommentText.trim()) return;
    const existing = getSubmissionForhw(hwId);
    const newComment = {
      id: `comment_${Date.now()}`,
      submissionId: existing.id,
      senderName: currentStudent.name,
      senderRole: 'student' as const,
      text: privateCommentText,
      timestamp: new Date().toISOString()
    };
    const updatedSub = {
      ...existing,
      comments: [...existing.comments, newComment]
    };
    const rest = submissions.filter(s => !(s.homeworkId === hwId && s.studentId === currentStudent.id));
    updateSubmissions([...rest, updatedSub]);
    setPrivateCommentText('');
  };

  // Filter schedules for the current student's class
  const studentSchedule = schedules.filter(s => s.className === currentStudent.className);

  // Filter grades for current student
  const studentGrades = grades.filter(g => g.studentId === currentStudent.id);

  // Filter homework for current student's class
  const studentHomework = homework.filter(h => h.className === currentStudent.className);

  // Attendance for current student
  const studentAttendance = attendance.filter(a => a.studentId === currentStudent.id);

  // Calculation of average grade per subject
  const gradesBySubject: { [subject: string]: { total: number; count: number; grades: Grade[] } } = {};
  studentGrades.forEach(g => {
    if (!gradesBySubject[g.subject]) {
      gradesBySubject[g.subject] = { total: 0, count: 0, grades: [] };
    }
    gradesBySubject[g.subject].total += g.score * g.weight;
    gradesBySubject[g.subject].count += g.weight;
    gradesBySubject[g.subject].grades.push(g);
  });

  const subjectAverages = Object.keys(gradesBySubject).map(subject => {
    const data = gradesBySubject[subject];
    const avg = data.total / data.count;
    return {
      subject,
      average: Number(avg.toFixed(2)),
      grades: data.grades
    };
  });

  // Global student average
  const totalWeight = studentGrades.reduce((acc, g) => acc + g.weight, 0);
  const totalWeightedGrades = studentGrades.reduce((acc, g) => acc + (g.score * g.weight), 0);
  const globalAverage = totalWeight > 0 ? Number((totalWeightedGrades / totalWeight).toFixed(2)) : null;

  // Next upcoming homework (not done and due first)
  const pendingHomework = studentHomework.filter(h => !h.isCompleted);
  const nextHomework = pendingHomework.length > 0 ? pendingHomework[0] : null;

  // Count attendance stats
  const absences = studentAttendance.filter(a => a.status === 'absent').length;
  const lates = studentAttendance.filter(a => a.status === 'late').length;

  return (
    <div id="student-portal-root" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      
      {/* LEFT COLUMN: Student Profile Switcher & Simple info */}
      <div id="student-sidebar" className="lg:col-span-3 space-y-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs">
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="relative group">
              <img 
                src={currentStudent.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'} 
                alt={currentStudent.name} 
                className="w-24 h-24 rounded-full object-cover ring-4 ring-blue-50 border border-blue-250 transition-all duration-200 group-hover:opacity-90"
              />
              <button
                type="button"
                onClick={() => setShowProfileModal(true)}
                className="absolute inset-0 flex items-center justify-center bg-slate-900/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200 text-white cursor-pointer"
                title="Modifier la photo de profil"
                aria-label="Modifier la photo de profil"
              >
                <Camera className="w-6 h-6 animate-pulse" />
              </button>
              <span className="absolute bottom-1 right-1 flex h-4 w-4">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500"></span>
              </span>
            </div>
            
            <div className="flex flex-col items-center">
              <h2 className="text-xl font-semibold text-slate-800">{currentStudent.name}</h2>
              <span className="inline-block mt-1 px-3 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-full uppercase tracking-wider">
                Classe: {currentStudent.className}
              </span>
              <button
                type="button"
                onClick={() => setShowProfileModal(true)}
                className="mt-2 text-[11px] text-blue-600 hover:text-blue-700 hover:bg-blue-50 border border-blue-150 px-2.5 py-1 rounded-lg transition-all duration-150 flex items-center gap-1.5 font-medium cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                Modifier ma photo
              </button>
            </div>

            <p className="text-xs text-slate-400 font-mono flex items-center gap-1">
              🎂 Né le {new Date(currentStudent.birthDate).toLocaleDateString('fr-FR')}
            </p>

            {!hideStudentSwitcher && (
              <div className="w-full pt-4 border-t border-slate-100">
                <label className="block text-left text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Changer de profil élève :
                </label>
                <select
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={currentStudent.id}
                  onChange={(e) => onSwitchStudent(e.target.value)}
                >
                  {students.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.className})</option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Quick Contact & Info Card */}
        <div className="bg-slate-900 text-white rounded-2xl p-6 relative overflow-hidden shadow-xs">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500 rounded-full filter blur-2xl opacity-30"></div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-blue-300 font-mono mb-4">Urgent & Contact</h3>
          <div className="space-y-3 text-sm">
            <div>
              <span className="text-xs text-slate-400 block">Responsable Légal</span>
              <span className="font-medium text-slate-200">{currentStudent.parentContact}</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 block">Support Scolaire/Bureau</span>
              <span className="font-medium text-blue-200">contact@ecolesecolaire.fr</span>
            </div>
          </div>
          <div className="mt-6 flex justify-center">
            <button 
              onClick={() => setShowBulletinModal(true)}
              className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-550 text-white font-medium text-sm px-4 py-2.5 rounded-xl transition-all shadow-xs"
            >
              <Download className="w-4 h-4" />
              Générer mon bulletin
            </button>
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: Interactive Tabs */}
      <div id="student-main-content" className="lg:col-span-9 space-y-6">
        
        {/* Tab Selector bar */}
        <div className="bg-white p-2 rounded-2xl border border-slate-100 flex items-center justify-between gap-1 overflow-x-auto shadow-xs">
          <div className="flex items-center gap-1 w-full sm:w-auto">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl transition-all ${
                activeTab === 'dashboard' 
                  ? 'bg-slate-900 text-white shadow-xs' 
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Layers className="w-4 h-4" />
              Tableau de bord
            </button>
            <button
              onClick={() => setActiveTab('grades')}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl transition-all ${
                activeTab === 'grades' 
                  ? 'bg-slate-900 text-white shadow-xs' 
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Award className="w-4 h-4" />
              Mes Notes
            </button>
            <button
              onClick={() => setActiveTab('homework')}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl transition-all ${
                activeTab === 'homework' 
                  ? 'bg-slate-900 text-white shadow-xs' 
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <ListTodo className="w-4 h-4" />
              Mes Devoirs ({pendingHomework.length})
            </button>
            <button
              onClick={() => setActiveTab('schedule')}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl transition-all ${
                activeTab === 'schedule' 
                  ? 'bg-slate-900 text-white shadow-xs' 
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Calendar className="w-4 h-4" />
              Planning
            </button>
            <button
              onClick={() => setActiveTab('attendance')}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl transition-all ${
                activeTab === 'attendance' 
                  ? 'bg-slate-900 text-white shadow-xs' 
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Clock className="w-4 h-4" />
              Absences
            </button>
          </div>
        </div>

        {/* Tab contents with AnimatePresence */}
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6"
            >
              {/* Dashboard metrics widgets */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="bg-white rounded-2xl p-6 border border-slate-100 flex items-center gap-4 shadow-xs">
                  <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600">
                    <Award className="w-8 h-8" />
                  </div>
                  <div>
                    <span className="text-sm font-medium text-slate-400 block">Moyenne Générale</span>
                    <span className="text-2xl font-bold text-slate-800">
                      {globalAverage !== null ? `${globalAverage} / 20` : 'Pas de note'}
                    </span>
                    <span className="text-xs text-emerald-500 font-medium block mt-1">Excellent trimestre !</span>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-6 border border-slate-100 flex items-center gap-4 shadow-xs">
                  <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
                    <ListTodo className="w-8 h-8" />
                  </div>
                  <div>
                    <span className="text-sm font-medium text-slate-400 block">Devoirs en attente</span>
                    <span className="text-2xl font-bold text-slate-800">{pendingHomework.length}</span>
                    <span className="text-xs text-slate-400 block mt-1">Prochain le {nextHomework?.dueDate ? new Date(nextHomework.dueDate).toLocaleDateString('fr-FR') : 'Aucun'}</span>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-6 border border-slate-100 flex items-center gap-4 shadow-xs">
                  <div id="absences-status" className={`p-3 rounded-xl ${absences > 0 ? 'bg-amber-50 text-amber-600' : 'bg-green-50 text-green-600'}`}>
                    <Activity className="w-8 h-8" />
                  </div>
                  <div>
                    <span className="text-sm font-medium text-slate-400 block">Suivi Présence</span>
                    <span className="text-2xl font-bold text-slate-800">
                      {absences === 0 ? 'Assidu' : `${absences} Absence(s)`}
                    </span>
                    <span className="text-xs text-slate-400 block mt-1">{lates} retard(s) enregistré(s)</span>
                  </div>
                </div>
              </div>

              {/* Main Content Dashboard Layout */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Announcements Panel */}
                <div className="bg-white rounded-2xl p-6 border border-slate-100 space-y-4 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-blue-500" />
                      Annonces du lycée / collège
                    </h3>
                    <span className="text-xs text-blue-600 font-medium bg-blue-50 px-2.5 py-1 rounded-full">Actualités</span>
                  </div>
                  <div className="space-y-4 max-h-[300px] overflow-y-auto w-full">
                    {announcements.map(ann => (
                      <div key={ann.id} className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded uppercase tracking-wider ${
                            ann.category === 'important' ? 'bg-red-50 text-red-600 border border-red-100' :
                            ann.category === 'event' ? 'bg-blue-50 text-blue-600 border border-blue-100' :
                            'bg-slate-200 text-slate-700'
                          }`}>
                            {ann.category}
                          </span>
                          <span className="text-[11px] text-slate-400">Le {new Date(ann.date).toLocaleDateString('fr-FR')}</span>
                        </div>
                        <h4 className="font-medium text-slate-800 text-sm mt-1">{ann.title}</h4>
                        <p className="text-xs text-slate-500 leading-relaxed">{ann.content}</p>
                        <span className="text-[10px] block font-mono text-slate-400 text-right">— {ann.author}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quick Schedule Today */}
                <div className="bg-white rounded-2xl p-6 border border-slate-100 space-y-4 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-blue-500" />
                      Aujourd&apos;hui & Demain
                    </h3>
                    <button onClick={() => setActiveTab('schedule')} className="text-xs text-blue-600 font-semibold hover:underline">Voir l&apos;emploi du temps complet</button>
                  </div>
                  <div className="space-y-3">
                    {studentSchedule.length === 0 ? (
                      <div className="text-center py-8 text-slate-400 text-sm">
                        Aucun cours prévu d&apos;après le planning actuel.
                      </div>
                    ) : (
                      studentSchedule.slice(0, 4).map(item => (
                        <div key={item.id} className="flex items-center justify-between p-3.5 bg-slate-50/50 rounded-xl border border-slate-100 hover:border-slate-200 transition-all">
                          <div className="flex items-center gap-3">
                            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0"></span>
                            <div>
                              <h4 className="font-medium text-slate-800 text-sm">{item.subject}</h4>
                              <p className="text-[11px] text-slate-400">{item.day} — {item.room}</p>
                            </div>
                          </div>
                          <span className="text-xs font-mono font-medium text-slate-600 bg-slate-100 px-2 py-1 rounded">
                            {item.time}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'grades' && (
            <motion.div
              key="grades"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6"
            >
              <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-800">Détails des Evaluations</h3>
                    <p className="text-xs text-slate-400">Notes calculées avec coefficient sur le 3ème trimestre.</p>
                  </div>
                  <button 
                    onClick={() => setShowBulletinModal(true)}
                    className="inline-flex items-center gap-2 self-start bg-blue-50 text-blue-700 hover:bg-blue-100 px-4 py-2 rounded-xl text-sm font-semibold transition"
                  >
                    <Download className="w-4 h-4" /> Exclure/Générer Bulletin
                  </button>
                </div>

                {/* Grid of Averages */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                  {subjectAverages.map(sub => (
                    <div key={sub.subject} className="bg-slate-50 rounded-2xl p-5 border border-slate-100/80">
                      <div className="flex justify-between items-center mb-3">
                        <span className="font-semibold text-slate-800">{sub.subject}</span>
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold leading-none ${
                          sub.average >= 14 ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                          sub.average >= 10 ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                          'bg-red-50 text-red-700 border border-red-100'
                        }`}>
                          Moy: {sub.average} / 20
                        </span>
                      </div>
                      
                      {/* Custom visual progress bar */}
                      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden mb-4">
                        <div 
                          className={`h-full rounded-full transition-all duration-500 ${
                            sub.average >= 14 ? 'bg-emerald-500' :
                            sub.average >= 10 ? 'bg-amber-500' :
                            'bg-red-500'
                          }`}
                          style={{ width: `${(sub.average / 20) * 100}%` }}
                        ></div>
                      </div>

                      {/* Grades of this subject */}
                      <div className="space-y-2">
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wide block mb-1">Détails Notes :</span>
                        {sub.grades.map(g => (
                          <div key={g.id} className="flex justify-between items-center text-xs bg-white p-2.5 rounded-lg border border-slate-100">
                            <div>
                              <span className="font-semibold text-slate-700 font-mono">{g.score} / {g.maxScore}</span>
                              <span className="text-[10px] text-slate-400 ml-1.5">(coeff {g.weight})</span>
                              {g.comments && <p className="text-[10px] text-slate-500 italic mt-0.5">{g.comments}</p>}
                            </div>
                            <span className="text-[10px] text-slate-400 font-mono">{new Date(g.date).toLocaleDateString('fr-FR')}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}

                  {subjectAverages.length === 0 && (
                    <div className="col-span-2 text-center py-12 text-slate-400 border-2 border-dashed border-slate-100 rounded-2xl">
                      Aucune note saisie pour le moment.
                    </div>
                  )}
                </div>
              </div>
                    {activeTab === 'homework' && (
            <motion.div
              key="homework"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6"
            >
              <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-6">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-blue-600" />
                      Espace Google Classroom
                    </h3>
                    <p className="text-xs text-slate-400">Rendez vos devoirs, joignez vos fichiers et discutez en privé avec vos enseignants.</p>
                  </div>
                  <span className="text-xs bg-blue-50 text-blue-700 font-semibold px-3 py-1 rounded-full uppercase tracking-wider">
                    {pendingHomework.length} d&apos;actualité
                  </span>
                </div>

                <div className="space-y-4">
                  {studentHomework.map(item => {
                    const sub = getSubmissionForhw(item.id);
                    const isExpanded = expandedHomeworkId === item.id;
                    
                    return (
                      <div 
                        key={item.id} 
                        className={`rounded-2xl border transition-all overflow-hidden ${
                          isExpanded 
                            ? 'border-blue-300 ring-4 ring-blue-50/50 bg-white' 
                            : sub.status !== 'assigned'
                              ? 'bg-slate-50/70 border-slate-150 hover:bg-slate-50' 
                              : 'bg-white border-slate-100 hover:border-slate-200 hover:shadow-xs'
                        }`}
                      >
                        {/* Card Header (Clickable to Expand) */}
                        <div 
                          onClick={() => {
                            setExpandedHomeworkId(isExpanded ? null : item.id);
                            if (!isExpanded) {
                              setMyAnswerText(sub.answerText || '');
                              setSelectedMockFile(sub.fileName || '');
                            }
                          }}
                          className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer select-none"
                        >
                          <div className="flex items-start gap-3.5">
                            <span className={`p-2.5 rounded-xl shrink-0 mt-0.5 ${
                              sub.status === 'graded' ? 'bg-emerald-50 text-emerald-600' :
                              sub.status === 'submitted' ? 'bg-blue-50 text-blue-600' : 'bg-slate-100 text-slate-500'
                            }`}>
                              <FileText className="w-5 h-5" />
                            </span>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-blue-55 text-blue-600 rounded-md">
                                  {item.subject}
                                </span>
                                <h4 className="text-sm font-semibold text-slate-800">
                                  {item.title}
                                </h4>
                              </div>
                              <p className="text-xs text-slate-450 mt-1 line-clamp-1">{item.description}</p>
                              
                              <div className="flex items-center gap-4 mt-2.5 text-[11px] font-medium text-slate-400">
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-3.5 h-3.5" />
                                  Limite : {new Date(item.dueDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                                </span>
                                {sub.comments.length > 0 && (
                                  <span className="flex items-center gap-1 text-blue-600">
                                    <MessageSquare className="w-3.5 h-3.5" />
                                    {sub.comments.length} commentaire{sub.comments.length > 1 ? 's' : ''} privé{sub.comments.length > 1 ? 's' : ''}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                            {/* Classroom Work Badges */}
                            <span className={`text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full ${
                              sub.status === 'graded' 
                                ? 'bg-emerald-100 text-emerald-800' 
                                : sub.status === 'submitted' 
                                  ? 'bg-blue-100 text-blue-800' 
                                  : 'bg-amber-100 text-amber-800'
                            }`}>
                              {sub.status === 'graded' ? `Évalué (${sub.grade}/20)` :
                               sub.status === 'submitted' ? 'Remis' : 'Non rendu'}
                            </span>
                          </div>
                        </div>

                        {/* Expanded Google Classroom Workspace */}
                        {isExpanded && (
                          <div className="border-t border-slate-100 bg-slate-50/40 p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
                            
                            {/* Left Side: Descriptions & Instructions */}
                            <div className="lg:col-span-7 space-y-4">
                              <div>
                                <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400">Consignes de l&apos;enseignant</h5>
                                <p className="text-sm text-slate-650 mt-2 bg-white p-4 rounded-xl border border-slate-100 whitespace-pre-wrap leading-relaxed">
                                  {item.description}
                                </p>
                              </div>

                              {/* Attached Work view if already turned in */}
                              {sub.status !== 'assigned' && (
                                <div className="bg-white p-4 rounded-xl border border-slate-150/80">
                                  <h5 className="text-xs font-bold uppercase tracking-wider text-slate-450 flex items-center gap-1.5 mb-2.5">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                    Votre travail transmis
                                  </h5>
                                  <div className="space-y-2.5 bg-slate-50 p-3 rounded-lg border border-slate-100 text-xs text-slate-700">
                                    {sub.answerText && (
                                      <div>
                                        <span className="font-semibold text-[10px] text-slate-400 block uppercase mb-0.5">Réponse écrite :</span>
                                        <p className="whitespace-pre-wrap italic font-mono text-slate-700">{sub.answerText}</p>
                                      </div>
                                    )}
                                    {sub.fileName && (
                                      <div className="flex items-center gap-2 bg-white px-2.5 py-1.5 rounded border border-slate-150 mt-2 w-fit">
                                        <FileText className="w-4 h-4 text-red-500 shrink-0" />
                                        <span className="font-mono text-[11px] font-semibold text-slate-600 truncate max-w-[200px]">{sub.fileName}</span>
                                      </div>
                                    )}
                                    <div className="text-[10px] text-slate-400/90 pt-1">
                                      Transmis le {new Date(sub.submittedAt || '').toLocaleString('fr-FR')}
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* Grader response feedback box */}
                              {sub.status === 'graded' && (
                                <div className="bg-emerald-50/60 border border-emerald-150 rounded-xl p-4 text-xs">
                                  <h5 className="font-bold text-emerald-800 uppercase tracking-widest text-[10px] mb-2">Correction de l&apos;enseignant</h5>
                                  <div className="flex items-center gap-3 mb-2">
                                    <span className="text-xl font-bold font-mono text-emerald-700 bg-emerald-100/70 px-3 py-1 rounded">
                                      {sub.grade} / 20
                                    </span>
                                    <span className="text-emerald-650 font-medium italic">Copie officiellement corrigée</span>
                                  </div>
                                  {sub.feedback ? (
                                    <p className="text-slate-600 italic bg-white/70 p-2.5 rounded border border-emerald-100">
                                      &ldquo;{sub.feedback}&rdquo;
                                    </p>
                                  ) : (
                                    <p className="text-slate-500 italic">Aucune note manuscrite laissée.</p>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Right Side: Working panel & Drag and drop simulation */}
                            <div className="lg:col-span-5 space-y-4">
                              <div className="bg-white p-5 rounded-xl border border-slate-150 p-4 shadow-xxs">
                                <h5 className="text-xs font-bold uppercase tracking-wider text-slate-450 mb-3 block">Votre Devoir</h5>
                                
                                {sub.status === 'assigned' ? (
                                  <div className="space-y-4">
                                    {/* Written answer text box */}
                                    <div>
                                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Votre réponse écrite (optionnel)</label>
                                      <textarea
                                        value={myAnswerText}
                                        onChange={(e) => setMyAnswerText(e.target.value)}
                                        placeholder="Saisissez vos explications, calculs ou réponses ici..."
                                        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-700 h-24 focus:outline-none focus:ring-1 focus:ring-blue-55 font-mono"
                                      />
                                    </div>

                                    {/* Real drag and drop simulation mock */}
                                    <div>
                                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Ajouter des fichiers joints</label>
                                      <div 
                                        onDragOver={(e) => {
                                          e.preventDefault();
                                          setIsDraggingFile(true);
                                        }}
                                        onDragLeave={() => setIsDraggingFile(false)}
                                        onDrop={(e) => {
                                          e.preventDefault();
                                          setIsDraggingFile(false);
                                          const files = e.dataTransfer.files;
                                          if (files && files.length > 0) {
                                            setSelectedMockFile(files[0].name);
                                          } else {
                                            setSelectedMockFile(`${currentStudent.name.replace(/\s+/g, "_")}_Devoir_${item.subject}.pdf`);
                                          }
                                        }}
                                        onClick={() => {
                                          const simulatedFiles = [
                                            `${currentStudent.name.replace(/\s+/g, "_")}_Devoir_${item.subject}.pdf`,
                                            `Rapport_Exercices_${item.subject}.docx`,
                                            `Scan_Copie_Physique.jpg`,
                                            `Fiche_Resolution.pdf`
                                          ];
                                          const chosen = simulatedFiles[Math.floor(Math.random() * simulatedFiles.length)];
                                          setSelectedMockFile(chosen);
                                        }}
                                        className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition ${
                                          isDraggingFile 
                                            ? 'border-blue-500 bg-blue-50' 
                                            : selectedMockFile 
                                              ? 'border-emerald-300 bg-emerald-50/20' 
                                              : 'border-slate-200 hover:border-slate-350 bg-slate-50/50'
                                        }`}
                                      >
                                        <Upload className={`w-6 h-6 mx-auto mb-1.5 ${selectedMockFile ? 'text-emerald-500' : 'text-slate-400'}`} />
                                        {selectedMockFile ? (
                                          <div className="space-y-1">
                                            <p className="text-xs font-semibold text-emerald-700 line-clamp-1">{selectedMockFile}</p>
                                            <p className="text-[9px] text-slate-400">Cliquez ou déposez un autre ficher pour modifier</p>
                                          </div>
                                        ) : (
                                          <div>
                                            <p className="text-xs font-medium text-slate-600">Glissez-déposez votre copie ici</p>
                                            <p className="text-[9px] text-slate-400 mt-0.5">ou cliquez pour charger un fichier depuis votre appareil</p>
                                          </div>
                                        )}
                                      </div>
                                    </div>

                                    {/* Action button to turn in */}
                                    <button
                                      onClick={() => handleSubmitDevoir(item.id)}
                                      className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-2 rounded-lg text-xs transition flex items-center justify-center gap-1 shadow-xs"
                                      type="button"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      Remettre le devoir (Rendre)
                                    </button>
                                  </div>
                                ) : (
                                  <div className="space-y-3">
                                    <div className="flex items-center gap-2 p-3 bg-emerald-50 text-emerald-800 rounded-lg text-xs font-medium border border-emerald-100">
                                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                                      Copie transmise et enregistrée.
                                    </div>

                                    {sub.status === 'submitted' && (
                                      <button
                                        onClick={() => handleUnsubmitDevoir(item.id)}
                                        className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2 rounded-lg text-xs transition flex items-center justify-center gap-1"
                                        type="button"
                                      >
                                        <Undo className="w-3.5 h-3.5" />
                                        Annuler la remise
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* Google Classroom Private communication box (Lock sign ensures safety) */}
                              <div className="bg-white p-4 rounded-xl border border-slate-150">
                                <h5 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1 mb-2.5">
                                  <Lock className="w-3.5 h-3.5 text-blue-500" />
                                  Commentaires privés ({sub.comments.length})
                                </h5>

                                <div className="space-y-2 max-h-[140px] overflow-y-auto mb-3 pr-1 text-xs">
                                  {sub.comments.map((comm: any) => (
                                    <div 
                                      key={comm.id} 
                                      className={`p-2 rounded-lg border leading-tight ${
                                        comm.senderRole === 'student' 
                                          ? 'bg-blue-50/40 border-blue-100 text-left ml-4' 
                                          : 'bg-amber-50/20 border-amber-100 text-left mr-4'
                                      }`}
                                    >
                                      <div className="flex justify-between items-center text-[9px] font-semibold text-slate-400 mb-0.5">
                                        <span>{comm.senderName}</span>
                                        <span>{new Date(comm.timestamp).toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'})}</span>
                                      </div>
                                      <p className="text-slate-700 mt-0.5">{comm.text}</p>
                                    </div>
                                  ))}
                                  {sub.comments.length === 0 && (
                                    <p className="text-[10px] text-slate-400 italic text-center py-4">Aucun commentaire direct sur ce travail.</p>
                                  )}
                                </div>

                                <div className="flex gap-1.5">
                                  <input
                                    type="text"
                                    value={privateCommentText}
                                    onChange={(e) => setPrivateCommentText(e.target.value)}
                                    placeholder="Éléments d&apos;échange avec l&apos;enseignant..."
                                    className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700"
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') handleAddPrivateComment(item.id);
                                    }}
                                  />
                                  <button
                                    onClick={() => handleAddPrivateComment(item.id)}
                                    className="bg-blue-600 hover:bg-blue-500 text-white p-1.5 rounded-lg transition"
                                    type="button"
                                  >
                                    <Send className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>

                          </div>
                        )}
                      </div>
                    );
                  })}

                  {studentHomework.length === 0 && (
                    <div className="text-center py-12 text-slate-400 border-2 border-dashed border-slate-100 rounded-2xl font-sans">
                      Aucune consigne ou devoir publié dans vos disciplines.
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}          </motion.div>
          )}

          {activeTab === 'schedule' && (
            <motion.div
              key="schedule"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6"
            >
              <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs">
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-slate-800">Votre emploi du temps de la semaine</h3>
                  <p className="text-xs text-slate-400">Suivi des plages de cours attribuées à la classe : {currentStudent.className}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
                  {(['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'] as const).map(day => {
                    const dayLessons = studentSchedule.filter(s => s.day === day);
                    return (
                      <div key={day} className="space-y-3 bg-slate-50/55 p-4 rounded-xl border border-slate-100/50">
                        <h4 className="text-sm font-bold text-slate-700 border-b border-slate-200 pb-1 flex justify-between">
                          <span>{day}</span>
                          <span className="text-[10px] text-slate-400 font-normal">{dayLessons.length} cours</span>
                        </h4>
                        
                        <div className="space-y-2">
                          {dayLessons.map(lesson => (
                            <div key={lesson.id} className="bg-white p-3 rounded-lg border border-slate-150/60 shadow-xxs">
                              <span className="text-[10px] font-mono text-blue-600 bg-blue-50/50 px-1.5 py-0.5 rounded block w-fit mb-1 font-semibold">{lesson.time}</span>
                              <h5 className="font-semibold text-xs text-slate-800 line-clamp-1">{lesson.subject}</h5>
                              <p className="text-[10px] text-slate-400 mt-1 flex items-center justify-between">
                                <span>{lesson.room}</span>
                              </p>
                            </div>
                          ))}
                          {dayLessons.length === 0 && (
                            <p className="text-[10px] text-slate-400 text-center py-6">Pas de cours</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'attendance' && (
            <motion.div
              key="attendance"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6"
            >
              <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs">
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-slate-800">Registre d&apos;Assiduité</h3>
                  <p className="text-xs text-slate-400">Consultez l&apos;historique de vos absences et retards.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                  <div className="bg-green-50 border border-green-100 rounded-xl p-5 text-center">
                    <span className="text-3xl font-bold text-green-700 block">
                      {100 - (absences * 5) > 0 ? (100 - (absences * 5)) : 0}%
                    </span>
                    <span className="text-xs font-semibold text-green-600 uppercase tracking-wider block mt-1">Taux de présence</span>
                  </div>
                  <div className="bg-red-50 border border-red-100 rounded-xl p-5 text-center transition">
                    <span className="text-3xl font-bold text-red-700 block">{absences}</span>
                    <span className="text-xs font-semibold text-red-600 uppercase tracking-wider block mt-1">Absences globales</span>
                  </div>
                  <div className="bg-amber-50 border border-amber-100 rounded-xl p-5 text-center dark:bg-amber-800/10 dark:border-amber-900/10">
                    <span className="text-3xl font-bold text-amber-700 block">{lates}</span>
                    <span className="text-xs font-semibold text-amber-600 uppercase tracking-wider block mt-1">Retards</span>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="font-semibold text-slate-700 text-sm mb-3">Détails des événements :</h4>
                  {studentAttendance.map(att => (
                    <div key={att.id} className="flex justify-between items-center p-4 bg-slate-50/50 rounded-xl border border-slate-100">
                      <div className="flex items-center gap-3">
                        <span className={`w-3 h-3 rounded-full ${
                          att.status === 'present' ? 'bg-green-500' :
                          att.status === 'absent' ? 'bg-red-500' :
                          'bg-amber-500'
                        }`}></span>
                        <div>
                          <span className={`text-xs font-bold uppercase ${
                            att.status === 'present' ? 'text-green-600' :
                            att.status === 'absent' ? 'text-red-600' :
                            'text-amber-600'
                          }`}>
                            {att.status === 'present' ? 'Présent' : 
                             att.status === 'absent' ? 'Absence' : 'Retard'}
                          </span>
                          {att.reason && <p className="text-xs text-slate-500 mt-0.5">Motif : {att.reason}</p>}
                        </div>
                      </div>
                      <span className="text-xs font-mono font-medium text-slate-400">
                        {new Date(att.date).toLocaleDateString('fr-FR')}
                      </span>
                    </div>
                  ))}

                  {studentAttendance.length === 0 && (
                    <div className="text-center py-10 text-slate-350 italic">
                      Aucune anomalie d&apos;assiduité signalée.
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>

      {/* BULLETIN (REPORT CARD) PREVIEW GENERATOR MODAL */}
      <AnimatePresence>
        {showBulletinModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-neutral-900/70 z-50 flex items-center justify-center p-3 sm:p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-8 relative shadow-2xl max-h-[90vh] overflow-y-auto flex flex-col"
            >
              {/* Close Button */}
              <button 
                onClick={() => setShowBulletinModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-650 text-xl font-bold w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-50 transition"
                type="button"
              >
                ✕
              </button>
              
              {/* Report card mockup header */}
              <div className="border-b-2 border-slate-850 pb-4 mb-4 text-center space-y-1">
                <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400">Académie Régionale du Centre</span>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-800">BULLETIN DERNIER TRIMESTRE</h3>
                <p className="text-xs sm:text-sm font-mono text-blue-600 font-bold">Année Scolaire 2025 - 2026</p>
              </div>

              {/* Identity table */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs mb-5 bg-slate-50 p-4 rounded-xl border border-slate-100">
                <div>
                  <p className="text-slate-400">Élève :</p>
                  <strong className="text-sm text-slate-850 block">{currentStudent.name}</strong>
                  <p className="text-slate-400 mt-2">Né le :</p>
                  <strong className="text-slate-850 block font-mono">{new Date(currentStudent.birthDate).toLocaleDateString('fr-FR')}</strong>
                </div>
                <div className="sm:text-right">
                  <p className="text-slate-400">Classe :</p>
                  <strong className="text-sm text-slate-850 block font-mono">{currentStudent.className}</strong>
                  <p className="text-slate-400 mt-2">Professeur Principal :</p>
                  <strong className="text-slate-850 block">M. Jean Dupont</strong>
                </div>
              </div>

              {/* Table of averages */}
              <div className="space-y-2 text-xs flex-1">
                <div className="hidden sm:grid grid-cols-3 font-semibold uppercase text-[10px] text-slate-400 tracking-wider border-b border-slate-200 pb-2">
                  <span>Matière</span>
                  <span className="text-center">Moyenne</span>
                  <span className="text-right">Appréciation</span>
                </div>

                {subjectAverages.map(sub => (
                  <div key={sub.subject} className="flex flex-col sm:grid sm:grid-cols-3 py-3 border-b border-slate-100 sm:items-center gap-1.5 sm:gap-1">
                    <div className="flex justify-between items-center sm:block">
                      <span className="font-semibold text-slate-800 break-words text-sm sm:text-xs">{sub.subject}</span>
                      <span className="sm:hidden font-bold text-blue-750 font-mono text-xs bg-blue-50 px-2 py-1 rounded">{sub.average} / 20</span>
                    </div>
                    <span className="hidden sm:block text-center font-bold text-blue-700 font-mono text-sm">{sub.average} / 20</span>
                    <div className="text-left sm:text-right">
                      <span className="sm:hidden text-slate-400 text-[10px] uppercase font-bold block mb-0.5">Appréciation :</span>
                      <span className="text-slate-500 italic break-words leading-tight">
                        {sub.average >= 16 ? 'Excellent travail' :
                         sub.average >= 14 ? 'Très bon trimestre' :
                         sub.average >= 11 ? 'Travail satisfaisant' :
                         "Doit s'améliorer"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Total summary */}
              <div className="mt-5 pt-3 border-t-2 border-slate-200 flex flex-col sm:flex-row justify-between sm:items-center bg-slate-50 p-4 rounded-xl gap-3">
                <div className="text-xs">
                  <p className="font-semibold text-slate-800">Bilan de l&apos;équipe pédagogique :</p>
                  <p className="text-slate-500 italic mt-1 leading-relaxed">Élève sérieux, impliqué et assidu. Félicitations du conseil de classe.</p>
                </div>
                <div className="sm:text-right shrink-0 bg-white sm:bg-transparent p-2.5 sm:p-0 rounded-lg border border-slate-100 sm:border-0">
                  <span className="text-[10px] text-slate-400 uppercase tracking-widest block font-bold">MOYENNE GLOBALE</span>
                  <span className="text-2xl font-bold text-slate-850 font-mono">{globalAverage || 'X'}/20</span>
                </div>
              </div>

              {/* Export visual button */}
              <div className="mt-6 flex flex-wrap justify-end gap-2.5 text-sm pt-4 border-t border-slate-100">
                <button 
                  onClick={() => setShowBulletinModal(false)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-4 py-2 rounded-xl transition text-xs sm:text-sm"
                  type="button"
                >
                  Fermer
                </button>
                <button 
                  onClick={() => {
                    const htmlContent = `
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Bulletin académique - ${currentStudent.name}</title>
    <style>
        body {
            font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
            color: #1e293b;
            background-color: #ffffff;
            margin: 0;
            padding: 40px;
            font-size: 13px;
            line-height: 1.5;
        }
        @media print {
            body { padding: 0; }
            .no-print { display: none !important; }
        }
        .header {
            text-align: center;
            border-bottom: 3px double #0f172a;
            padding-bottom: 20px;
            margin-bottom: 30px;
        }
        .school-name {
            font-size: 24px;
            font-weight: 800;
            letter-spacing: -0.5px;
            text-transform: uppercase;
            color: #0f172a;
            margin: 0 0 5px 0;
        }
        .academy {
            font-size: 11px;
            text-transform: uppercase;
            letter-spacing: 1.5px;
            color: #64748b;
            font-weight: bold;
        }
        .title {
            font-size: 18px;
            font-weight: bold;
            margin: 15px 0 5px 0;
            letter-spacing: -0.2px;
            color: #2563eb;
        }
        .year {
            font-size: 13px;
            font-weight: bold;
            color: #475569;
            margin: 5px 0 0 0;
        }
        .info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 20px;
            margin-bottom: 30px;
        }
        .info-col p {
            margin: 4px 0;
        }
        .info-col strong {
            color: #0f172a;
        }
        .table-grades {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 30px;
        }
        .table-grades th {
            background-color: #0f172a;
            color: #ffffff;
            font-weight: bold;
            text-transform: uppercase;
            font-size: 10px;
            letter-spacing: 1px;
            padding: 12px 15px;
            text-align: left;
        }
        .table-grades td {
            padding: 12px 15px;
            border-bottom: 1px solid #e2e8f0;
        }
        .table-grades tr:nth-child(even) {
            background-color: #f8fafc;
        }
        .subject-name {
            font-weight: bold;
            color: #0f172a;
        }
        .score {
            font-weight: bold;
            color: #2563eb;
            font-family: monospace;
            font-size: 15px;
        }
        .comment {
            font-style: italic;
            color: #475569;
        }
        .footer-summary {
            display: flex;
            justify-content: space-between;
            border: 1.5px solid #cbd5e1;
            border-radius: 12px;
            padding: 20px;
            margin-top: 20px;
            margin-bottom: 40px;
            background-color: #f1f5f9;
        }
        .summary-notes {
            flex: 1;
            padding-right: 15px;
        }
        .summary-notes p {
            margin: 2px 0;
        }
        .total-box {
            text-align: right;
            min-width: 150px;
        }
        .total-box span {
            font-size: 10px;
            color: #64748b;
            font-weight: bold;
            letter-spacing: 1px;
            display: block;
        }
        .total-box strong {
            font-size: 22px;
            color: #0f172a;
            font-family: monospace;
        }
        .signatures {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 40px;
            margin-top: 50px;
            text-align: center;
        }
        .signature-box {
            border-top: 1px dashed #cbd5e1;
            padding-top: 15px;
            color: #64748b;
            font-size: 11px;
        }
        .print-btn {
            background-color: #2563eb;
            color: white;
            border: none;
            padding: 12px 24px;
            font-size: 14px;
            font-weight: bold;
            border-radius: 8px;
            cursor: pointer;
            margin-bottom: 20px;
            display: inline-flex;
            align-items: center;
            gap: 8px;
            box-shadow: 0 4px 6px -1px rgba(37, 99, 235, 0.2);
            transition: all 0.2s;
        }
        .print-btn:hover {
            background-color: #1d4ed8;
            transform: translateY(-1px);
        }
    </style>
</head>
<body>
    <div class="no-print" style="text-align: right;">
        <button class="print-btn" onclick="window.print()">
            Imprimer / Enregistrer en PDF/Image
        </button>
        <p style="color: #64748b; font-size: 11px; margin-top: -10px; margin-bottom: 20px;">Ouvrez le fichier puis choisissez &quot;Enregistrer comme PDF&quot; pour stocker ce document sur votre appareil de façon sécurisée.</p>
    </div>

    <div class="header">
        <div class="academy">The Genie School — Faculté des Sciences de l&apos;Ingénieur</div>
        <h1 class="school-name">The Genie School</h1>
        <div class="academy">Espace d&apos;Évaluation Académique</div>
        <div class="title">BULLETIN DE NOTES OFFICIEL</div>
        <div class="year">Année Académique 2025 - 2026</div>
    </div>

    <div class="info-grid">
        <div class="info-col">
            <p>Nom de l&apos;élève : <strong>${currentStudent.name}</strong></p>
            <p>Né(e) le : <strong>${new Date(currentStudent.birthDate).toLocaleDateString('fr-FR')}</strong></p>
            <p>ID Élève : <strong>${currentStudent.id.toUpperCase()}</strong></p>
        </div>
        <div class="info-col" style="text-align: right;">
            <p>Classe académique : <strong>${currentStudent.className}</strong></p>
            <p>Enseignant Principal : <strong>M. Jean Dupont</strong></p>
            <p>Période d&apos;évaluation : <strong>Dernier Trimestre</strong></p>
        </div>
    </div>

    <table class="table-grades">
        <thead>
            <tr>
                <th>Discipline / Matière</th>
                <th style="text-align: center; width: 150px;">Moyenne</th>
                <th style="width: 350px;">Appréciation de l&apos;Enseignant</th>
            </tr>
        </thead>
        <tbody>
            ${subjectAverages.map(sub => `
                <tr>
                    <td><span class="subject-name">${sub.subject}</span></td>
                    <td style="text-align: center;"><span class="score">${sub.average} / 20</span></td>
                    <td><span class="comment">${
                        sub.average >= 16 ? 'Excellent travail trimestriel, félicitations.' :
                        sub.average >= 14 ? 'Très bon trimestre, poursuivez ainsi.' :
                        sub.average >= 11 ? 'Travail satisfaisant, niveau convenable.' :
                        "Des lacunes. Doit redoubler d'efforts pour s'améliorer."
                    }</span></td>
                </tr>
            `).join('')}
        </tbody>
    </table>

    <div class="footer-summary">
        <div class="summary-notes">
            <p style="font-weight: bold; color: #0f172a;">Bilan Global du Conseil des Professeurs :</p>
            <p style="font-style: italic; color: #475569; margin-top: 4px;">Élève sérieux, impliqué et assidu. Félicitations et encouragements du conseil de classe.</p>
        </div>
        <div class="total-box">
            <span>MOYENNE GÉNÉRALE</span>
            <strong>${globalAverage || 'X'} / 20</strong>
        </div>
    </div>

    <div class="signatures">
        <div class="signature-box">
            <strong>Le Directeur d&apos;Établissement</strong>
            <p style="margin-top: 35px; font-size: 10px; font-style: italic; color: #94a3b8;">Signature & Sceau Secrétariat</p>
        </div>
        <div class="signature-box">
            <strong>Le Directeur de Classe</strong>
            <p style="margin-top: 35px; font-size: 10px; font-style: italic; color: #94a3b8;">Visa Titulaire</p>
        </div>
    </div>

    <script>
        window.addEventListener('DOMContentLoaded', () => {
            setTimeout(() => {
                window.print();
            }, 600);
        });
    </script>
</body>
</html>
                    `;

                    // Generate blob
                    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
                    const blobUrl = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = blobUrl;
                    link.download = `Bulletin_${currentStudent.name.replace(/\s+/g, "_")}.html`;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    URL.revokeObjectURL(blobUrl);
                    setShowBulletinModal(false);
                  }}
                  className="bg-blue-600 hover:bg-blue-500 text-white font-semibold px-4 py-2 rounded-xl transition shadow-xs flex items-center gap-1.5 text-xs sm:text-sm"
                  type="button"
                >
                  <Download className="w-4 h-4" />
                  Exporter en PDF / Télécharger
                </button>
              </div>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PROFILE PICTURE SETTINGS MODAL */}
      <AnimatePresence>
        {showProfileModal && (
          <ProfileSettings
            currentAvatarUrl={currentStudent.avatarUrl || ''}
            userName={currentStudent.name}
            userRole="student"
            onSave={(newUrl) => {
              onUpdateAvatar?.(newUrl);
              setShowProfileModal(false);
            }}
            onClose={() => setShowProfileModal(false)}
          />
        )}
      </AnimatePresence>

    </div>
  );
}
