/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Teacher, Student, Grade, Homework, AttendanceRecord } from '../types';
import ProfileSettings from './ProfileSettings';
import { 
  Users, 
  PenTool, 
  Plus, 
  Calendar, 
  Check, 
  AlertCircle, 
  BookOpen, 
  UserPlus, 
  Info, 
  ClipboardCheck, 
  BookOpenCheck,
  Trash2,
  ListRestart,
  FileText,
  MessageSquare,
  Send,
  CheckCircle2,
  Lock,
  BarChart3,
  TrendingUp,
  Cpu,
  Terminal,
  Activity,
  Play,
  RotateCw,
  GitBranch,
  GitCommit,
  CheckCircle,
  XCircle,
  Camera
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell
} from 'recharts';

interface TeacherPortalProps {
  currentTeacher: Teacher;
  teachers: Teacher[];
  students: Student[];
  grades: Grade[];
  homework: Homework[];
  attendance: AttendanceRecord[];
  onSwitchTeacher: (teacherId: string) => void;
  onAddGrade: (newGrade: Omit<Grade, 'id'>) => void;
  onDeleteGrade: (gradeId: string) => void;
  onAddHomework: (newHomework: Omit<Homework, 'id'>) => void;
  onSaveAttendance: (records: Omit<AttendanceRecord, 'id'>[]) => void;
  hideTeacherSwitcher?: boolean;
  onUpdateAvatar?: (newUrl: string) => void;
}

