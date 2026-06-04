/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Student, Teacher, ClassInfo, Grade, Homework, Announcement, AttendanceRecord, ScheduleItem } from '../types';

// Initial default classes for The Genie School (University level faculties)
const defaultClasses: ClassInfo[] = [
  { id: 'c1', name: 'Génie Informatique', room: 'Bâtiment Turing - Amphi A', studentCount: 6 },
  { id: 'c2', name: 'Génie Civil', room: 'Bâtiment Eiffel - Salle 102', studentCount: 6 },
  { id: 'c3', name: 'Génie Électrique', room: 'Bâtiment Tesla - Salle 003', studentCount: 6 },
  { id: 'c4', name: 'Génie Mécanique', room: 'Bâtiment Da Vinci - Amphi C', studentCount: 6 }
];

// Initial default students
const defaultStudents: Student[] = [
  {
    id: 's1',
    name: 'Lucas Dubois',
    email: 'lucas.dubois@genieschool.edu',
    classId: 'c1',
    className: 'Génie Informatique',
    parentContact: 'Mme Isabelle Dubois (06 12 34 56 78)',
    birthDate: '2005-04-12',
    password: 'genie2026',
    mustChangePassword: true,
    avatarUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 's2',
    name: 'Léa Martinez',
    email: 'lea.martinez@genieschool.edu',
    classId: 'c1',
    className: 'Génie Informatique',
    parentContact: 'M. Henri Martinez (06 98 76 54 32)',
    birthDate: '2005-09-25',
    password: 'genie2026',
    mustChangePassword: true,
    avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 's3',
    name: 'Thomas Bernard',
    email: 'thomas.bernard@genieschool.edu',
    classId: 'c3',
    className: 'Génie Électrique',
    parentContact: 'Mme Chantal Bernard (06 23 45 67 89)',
    birthDate: '2004-01-30',
    password: 'genie2026',
    mustChangePassword: true,
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 's4',
    name: 'Emma Petit',
    email: 'emma.petit@genieschool.edu',
    classId: 'c3',
    className: 'Génie Électrique',
    parentContact: 'M. Gérard Petit (07 87 65 43 21)',
    birthDate: '2005-06-15',
    password: 'genie2026',
    mustChangePassword: true,
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 's5',
    name: 'Mathieu Richard',
    email: 'mathieu.richard@genieschool.edu',
    classId: 'c2',
    className: 'Génie Civil',
    parentContact: 'Mme Valérie Richard (06 54 32 10 98)',
    birthDate: '2004-11-03',
    password: 'genie2026',
    mustChangePassword: true,
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 's6',
    name: 'Sarah Durand',
    email: 'sarah.durand@genieschool.edu',
    classId: 'c2',
    className: 'Génie Civil',
    parentContact: 'M. & Mme Durand (06 11 22 33 44)',
    birthDate: '2005-02-18',
    password: 'genie2026',
    mustChangePassword: true,
    avatarUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80'
  }
];

// Initial default teachers for university faculties
const defaultTeachers: Teacher[] = [
  {
    id: 't1',
    name: 'M. Jean Dupont',
    email: 'jean.dupont@genieschool.edu',
    subject: 'Algorithmique & C++',
    classes: ['Génie Informatique', 'Génie Électrique'],
    avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 't2',
    name: 'Mme Marie Curie',
    email: 'marie.curie@genieschool.edu',
    subject: 'Thermodynamique appliquée',
    classes: ['Génie Mécanique', 'Génie Électrique'],
    avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 't3',
    name: 'M. Pierre de Ronsard',
    email: 'pierre.ronsard@genieschool.edu',
    subject: 'Résistance des Matériaux',
    classes: ['Génie Civil'],
    avatarUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 't4',
    name: 'Mme Simone Veil',
    email: 'simone.veil@genieschool.edu',
    subject: 'Éthique de l\'Ingénieur & Innovation',
    classes: ['Génie Informatique', 'Génie Civil', 'Génie Électrique', 'Génie Mécanique'],
    avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80'
  }
];

