/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Student, Teacher, ClassInfo, Grade, Announcement } from '../types';
import { 
  Users, 
  GraduationCap, 
  School, 
  Sparkles, 
  Megaphone, 
  UserPlus, 
  Search, 
  Trash2, 
  Plus, 
  TrendingUp,
  FileSpreadsheet,
  Settings,
  Download,
  ClipboardCopy,
  Check,
  Pencil,
  AlertTriangle,
  CheckCircle,
  XCircle
} from 'lucide-react';

interface AdminPortalProps {
  students: Student[];
  teachers: Teacher[];
  classes: ClassInfo[];
  grades: Grade[];
  announcements: Announcement[];
  onAddStudent: (student: Omit<Student, 'id'>) => void;
  onDeleteStudent: (studentId: string) => void;
  onUpdateStudent: (student: Student) => void;
  onAddTeacher: (teacher: Omit<Teacher, 'id'>) => void;
  onDeleteTeacher: (teacherId: string) => void;
  onAddAnnouncement: (ann: Omit<Announcement, 'id'>) => void;
  onDeleteAnnouncement: (annId: string) => void;
}

export default function AdminPortal({
  students,
  teachers,
  classes,
  grades,
  announcements,
  onAddStudent,
  onDeleteStudent,
  onUpdateStudent,
  onAddTeacher,
  onDeleteTeacher,
  onAddAnnouncement,
  onDeleteAnnouncement
}: AdminPortalProps) {
  const [activeTab, setActiveTab] = useState<'roster-students' | 'roster-teachers' | 'bulletins'>('roster-students');

  // Custom Toast and Deletion Dialogue States
  const [deleteConfirm, setDeleteConfirm] = useState<{
    type: 'student' | 'teacher';
    id: string;
    name: string;
    subtext: string;
  } | null>(null);

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'alert' | 'error' } | null>(null);

  const triggerToast = (message: string, type: 'success' | 'alert' | 'error' = 'success') => {
    setToast({ message, type });
    // Keep it prominent and dismiss automatically
    const timer = setTimeout(() => {
      setToast(null);
    }, 4500);
    return () => clearTimeout(timer);
  };

  const handleConfirmDelete = () => {
    if (!deleteConfirm) return;
    const { type, id, name } = deleteConfirm;
    if (type === 'student') {
      onDeleteStudent(id);
      triggerToast(`L'étudiant "${name}" a été définitivement supprimé.`, 'success');
    } else if (type === 'teacher') {
      onDeleteTeacher(id);
      triggerToast(`L'enseignant "${name}" a été définitivement deconnecté de l'établissement.`, 'success');
    }
    setDeleteConfirm(null);
  };

  // Search filter states
  const [studentSearch, setStudentSearch] = useState('');
  const [teacherSearch, setTeacherSearch] = useState('');

  // Add student form state
  const [nsName, setNsName] = useState('');
  const [nsEmail, setNsEmail] = useState('');
  const [nsClassId, setNsClassId] = useState(classes[0]?.id || '');
  const [nsParent, setNsParent] = useState('');
  const [nsBirth, setNsBirth] = useState('');

  // Edit student modal states
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [esName, setEsName] = useState('');
  const [esEmail, setEsEmail] = useState('');
  const [esClassId, setEsClassId] = useState('');
  const [esParent, setEsParent] = useState('');
  const [esBirth, setEsBirth] = useState('');
  const [esPassword, setEsPassword] = useState('');

  // Add teacher form state
  const [ntName, setNtName] = useState('');
  const [ntEmail, setNtEmail] = useState('');
  const [ntSubject, setNtSubject] = useState('');
  const [ntClasses, setNtClasses] = useState<string[]>([]);

  // Default login password values
  const [nsPassword, setNsPassword] = useState('genie2026');
  const [ntPassword, setNtPassword] = useState('genie2026');

  // Add announcement form state
  const [naTitle, setNaTitle] = useState('');
  const [naContent, setNaContent] = useState('');
  const [naCategory, setNaCategory] = useState<'info' | 'important' | 'event'>('info');

  // High-level export/archive states
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportFormat, setExportFormat] = useState<'json' | 'text'>('json');
  const [copied, setCopied] = useState(false);

  // Calculate high level metrics
  const totalStudents = students.length;
  const totalTeachers = teachers.length;
  const totalClasses = classes.length;

  // Calcul global average grade
  const validGrades = grades.filter(g => g.score !== undefined);
  const sumWeighted = validGrades.reduce((acc, g) => acc + (g.score * g.weight), 0);
  const sumWeight = validGrades.reduce((acc, g) => acc + g.weight, 0);
  const globalSchoolAverage = sumWeight > 0 ? Number((sumWeighted / sumWeight).toFixed(2)) : 0;

  const triggerDownload = (fileName: string, content: string, contentType: string) => {
    const blob = new Blob([content], { type: contentType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const generateJSONExport = () => {
    const dataToExport = students.map(st => {
      const studentGrades = grades.filter(g => g.studentId === st.id);
      const totalWeight = studentGrades.reduce((acc, g) => acc + g.weight, 0);
      const totalWeightedScores = studentGrades.reduce((acc, g) => acc + (g.score * g.weight), 0);
      const globalAverage = totalWeight > 0 ? Number((totalWeightedScores / totalWeight).toFixed(2)) : null;

      return {
        id: st.id,
        nom: st.name,
        email: st.email,
        classe: st.className,
        date_naissance: st.birthDate,
        contact_responsable: st.parentContact,
        moyenne_generale: globalAverage,
        nombre_evaluations: studentGrades.length,
        notes: studentGrades.map(g => ({
          matiere: g.subject,
          note: g.score,
          coefficient: g.weight,
          trimestre: g.term,
          date: g.date,
          commentaire: g.comments || ""
        }))
      };
    });

    return JSON.stringify(dataToExport, null, 2);
  };

  const generateTextExport = () => {
    let output = `========================================================================\n`;
    output += `             RAPPORT D'ARCHIVAGE DES ÉLÈVES ET NOTES\n`;
    output += `                 LYCÉE SAINT-EXUPÉRY - PARIS\n`;
    output += `                 Généré le : ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')} (heure locale)\n`;
    output += `========================================================================\n\n`;
    output += `Statistiques globales :\n`;
    output += `- Nombre total d'élèves : ${students.length}\n`;
    output += `- Moyenne générale de l'école : ${globalSchoolAverage} / 20\n`;
    output += `- Nombre total de notes enregistrées : ${grades.length}\n`;
    output += `------------------------------------------------------------------------\n\n`;
    
    output += `REGISTRE DÉTAILLÉ DES ÉLÈVES :\n\n`;
    output += `${"NOM DE L'ÉLÈVE".padEnd(25)} ${"CLASSE".padEnd(15)} ${"MOYENNE".padEnd(12)} ${"ÉVALUATIONS".padEnd(12)} EMAIL\n`;
    output += `-`.repeat(85) + `\n`;

    students.forEach(st => {
      const studentGrades = grades.filter(g => g.studentId === st.id);
      const totalWeight = studentGrades.reduce((acc, g) => acc + g.weight, 0);
      const totalWeightedScores = studentGrades.reduce((acc, g) => acc + (g.score * g.weight), 0);
      const globalAverage = totalWeight > 0 ? Number((totalWeightedScores / totalWeight).toFixed(2)) : null;
      
      const avgStr = globalAverage !== null ? `${globalAverage.toFixed(2)}/20` : "Sans note";
      const nameCol = st.name.slice(0, 24).padEnd(25);
      const classCol = st.className.slice(0, 14).padEnd(15);
      const avgCol = avgStr.padEnd(12);
      const countCol = `${studentGrades.length} note(s)`.padEnd(12);
      
      output += `${nameCol} ${classCol} ${avgCol} ${countCol} ${st.email}\n`;
      
      if (studentGrades.length > 0) {
        output += `  ↳ Notes : ` + studentGrades.map(g => `${g.subject}: ${g.score}/20 (Coeff ${g.weight})`).join(', ') + `\n`;
      }
      output += `\n`;
    });

    output += `========================================================================\n`;
    output += `                         FIN DU RAPPORT D'ARCHIVES\n`;
    output += `========================================================================\n`;
    return output;
  };

  const handleDownload = () => {
    if (exportFormat === 'json') {
      const content = generateJSONExport();
      triggerDownload(`archives_eleves_notes_${new Date().toISOString().split('T')[0]}.json`, content, 'application/json');
    } else {
      const content = generateTextExport();
      triggerDownload(`archives_eleves_notes_${new Date().toISOString().split('T')[0]}.txt`, content, 'text/plain;charset=utf-8');
    }
  };

  const handleCopyToClipboard = () => {
    const content = exportFormat === 'json' ? generateJSONExport() : generateTextExport();
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Handles adding student
  const handleSubmitStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nsName || !nsEmail || !nsClassId || !nsBirth) {
      triggerToast("Veuillez remplir les informations obligatoires de l'élève.", "error");
      return;
    }
    const selectedClassObj = classes.find(c => c.id === nsClassId);
    if (!selectedClassObj) return;

    onAddStudent({
      name: nsName,
      email: nsEmail,
      classId: nsClassId,
      className: selectedClassObj.name,
      parentContact: nsParent || 'Non renseigné',
      birthDate: nsBirth,
      password: nsPassword || 'genie2026',
      mustChangePassword: true,
      avatarUrl: `https://images.unsplash.com/photo-${1500000000000 + Math.floor(Math.random() * 500000)}?w=150&auto=format&fit=crop&q=80`
    });

    // Reset fields
    setNsName('');
    setNsEmail('');
    setNsParent('');
    setNsBirth('');
    setNsPassword('genie2026');
    triggerToast(`Élève "${nsName}" inscrit avec succès ! (Mot de passe: ${nsPassword})`, "success");
  };

  const handleStartEditStudent = (st: Student) => {
    setEditingStudent(st);
    setEsName(st.name);
    setEsEmail(st.email);
    setEsClassId(st.classId || '');
    setEsParent(st.parentContact || '');
    setEsBirth(st.birthDate || '');
    setEsPassword(st.password || 'genie2026');
  };

  const handleSaveStudentEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    if (!esName || !esEmail || !esClassId || !esBirth) {
      triggerToast("Veuillez remplir les informations obligatoires de l'élève.", "error");
      return;
    }

    const selectedClassObj = classes.find(c => c.id === esClassId);
    if (!selectedClassObj) return;

    onUpdateStudent({
      ...editingStudent,
      name: esName,
      email: esEmail,
      classId: esClassId,
      className: selectedClassObj.name,
      parentContact: esParent,
      birthDate: esBirth,
      password: esPassword
    });

    setEditingStudent(null);
    triggerToast(`Élève "${esName}" mis à jour avec succès !`, "success");
  };

  // Handles adding teacher
  const handleSubmitTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ntName || !ntEmail || !ntSubject || ntClasses.length === 0) {
      triggerToast("Veuillez remplir les détails de l'enseignant et sélectionner au moins une classe.", "error");
      return;
    }

    onAddTeacher({
      name: ntName,
      email: ntEmail,
      subject: ntSubject,
      classes: ntClasses,
      password: ntPassword || 'genie2026',
      mustChangePassword: true,
      avatarUrl: `https://images.unsplash.com/photo-${1500000000000 + Math.floor(Math.random() * 500000)}?w=150&auto=format&fit=crop&q=80`
    });

    setNtName('');
    setNtEmail('');
    setNtSubject('');
    setNtClasses([]);
    setNtPassword('genie2026');
    triggerToast(`M./Mme "${ntName}" a été enregistré comme nouvel enseignant (Mot de passe: ${ntPassword}) !`, "success");
  };

  // Handles adding announcement
  const handleSubmitAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!naTitle || !naContent) return;

    onAddAnnouncement({
      title: naTitle,
      content: naContent,
      date: new Date().toISOString().split('T')[0],
      author: 'Administration générale',
      category: naCategory
    });

    setNaTitle('');
    setNaContent('');
    triggerToast("L'annonce a été publiée avec succès.", "success");
  };

  const handleToggleClassSelection = (className: string) => {
    if (ntClasses.includes(className)) {
      setNtClasses(prev => prev.filter(c => c !== className));
    } else {
      setNtClasses(prev => [...prev, className]);
    }
  };

  // Filter lists
  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(studentSearch.toLowerCase()) || 
    s.className.toLowerCase().includes(studentSearch.toLowerCase())
  );

  const filteredTeachers = teachers.filter(t => 
    t.name.toLowerCase().includes(teacherSearch.toLowerCase()) || 
    t.subject.toLowerCase().includes(teacherSearch.toLowerCase())
  );

  return (
    <div id="admin-portal-root" className="space-y-8">
      
      {/* SECTION 1: Dynamic KPI Dashboard Widgets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-100 flex items-center justify-between shadow-xs">
          <div className="space-y-1">
            <span className="text-sm font-semibold text-slate-400 block">Effectif Élèves</span>
            <span className="text-3xl font-bold text-slate-800">{totalStudents}</span>
            <span className="text-xs text-blue-500 font-medium block mt-1">Inscrits cette année</span>
          </div>
          <div className="p-3.5 bg-blue-50 text-blue-600 rounded-xl">
            <GraduationCap className="w-8 h-8" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-100 flex items-center justify-between shadow-xs">
          <div className="space-y-1">
            <span className="text-sm font-semibold text-slate-400 block">Corps Enseignant</span>
            <span className="text-3xl font-bold text-slate-800">{totalTeachers}</span>
            <span className="text-xs text-sky-500 font-medium block mt-1">Professeurs actifs</span>
          </div>
          <div className="p-3.5 bg-sky-50 text-sky-600 rounded-xl">
            <Users className="w-8 h-8" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-100 flex items-center justify-between shadow-xs">
          <div className="space-y-1">
            <span className="text-sm font-semibold text-slate-400 block">Classes Actives</span>
            <span className="text-3xl font-bold text-slate-800">{totalClasses}</span>
            <span className="text-xs text-amber-500 font-medium block mt-1">Niveaux scolaires</span>
          </div>
          <div className="p-3.5 bg-amber-50 text-amber-500 rounded-xl">
            <School className="w-8 h-8" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-100 flex items-center justify-between shadow-xs">
          <div className="space-y-1">
            <span className="text-sm font-semibold text-slate-400 block">Moyenne Générale</span>
            <span className="text-3xl font-bold text-slate-800">{globalSchoolAverage} / 20</span>
            <span className="text-xs text-emerald-500 font-medium block mt-1 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> Moyenne du collège
            </span>
          </div>
          <div className="p-3.5 bg-emerald-50 text-emerald-600 rounded-xl">
            <FileSpreadsheet className="w-8 h-8" />
          </div>
        </div>
      </div>

      {/* Navigation menu for admin sections */}
      <div className="bg-white p-2 rounded-2xl border border-slate-100 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setActiveTab('roster-students')}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl transition ${
              activeTab === 'roster-students' 
                ? 'bg-slate-900 text-white' 
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            Élèves ({totalStudents})
          </button>
          <button
            onClick={() => setActiveTab('roster-teachers')}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl transition ${
              activeTab === 'roster-teachers' 
                ? 'bg-slate-900 text-white' 
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Users className="w-4 h-4" />
            Enseignants ({totalTeachers})
          </button>
          <button
            onClick={() => setActiveTab('bulletins')}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl transition ${
              activeTab === 'bulletins' 
                ? 'bg-slate-900 text-white' 
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Megaphone className="w-4 h-4" />
            Panneau d&apos;affichage ({announcements.length})
          </button>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-400 bg-slate-50 border border-slate-100 rounded-xl font-mono">
          <Settings className="w-3.5 h-3.5 text-slate-500 animate-spin-slow" /> Mode Admin Activé
        </div>
      </div>

      {/* View Switcher content with animations */}
      <AnimatePresence mode="wait">
        {activeTab === 'roster-students' && (
          <motion.div
            key="admin-students"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8"
          >
            {/* Student Registration Form column */}
            <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-slate-100 shadow-xs self-start">
              <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-1.5">
                <UserPlus className="w-5 h-5 text-blue-500" />
                Inscrire un nouvel élève
              </h3>
              
              <form onSubmit={handleSubmitStudent} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Nom & Prénom</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Clara Dupont"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700"
                    value={nsName}
                    onChange={(e) => setNsName(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Adresse Email</label>
                  <input
                    type="email"
                    required
                    placeholder="clara.dupont@ecole.fr"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700"
                    value={nsEmail}
                    onChange={(e) => setNsEmail(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Classe d&apos;accueil</label>
                    <select
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 font-medium"
                      value={nsClassId}
                      onChange={(e) => setNsClassId(e.target.value)}
                    >
                      {classes.map(cl => (
                        <option key={cl.id} value={cl.id}>{cl.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Né(e) le</label>
                    <input
                      type="date"
                      required
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 font-mono"
                      value={nsBirth}
                      onChange={(e) => setNsBirth(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5 font-sans">Contact d&apos;urgence (Responsables)</label>
                  <input
                    type="text"
                    placeholder="Mme Dupont (06 12 34 56 78)"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 font-sans"
                    value={nsParent}
                    onChange={(e) => setNsParent(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5 flex justify-between items-center">
                    <span>Mot de passe d&apos;origine</span>
                    <span className="text-[9px] text-blue-600 font-bold bg-blue-50 px-1.5 py-0.5 rounded uppercase font-sans">Changement requis sur login</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="genie2026"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 font-mono"
                    value={nsPassword}
                    onChange={(e) => setNsPassword(e.target.value)}
                  />
                  <p className="text-[10px] text-slate-400 mt-1">L&apos;élève l&apos;utilisera pour sa première connexion avant d&apos;être forcé à le personnaliser.</p>
                </div>

                <button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-2.5 rounded-xl transition shadow-xs"
                >
                  Valider l&apos;inscription
                </button>
              </form>
            </div>

            {/* Students roster details table */}
            <div className="lg:col-span-8 bg-white rounded-2xl p-6 border border-slate-100 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h3 className="font-semibold text-slate-800">Registre des Élèves</h3>
                  <p className="text-xs text-slate-400">Totalité des étudiants enregistrés dans l&apos;établissement.</p>
                </div>
                
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowExportModal(true)}
                    className="flex items-center gap-1.5 px-3 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-xl text-xs font-semibold transition border border-blue-100"
                  >
                    <Download className="w-3.5 h-3.5" /> Exporter les notes
                  </button>
                  {/* Search field */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Chercher un élève ou classe..."
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-755 max-w-[250px]"
                    />
                  </div>
                </div>
              </div>

              {/* Table rendering of students */}
              <div id="student-roster-table" className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-105 text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                      <th className="py-3 px-4 rounded-l-xl">Identité Élève</th>
                      <th className="py-3 px-4">Classe</th>
                      <th className="py-3 px-4">Naissance</th>
                      <th className="py-3 px-4">Responsable légal</th>
                      <th className="py-3 px-4 text-right rounded-r-xl">Action</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs text-slate-700">
                    {filteredStudents.map(st => (
                      <tr key={st.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition">
                        <td className="py-3.5 px-4 flex items-center gap-3">
                          <img 
                            src={st.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'} 
                            alt={st.name} 
                            className="w-10 h-10 rounded-full object-cover border border-slate-200"
                          />
                          <div>
                            <span className="font-semibold text-slate-800 text-sm block">{st.name}</span>
                            <span className="text-[10px] text-slate-400 block font-mono">{st.email}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-1 bg-slate-100 text-slate-700 font-semibold rounded-md font-mono text-[10px]">
                            {st.className}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-500">
                          {new Date(st.birthDate).toLocaleDateString('fr-FR')}
                        </td>
                        <td className="py-3.5 px-4 text-slate-655 font-medium">{st.parentContact}</td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleStartEditStudent(st)}
                              className="p-1 px-2 text-blue-600 hover:bg-blue-50 hover:text-blue-700 rounded-lg transition"
                              title="Modifier l'élève"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteConfirm({
                                  type: 'student',
                                  id: st.id,
                                  name: st.name,
                                  subtext: `Rayer définitivement l'élève ${st.name} de l'école ? Toutes ses notes d'évaluation, son historique d'appel et ses devoirs associés seront complètement supprimés.`
                                });
                              }}
                              className="p-1 px-2.5 text-red-600 hover:bg-red-50 hover:text-red-700 rounded-lg transition"
                              title="Supprimer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredStudents.length === 0 && (
                      <tr>
                        <td colSpan={5} className="text-center py-10 text-slate-400">Aucun élève ne correspond à votre recherche.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* Administration of Teachers Tab */}
        {activeTab === 'roster-teachers' && (
          <motion.div
            key="admin-teachers"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8"
          >
            {/* Adding Teacher Form column */}
            <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-slate-100 shadow-xs self-start">
              <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-1.5">
                <Plus className="w-5 h-5 text-blue-500" />
                Embaucher un Enseignant
              </h3>

              <form onSubmit={handleSubmitTeacher} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Nom & Prénom</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: M. Albert Einstein"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700"
                    value={ntName}
                    onChange={(e) => setNtName(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Adresse Email pro</label>
                  <input
                    type="email"
                    required
                    placeholder="albert.einstein@ecole.fr"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700"
                    value={ntEmail}
                    onChange={(e) => setNtEmail(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Matière enseignée / Discipline</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Philosophie, Sciences Physiques..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700"
                    value={ntSubject}
                    onChange={(e) => setNtSubject(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">Classes Assignées (Min 1)</label>
                  <div className="grid grid-cols-2 gap-2">
                    {classes.map(cl => (
                      <button
                        key={cl.id}
                        type="button"
                        onClick={() => handleToggleClassSelection(cl.name)}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold border text-left transition-all flex items-center justify-between ${
                          ntClasses.includes(cl.name)
                            ? 'bg-blue-50 border-blue-300 text-blue-700'
                            : 'bg-white border-slate-150 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span>{cl.name}</span>
                        {ntClasses.includes(cl.name) && <span className="text-blue-600">✓</span>}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5 flex justify-between items-center">
                    <span>Mot de passe d&apos;origine</span>
                    <span className="text-[9px] text-amber-600 font-bold bg-amber-50 px-1.5 py-0.5 rounded uppercase font-sans">Changement requis</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="lycee2026"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 font-mono"
                    value={ntPassword}
                    onChange={(e) => setNtPassword(e.target.value)}
                  />
                  <p className="text-[10px] text-slate-400 mt-1">L&apos;enseignant l&apos;utilisera pour sa première connexion avant d&apos;être invité à le changer.</p>
                </div>

                <button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-2.5 rounded-xl transition shadow-xs"
                >
                  Ajouter au corps professoral
                </button>
              </form>
            </div>

            {/* List of hired active teachers */}
            <div className="lg:col-span-8 bg-white rounded-2xl p-6 border border-slate-100 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h3 className="font-semibold text-slate-800">Registre des Enseignants</h3>
                  <p className="text-xs text-slate-400">Liste des professeurs et leurs disciplines respectives.</p>
                </div>
                
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Chercher par prof ou matière..."
                    value={teacherSearch}
                    onChange={(e) => setTeacherSearch(e.target.value)}
                    className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-755 max-w-[250px]"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-105 text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                      <th className="py-3 px-4 rounded-l-xl">Professeur</th>
                      <th className="py-3 px-4">Discipline / Matière</th>
                      <th className="py-3 px-4">Classes chargées</th>
                      <th className="py-3 px-4 text-right rounded-r-xl">Action</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs text-slate-700">
                    {filteredTeachers.map(t => (
                      <tr key={t.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition">
                        <td className="py-3.5 px-4 flex items-center gap-3">
                          <img 
                            src={t.avatarUrl || 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&auto=format&fit=crop&q=80'} 
                            alt={t.name} 
                            className="w-10 h-10 rounded-full object-cover border border-slate-200"
                          />
                          <div>
                            <span className="font-semibold text-slate-800 text-sm block">{t.name}</span>
                            <span className="text-[10px] text-slate-400 block font-mono">{t.email}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-1 bg-blue-50 text-blue-700 font-semibold rounded-full text-[10px] uppercase tracking-wider">
                            {t.subject}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap gap-1">
                            {t.classes.map(cl => (
                              <span key={cl} className="px-1.5 py-0.5 bg-slate-100 text-slate-600 hover:bg-slate-200 font-semibold rounded border border-slate-200/50 text-[9px] font-mono">
                                {cl}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteConfirm({
                                type: 'teacher',
                                id: t.id,
                                name: t.name,
                                subtext: `Retirer définitivement ${t.name} du corps professoral ? Son compte d'accès extranet de l'école sera désactivé et ses attributions de cours seront immédiatement libérées.`
                              });
                            }}
                            className="p-1 px-2.5 text-red-600 hover:bg-red-50 hover:text-red-700 rounded-lg transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredTeachers.length === 0 && (
                      <tr>
                        <td colSpan={4} className="text-center py-10 text-slate-400">Aucun enseignant ne correspond à votre recherche.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* Administration Board & Announcements Manage Tab */}
        {activeTab === 'bulletins' && (
          <motion.div
            key="admin-announcements"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8"
          >
            {/* Adding Notice Form column */}
            <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-slate-100 shadow-xs self-start">
              <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-1.5">
                <Megaphone className="w-5 h-5 text-blue-500" />
                Diffuser une annonce officielle
              </h3>

              <form onSubmit={handleSubmitAnnouncement} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Titre de l&apos;actualité</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Alerte Sanitaire ou Calendrier d'Examen..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700"
                    value={naTitle}
                    onChange={(e) => setNaTitle(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Catégorie</label>
                  <select
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700"
                    value={naCategory}
                    onChange={(e) => setNaCategory(e.target.value as any)}
                  >
                    <option value="info">Information Standard (info)</option>
                    <option value="important">Important / Urgence (important)</option>
                    <option value="event">Événement et Activités (event)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Message / Contenu</label>
                  <textarea
                    required
                    placeholder="Rédigez le texte complet de l'annonce devant s'afficher dans l'interface élève."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 h-32"
                    value={naContent}
                    onChange={(e) => setNaContent(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-2.5 rounded-xl transition shadow-xs"
                >
                  Publier l&apos;annonce
                </button>
              </form>
            </div>

            {/* Existing Announcements active board */}
            <div className="lg:col-span-8 bg-white rounded-2xl p-6 border border-slate-100 shadow-xs">
              <h3 className="font-semibold text-slate-800 mb-6 pb-2 border-b border-slate-100">Historique des flash infos publiés</h3>

              <div className="space-y-4">
                {announcements.map(ann => (
                  <div key={ann.id} className="p-4 rounded-xl border border-slate-100 bg-slate-50 flex items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded uppercase tracking-wider ${
                          ann.category === 'important' ? 'bg-red-50 text-red-600 border border-red-100' :
                          ann.category === 'event' ? 'bg-blue-50 text-blue-600 border border-blue-100' :
                          'bg-slate-250 text-slate-700'
                        }`}>
                          {ann.category}
                        </span>
                        <span className="text-[10px] text-slate-400">Publié le {new Date(ann.date).toLocaleDateString('fr-FR')}</span>
                      </div>
                      <h4 className="font-bold text-slate-800 text-sm mt-1">{ann.title}</h4>
                      <p className="text-xs text-slate-600 leading-normal">{ann.content}</p>
                    </div>

                    <button
                      onClick={() => onDeleteAnnouncement(ann.id)}
                      className="p-1 px-2 text-red-600 hover:bg-red-50 hover:text-red-700 rounded transition shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}

                {announcements.length === 0 && (
                  <div className="text-center py-12 text-slate-400">Aucune annonce diffusée pour le moment.</div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* EXPORT ARCHIVE MODAL */}
      <AnimatePresence>
        {showExportModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-neutral-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="bg-white rounded-2xl max-w-3xl w-full p-6 relative overflow-hidden shadow-2xl border border-slate-100 flex flex-col max-h-[85vh]"
            >
              {/* Close button */}
              <button 
                onClick={() => setShowExportModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 font-bold w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-50 transition"
                type="button"
              >
                ✕
              </button>

              <div className="flex items-center gap-2 text-blue-600 mb-2">
                <FileSpreadsheet className="w-5 h-5" />
                <span className="text-xs font-bold uppercase tracking-wider font-mono">Administration / Archive</span>
              </div>

              <h3 className="text-xl font-bold text-slate-800">Exportation & Archivage Scolaire</h3>
              <p className="text-xs text-slate-400 mt-1 mb-4">
                Téléchargez ou copiez le registre exhaustif contenant les identités des élèves et le détail calculé de leurs moyennes globales.
              </p>

              {/* Format options switcher */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <div className="flex bg-slate-50 border border-slate-200/60 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setExportFormat('json')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                      exportFormat === 'json'
                        ? 'bg-white text-slate-800 shadow-xxs font-bold'
                        : 'text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    Format JSON (.json)
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportFormat('text')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                      exportFormat === 'text'
                        ? 'bg-white text-slate-800 shadow-xxs font-bold'
                        : 'text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    Format Rapport Texte (.txt)
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyToClipboard}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200/60 text-slate-600 rounded-xl text-xs font-semibold transition"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Copié !</span>
                      </>
                    ) : (
                      <>
                        <ClipboardCopy className="w-3.5 h-3.5" />
                        <span>Copier</span>
                      </>
                    )}
                  </button>
                  
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold transition shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Télécharger</span>
                  </button>
                </div>
              </div>

              {/* Preview Box */}
              <div className="flex-1 overflow-hidden flex flex-col bg-slate-900 rounded-xl p-4 border border-slate-950 font-mono text-xs text-slate-300">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
                  <span className="text-[10px] uppercase font-bold text-slate-500">Aperçu du fichier :</span>
                  <span className="text-[10px] text-blue-400 font-mono bg-blue-950/40 px-2 py-0.5 rounded">
                    {exportFormat === 'json' ? 'application/json' : 'text/plain'}
                  </span>
                </div>
                <div className="flex-1 overflow-auto max-h-[40vh] select-text font-mono">
                  <pre className="whitespace-pre text-left leading-relaxed font-mono">
                    {exportFormat === 'json' ? generateJSONExport() : generateTextExport()}
                  </pre>
                </div>
              </div>

              {/* Info footer */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex justify-between items-center text-[10px] text-slate-400">
                <span>The Genie School • Espace Extranet Universitaire</span>
                <span className="font-mono">{students.length} élèves • {grades.length} notes</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* STUDENT EDIT MODAL */}
      <AnimatePresence>
        {editingStudent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-neutral-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="bg-white rounded-2xl max-w-md w-full p-6 relative shadow-2xl border border-slate-100 flex flex-col"
            >
              <button 
                onClick={() => setEditingStudent(null)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 font-bold w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-50 transition"
                type="button"
              >
                ✕
              </button>

              <div className="flex items-center gap-2 text-blue-600 mb-2">
                <Pencil className="w-5 h-5" />
                <span className="text-xs font-bold uppercase tracking-wider font-mono">Administration / Édition</span>
              </div>

              <h3 className="text-xl font-bold text-slate-800">Éditer les détails de l&apos;étudiant</h3>
              <p className="text-xs text-slate-400 mt-1 mb-4">
                Modifiez les renseignements fondamentaux, la classe/faculté d&apos;attribution et les contacts légaux de cet élève.
              </p>

              <form onSubmit={handleSaveStudentEdit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Nom & Prénom</label>
                  <input
                    type="text"
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    value={esName}
                    onChange={(e) => setEsName(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Adresse Email</label>
                  <input
                    type="email"
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    value={esEmail}
                    onChange={(e) => setEsEmail(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Classe / Faculté</label>
                    <select
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 font-medium"
                      value={esClassId}
                      onChange={(e) => setEsClassId(e.target.value)}
                    >
                      {classes.map(cl => (
                        <option key={cl.id} value={cl.id}>{cl.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Né(e) le</label>
                    <input
                      type="date"
                      required
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 font-mono"
                      value={esBirth}
                      onChange={(e) => setEsBirth(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Responsable Légal / Urgence</label>
                  <input
                    type="text"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    value={esParent}
                    onChange={(e) => setEsParent(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Mot de passe de connexion</label>
                  <input
                    type="text"
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 font-mono focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    value={esPassword}
                    onChange={(e) => setEsPassword(e.target.value)}
                  />
                </div>

                <div className="flex gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setEditingStudent(null)}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2.5 rounded-xl transition text-xs"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="flex-[2] bg-blue-600 hover:bg-blue-500 text-white font-semibold py-2.5 rounded-xl transition text-xs shadow-md"
                  >
                    Enregistrer les modifications
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DELETE CONFIRMATION INTERACTIVE DIALOGUE BOX */}
      <AnimatePresence>
        {deleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/40 z-[99] flex items-center justify-center p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="bg-white rounded-2xl max-w-md w-full p-6 relative shadow-2xl border border-red-50 flex flex-col"
            >
              <div className="flex items-center gap-3 text-red-600 mb-4">
                <div className="p-2 bg-red-50 rounded-full">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800">Confirmation de suppression</h3>
                  <span className="text-[10px] uppercase font-mono tracking-wider font-bold text-red-500">Action critique de l&apos;extranet</span>
                </div>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed font-sans mb-3">
                Vous vous apprêtez à supprimer définitivement l&apos;entrée de <strong>{deleteConfirm.name}</strong> ({deleteConfirm.type === 'student' ? 'Élève' : 'Enseignant'}).
              </p>
              
              <p className="text-xs text-slate-500 bg-red-50/40 border border-red-100 rounded-xl p-3.5 leading-relaxed font-sans mb-6">
                {deleteConfirm.subtext}
              </p>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2.5 rounded-xl transition text-xs"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="flex-1 bg-red-600 hover:bg-red-500 text-white font-semibold py-2.5 rounded-xl transition text-xs shadow-md"
                >
                  Oui, tout sera fait !
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CUSTOM TOAST SYSTEM FOR NOTIFICATIONS */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-6 right-6 z-[100] max-w-sm bg-slate-900 text-white shadow-2xl rounded-2xl border border-slate-800 p-4 flex items-start gap-3"
          >
            {toast.type === 'success' && <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />}
            {toast.type === 'error' && <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />}
            {toast.type === 'alert' && <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />}
            <div className="flex-1">
              <p className="text-xs font-medium text-slate-100 font-sans leading-relaxed">{toast.message}</p>
            </div>
            <button 
              type="button"
              onClick={() => setToast(null)}
              className="text-slate-400 hover:text-white text-xs font-mono font-bold"
            >
              ✕
            </button>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