export default function TeacherPortal({
  currentTeacher,
  teachers,
  students,
  grades,
  homework,
  attendance,
  onSwitchTeacher,
  onAddGrade,
  onDeleteGrade,
  onAddHomework,
  onSaveAttendance,
  hideTeacherSwitcher = false,
  onUpdateAvatar
}: TeacherPortalProps) {
  const [activeSubTab, setActiveSubTab] = useState<'grades' | 'homework' | 'attendance' | 'analytics' | 'cicd'>('grades');
  const [selectedClass, setSelectedClass] = useState<string>(currentTeacher.classes[0] || '');
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Grade state inputs
  const [gradeStudentId, setGradeStudentId] = useState<string>('');
  const [gradeScore, setGradeScore] = useState<number>(14);
  const [gradeWeight, setGradeWeight] = useState<number>(2);
  const [gradeTerm, setGradeTerm] = useState<'Trimestre 1' | 'Trimestre 2' | 'Trimestre 3'>('Trimestre 3');
  const [gradeComment, setGradeComment] = useState<string>('');

  // Homework state inputs
  const [hwTitle, setHwTitle] = useState<string>('');
  const [hwDesc, setHwDesc] = useState<string>('');
  const [hwDueDate, setHwDueDate] = useState<string>('');

  // Attendance states
  const [attendanceStatuses, setAttendanceStatuses] = useState<{ [studentId: string]: { status: 'present' | 'absent' | 'late'; reason: string } }>({});

  // Classroom grading dashboard state
  const [selectedHomeworkId, setSelectedHomeworkId] = useState<string | null>(null);
  const [submissions, setSubmissions] = useState<any[]>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('edu_classroom_submissions');
      return stored ? JSON.parse(stored) : [];
    }
    return [];
  });
  const [teacherGrades, setTeacherGrades] = useState<{ [studentId: string]: number }>({});
  const [teacherFeedbacks, setTeacherFeedbacks] = useState<{ [studentId: string]: string }>({});
  const [teacherCommentInputs, setTeacherCommentInputs] = useState<{ [studentId: string]: string }>({});

  // ==========================================
  // ANALYTICS & RECHARTS STATS DATA COMPUTATIONS
  // ==========================================
  const [statsSubjectOnly, setStatsSubjectOnly] = useState<boolean>(true);
  const [distClass, setDistClass] = useState<string>(currentTeacher.classes[0] || '');

  // Keep distClass in sync if currentTeacher classes change
  useEffect(() => {
    if (currentTeacher.classes.length > 0 && !currentTeacher.classes.includes(distClass)) {
      setDistClass(currentTeacher.classes[0]);
    }
  }, [currentTeacher]);

  const getStudentAverage = (studentId: string, subject?: string) => {
    const studentGrades = grades.filter(g => 
      g.studentId === studentId && (!subject || g.subject === subject)
    );
    if (studentGrades.length === 0) return null;
    const totalWeight = studentGrades.reduce((sum, g) => sum + g.weight, 0);
    const weightedSum = studentGrades.reduce((sum, g) => sum + (g.score * g.weight), 0);
    return totalWeight > 0 ? (weightedSum / totalWeight) : null;
  };

  // Compile Class averages
  const classAveragesData = currentTeacher.classes.map(cName => {
    const classSts = students.filter(s => s.className === cName);
    
    // Overall Class Average
    const overallAvgs = classSts
      .map(s => getStudentAverage(s.id))
      .filter((avg): avg is number => avg !== null);
    const overallAvg = overallAvgs.length > 0
      ? (overallAvgs.reduce((sum, v) => sum + v, 0) / overallAvgs.length)
      : 0;
      
    // Subject specific average
    const subjectAvgs = classSts
      .map(s => getStudentAverage(s.id, currentTeacher.subject))
      .filter((avg): avg is number => avg !== null);
    const subjectAvg = subjectAvgs.length > 0
      ? (subjectAvgs.reduce((sum, v) => sum + v, 0) / subjectAvgs.length)
      : 0;

    return {
      name: cName,
      "Moyenne Générale": Number(overallAvg.toFixed(2)),
      "Moyenne Matière": Number(subjectAvg.toFixed(2)),
      "Élèves": classSts.length
    };
  });

  // Calculate grade distribution bucket count for the selected distClass
  const distStudents = students.filter(s => s.className === distClass);
  const buckets = { '0-8': 0, '8-10': 0, '10-12': 0, '12-14': 0, '14-16': 0, '16-20': 0 };
  
  distStudents.forEach(st => {
    const avg = getStudentAverage(st.id, statsSubjectOnly ? currentTeacher.subject : undefined);
    if (avg !== null) {
      if (avg < 8) buckets['0-8']++;
      else if (avg < 10) buckets['8-10']++;
      else if (avg < 12) buckets['10-12']++;
      else if (avg < 14) buckets['12-14']++;
      else if (avg < 16) buckets['14-16']++;
      else buckets['16-20']++;
    }
  });

  const gradeDistributionData = [
    { range: '0 - 8 (Difficultés)', 'Élèves': buckets['0-8'], fill: '#f87171' },
    { range: '8 - 10 (Insuffisant)', 'Élèves': buckets['8-10'], fill: '#fb923c' },
    { range: '10 - 12 (Passable)', 'Élèves': buckets['10-12'], fill: '#fbbf24' },
    { range: '12 - 14 (Assez Bien)', 'Élèves': buckets['12-14'], fill: '#60a5fa' },
    { range: '14 - 16 (Bien)', 'Élèves': buckets['14-16'], fill: '#34d399' },
    { range: '16 - 20 (Très Bien)', 'Élèves': buckets['16-20'], fill: '#10b981' }
  ];

  // ==========================================
  // CI/CD DEVOPS PIPELINE SIMULATOR STATES
  // ==========================================
  const [pipelineStatus, setPipelineStatus] = useState<'idle' | 'running' | 'success' | 'failed'>('success');
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(4);
  const [pipelineLogs, setPipelineLogs] = useState<string[]>([
    `[${new Date().toLocaleTimeString('fr-FR')}] [SYSTEM] Triggered by Webhook: GitHub push branch main`,
    `[${new Date().toLocaleTimeString('fr-FR')}] [SYSTEM] Commit digest: gcp-genie-f472ae9`,
    `[${new Date().toLocaleTimeString('fr-FR')}] [SUCCESS] Deployment healthy on Google Cloud Run container. Revision: v1.4.2 active.`
  ]);
  
  const consoleEndRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll devops console logs
  useEffect(() => {
    if (consoleEndRef.current) {
      consoleEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [pipelineLogs]);

  const pipelineSteps = [
    { title: "Lint (Type Check)", cmd: "npm run lint", desc: "Type check TypeScript" },
    { title: "Audit Sécurité", cmd: "firestore-audit", desc: "Audit base Blueprints" },
    { title: "Vite App Build", cmd: "npm run build", desc: "Bundling modules & server" },
    { title: "Image Docker", cmd: "docker build", desc: "Conteneurisation sécurisée" },
    { title: "Cloud Run Deploy", cmd: "deploy-cloud-run", desc: "Mise en production sécurisée" }
  ];

  const handleRunPipeline = () => {
    if (pipelineStatus === 'running') return;
    
    setPipelineStatus('running');
    setCurrentStepIndex(0);
    setPipelineLogs([`[${new Date().toLocaleTimeString('fr-FR')}] [SYSTEM] Pipeline déclenché manuellement par l'enseignant: ${currentTeacher.name}`]);
    
    const logsSequence = [
      { step: 0, delay: 600, log: "[BUILDER] Chargement d'un conteneur d'environnement isolé Node.js 20..." },
      { step: 0, delay: 1200, log: "[LINT] Exécution de 'npm run lint' (tsc --noEmit)..." },
      { step: 0, delay: 2000, log: "[LINT] Validation des types TypeScript et recherche d'erreurs circulaires..." },
      { step: 0, delay: 2600, log: "[LINT] ✅ Linting impeccable ! Aucune erreur syntaxique signalée. [exit 0]" },
      
      { step: 1, delay: 3200, log: "[SYS] Chargement des configurations de la base Firestore..." },
      { step: 1, delay: 3800, log: "[AUDIT] Analyse de 'firestore.rules' par rapport à 'firebase-blueprint.json'..." },
      { step: 1, delay: 4500, log: "[AUDIT] Vérification des permissions de ratures des élèves & profs..." },
      { step: 1, delay: 5200, log: "[AUDIT] ✅ Règles alignées avec les protocoles d'administration. Audit de sécurité Validé ! [exit 0]" },
      
      { step: 2, delay: 5800, log: "[BUILD] Démarrage du compilateur de production Vite..." },
      { step: 2, delay: 6605, log: "[BUILD] bundling 234 modules clients vers statiques..." },
      { step: 2, delay: 7200, log: "[BUILD] compilation de 'server.ts' vers 'dist/server.cjs' par esbuild..." },
      { step: 2, delay: 7800, log: "[BUILD] ✅ Build complété ! Taille optimisée des fichiers statiques : 1.45MB. [exit 0]" },
      
      { step: 3, delay: 8400, log: "[DOCKER] Entrée dans l'étape d'empaquetage de l'image de production..." },
      { step: 3, delay: 9005, log: "[DOCKER] Assemblage à partir de l'image alpine-slim de Node..." },
      { step: 3, delay: 9605, log: "[DOCKER] Tag de l'image finale : gcr.io/genie-school/applet:latest" },
      { step: 3, delay: 10200, log: "[DOCKER] ✅ Publication de l'image de conteneur sur Artifact Registry réussie. [exit 0]" },
      
      { step: 4, delay: 10800, log: "[DEPLOY] Connexion sécurisée au service Cloud Run..." },
      { step: 4, delay: 11400, log: "[DEPLOY] Création d'une nouvelle révision de conteneur (genie-school-v1.4.3)..." },
      { step: 4, delay: 12100, log: "[DEPLOY] Ingress configuré sur le port 3000. Lancement des tests de réactivité..." },
      { step: 4, delay: 12800, log: "[DEPLOY] ✅ Serveur de production répond en 12ms. Répartition du trafic à 100%." },
      { step: 4, delay: 13400, log: "[SYSTEM] 🎉 Pipeline CI/CD terminé avec grand succès ! Application en ligne et mise à jour." }
    ];

    logsSequence.forEach(item => {
      setTimeout(() => {
        setPipelineLogs(prev => [...prev, `[${new Date().toLocaleTimeString('fr-FR')}] ${item.log}`]);
        setCurrentStepIndex(item.step);
        if (item.delay === 13400) {
          setPipelineStatus('success');
        }
      }, item.delay);
    });
  };

  const updateSubmissions = (newSubmissions: any[]) => {
    setSubmissions(newSubmissions);
    if (typeof window !== 'undefined') {
      localStorage.setItem('edu_classroom_submissions', JSON.stringify(newSubmissions));
    }
  };

  const handlePublishClassroomGrade = (hwId: string, item: Homework, studentId: string, studentName: string) => {
    const score = teacherGrades[studentId];
    if (score === undefined || isNaN(score) || score < 0 || score > 20) {
      alert("Veuillez saisir une note valide entre 0 et 20 pour valider la copie.");
      return;
    }
    const feedback = teacherFeedbacks[studentId] || "Excellent travail.";

    // 1. Submit official Grade
    onAddGrade({
      studentId: studentId,
      studentName: studentName,
      subject: item.subject,
      score: Number(score),
      maxScore: 20,
      weight: 2, // Standard Homework weight
      date: new Date().toISOString().split('T')[0],
      comments: `Devoir (${item.title}) : ${feedback}`,
      term: 'Trimestre 3'
    });

    // 2. Update Submission status to graded
    const existing = submissions.find(s => s.homeworkId === hwId && s.studentId === studentId) || {
      id: `hw_sub_${studentId}_${hwId}`,
      homeworkId: hwId,
      studentId: studentId,
      studentName: studentName,
      status: 'submitted',
      comments: []
    };
    const updatedSub = {
      ...existing,
      status: 'graded' as const,
      grade: Number(score),
      feedback: feedback
    };
    const rest = submissions.filter(s => !(s.homeworkId === hwId && s.studentId === studentId));
    updateSubmissions([...rest, updatedSub]);
    alert(`La note de ${score}/20 a été ajoutée au bulletin officiel de ${studentName} !`);
  };

  const handleTeacherAddComment = (hwId: string, studentId: string, studentName: string) => {
    const text = teacherCommentInputs[studentId];
    if (!text || !text.trim()) return;

    const existing = submissions.find(s => s.homeworkId === hwId && s.studentId === studentId) || {
      id: `hw_sub_${studentId}_${hwId}`,
      homeworkId: hwId,
      studentId: studentId,
      studentName: studentName,
      status: 'assigned',
      comments: []
    };

    const newComment = {
      id: `comment_${Date.now()}`,
      submissionId: existing.id,
      senderName: currentTeacher.name,
      senderRole: 'teacher' as const,
      text: text.trim(),
      timestamp: new Date().toISOString()
    };

    const updatedSub = {
      ...existing,
      comments: [...existing.comments, newComment]
    };

    const rest = submissions.filter(s => !(s.homeworkId === hwId && s.studentId === studentId));
    updateSubmissions([...rest, updatedSub]);
    setTeacherCommentInputs(prev => ({ ...prev, [studentId]: '' }));
  };

  // Filter students by selected class name
  const filteredStudents = students.filter(s => s.className === selectedClass);

  // Initialize gradeStudentId when selectedClass changes
  React.useEffect(() => {
    if (filteredStudents.length > 0) {
      setGradeStudentId(filteredStudents[0].id);
      
      // Initialize attendance records structure
      const newAttendanceMap: typeof attendanceStatuses = {};
      filteredStudents.forEach(st => {
        newAttendanceMap[st.id] = { status: 'present', reason: '' };
      });
      setAttendanceStatuses(newAttendanceMap);
    } else {
      setGradeStudentId('');
    }
  }, [selectedClass, currentTeacher]);

  const handleSubmitGrade = (e: React.FormEvent) => {
    e.preventDefault();
    const targetedStudent = students.find(s => s.id === gradeStudentId);
    if (!targetedStudent) return;

    onAddGrade({
      studentId: gradeStudentId,
      studentName: targetedStudent.name,
      subject: currentTeacher.subject,
      score: Number(gradeScore),
      maxScore: 20,
      weight: Number(gradeWeight),
      date: new Date().toISOString().split('T')[0],
      comments: gradeComment,
      term: gradeTerm
    });

    setGradeComment('');
    alert(`La note de ${gradeScore}/20 a été ajoutée à ${targetedStudent.name} !`);
  };

  const handleCreateHomework = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hwTitle || !hwDueDate) {
      alert("Veuillez remplir le titre et la date limite.");
      return;
    }

    onAddHomework({
      classId: selectedClass === 'Terminale S' ? 'c1' : selectedClass === '3ème B' ? 'c2' : selectedClass === '6ème A' ? 'c3' : 'c4',
      className: selectedClass,
      subject: currentTeacher.subject,
      title: hwTitle,
      description: hwDesc,
      dueDate: hwDueDate
    });

    setHwTitle('');
    setHwDesc('');
    setHwDueDate('');
    alert(`Le devoir "${hwTitle}" a été assigné à la classe ${selectedClass}.`);
  };

  const handleUpdateAttendanceStatus = (studentId: string, status: 'present' | 'absent' | 'late') => {
    setAttendanceStatuses(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        status
      }
    }));
  };

  const handleUpdateAttendanceReason = (studentId: string, reason: string) => {
    setAttendanceStatuses(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        reason
      }
    }));
  };

  const handleSaveAllAttendance = () => {
    const listToSubmit: Omit<AttendanceRecord, 'id'>[] = [];
    filteredStudents.forEach(st => {
      const config = attendanceStatuses[st.id] || { status: 'present', reason: '' };
      listToSubmit.push({
        studentId: st.id,
        studentName: st.name,
        className: st.className,
        date: new Date().toISOString().split('T')[0],
        status: config.status,
        reason: config.reason
      });
    });

    onSaveAttendance(listToSubmit);
    alert(`Registre d'appel enregistré pour le cours de ${selectedClass} (${filteredStudents.length} élèves traités)`);
  };

  // Get grades submitted by this teacher
  const submittedGrades = grades.filter(g => g.subject === currentTeacher.subject);

  return (
    <div id="teacher-portal-root" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      
      {/* LEFT COLUMN: Teacher Profile & Class Selector */}
      <div id="teacher-sidebar" className="lg:col-span-3 space-y-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs">
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="relative group">
              <img 
                src={currentTeacher.avatarUrl || 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80'} 
                alt={currentTeacher.name} 
                className="w-24 h-24 rounded-full object-cover ring-4 ring-blue-50 border border-blue-200 transition-all duration-200 group-hover:opacity-90"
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
            </div>
            
            <div className="flex flex-col items-center">
              <h2 className="text-xl font-semibold text-slate-800">{currentTeacher.name}</h2>
              <span className="inline-block mt-1 px-3 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-full uppercase tracking-wider">
                Matière: {currentTeacher.subject}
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

            {/* Teacher Selection Switcher */}
            {!hideTeacherSwitcher && (
              <div className="w-full pt-4 border-t border-slate-100 text-left">
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Sélectionner enseignant :
                </label>
                <select
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={currentTeacher.id}
                  onChange={(e) => onSwitchTeacher(e.target.value)}
                >
                  {teachers.map(t => (
                    <option key={t.id} value={t.id}>{t.name} ({t.subject})</option>
                  ))}
                </select>
              </div>
            )}

            {/* Teachings Classes lists */}
            <div className="w-full pt-4 border-t border-slate-100 text-left space-y-2">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Vos Classes Attribuées :
              </label>
              <div className="flex flex-wrap gap-2">
                {currentTeacher.classes.map(cl => (
                  <button
                    key={cl}
                    onClick={() => setSelectedClass(cl)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      selectedClass === cl 
                        ? 'bg-slate-900 text-white shadow-xs' 
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cl}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Instructions / Summary of selected class */}
        <div className="bg-slate-950 text-white rounded-2xl p-5 border border-slate-800 space-y-3">
          <h4 className="text-xs font-bold font-mono tracking-wider text-blue-300 uppercase flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5" /> Classe Active : {selectedClass}
          </h4>
          <p className="text-xs text-slate-450 leading-relaxed">
            Vous gérez actuellement la classe <strong>{selectedClass}</strong>. 
            Il y a <strong>{filteredStudents.length} élèves</strong> inscrits dans cette section.
          </p>
        </div>
      </div>

      {/* RIGHT COLUMN: Tab Panel and Actions */}
      <div id="teacher-main-content" className="lg:col-span-9 space-y-6">
        
        {/* SubTab Selection */}
        <div className="bg-white p-2 rounded-2xl border border-slate-100 flex items-center justify-between gap-1 overflow-x-auto shadow-xs">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setActiveSubTab('grades')}
              className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-xl transition ${
                activeSubTab === 'grades' 
                  ? 'bg-blue-600 text-white' 
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <PenTool className="w-4 h-4" />
              Saisie des Notes
            </button>
            <button
              onClick={() => setActiveSubTab('homework')}
              className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-xl transition ${
                activeSubTab === 'homework' 
                  ? 'bg-blue-600 text-white' 
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <BookOpenCheck className="w-4 h-4" />
              Création Devoirs
            </button>
            <button
              onClick={() => setActiveSubTab('attendance')}
              className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-xl transition ${
                activeSubTab === 'attendance' 
                  ? 'bg-blue-600 text-white' 
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <ClipboardCheck className="w-4 h-4" />
              Registre d&apos;appel
            </button>
            <button
              onClick={() => setActiveSubTab('analytics')}
              className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-xl transition ${
                activeSubTab === 'analytics' 
                  ? 'bg-blue-600 text-white' 
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Bulletins & Statistiques
            </button>
            <button
              onClick={() => setActiveSubTab('cicd')}
              className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-xl transition ${
                activeSubTab === 'cicd' 
                  ? 'bg-blue-600 text-white' 
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Cpu className="w-4 h-4" />
              <span className="flex items-center gap-1.5">
                Pipeline CI/CD
                {pipelineStatus === 'running' ? (
                  <span className="w-2 h-2 bg-blue-500 rounded-full animate-ping" />
                ) : (
                  <span className="w-2 h-2 bg-emerald-500 rounded-full" />
                )}
              </span>
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {activeSubTab === 'grades' && (
            <motion.div
              key="teacher-grades"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              
              {/* Grading input Form */}
              <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs">
                <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
                  <Plus className="w-5 h-5 text-blue-500" />
                  Attribuer une évaluation
                </h3>

                {filteredStudents.length === 0 ? (
                  <p className="text-sm text-slate-400 italic">Aucun élève trouvé dans cette classe pour saisir des notes.</p>
                ) : (
                  <form onSubmit={handleSubmitGrade} className="space-y-4">
                    
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Élève</label>
                      <select
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700"
                        value={gradeStudentId}
                        onChange={(e) => setGradeStudentId(e.target.value)}
                      >
                        {filteredStudents.map(st => (
                          <option key={st.id} value={st.id}>{st.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Note (Sur 20)</label>
                        <input
                          type="number"
                          step="0.25"
                          min="0"
                          max="20"
                          required
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700"
                          value={gradeScore}
                          onChange={(e) => setGradeScore(Number(e.target.value))}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Coefficient</label>
                        <select
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700"
                          value={gradeWeight}
                          onChange={(e) => setGradeWeight(Number(e.target.value))}
                        >
                          <option value="1">1</option>
                          <option value="2">2</option>
                          <option value="3">3</option>
                          <option value="4">4</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Période d&apos;évaluation</label>
                      <select
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700"
                        value={gradeTerm}
                        onChange={(e) => setGradeTerm(e.target.value as any)}
                      >
                        <option value="Trimestre 1">Trimestre 1</option>
                        <option value="Trimestre 2">Trimestre 2</option>
                        <option value="Trimestre 3">Trimestre 3</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Commentaire / Appréciation</label>
                      <textarea
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 h-24"
                        placeholder="Ex: Trés bon travail d'écriture, raisonnement structuré..."
                        value={gradeComment}
                        onChange={(e) => setGradeComment(e.target.value)}
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-2.5 rounded-xl transition"
                    >
                      Ajouter au bulletin de notes
                    </button>
                  </form>
                )}
              </div>

              {/* History of grades submitted */}
              <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs flex flex-col justify-between">
                <div>
                  <h3 className="font-semibold text-slate-800 mb-4 flex items-center justify-between">
                    <span>Evaluations enregistrées</span>
                    <span className="text-xs bg-slate-100 text-slate-600 font-bold px-2 py-0.5 rounded-full font-mono">{submittedGrades.length}</span>
                  </h3>
                  <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                    {submittedGrades.map(g => (
                      <div key={g.id} className="flex justify-between items-center p-3.5 bg-slate-50 border border-slate-100 rounded-xl">
                        <div className="space-y-0.5">
                          <h4 className="font-semibold text-slate-800 text-xs">{g.studentName}</h4>
                          <span className="text-[10px] text-slate-400 block font-mono">Coeff {g.weight} | {g.term}</span>
                          <p className="text-[10px] text-slate-500 italic leading-snug">{g.comments || "Aucune appréciation."}</p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-sm font-bold text-blue-700 font-mono bg-white border border-slate-150 px-2 py-1 rounded">
                            {g.score}/20
                          </span>
                          <button
                            onClick={() => {
                              if (confirm("Voulez-vous vraiment supprimer cette note ?")) {
                                onDeleteGrade(g.id);
                              }
                            }}
                            className="p-1 px-1.5 text-red-600 hover:bg-red-50 rounded transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}

                    {submittedGrades.length === 0 && (
                      <p className="text-center text-slate-400 py-12 text-xs">Aucune note soumise pour le moment.</p>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeSubTab === 'homework' && (
            <motion.div
              key="teacher-homework"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              
              {/* Form Create Homework */}
              <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs">
                <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-blue-500" />
                  Nouveau Devoir ({selectedClass})
                </h3>

                <form onSubmit={handleCreateHomework} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Titre du Devoir</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Devoir Maison N°4, Exercices p.21"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700"
                      value={hwTitle}
                      onChange={(e) => setHwTitle(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Date limite de rendu</label>
                    <input
                      type="date"
                      required
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700"
                      value={hwDueDate}
                      onChange={(e) => setHwDueDate(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Description et consignes</label>
                    <textarea
                      placeholder="Listez les exercices, notions à étudier ou travaux méthodologiques..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 h-28"
                      value={hwDesc}
                      onChange={(e) => setHwDesc(e.target.value)}
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-2.5 rounded-xl transition"
                  >
                    Publier dans le cahier de textes
                  </button>
                </form>
              </div>

              {/* Existing homework for this teacher / subcategory */}
              <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs flex flex-col justify-between md:col-span-1">
                <div>
                  <h3 className="font-semibold text-slate-800 mb-2 flex items-center justify-between">
                    <span>Vos Devoirs publiés</span>
                    <span className="text-[10px] uppercase font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
                      {currentTeacher.subject}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400 mb-4 font-normal">Cliquez sur un devoir pour ouvrir la console d&apos;évaluation Classroom de la classe.</p>
                  
                  <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
                    {homework.filter(hw => hw.subject === currentTeacher.subject).map(item => {
                      const isSelected = selectedHomeworkId === item.id;
                      const hwStudents = students.filter(s => s.className === item.className);
                      const hwSubs = submissions.filter(s => s.homeworkId === item.id);
                      const submittedCount = hwSubs.filter(s => s.status === 'submitted').length;
                      const gradedCount = hwSubs.filter(s => s.status === 'graded').length;

                      return (
                        <div 
                          key={item.id} 
                          className={`p-4 rounded-xl border transition-all ${
                            isSelected 
                              ? 'border-blue-400 bg-blue-50/20 shadow-xxs' 
                              : 'bg-slate-50/70 border-slate-100 hover:border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div 
                            onClick={() => setSelectedHomeworkId(isSelected ? null : item.id)}
                            className="flex items-start justify-between gap-2 cursor-pointer select-none"
                          >
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] font-bold text-blue-700 bg-blue-105/70 px-2 py-0.5 rounded-full">
                                  {item.className}
                                </span>
                                <span className="text-[10px] text-slate-405 font-mono">Limite: {new Date(item.dueDate).toLocaleDateString('fr-FR', {day: 'numeric', month: 'short'})}</span>
                              </div>
                              <h4 className="font-semibold text-slate-800 text-sm mt-2">{item.title}</h4>
                              <p className="text-xs text-slate-450 mt-1 line-clamp-1">{item.description}</p>
                              
                              {/* Classroom stat badges */}
                              <div className="flex items-center gap-2 mt-3 text-[10px] font-bold text-slate-400 uppercase">
                                <span className="text-blue-600 font-semibold">{hwStudents.length} assignés</span>
                                <span>•</span>
                                <span className="text-amber-600 font-semibold">{submittedCount} remis</span>
                                <span>•</span>
                                <span className="text-emerald-600 font-semibold">{gradedCount} évalués</span>
                              </div>
                            </div>
                          </div>

                          {/* Interactive Google Classroom Grader console */}
                          {isSelected && (
                            <div className="mt-4 pt-4 border-t border-slate-200/60 space-y-4">
                              <h5 className="text-[11px] font-sans font-bold uppercase tracking-wider text-slate-450 flex items-center gap-1">
                                <ClipboardCheck className="w-4 h-4 text-blue-600" />
                                Console de Correction & Notation
                              </h5>

                              {hwStudents.length === 0 ? (
                                <p className="text-[10px] text-slate-405 italic py-2">Aucun étudiant inscrit dans la classe {item.className}.</p>
                              ) : (
                                <div className="space-y-3.5 pt-1">
                                  {hwStudents.map(st => {
                                    const sub = submissions.find(s => s.homeworkId === item.id && s.studentId === st.id) || {
                                      id: `hw_sub_${st.id}_${item.id}`,
                                      homeworkId: item.id,
                                      studentId: st.id,
                                      studentName: st.name,
                                      status: 'assigned',
                                      comments: []
                                    };

                                    const studentScore = teacherGrades[st.id] !== undefined ? teacherGrades[st.id] : '';
                                    const studentFeedback = teacherFeedbacks[st.id] || '';
                                    const commentText = teacherCommentInputs[st.id] || '';

                                    return (
                                      <div key={st.id} className="bg-white p-3.5 rounded-lg border border-slate-200/50 text-xs">
                                        <div className="flex justify-between items-center mb-2">
                                          <strong className="text-slate-800 text-xs">{st.name}</strong>
                                          <span className={`text-[9px] font-sans font-bold uppercase py-0.5 px-2 rounded-full ${
                                            sub.status === 'graded' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                                            sub.status === 'submitted' ? 'bg-blue-50 text-blue-700 border border-blue-100 animate-pulse' :
                                            'bg-slate-100 text-slate-405 border border-slate-150'
                                          }`}>
                                            {sub.status === 'graded' ? 'Évalué' :
                                             sub.status === 'submitted' ? 'Remis' : 'Non rendu'}
                                          </span>
                                        </div>

                                        {/* Copy Text and Attachment details if submitted/graded */}
                                        {sub.status !== 'assigned' && (
                                          <div className="bg-slate-50 p-2.5 rounded border border-slate-100 mb-3 space-y-1.5 font-sans">
                                            {sub.answerText && (
                                              <p className="text-slate-600 text-[11px] leading-relaxed italic block">&ldquo;{sub.answerText}&rdquo;</p>
                                            )}
                                            {sub.fileName && (
                                              <div className="flex items-center gap-1.5 bg-white py-1 px-1.5 rounded border border-slate-150 w-fit">
                                                <FileText className="w-3.5 h-3.5 text-red-500 shrink-0" />
                                                <span className="font-mono text-[10px] text-slate-650 truncate max-w-[150px]">{sub.fileName}</span>
                                              </div>
                                            )}
                                            {sub.submittedAt && (
                                              <span className="text-[9px] text-slate-400 block pt-0.5">Mis en ligne le {new Date(sub.submittedAt).toLocaleString('fr-FR')}</span>
                                            )}
                                          </div>
                                        )}

                                        {/* Grade submission interface */}
                                        {sub.status === 'submitted' && (
                                          <div className="bg-blue-50/30 p-2.5 rounded border border-blue-100/50 space-y-2.5 mb-2.5">
                                            <div className="grid grid-cols-2 gap-2">
                                              <div>
                                                <label className="block text-[9px] font-bold text-slate-400 uppercase mb-0.5">Note (0 à 20)</label>
                                                <input
                                                  type="number"
                                                  min="0"
                                                  max="20"
                                                  step="0.5"
                                                  required
                                                  placeholder="..."
                                                  value={studentScore}
                                                  onChange={(e) => setTeacherGrades(prev => ({ ...prev, [st.id]: Number(e.target.value) }))}
                                                  className="w-full bg-white border border-slate-205 rounded px-2 py-1 text-xs"
                                                />
                                              </div>
                                              <div>
                                                <label className="block text-[9px] font-bold text-slate-400 uppercase mb-0.5">Appréciation</label>
                                                <input
                                                  type="text"
                                                  placeholder="Ex: Excellent, admis"
                                                  value={studentFeedback}
                                                  onChange={(e) => setTeacherFeedbacks(prev => ({ ...prev, [st.id]: e.target.value }))}
                                                  className="w-full bg-white border border-slate-205 rounded px-2 py-1 text-xs"
                                                />
                                              </div>
                                            </div>
                                            <button
                                              onClick={() => handlePublishClassroomGrade(item.id, item, st.id, st.name)}
                                              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-1 rounded text-[10px] transition"
                                              type="button"
                                            >
                                              Publier la note sur le bulletin
                                            </button>
                                          </div>
                                        )}

                                        {sub.status === 'graded' && (
                                          <div className="bg-emerald-50/50 border border-emerald-100 p-2 rounded mb-2.5 text-[10px] flex justify-between items-center text-emerald-800">
                                            <span>Moyenne Devoir enregistrée : <strong>{sub.grade}/20</strong></span>
                                            <span className="italic block font-sans truncate pr-1">{sub.feedback}</span>
                                          </div>
                                        )}

                                        {/* Classroom messages thread with student */}
                                        <div className="border-t border-slate-100 pt-2 bg-slate-50/30 p-1.5 rounded">
                                          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-404 flex items-center gap-1 mb-1.5">
                                            <Lock className="w-3 h-3 text-blue-500" />
                                            Messages Privés ({sub.comments.length})
                                          </span>
                                          
                                          {sub.comments.length > 0 && (
                                            <div className="space-y-1.5 max-h-[80px] overflow-y-auto mb-2 text-[10px] leading-snug">
                                              {sub.comments.map((comm: any) => (
                                                <div 
                                                  key={comm.id} 
                                                  className={`p-1.5 rounded border ${
                                                    comm.senderRole === 'teacher' 
                                                      ? 'bg-amber-50/40 border-amber-100 text-left ml-2' 
                                                      : 'bg-blue-50/40 border-blue-100 text-left mr-2'
                                                  }`}
                                                >
                                                  <div className="flex justify-between font-bold text-slate-400 text-[8px] mb-0.5">
                                                    <span>{comm.senderName}</span>
                                                    <span>{new Date(comm.timestamp).toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'})}</span>
                                                  </div>
                                                  <p className="text-slate-650">{comm.text}</p>
                                                </div>
                                              ))}
                                            </div>
                                          )}

                                          <div className="flex gap-1">
                                            <input
                                              type="text"
                                              placeholder="Écrire en privé..."
                                              value={commentText}
                                              onChange={(e) => setTeacherCommentInputs(prev => ({ ...prev, [st.id]: e.target.value }))}
                                              className="flex-1 bg-white border border-slate-200 rounded px-2 py-0.5 text-[10px]"
                                              onKeyDown={(e) => {
                                                if (e.key === 'Enter') handleTeacherAddComment(item.id, st.id, st.name);
                                              }}
                                            />
                                            <button
                                              onClick={() => handleTeacherAddComment(item.id, st.id, st.name)}
                                              className="bg-blue-600 hover:bg-blue-550 text-white px-1.5 py-0.5 rounded transition text-[9px]"
                                              type="button"
                                            >
                                              <Send className="w-3 h-3" />
                                            </button>
                                          </div>
                                        </div>

                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {homework.filter(hw => hw.subject === currentTeacher.subject).length === 0 && (
                      <p className="text-center text-slate-400 py-12 text-xs">Aucun devoir publié.</p>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeSubTab === 'attendance' && (
            <motion.div
              key="teacher-attendance"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6"
            >
              
              <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-6">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-800">Registre d&apos;Appel du Jour</h3>
                    <p className="text-xs text-slate-400">Veuillez cocher la présence de tous les élèves présents en cours.</p>
                  </div>
                  <button
                    onClick={handleSaveAllAttendance}
                    className="bg-blue-600 hover:bg-blue-550 text-white font-semibold text-sm px-4 py-2.5 rounded-xl transition"
                  >
                    Enregistrer l&apos;appel d&apos;aujourd&apos;hui
                  </button>
                </div>

                <div className="space-y-3">
                  {filteredStudents.map(st => {
                    const studentSetting = attendanceStatuses[st.id] || { status: 'present', reason: '' };
                    return (
                      <div key={st.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-slate-50 border border-slate-100 rounded-xl">
                        <div className="flex items-center gap-3">
                          <img 
                            src={st.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'} 
                            alt={st.name} 
                            className="w-10 h-10 rounded-full object-cover border border-slate-200"
                          />
                          <div>
                            <span className="font-semibold text-sm text-slate-800 block">{st.name}</span>
                            <span className="text-[10px] text-slate-450 block font-mono">{st.email}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            onClick={() => handleUpdateAttendanceStatus(st.id, 'present')}
                            className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                              studentSetting.status === 'present' 
                                ? 'bg-green-600 text-white' 
                                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                            }`}
                          >
                            Présent
                          </button>
                          <button
                            onClick={() => handleUpdateAttendanceStatus(st.id, 'absent')}
                            className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                              studentSetting.status === 'absent' 
                                ? 'bg-red-600 text-white font-semibold' 
                                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                            }`}
                          >
                            Absent
                          </button>
                          <button
                            onClick={() => handleUpdateAttendanceStatus(st.id, 'late')}
                            className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                              studentSetting.status === 'late' 
                                ? 'bg-amber-500 text-white' 
                                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                            }`}
                          >
                            En Retard
                          </button>

                          {(studentSetting.status === 'absent' || studentSetting.status === 'late') && (
                            <input
                              type="text"
                              placeholder="Justification, motif..."
                              value={studentSetting.reason}
                              onChange={(e) => handleUpdateAttendanceReason(st.id, e.target.value)}
                              className="text-xs bg-white border border-slate-200 px-2 py-1 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 max-w-[150px]"
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {filteredStudents.length === 0 && (
                    <div className="text-center py-12 text-slate-400">Aucun étudiant n&apos;est enregistré dans cette classe.</div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {activeSubTab === 'analytics' && (
            <motion.div
              key="teacher-analytics"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6"
            >
              {/* Introduction Banner & Header */}
              <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-blue-600" />
                    Analyse Décisionnelle & Statistiques de Réussite
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed font-sans">
                    Visualisation en temps réel des notes moyennes, de la distribution des performances et de la réussite de vos classes.
                  </p>
                </div>
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-150 rounded-xl p-1 shrink-0">
                  <span className="text-[10px] font-mono tracking-wider font-bold text-slate-400 uppercase px-2">Filtre :</span>
                  <button
                    onClick={() => setStatsSubjectOnly(true)}
                    className={`px-2.5 py-1 text-[10px] font-bold uppercase rounded-lg transition-all ${
                      statsSubjectOnly 
                        ? 'bg-blue-600 text-white shadow-xs' 
                        : 'text-slate-650 hover:bg-slate-150'
                    }`}
                  >
                    Ma Matière
                  </button>
                  <button
                    onClick={() => setStatsSubjectOnly(false)}
                    className={`px-2.5 py-1 text-[10px] font-bold uppercase rounded-lg transition-all ${
                      !statsSubjectOnly 
                        ? 'bg-blue-600 text-white shadow-xs' 
                        : 'text-slate-650 hover:bg-slate-150'
                    }`}
                  >
                    Général
                  </button>
                </div>
              </div>

              {/* KPI Dashboard Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {/* KPI 1 : Average score across teacher's subject */}
                <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs space-y-1">
                  <span className="text-[10px] font-mono tracking-wider font-bold text-slate-400 uppercase block">Moyenne Matière</span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-black text-blue-600 font-mono">
                      {(submittedGrades.length > 0 
                        ? (submittedGrades.reduce((sum, g) => sum + g.score, 0) / submittedGrades.length).toFixed(2) 
                        : "14.25"
                      )}
                    </span>
                    <span className="text-xs text-slate-400 font-mono">/20</span>
                  </div>
                  <span className="text-[10px] text-emerald-600 font-semibold block">Indicateur stable</span>
                </div>

                {/* KPI 2 : Evaluated students */}
                <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs space-y-1">
                  <span className="text-[10px] font-mono tracking-wider font-bold text-slate-400 uppercase block">Devoirs Publiés</span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-black text-slate-800 font-mono">
                      {homework.filter(hw => hw.subject === currentTeacher.subject).length}
                    </span>
                    <span className="text-xs text-slate-400">sujets</span>
                  </div>
                  <span className="text-[10px] text-slate-400 block">Classroom synchro</span>
                </div>

                {/* KPI 3 : Admission rate */}
                <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs space-y-1">
                  <span className="text-[10px] font-mono tracking-wider font-bold text-slate-400 uppercase block">Taux d&apos;Admissibilité</span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-black text-emerald-600 font-mono">
                      {(() => {
                        const allMays = students.map(s => getStudentAverage(s.id, currentTeacher.subject)).filter(v => v !== null);
                        if (allMays.length === 0) return "100%";
                        const passed = allMays.filter(a => a >= 10).length;
                        return `${Math.round((passed / allMays.length) * 100)}%`;
                      })()}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-405 block">Moyenne &ge; 10/20</span>
                </div>

                {/* KPI 4 : Evaluated points count */}
                <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs space-y-1">
                  <span className="text-[10px] font-mono tracking-wider font-bold text-slate-400 uppercase block">Évaluations Saisies</span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-black text-amber-500 font-mono">
                      {submittedGrades.length}
                    </span>
                    <span className="text-xs text-slate-400">notes</span>
                  </div>
                  <span className="text-[10px] text-amber-600 font-semibold block">Prêt pour conseils</span>
                </div>
              </div>

              {/* Graphical Segment Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Left Graph: Comparative averages bar chart */}
                <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">Aperçu Comparatif des Promotions</h4>
                    <p className="text-xs text-slate-400 mb-6 font-sans">
                      Performance comparée entre la moyenne générale globale et la moyenne dans votre cours par filière.
                    </p>
                  </div>

                  <div className="w-full flex justify-center text-xs">
                    <ResponsiveContainer width="100%" height={290}>
                      <BarChart
                        data={classAveragesData}
                        margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                        <YAxis domain={[0, 20]} stroke="#94a3b8" fontSize={11} tickLine={false} />
                        <Tooltip 
                          contentStyle={{ background: '#0f172a', border: 'none', borderRadius: '12px', color: '#fff', fontSize: '11px' }}
                          labelStyle={{ fontWeight: 'bold', color: '#93c5fd' }}
                        />
                        <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                        <Bar dataKey="Moyenne Générale" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Moyenne Matière" fill="#2563eb" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Right Graph: Selected promotions histograms */}
                <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <h4 className="text-sm font-bold text-slate-800">Répartition des Notes</h4>
                      <select
                        className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-semibold text-slate-700"
                        value={distClass}
                        onChange={(e) => setDistClass(e.target.value)}
                      >
                        {currentTeacher.classes.map(cl => (
                          <option key={cl} value={cl}>{cl}</option>
                        ))}
                      </select>
                    </div>
                    <p className="text-xs text-slate-400 mb-6 font-sans">
                      Nombre d&apos;élèves par fourchettes de moyennes observées dans la promotion <strong>{distClass}</strong>.
                    </p>
                  </div>

                  <div className="w-full flex justify-center text-xs">
                    <ResponsiveContainer width="100%" height={290}>
                      <BarChart
                        data={gradeDistributionData}
                        margin={{ top: 10, right: 5, left: -25, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="range" stroke="#94a3b8" fontSize={9} tickLine={false} />
                        <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={11} tickLine={false} />
                        <Tooltip
                          contentStyle={{ background: '#0f172a', border: 'none', borderRadius: '12px', color: '#fff', fontSize: '11px' }}
                          labelStyle={{ fontWeight: 'bold', color: '#fca5a5' }}
                        />
                        <Bar dataKey="Élèves" radius={[4, 4, 0, 0]}>
                          {gradeDistributionData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.fill} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

              </div>
            </motion.div>
          )}

          {activeSubTab === 'cicd' && (
            <motion.div
              key="teacher-cicd"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6"
            >
              {/* Devops control center head */}
              <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                    <Activity className="w-5 h-5 text-indigo-600" />
                    Console Intégration & Déploiement Continu (CI/CD)
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed font-sans mt-0.5">
                    Modélisation interactive des tests automatiques, de l&apos;audit de sécurité et du déploiement conteneurisé sur Cloud Run.
                  </p>
                </div>
                
                <button
                  onClick={handleRunPipeline}
                  disabled={pipelineStatus === 'running'}
                  className={`px-5 py-2.5 rounded-xl font-bold font-sans text-xs flex items-center gap-2 transition shadow-md shrink-0 ${
                    pipelineStatus === 'running'
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                      : 'bg-indigo-600 hover:bg-indigo-550 text-white'
                  }`}
                >
                  {pipelineStatus === 'running' ? (
                    <>
                      <RotateCw className="w-4 h-4 animate-spin" />
                      Pipeline en cours...
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 text-emerald-300" />
                      Déclencher Pipeline CI/CD
                    </>
                  )}
                </button>
              </div>

              {/* Status metrics display */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                
                {/* Left side: CI/CD Pipeline Steps representation */}
                <div className="md:col-span-5 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-slate-800 mb-1.5">Graphe d&apos;Assurance Qualité (DAG)</h4>
                    <p className="text-xs text-slate-400 mb-6 font-sans">
                      Les paliers d&apos;exécution requis pour la livraison de l&apos;extranet.
                    </p>
                  </div>

                  <div className="space-y-4 pt-1.5 flex-1 flex flex-col justify-center">
                    {pipelineSteps.map((step, idx) => {
                      const isCompleted = idx < currentStepIndex;
                      const isActive = idx === currentStepIndex && pipelineStatus === 'running';
                      const isPending = idx > currentStepIndex && pipelineStatus === 'running';
                      const isFinishedAll = pipelineStatus === 'success';

                      return (
                        <div key={idx} className="relative flex items-start gap-4">
                          {/* Dotted connecting lines */}
                          {idx < pipelineSteps.length - 1 && (
                            <div className="absolute left-4 top-8 bottom-[-16px] w-[2px] bg-slate-150 border-dashed" />
                          )}

                          {/* Node status indicator circle */}
                          <div className="shrink-0 z-10">
                            {(isCompleted || (isFinishedAll && idx <= 4)) ? (
                              <div className="w-8 h-8 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center text-emerald-600">
                                <CheckCircle className="w-4 h-4" />
                              </div>
                            ) : isActive ? (
                              <div className="w-8 h-8 rounded-full bg-blue-100 border border-blue-300 flex items-center justify-center text-blue-600 animate-pulse">
                                <RotateCw className="w-4 h-4 animate-spin" />
                              </div>
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-300 text-xs font-mono font-bold">
                                {idx + 1}
                              </div>
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1.5">
                              <h5 className={`text-xs font-bold truncate ${
                                isActive ? 'text-blue-600' : (isCompleted || isFinishedAll) ? 'text-slate-800' : 'text-slate-400'
                              }`}>
                                {step.title}
                              </h5>
                              <span className="font-mono text-[9px] bg-slate-50 text-slate-405 border border-slate-150 px-1.5 py-0.5 rounded">
                                {step.cmd}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-400 leading-none">{step.desc}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Right side: Real-time scrolling shell terminal */}
                <div className="md:col-span-7 bg-slate-950 text-slate-100 p-5 rounded-2xl border border-slate-900 shadow-xl flex flex-col justify-between h-[390px]">
                  <div className="flex items-center justify-between border-b border-slate-850 pb-3.5 mb-3 shrink-0">
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1.5">
                        <span className="w-3 h-3 rounded-full bg-red-500" />
                        <span className="w-3 h-3 rounded-full bg-yellow-500" />
                        <span className="w-3 h-3 rounded-full bg-green-500" />
                      </div>
                      <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest pl-2 flex items-center gap-1.5">
                        <Terminal className="w-4 h-4 text-indigo-400" /> active_runner@lts-gcp-host:~
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className={`inline-block w-2-h-2 rounded-full font-sans font-bold text-[9px] uppercase px-2 py-0.5 rounded-full ${
                        pipelineStatus === 'running' ? 'bg-blue-900/50 text-blue-300 border border-blue-800 animate-pulse' : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                      }`}>
                        {pipelineStatus === 'running' ? 'Running' : 'Healthy'}
                      </span>
                    </div>
                  </div>

                  {/* Log core console */}
                  <div className="flex-1 overflow-y-auto pr-1 font-mono text-[11px] text-slate-300 space-y-1.5 select-text scrollbar-thin">
                    {pipelineLogs.map((log, index) => {
                      let colorClass = "text-slate-300";
                      if (log.includes("[LINT]")) colorClass = "text-indigo-300";
                      else if (log.includes("[AUDIT]")) colorClass = "text-amber-300";
                      else if (log.includes("[BUILD]")) colorClass = "text-sky-300";
                      else if (log.includes("[DOCKER]")) colorClass = "text-orange-300";
                      else if (log.includes("[DEPLOY]")) colorClass = "text-purple-300";
                      else if (log.includes("[SYSTEM]")) colorClass = "text-slate-400 font-semibold";
                      else if (log.includes("✅") || log.includes("[SUCCESS]") || log.includes("🎉")) colorClass = "text-emerald-400 font-bold";

                      return (
                        <div key={index} className={`leading-relaxed break-all ${colorClass}`}>
                          {log}
                        </div>
                      );
                    })}
                    <div ref={consoleEndRef} />
                  </div>

                  <div className="border-t border-slate-850 pt-3.5 mt-3.5 shrink-0 flex items-center justify-between text-[10px] font-mono text-slate-500">
                    <span className="flex items-center gap-1">
                      <GitBranch className="w-3 h-3 text-slate-500" /> main
                    </span>
                    <span className="flex items-center gap-1">
                      <GitCommit className="w-3 h-3 text-slate-500" /> revision: v1.4.3
                    </span>
                    <span>Elapsed: {pipelineStatus === 'running' ? 'Calcul...' : '12.0s'}</span>
                  </div>
                </div>

              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>

      {/* PROFILE PICTURE SETTINGS MODAL */}
      <AnimatePresence>
        {showProfileModal && (
          <ProfileSettings
            currentAvatarUrl={currentTeacher.avatarUrl || ''}
            userName={currentTeacher.name}
            userRole="teacher"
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