// Initial default grades
const defaultGrades: Grade[] = [
  // Student s1 - Lucas Dubois (Génie Informatique)
  { id: 'g1', studentId: 's1', studentName: 'Lucas Dubois', subject: 'Algorithmique & C++', score: 15, maxScore: 20, weight: 4, date: '2026-05-15', comments: 'Excellent travail en programmation', term: 'Semestre 1' },
  { id: 'g2', studentId: 's1', studentName: 'Lucas Dubois', subject: 'Algorithmique & C++', score: 18, maxScore: 20, weight: 2, date: '2026-05-28', comments: 'Très bon projet pratique de compilateur', term: 'Semestre 1' },
  { id: 'g3', studentId: 's1', studentName: 'Lucas Dubois', subject: 'Éthique de l\'Ingénieur & Innovation', score: 14.5, maxScore: 20, weight: 3, date: '2026-05-10', comments: 'Bonne compréhension des enjeux éthiques', term: 'Semestre 1' },
  { id: 'g4', studentId: 's1', studentName: 'Lucas Dubois', subject: 'Éthique de l\'Ingénieur & Innovation', score: 12, maxScore: 20, weight: 2, date: '2026-05-18', comments: 'Assez bon exposé', term: 'Semestre 1' },
  
  // Student s2 - Léa Martinez (Génie Informatique)
  { id: 'g5', studentId: 's2', studentName: 'Léa Martinez', subject: 'Algorithmique & C++', score: 12, maxScore: 20, weight: 4, date: '2026-05-15', comments: 'Des efforts constants en programmation orientée objet', term: 'Semestre 1' },
  { id: 'g6', studentId: 's2', studentName: 'Léa Martinez', subject: 'Algorithmique & C++', score: 11, maxScore: 20, weight: 2, date: '2026-05-28', comments: 'Bons algorithmes, attention aux cas limites', term: 'Semestre 1' },
  { id: 'g7', studentId: 's2', studentName: 'Léa Martinez', subject: 'Éthique de l\'Ingénieur & Innovation', score: 16.5, maxScore: 20, weight: 3, date: '2026-05-10', comments: 'Excellente participation aux débats technologiques', term: 'Semestre 1' },
  { id: 'g8', studentId: 's2', studentName: 'Léa Martinez', subject: 'Éthique de l\'Ingénieur & Innovation', score: 15, maxScore: 20, weight: 2, date: '2026-05-18', comments: 'Bonne synthèse de l\'impact environnemental de l\'IA', term: 'Semestre 1' },

  // Student s3 - Thomas Bernard (Génie Électrique)
  { id: 'g9', studentId: 's3', studentName: 'Thomas Bernard', subject: 'Algorithmique & C++', score: 13, maxScore: 20, weight: 2, date: '2026-05-12', comments: 'Bien. Bon décodage de scripts de contrôle', term: 'Semestre 1' },
  { id: 'g10', studentId: 's3', studentName: 'Thomas Bernard', subject: 'Éthique de l\'Ingénieur & Innovation', score: 14, maxScore: 20, weight: 1, date: '2026-05-20', comments: 'Devoir de recherche bien structuré', term: 'Semestre 1' },

  // Student s4 - Emma Petit (Génie Électrique)
  { id: 'g11', studentId: 's4', studentName: 'Emma Petit', subject: 'Algorithmique & C++', score: 17, maxScore: 20, weight: 2, date: '2026-05-12', comments: 'Remarquable. Code optimisé et fluide', term: 'Semestre 1' },
  { id: 'g12', studentId: 's4', studentName: 'Emma Petit', subject: 'Éthique de l\'Ingénieur & Innovation', score: 16, maxScore: 20, weight: 1, date: '2026-05-20', comments: 'Analyse fine des infrastructures énergétiques', term: 'Semestre 1' }
];

// Initial default homework
const defaultHomework: Homework[] = [
  {
    id: 'h1',
    classId: 'c1',
    className: 'Génie Informatique',
    subject: 'Algorithmique & C++',
    title: 'Projet : Implémentation d\'un Arbre B+',
    description: 'Structure de données optimisée de stockage. Rendre le projet fonctionnel avec documentation.',
    dueDate: '2026-06-15'
  },
  {
    id: 'h2',
    classId: 'c1',
    className: 'Génie Informatique',
    subject: 'Éthique de l\'Ingénieur & Innovation',
    title: 'Analyse d\'impact environnemental des centres de données',
    description: 'Rédiger une note de synthèse (3 pages) avec calcul d\'empreinte carbone estimée.',
    dueDate: '2026-06-10'
  },
  {
    id: 'h3',
    classId: 'c3',
    className: 'Génie Électrique',
    subject: 'Thermodynamique appliquée',
    title: 'Étude d\'un cycle frigorifique bi-étagé',
    description: 'Tracer le cycle sur diagramme enthalpique et estimer le coefficient de performance.',
    dueDate: '2526-06-18'
  },
  {
    id: 'h4',
    classId: 'c2',
    className: 'Génie Civil',
    subject: 'Résistance des Matériaux',
    title: 'Flexion simple d\'une poutre en béton armé',
    description: 'Calculer les moments fléchissants et dimensionner les armatures longitudinales.',
    dueDate: '2026-06-20'
  }
];

// Initial default announcements
const defaultAnnouncements: Announcement[] = [
  {
    id: 'a1',
    title: 'Ouverture du pôle Innovation & Incubateur The Genie School',
    content: 'Les étudiants désireux de lancer une start-up peuvent désormais déposer leur dossier avant le 30 juin pour intégrer le nouvel incubateur universitaire sponsorisé par des leaders de la tech.',
    date: '2026-06-03',
    author: 'Direction des Études',
    category: 'info'
  },
  {
    id: 'a2',
    title: 'Forum des Métiers de l\'Ingénieur & Recrutement',
    content: 'Plus de 40 entreprises de haute technologie, de génie civil et de robotique d\'envergure internationale seront présentes dans le bâtiment Da Vinci pour vous recruter en stage ou premier emploi.',
    date: '2026-06-02',
    author: 'Relation Entreprises',
    category: 'event'
  },
  {
    id: 'a3',
    title: 'Session d\'Examens Finaux de Semestre 2',
    content: 'Consultez votre extranet personnel pour obtenir les jours de passages et affectation d\'amphithéâtres. Le port du badge universitaire est obligatoire pour accéder aux salles.',
    date: '2026-06-01',
    author: 'Scolarité Centrale',
    category: 'important'
  }
];

// Initial default attendance
const defaultAttendance: AttendanceRecord[] = [
  { id: 'att1', studentId: 's1', studentName: 'Lucas Dubois', className: 'Génie Informatique', date: '2026-06-02', status: 'present' },
  { id: 'att2', studentId: 's2', studentName: 'Léa Martinez', className: 'Génie Informatique', date: '2026-06-02', status: 'late', reason: 'Retard de RER / Transports' },
  { id: 'att3', studentId: 's3', studentName: 'Thomas Bernard', className: 'Génie Électrique', date: '2026-06-02', status: 'absent', reason: 'Raison de santé documentée' },
  { id: 'att4', studentId: 's4', studentName: 'Emma Petit', className: 'Génie Électrique', date: '2026-06-02', status: 'present' },
];

// Initial default schedules
const defaultSchedules: ScheduleItem[] = [
  // Génie Informatique
  { id: 'sch1', day: 'Lundi', time: '08:00 - 10:00', subject: 'Algorithmique & C++', className: 'Génie Informatique', room: 'Bâtiment Turing - Amphi A' },
  { id: 'sch2', day: 'Lundi', time: '10:00 - 12:00', subject: 'Éthique de l\'Ingénieur & Innovation', className: 'Génie Informatique', room: 'Bâtiment Turing - Amphi A' },
  { id: 'sch3', day: 'Mardi', time: '14:00 - 16:00', subject: 'Algorithmique & C++', className: 'Génie Informatique', room: 'Bâtiment Turing - Amphi A' },
  { id: 'sch4', day: 'Jeudi', time: '08:00 - 10:00', subject: 'Éthique de l\'Ingénieur & Innovation', className: 'Génie Informatique', room: 'Bâtiment Turing - Amphi A' },
  
  // Génie Civil
  { id: 'sch5', day: 'Lundi', time: '14:00 - 16:00', subject: 'Résistance des Matériaux', className: 'Génie Civil', room: 'Bâtiment Eiffel - Salle 102' },
  { id: 'sch6', day: 'Mardi', time: '10:00 - 12:00', subject: 'Éthique de l\'Ingénieur & Innovation', className: 'Génie Civil', room: 'Bâtiment Eiffel - Salle 102' },
  { id: 'sch7', day: 'Mercredi', time: '08:00 - 10:00', subject: 'Résistance des Matériaux', className: 'Génie Civil', room: 'Bâtiment Eiffel - Salle 102' },
  
  // Génie Électrique
  { id: 'sch8', day: 'Jeudi', time: '08:00 - 10:00', subject: 'Algorithmique & C++', className: 'Génie Électrique', room: 'Bâtiment Tesla - Salle 003' },
  { id: 'sch9', day: 'Jeudi', time: '10:00 - 12:00', subject: 'Thermodynamique appliquée', className: 'Génie Électrique', room: 'Bâtiment Tesla - Salle 003' },
  { id: 'sch10', day: 'Vendredi', time: '14:00 - 16:00', subject: 'Éthique de l\'Ingénieur & Innovation', className: 'Génie Électrique', room: 'Bâtiment Tesla - Salle 003' }
];

// Helper functions for state retention
const isBrowser = typeof window !== 'undefined';

function getStoredData<T>(key: string, defaultValue: T): T {
  if (!isBrowser) return defaultValue;
  const stored = localStorage.getItem(key);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      console.error('Failed to parse state for key:', key, e);
    }
  }
  return defaultValue;
}

function setStoredData<T>(key: string, value: T): void {
  if (isBrowser) {
    localStorage.setItem(key, JSON.stringify(value));
  }
}

// Map old high-school entities to university level
const mapClassOrSubject = (val: string): string => {
  if (!val) return val;
  const lower = val.toLowerCase();
  if (lower.includes('ns4')) return 'Génie Informatique';
  if (lower.includes('ns3')) return 'Génie Mécanique';
  if (lower.includes('7ème')) return 'Génie Électrique';
  if (lower.includes('8ème')) return 'Génie Civil';
  if (lower.includes('mathématique')) return 'Algorithmique & C++';
  if (lower.includes('physique')) return 'Thermodynamique appliquée';
  if (lower.includes('français')) return 'Résistance des Matériaux';
  if (lower.includes('histoire')) return 'Éthique de l\'Ingénieur & Innovation';
  return val;
};

// Global functions to read/write state
export const loadAppState = () => {
  const rawClasses = getStoredData<ClassInfo[]>('edu_classes', defaultClasses);
  const rawStudents = getStoredData<Student[]>('edu_students', defaultStudents);
  const rawTeachers = getStoredData<Teacher[]>('edu_teachers', defaultTeachers);
  const rawGrades = getStoredData<Grade[]>('edu_grades', defaultGrades);
  const rawHomework = getStoredData<Homework[]>('edu_homework', defaultHomework);
  const rawAnnouncements = getStoredData<Announcement[]>('edu_announcements', defaultAnnouncements);
  const rawAttendance = getStoredData<AttendanceRecord[]>('edu_attendance', defaultAttendance);
  const rawSchedules = getStoredData<ScheduleItem[]>('edu_schedules', defaultSchedules);

  // Migrate classes
  const loadedClasses = rawClasses.map(c => {
    const updatedName = mapClassOrSubject(c.name);
    // Find matching room from default university rooms
    const defaultCl = defaultClasses.find(dc => dc.id === c.id);
    return {
      ...c,
      name: updatedName,
      room: defaultCl ? defaultCl.room : c.room
    };
  });

  // Migrate students and fill in credentials
  const loadedStudents = rawStudents.map(s => {
    const defaultS = defaultStudents.find(ds => ds.id === s.id);
    return {
      ...s,
      className: mapClassOrSubject(s.className),
      email: s.email.replace('@ecole.fr', '@genieschool.edu'),
      password: s.password || defaultS?.password || 'genie2026',
      mustChangePassword: s.mustChangePassword === undefined ? true : s.mustChangePassword
    };
  });

  // Migrate teachers and credentials
  const loadedTeachers = rawTeachers.map(t => {
    const defaultT = defaultTeachers.find(dt => dt.id === t.id);
    return {
      ...t,
      subject: mapClassOrSubject(t.subject),
      classes: t.classes.map(cl => mapClassOrSubject(cl)),
      email: t.email.replace('@ecole.fr', '@genieschool.edu'),
      password: t.password || defaultT?.password || 'genie2026',
      mustChangePassword: t.mustChangePassword === undefined ? true : t.mustChangePassword
    };
  });

  // Migrate grades
  const loadedGrades = rawGrades.map(g => ({
    ...g,
    subject: mapClassOrSubject(g.subject),
    term: g.term.replace('Trimestre', 'Semestre')
  }));

  // Migrate homework
  const loadedHomework = rawHomework.map(hw => ({
    ...hw,
    className: mapClassOrSubject(hw.className),
    subject: mapClassOrSubject(hw.subject)
  }));

  // Migrate attendance
  const loadedAttendance = rawAttendance.map(att => ({
    ...att,
    className: mapClassOrSubject(att.className)
  }));

  // Migrate schedules
  const loadedSchedules = rawSchedules.map(sch => ({
    ...sch,
    className: mapClassOrSubject(sch.className),
    subject: mapClassOrSubject(sch.subject)
  }));

  return {
    classes: loadedClasses,
    students: loadedStudents,
    teachers: loadedTeachers,
    grades: loadedGrades,
    homework: loadedHomework,
    announcements: rawAnnouncements.length > 0 ? rawAnnouncements : defaultAnnouncements,
    attendance: loadedAttendance,
    schedules: loadedSchedules
  };
};

export const saveAppState = (state: ReturnType<typeof loadAppState>) => {
  setStoredData('edu_classes', state.classes);
  setStoredData('edu_students', state.students);
  setStoredData('edu_teachers', state.teachers);
  setStoredData('edu_grades', state.grades);
  setStoredData('edu_homework', state.homework);
  setStoredData('edu_announcements', state.announcements);
  setStoredData('edu_attendance', state.attendance);
  setStoredData('edu_schedules', state.schedules);
};
