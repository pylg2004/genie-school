import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserRole, Student, Teacher, ClassInfo, Grade, Homework, Announcement, AttendanceRecord } from './types';
import { loadAppState, saveAppState } from './data/mockData';
import StudentPortal from './components/StudentPortal';
import TeacherPortal from './components/TeacherPortal';
import AdminPortal from './components/AdminPortal';
import LoginScreen from './components/LoginScreen';
import { 
  db, 
  authenticateUser, 
  testConnection, 
  seedDatabase, 
  handleFirestoreError, 
  OperationType 
} from './firebase';
import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  getDocs, 
  onSnapshot 
} from "firebase/firestore";
import { 
  School, 
  GraduationCap, 
  Users, 
  ShieldAlert, 
  Clock, 
  User, 
  CheckCircle2, 
  AlertCircle,
  HelpCircle,
  TrendingUp,
  Inbox,
  LogOut,
  Sliders
} from 'lucide-react';

export default function App() {
  const [state, setState] = useState(() => loadAppState());
  const [loading, setLoading] = useState(true);
  
  // Login Session Management
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return localStorage.getItem('edu_is_logged_in') === 'true';
  });
  const [loggedRole, setLoggedRole] = useState<'student' | 'teacher' | 'admin' | null>(() => {
    return (localStorage.getItem('edu_logged_role') as any) || null;
  });
  const [loggedUserId, setLoggedUserId] = useState<string | null>(() => {
    return localStorage.getItem('edu_logged_user_id') || null;
  });

  const [activeRole, setActiveRole] = useState<UserRole>(() => {
    const saved = localStorage.getItem('edu_logged_role');
    if (saved === 'student' || saved === 'teacher' || saved === 'admin') {
      return saved as UserRole;
    }
    return 'student'; // Fallback
  });

  const [currentStudentId, setCurrentStudentId] = useState(() => {
    const savedRole = localStorage.getItem('edu_logged_role');
    const savedId = localStorage.getItem('edu_logged_user_id');
    if (savedRole === 'student' && savedId) {
      return savedId;
    }
    return 's1';
  });

  const [currentTeacherId, setCurrentTeacherId] = useState(() => {
    const savedRole = localStorage.getItem('edu_logged_role');
    const savedId = localStorage.getItem('edu_logged_user_id');
    if (savedRole === 'teacher' && savedId) {
      return savedId;
    }
    return 't1';
  });

  const [currentTime, setCurrentTime] = useState<string>('');
  const [firebaseActive, setFirebaseActive] = useState(false);
  const [firebaseError, setFirebaseError] = useState<string | null>(null);

  // Authentication callbacks
  const handleLoginSuccess = (role: 'student' | 'teacher' | 'admin', userIdOrEmail: string) => {
    localStorage.setItem('edu_is_logged_in', 'true');
    localStorage.setItem('edu_logged_role', role);
    localStorage.setItem('edu_logged_user_id', userIdOrEmail);

    setIsLoggedIn(true);
    setLoggedRole(role);
    setLoggedUserId(userIdOrEmail);
    setActiveRole(role as UserRole);

    if (role === 'student') {
      setCurrentStudentId(userIdOrEmail);
    } else if (role === 'teacher') {
      setCurrentTeacherId(userIdOrEmail);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('edu_is_logged_in');
    localStorage.removeItem('edu_logged_role');
    localStorage.removeItem('edu_logged_user_id');

    setIsLoggedIn(false);
    setLoggedRole(null);
    setLoggedUserId(null);
  };

  const handleChangePassword = async (role: 'student' | 'teacher', userId: string, newPassword: string) => {
    if (role === 'student') {
      const studentObj = state.students.find(s => s.id === userId);
      if (studentObj) {
        const updatedStudent = {
          ...studentObj,
          password: newPassword,
          mustChangePassword: false
        };
        // Local state update
        setState(prev => ({
          ...prev,
          students: prev.students.map(s => s.id === userId ? updatedStudent : s)
        }));
        // Firestore sync
        if (firebaseActive) {
          try {
            await setDoc(doc(db, "students", userId), updatedStudent);
          } catch (err) {
            console.error("Firebase write error:", err);
          }
        }
      }
    } else if (role === 'teacher') {
      const teacherObj = state.teachers.find(t => t.id === userId);
      if (teacherObj) {
        const updatedTeacher = {
          ...teacherObj,
          password: newPassword,
          mustChangePassword: false
        };
        // Local state update
        setState(prev => ({
          ...prev,
          teachers: prev.teachers.map(t => t.id === userId ? updatedTeacher : t)
        }));
        // Firestore sync
        if (firebaseActive) {
          try {
            await setDoc(doc(db, "teachers", userId), updatedTeacher);
          } catch (err) {
            console.error("Firebase write error:", err);
          }
        }
      }
    }
  };

  const handleUpdateAvatar = async (role: 'student' | 'teacher', userId: string, newAvatarUrl: string) => {
    if (role === 'student') {
      const studentObj = state.students.find(s => s.id === userId);
      if (studentObj) {
        const updatedStudent = {
          ...studentObj,
          avatarUrl: newAvatarUrl
        };
        setState(prev => ({
          ...prev,
          students: prev.students.map(s => s.id === userId ? updatedStudent : s)
        }));
        if (firebaseActive) {
          try {
            await setDoc(doc(db, "students", userId), updatedStudent);
          } catch (err) {
            console.error("Firebase student avatar sync error:", err);
          }
        }
      }
    } else if (role === 'teacher') {
      const teacherObj = state.teachers.find(t => t.id === userId);
      if (teacherObj) {
        const updatedTeacher = {
          ...teacherObj,
          avatarUrl: newAvatarUrl
        };
        setState(prev => ({
          ...prev,
          teachers: prev.teachers.map(t => t.id === userId ? updatedTeacher : t)
        }));
        if (firebaseActive) {
          try {
            await setDoc(doc(db, "teachers", userId), updatedTeacher);
          } catch (err) {
            console.error("Firebase teacher avatar sync error:", err);
          }
        }
      }
    }
  };

  // 1. Initialise Firebase connection & real-time sync
  useEffect(() => {
    let active = true;
    const unsubscribes: (() => void)[] = [];

    async function initFirebase() {
      try {
        // Authenticate user anonymously
        await authenticateUser();
        // Verify Firestore connectivity
        await testConnection();

        // Check if we can read/write Firestore
        const querySnapshot = await getDocs(collection(db, "students"));

        if (!active) return;

        if (querySnapshot.empty) {
          console.log("No students found in Firestore. Seeding database with current data...");
          const currentState = loadAppState();
          await seedDatabase(currentState);
        }

        // Setup live onSnapshot listeners for real-time multiplayer updates
        const collections = ["classes", "students", "teachers", "grades", "homework", "announcements", "attendance", "schedules"];
        
        let pendingCollections = collections.length;
        const initialData: any = {};

        collections.forEach(colName => {
          const unsub = onSnapshot(collection(db, colName), (snapshot) => {
            if (!active) return;
            const list: any[] = [];
            snapshot.forEach(docSnap => {
              list.push({ ...docSnap.data() });
            });

            if (pendingCollections > 0) {
              initialData[colName] = list;
              pendingCollections--;
              if (pendingCollections === 0) {
                setState(prev => ({
                  ...prev,
                  ...initialData
                }));
                setFirebaseActive(true);
                setLoading(false);
              }
            } else {
              setState(prev => ({
                ...prev,
                [colName]: list
              }));
            }
          }, (err) => {
            console.error(`onSnapshot error for ${colName}:`, err);
            if (!active) return;
            setFirebaseActive(false);
            setFirebaseError(err instanceof Error ? err.message : String(err));
            setLoading(false);
          });
          unsubscribes.push(unsub);
        });

      } catch (err) {
        console.warn("Firebase failed to initialize, falling back to local storage:", err);
        if (!active) return;
        setFirebaseActive(false);
        setFirebaseError(err instanceof Error ? err.message : String(err));
        setLoading(false);
      }
    }

    initFirebase();

    return () => {
      active = false;
      unsubscribes.forEach(un => un());
    };
  }, []);

  // Update simulation time indicator
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + ' ' + now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000 * 60);
    return () => clearInterval(interval);
  }, []);

  // Sync to local fallback backup as well
  useEffect(() => {
    if (!loading) {
      saveAppState(state);
    }
  }, [state, loading]);

  const currentStudent = state.students.find(s => s.id === currentStudentId) || state.students[0];
  const currentTeacher = state.teachers.find(t => t.id === currentTeacherId) || state.teachers[0];

  // CALLBACK 1: Toggle Homework Completion Status
  const handleToggleHomework = async (homeworkId: string) => {
    if (firebaseActive) {
      const hwObj = state.homework.find(h => h.id === homeworkId);
      if (hwObj) {
        try {
          await setDoc(doc(db, "homework", homeworkId), {
            ...hwObj,
            isCompleted: !hwObj.isCompleted
          }, { merge: true });
        } catch (err) {
          console.error("Firebase write error:", err);
          setState(prev => ({
            ...prev,
            homework: prev.homework.map(hw => 
              hw.id === homeworkId ? { ...hw, isCompleted: !hw.isCompleted } : hw
            )
          }));
        }
      }
    } else {
      setState(prev => ({
        ...prev,
        homework: prev.homework.map(hw => 
          hw.id === homeworkId ? { ...hw, isCompleted: !hw.isCompleted } : hw
        )
      }));
    }
  };

  // CALLBACK 2: Add Grade (Teacher Action)
  const handleAddGrade = async (newGrade: Omit<Grade, 'id'>) => {
    const gradeId = 'g_' + Date.now();
    const freshGrade: Grade = {
      ...newGrade,
      id: gradeId
    };
    if (firebaseActive) {
      try {
        await setDoc(doc(db, "grades", gradeId), freshGrade);
      } catch (err) {
        console.error("Firebase write error:", err);
        setState(prev => ({
          ...prev,
          grades: [freshGrade, ...prev.grades]
        }));
      }
    } else {
      setState(prev => ({
        ...prev,
        grades: [freshGrade, ...prev.grades]
      }));
    }
  };

  // CALLBACK 3: Delete Grade (Teacher Action)
  const handleDeleteGrade = async (gradeId: string) => {
    if (firebaseActive) {
      try {
        await deleteDoc(doc(db, "grades", gradeId));
      } catch (err) {
        console.error("Firebase delete error:", err);
        setState(prev => ({
          ...prev,
          grades: prev.grades.filter(g => g.id !== gradeId)
        }));
      }
    } else {
      setState(prev => ({
        ...prev,
        grades: prev.grades.filter(g => g.id !== gradeId)
      }));
    }
  };

  // CALLBACK 4: Add Homework (Teacher Action)
  const handleAddHomework = async (newHomework: Omit<Homework, 'id'>) => {
    const hwId = 'hw_' + Date.now();
    const freshHW: Homework = {
      ...newHomework,
      id: hwId
    };
    if (firebaseActive) {
      try {
        await setDoc(doc(db, "homework", hwId), freshHW);
      } catch (err) {
        console.error("Firebase write error:", err);
        setState(prev => ({
          ...prev,
          homework: [freshHW, ...prev.homework]
        }));
      }
    } else {
      setState(prev => ({
        ...prev,
        homework: [freshHW, ...prev.homework]
      }));
    }
  };

  // CALLBACK 5: Save Roll Call Attendance (Teacher Action)
  const handleSaveAttendance = async (records: Omit<AttendanceRecord, 'id'>[]) => {
    const dateToday = new Date().toISOString().split('T')[0];
    const freshRecords = records.map(rec => ({ ...rec, id: 'att_' + rec.studentId + '_' + Date.now() }));

    if (firebaseActive) {
      try {
        for (const rec of freshRecords) {
          await setDoc(doc(db, "attendance", rec.id), rec);
        }
      } catch (err) {
        console.error("Firebase write error:", err);
        setState(prev => {
          const cleanAttendance = prev.attendance.filter(att => 
            !(att.date === dateToday && records.some(r => r.studentId === att.studentId))
          );
          return {
            ...prev,
            attendance: [...cleanAttendance, ...freshRecords]
          };
        });
      }
    } else {
      setState(prev => {
        const cleanAttendance = prev.attendance.filter(att => 
          !(att.date === dateToday && records.some(r => r.studentId === att.studentId))
        );
        return {
          ...prev,
          attendance: [...cleanAttendance, ...freshRecords]
        };
      });
    }
  };

  // CALLBACK 6: Register Student (Admin Action)
  const handleAddStudent = async (newStudent: Omit<Student, 'id'>) => {
    const studentId = 's_' + Date.now();
    const freshStudent: Student = {
      ...newStudent,
      id: studentId
    };

    if (firebaseActive) {
      try {
        await setDoc(doc(db, "students", studentId), freshStudent);
        const cl = state.classes.find(c => c.id === newStudent.classId);
        if (cl) {
          await setDoc(doc(db, "classes", cl.id), {
            ...cl,
            studentCount: cl.studentCount + 1
          });
        }
      } catch (err) {
        console.error("Firebase write error:", err);
        setState(prev => {
          const updatedClasses = prev.classes.map(cl => 
            cl.id === newStudent.classId 
              ? { ...cl, studentCount: cl.studentCount + 1 } 
              : cl
          );
          return {
            ...prev,
            students: [...prev.students, freshStudent],
            classes: updatedClasses
          };
        });
      }
    } else {
      setState(prev => {
        const updatedClasses = prev.classes.map(cl => 
          cl.id === newStudent.classId 
            ? { ...cl, studentCount: cl.studentCount + 1 } 
            : cl
        );
        return {
          ...prev,
          students: [...prev.students, freshStudent],
          classes: updatedClasses
        };
      });
    }
  };

  // CALLBACK 6B: Update Student (Admin Action)
  const handleUpdateStudent = async (updatedStudent: Student) => {
    const originalStudent = state.students.find(s => s.id === updatedStudent.id);
    const classChanged = originalStudent && originalStudent.classId !== updatedStudent.classId;

    if (firebaseActive) {
      try {
        await setDoc(doc(db, "students", updatedStudent.id), updatedStudent);
        if (classChanged && originalStudent) {
          // Decrement old class
          const oldCl = state.classes.find(c => c.id === originalStudent.classId);
          if (oldCl) {
            await setDoc(doc(db, "classes", oldCl.id), {
              ...oldCl,
              studentCount: Math.max(0, oldCl.studentCount - 1)
            });
          }
          // Increment new class
          const newCl = state.classes.find(c => c.id === updatedStudent.classId);
          if (newCl) {
            await setDoc(doc(db, "classes", newCl.id), {
              ...newCl,
              studentCount: (newCl.studentCount || 0) + 1
            });
          }
        }
      } catch (err) {
        console.error("Firebase update student error:", err);
      }
    }

    setState(prev => {
      let updatedClasses = prev.classes;
      if (classChanged && originalStudent) {
        updatedClasses = prev.classes.map(cl => {
          if (cl.id === originalStudent.classId) {
            return { ...cl, studentCount: Math.max(0, cl.studentCount - 1) };
          }
          if (cl.id === updatedStudent.classId) {
            return { ...cl, studentCount: (cl.studentCount || 0) + 1 };
          }
          return cl;
        });
      }

      const updatedStudents = prev.students.map(s => 
        s.id === updatedStudent.id ? updatedStudent : s
      );

      const updatedGrades = prev.grades.map(g => 
        g.studentId === updatedStudent.id ? { ...g, studentName: updatedStudent.name } : g
      );

      const updatedAttendance = prev.attendance.map(a => 
        a.studentId === updatedStudent.id ? { ...a, studentName: updatedStudent.name, className: updatedStudent.className } : a
      );

      return {
        ...prev,
        students: updatedStudents,
        classes: updatedClasses,
        grades: updatedGrades,
        attendance: updatedAttendance
      };
    });
  };

  // CALLBACK 7: Exclude Student (Admin Action)
  const handleDeleteStudent = async (studentId: string) => {
    const studentObj = state.students.find(s => s.id === studentId);
    if (!studentObj) return;

    if (firebaseActive) {
      try {
        await deleteDoc(doc(db, "students", studentId));
        const cl = state.classes.find(c => c.id === studentObj.classId);
        if (cl) {
          await setDoc(doc(db, "classes", cl.id), {
            ...cl,
            studentCount: cl.studentCount > 0 ? cl.studentCount - 1 : 0
          });
        }
        const relatedGrades = state.grades.filter(g => g.studentId === studentId);
        for (const rg of relatedGrades) {
          await deleteDoc(doc(db, "grades", rg.id));
        }
        const relatedAtt = state.attendance.filter(at => at.studentId === studentId);
        for (const ra of relatedAtt) {
          await deleteDoc(doc(db, "attendance", ra.id));
        }
      } catch (err) {
        console.error("Firebase delete error:", err);
      }
    }

    // Always update local state immediately so clicking works instantly
    setState(prev => {
      const updatedClasses = prev.classes.map(cl => 
        cl.id === studentObj.classId 
          ? { ...cl, studentCount: cl.studentCount > 0 ? cl.studentCount - 1 : 0 } 
          : cl
      );
      return {
        ...prev,
        students: prev.students.filter(s => s.id !== studentId),
        grades: prev.grades.filter(g => g.studentId !== studentId),
        attendance: prev.attendance.filter(at => at.studentId !== studentId),
        classes: updatedClasses
      };
    });
  };

  // CALLBACK 8: Hire Teacher (Admin Action)
  const handleAddTeacher = async (newTeacher: Omit<Teacher, 'id'>) => {
    const teacherId = 't_' + Date.now();
    const freshTeacher: Teacher = {
      ...newTeacher,
      id: teacherId
    };
    if (firebaseActive) {
      try {
        await setDoc(doc(db, "teachers", teacherId), freshTeacher);
      } catch (err) {
        console.error("Firebase write error:", err);
        setState(prev => ({
          ...prev,
          teachers: [...prev.teachers, freshTeacher]
        }));
        return;
      }
    }
    setState(prev => ({
      ...prev,
      teachers: [...prev.teachers, freshTeacher]
    }));
  };

  // CALLBACK 9: Layoff Teacher (Admin Action)
  const handleDeleteTeacher = async (teacherId: string) => {
    if (firebaseActive) {
      try {
        await deleteDoc(doc(db, "teachers", teacherId));
      } catch (err) {
        console.error("Firebase delete error:", err);
      }
    }

    // Always update local state immediately
    setState(prev => ({
      ...prev,
      teachers: prev.teachers.filter(t => t.id !== teacherId)
    }));
  };

  // CALLBACK 10: Publish News Notice (Admin Action)
  const handleAddAnnouncement = async (newAnn: Omit<Announcement, 'id'>) => {
    const annId = 'ann_' + Date.now();
    const freshAnn: Announcement = {
      ...newAnn,
      id: annId
    };
    if (firebaseActive) {
      try {
        await setDoc(doc(db, "announcements", annId), freshAnn);
      } catch (err) {
        console.error("Firebase write error:", err);
        setState(prev => ({
          ...prev,
          announcements: [freshAnn, ...prev.announcements]
        }));
      }
    } else {
      setState(prev => ({
        ...prev,
        announcements: [freshAnn, ...prev.announcements]
      }));
    }
  };

  // CALLBACK 11: delete Info Notice (Admin Action)
  const handleDeleteAnnouncement = async (annId: string) => {
    if (firebaseActive) {
      try {
        await deleteDoc(doc(db, "announcements", annId));
      } catch (err) {
        console.error("Firebase delete error:", err);
        setState(prev => ({
          ...prev,
          announcements: prev.announcements.filter(a => a.id !== annId)
        }));
      }
    } else {
      setState(prev => ({
        ...prev,
        announcements: prev.announcements.filter(a => a.id !== annId)
      }));
    }
  };

  const handleResetDataToDefaults = async () => {
    if (confirm("Voulez-vous réinitialiser toutes les données de la base de données Firebase aux valeurs d'origine ?")) {
      setLoading(true);
      try {
        const collections = ["classes", "students", "teachers", "grades", "homework", "announcements", "attendance", "schedules"];
        for (const colName of collections) {
          const querySnapshot = await getDocs(collection(db, colName));
          for (const docSnap of querySnapshot.docs) {
            await deleteDoc(doc(db, colName, docSnap.id));
          }
        }

        localStorage.clear();
        const defaultState = {
          classes: [
            { id: 'c1', name: 'Terminale S', room: 'Salle 204', studentCount: 12 },
            { id: 'c2', name: '3ème B', room: 'Salle 102', studentCount: 15 },
            { id: 'c3', name: '6ème A', room: 'Salle 003', studentCount: 18 },
            { id: 'c4', name: '1ère Générale', room: 'Salle 201', studentCount: 10 }
          ],
          students: [
            {
              id: 's1',
              name: 'Lucas Dubois',
              email: 'lucas.dubois@ecole.fr',
              classId: 'c1',
              className: 'Terminale S',
              parentContact: 'M. Dubois (06 12 34 56 78)',
              birthDate: '2008-04-12',
              avatarUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80'
            },
            {
              id: 's2',
              name: 'Léa Martinez',
              email: 'lea.martinez@ecole.fr',
              classId: 'c1',
              className: 'Terminale S',
              parentContact: 'Mme Martinez (06 98 76 54 32)',
              birthDate: '2008-09-25',
              avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80'
            },
            {
              id: 's3',
              name: 'Thomas Bernard',
              email: 'thomas.bernard@ecole.fr',
              classId: 'c3',
              className: '6ème A',
              parentContact: 'M. Bernard (06 23 45 67 89)',
              birthDate: '2014-01-30',
              avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'
            },
            {
              id: 's4',
              name: 'Emma Petit',
              email: 'emma.petit@ecole.fr',
              classId: 'c3',
              className: '6ème A',
              parentContact: 'Mme Petit (06 87 65 43 21)',
              birthDate: '2014-06-15',
              avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80'
            },
            {
              id: 's5',
              name: 'Mathieu Richard',
              email: 'mathieu.richard@ecole.fr',
              classId: 'c2',
              className: '3ème B',
              parentContact: 'M. & Mme Richard (06 54 32 10 98)',
              birthDate: '2011-11-03',
              avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80'
            },
            {
              id: 's6',
              name: 'Sarah Durand',
              email: 'sarah.durand@ecole.fr',
              classId: 'c2',
              className: '3ème B',
              parentContact: 'M. Durand (06 11 22 33 44)',
              birthDate: '2011-02-18',
              avatarUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80'
            }
          ],
          teachers: [
            {
              id: 't1',
              name: 'M. Jean Dupont',
              email: 'jean.dupont@ecole.fr',
              subject: 'Mathématiques',
              classes: ['Terminale S', '3ème B'],
              avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80'
            },
            {
              id: 't2',
              name: 'Mme Marie Curie',
              email: 'marie.curie@ecole.fr',
              subject: 'Physique-Chimie',
              classes: ['Terminale S', '1ère Générale'],
              avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80'
            },
            {
              id: 't3',
              name: 'M. Pierre de Ronsard',
              email: 'pierre.ronsard@ecole.fr',
              subject: 'Français',
              classes: ['3ème B', '6ème A'],
              avatarUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&auto=format&fit=crop&q=80'
            },
            {
              id: 't4',
              name: 'Mme Simone Veil',
              email: 'simone.veil@ecole.fr',
              subject: 'Histoire-Géographie',
              classes: ['Terminale S', '6ème A', '3ème B'],
              avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80'
            }
          ],
          grades: [
            { id: 'g1', studentId: 's1', studentName: 'Lucas Dubois', subject: 'Mathématiques', score: 15, maxScore: 20, weight: 4, date: '2026-05-15', comments: 'Excellent travail en classe', term: 'Trimestre 3' },
            { id: 'g2', studentId: 's1', studentName: 'Lucas Dubois', subject: 'Mathématiques', score: 18, maxScore: 20, weight: 2, date: '2026-05-28', comments: 'Très bon raisonnement logique', term: 'Trimestre 3' },
            { id: 'g3', studentId: 's1', studentName: 'Lucas Dubois', subject: 'Physique-Chimie', score: 14.5, maxScore: 20, weight: 3, date: '2026-05-10', comments: 'Bonne compréhension du cours', term: 'Trimestre 3' },
            { id: 'g4', studentId: 's1', studentName: 'Lucas Dubois', subject: 'Histoire-Géographie', score: 12, maxScore: 20, weight: 2, date: '2026-05-18', comments: 'Assez bien', term: 'Trimestre 3' },
            { id: 'g5', studentId: 's2', studentName: 'Léa Martinez', subject: 'Mathématiques', score: 12, maxScore: 20, weight: 4, date: '2026-05-15', comments: 'Des efforts constants, continuez ainsi', term: 'Trimestre 3' },
            { id: 'g6', studentId: 's2', studentName: 'Léa Martinez', subject: 'Mathématiques', score: 11, maxScore: 20, weight: 2, date: '2026-05-28', comments: 'Résultats perfectibles', term: 'Trimestre 3' },
            { id: 'g7', studentId: 's2', studentName: 'Léa Martinez', subject: 'Physique-Chimie', score: 16.5, maxScore: 20, weight: 3, date: '2026-05-10', comments: 'Très bon investissement en laboratoire', term: 'Trimestre 3' },
            { id: 'g8', studentId: 's2', studentName: 'Léa Martinez', subject: 'Histoire-Géographie', score: 15, maxScore: 20, weight: 2, date: '2026-05-18', comments: 'Bon travail rédactionnel', term: 'Trimestre 3' },
            { id: 'g9', studentId: 's3', studentName: 'Thomas Bernard', subject: 'Français', score: 13, maxScore: 20, weight: 2, date: '2026-05-12', comments: 'Bien. Des progrès en orthographe', term: 'Trimestre 3' },
            { id: 'g10', studentId: 's3', studentName: 'Thomas Bernard', subject: 'Histoire-Géographie', score: 14, maxScore: 20, weight: 1, date: '2026-05-20', comments: 'Leçon bien apprise', term: 'Trimestre 3' },
            { id: 'g11', studentId: 's4', studentName: 'Emma Petit', subject: 'Français', score: 17, maxScore: 20, weight: 2, date: '2026-05-12', comments: 'Remarquable. Style soigné', term: 'Trimestre 3' },
            { id: 'g12', studentId: 's4', studentName: 'Emma Petit', subject: 'Histoire-Géographie', score: 16, maxScore: 20, weight: 1, date: '2026-05-20', comments: 'Très bien structuré', term: 'Trimestre 3' }
          ],
          homework: [
            { id: 'h1', classId: 'c1', className: 'Terminale S', subject: 'Mathématiques', title: 'Exercices Fonctions Logarithmes', description: 'Faire les exercices 5, 8 et 12 de la page 142 de votre manuel.', dueDate: '2026-06-08' },
            { id: 'h2', classId: 'c1', className: 'Terminale S', subject: 'Physique-Chimie', title: 'Préparation du TP d\'Optique', description: 'Lire la fiche technique numéro 4 et répondre aux questions préalables.', dueDate: '2026-06-05' },
            { id: 'h3', classId: 'c3', className: '6ème A', subject: 'Français', title: 'Lecture cursive et résumé', description: 'Finir la lecture du chapître 3 d\'Ulysse et faire un mini-résumé.', dueDate: '2026-06-09' },
            { id: 'h4', classId: 'c2', className: '3ème B', subject: 'Histoire-Géographie', title: 'Synthèse Seconde Guerre Mondiale', description: 'Rédiger une synthèse de deux pages sur les grandes phases du conflit.', dueDate: '2026-06-11' }
          ],
          announcements: [
            { id: 'a1', title: 'Conseil de Classe du 3ème Trimestre', content: 'Les conseils de classe débuteront le lundi 15 juin selon le calendrier affiché. Les délégués de parents et d\'élèves sont invités à collecter les questions.', date: '2026-06-03', author: 'Direction', category: 'important' },
            { id: 'a2', title: 'Fête de fin d\'année scolaire', content: 'Nous avons le plaisir de vous annoncer que la kermesse et le spectacle de fin d\'année se tiendront le samedi 27 juin dans la cour d\'honneur.', date: '2026-06-02', author: 'Administration', category: 'event' },
            { id: 'a3', title: 'Mise en place des nouveaux casiers', content: 'Les élèves de 6ème peuvent désormais retirer les clés de leurs nouveaux casiers auprès de la vie scolaire.', date: '2026-06-01', author: 'Vie Scolaire', category: 'info' }
          ],
          attendance: [
            { id: 'att1', studentId: 's1', studentName: 'Lucas Dubois', className: 'Terminale S', date: '2026-06-02', status: 'present' },
            { id: 'att2', studentId: 's2', studentName: 'Léa Martinez', className: 'Terminale S', date: '2026-06-02', status: 'late', reason: 'Panne de réveil' },
            { id: 'att3', studentId: 's3', studentName: 'Thomas Bernard', className: '6ème A', date: '2026-06-02', status: 'absent', reason: 'Rendez-vous médical dentaire' },
            { id: 'att4', studentId: 's4', studentName: 'Emma Petit', className: '6ème A', date: '2026-06-02', status: 'present' }
          ],
          schedules: [
            { id: 'sch1', day: 'Lundi', time: '08:00 - 10:00', subject: 'Mathématiques', className: 'Terminale S', room: 'Salle 204' },
            { id: 'sch2', day: 'Lundi', time: '10:00 - 12:00', subject: 'Physique-Chimie', className: 'Terminale S', room: 'Salle 204' },
            { id: 'sch3', day: 'Mardi', time: '08:00 - 10:00', subject: 'Histoire-Géographie', className: 'Terminale S', room: 'Salle 204' },
            { id: 'sch4', day: 'Jeudi', time: '14:00 - 16:00', subject: 'Mathématiques', className: 'Terminale S', room: 'Salle 204' },
            { id: 'sch5', day: 'Vendredi', time: '10:00 - 12:00', subject: 'Physique-Chimie', className: 'Terminale S', room: 'Salle 204' },
            { id: 'sch6', day: 'Lundi', time: '14:00 - 16:00', subject: 'Français', className: '6ème A', room: 'Salle 003' },
            { id: 'sch7', day: 'Mardi', time: '10:00 - 12:00', subject: 'Histoire-Géographie', className: '6ème A', room: 'Salle 003' },
            { id: 'sch8', day: 'Mercredi', time: '08:00 - 10:00', subject: 'Français', className: '6ème A', room: 'Salle 003' },
            { id: 'sch9', day: 'Jeudi', time: '08:00 - 10:00', subject: 'Mathématiques', className: '3ème B', room: 'Salle 102' },
            { id: 'sch10', day: 'Jeudi', time: '10:00 - 12:00', subject: 'Français', className: '3ème B', room: 'Salle 102' },
            { id: 'sch11', day: 'Vendredi', time: '14:00 - 16:00', subject: 'Histoire-Géographie', className: '3ème B', room: 'Salle 102' }
          ]
        };
        await seedDatabase(defaultState);
        window.location.reload();
      } catch (err) {
        console.error("Failed to reset database", err);
        setLoading(false);
      }
    }
  };

  if (!isLoggedIn) {
    return (
      <div id="school-manager-app-root" className="min-h-screen bg-slate-50 text-slate-800 antialiased font-sans flex flex-col justify-between">
        {/* Firebase cloud status info banner */}
        <div id="firebase-status-banner" className={`px-4 py-2 border-b text-[12px] flex items-center justify-between gap-3 transition-colors ${
          firebaseActive 
            ? 'bg-emerald-50/70 border-emerald-100 text-emerald-800' 
            : 'bg-amber-50/70 border-amber-100 text-amber-800'
        }`}>
          <div className="flex items-center gap-2 max-w-[85%]">
            <div className={`w-2 h-2 rounded-full animate-pulse shrink-0 ${firebaseActive ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            <span className="font-medium leading-relaxed">
              {firebaseActive ? (
                <>Serveur académique connecté : Données synchronisées.</>
              ) : (
                <><strong>Sauvegarde locale active</strong> : Changements persistés et sécurisés.</>
              )}
            </span>
          </div>
        </div>

        <main className="flex-1 flex items-center justify-center p-4">
          <LoginScreen 
            students={state.students}
            teachers={state.teachers}
            onLoginSuccess={handleLoginSuccess}
            onChangePassword={handleChangePassword}
          />
        </main>

        <footer className="bg-white border-t border-slate-100 py-6 text-center text-xs text-slate-400">
          <p>© 2026 The Genie School — Extranet Universitaire de Gestion. Développé pour des performances et une réactivité maximale.</p>
        </footer>
      </div>
    );
  }

  // Active profile configuration based on logged session
  const currentUserDetail = loggedRole === 'student' 
    ? (state.students.find(s => s.id === loggedUserId) || currentStudent)
    : loggedRole === 'teacher'
    ? (state.teachers.find(t => t.id === loggedUserId) || currentTeacher)
    : null;

  return (
    <div id="school-manager-app-root" className="min-h-screen bg-slate-50 text-slate-800 antialiased font-sans flex flex-col">
      
      {/* 1. TOP SIMULATION BAR (Only visual & switchable if logged user is ADMIN for security bounds) */}
      {loggedRole === 'admin' && (
        <div id="simulated-role-bar" className="bg-slate-900 border-b border-slate-800 text-white py-2 px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="bg-amber-500 text-slate-950 font-bold px-2 py-0.5 rounded text-[10px] uppercase font-mono tracking-wider flex items-center gap-1">
              <Sliders className="w-3.5 h-3.5" />
              Vue Admin - Superviseur Termis
            </div>
            <span className="text-xs text-slate-350">Vous pouvez basculer l&apos;interface de prévisualisation métier pour simuler chaque classe :</span>
          </div>
          
          {/* Role Triggering buttons */}
          <div className="flex items-center gap-1.5 bg-slate-950/80 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveRole('student')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                activeRole === 'student' 
                  ? 'bg-blue-600 text-white shadow-xs' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <GraduationCap className="w-4.5 h-4.5" />
              Espace Élève
            </button>
            
            <button
              onClick={() => setActiveRole('teacher')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                activeRole === 'teacher' 
                  ? 'bg-blue-600 text-white shadow-xs' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <User className="w-4.5 h-4.5" />
              Espace Enseignant
            </button>
            
            <button
              onClick={() => setActiveRole('admin')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                activeRole === 'admin' 
                  ? 'bg-blue-600 text-white shadow-xs' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <School className="w-4.5 h-4.5" />
              Administration
            </button>
          </div>
        </div>
      )}

      {/* Firebase cloud status info banner */}
      <div id="firebase-status-banner" className={`px-4 py-2 border-b text-[12px] flex items-center justify-between gap-3 transition-colors ${
        firebaseActive 
          ? 'bg-emerald-50/70 border-emerald-100 text-emerald-800' 
          : 'bg-amber-50/70 border-amber-100 text-amber-800'
      }`}>
        <div className="flex items-center gap-2 max-w-[85%]">
          <div className={`w-2 h-2 rounded-full animate-pulse shrink-0 ${firebaseActive ? 'bg-emerald-500' : 'bg-amber-500'}`} />
          <span className="font-medium leading-relaxed">
            {firebaseActive ? (
              <>Mode Cloud Firebase Actif: Synchronisation temps réel consolidée.</>
            ) : (
              <>
                <strong>Mode Stockage Local Actif</strong> : changements sauvegardés localement de manière sécurisée.
              </>
            )}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {loggedRole && (
            <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md">
              Session {loggedRole === 'admin' ? 'Administrateur' : loggedRole === 'teacher' ? 'Enseignant' : 'Élève'}
            </span>
          )}
        </div>
      </div>

      {/* 2. SCHOOL HEADER */}
      <header className="bg-white border-b border-slate-200 shadow-xs py-5 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-md shadow-blue-100/50">
              <School className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">The Genie School</h1>
                <span className="bg-blue-50 text-blue-700 text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider">
                  Accès Sécurisé
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">École Universitaire d&apos;Ingénierie & d&apos;Informatique.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {/* User Info & SignOut Action */}
            <div className="bg-slate-50 border border-slate-200/80 px-4 py-2.5 rounded-2xl flex items-center gap-3 shadow-xs">
              <div className="text-left">
                {loggedRole === 'admin' ? (
                  <>
                    <h4 className="text-xs font-bold text-slate-800 leading-none">Administration Générale</h4>
                    <span className="text-[10px] text-emerald-600 font-semibold uppercase tracking-wider">Superviseur École</span>
                  </>
                ) : loggedRole === 'teacher' && currentUserDetail ? (
                  <>
                    <h4 className="text-xs font-bold text-slate-800 leading-none">{(currentUserDetail as Teacher).name}</h4>
                    <span className="text-[10px] text-blue-600 font-semibold uppercase tracking-wider">Enseignant • {(currentUserDetail as Teacher).subject}</span>
                  </>
                ) : loggedRole === 'student' && currentUserDetail ? (
                  <>
                    <h4 className="text-xs font-bold text-slate-800 leading-none">{(currentUserDetail as Student).name}</h4>
                    <span className="text-[10px] text-indigo-600 font-semibold uppercase tracking-wider">Élève • {(currentUserDetail as Student).className}</span>
                  </>
                ) : (
                  <>
                    <h4 className="text-xs font-bold text-slate-800 leading-none">Utilisateur Connecté</h4>
                    <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Visiteur</span>
                  </>
                )}
              </div>

              <div className="h-8 w-px bg-slate-200"></div>

              <button
                onClick={handleLogout}
                className="bg-red-50 hover:bg-red-100 text-red-650 hover:text-red-700 p-2 rounded-xl transition-all duration-200 flex items-center justify-center gap-1 text-xs font-bold"
                type="button"
                title="Se déconnecter"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Quitter</span>
              </button>
            </div>

            <button
              onClick={handleResetDataToDefaults}
              className="text-xs font-semibold text-slate-500 hover:text-red-600 border border-slate-200 hover:border-red-200 bg-slate-50 hover:bg-red-50/50 px-3.5 py-3 rounded-xl transition"
              title="Permet de retrouver les élèves et notes d'origine"
            >
              Réinitialiser
            </button>
          </div>
        </div>
      </header>

      {/* 3. MAIN PORTAL BOX WITH ROUTED SPACE TRANSITIONS */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 md:p-8">
        
        {/* Help Banner if student is empty */}
        {state.students.length === 0 && (
          <div className="bg-red-50 border border-red-150 rounded-2xl p-6 text-red-800 text-sm mb-6 flex items-start gap-4">
            <ShieldAlert className="w-6 h-6 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold">Aucun élève enregistré !</h4>
              <p className="text-xs mt-1">Vous avez supprimé tous les élèves de la liste. Veuillez vous rendre dans l&apos;<strong>Espace Administration</strong> pour s&apos;assurer d&apos;inscrire au moins un nouvel élève, ou cliquez sur <strong>Réinitialiser l&apos;école</strong>.</p>
            </div>
          </div>
        )}

        <AnimatePresence mode="wait">
          {activeRole === 'student' && state.students.length > 0 && (
            <motion.div
              key="student-space"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="space-y-4"
            >
              <div className="flex items-center gap-2 mb-2">
                <GraduationCap className="text-indigo-600 w-5 h-5 animate-pulse" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Espace Scolaire • Consulter ses informations scolaires</h2>
              </div>
              <StudentPortal
                currentStudent={loggedRole === 'student' && currentUserDetail ? (currentUserDetail as Student) : currentStudent}
                students={state.students}
                grades={state.grades}
                homework={state.homework}
                schedules={state.schedules}
                attendance={state.attendance}
                announcements={state.announcements}
                onToggleHomework={handleToggleHomework}
                onSwitchStudent={(id) => setCurrentStudentId(id)}
                hideStudentSwitcher={loggedRole !== 'admin'}
                onUpdateAvatar={(newUrl) => handleUpdateAvatar('student', loggedRole === 'student' && currentUserDetail ? currentUserDetail.id : currentStudent.id, newUrl)}
              />
            </motion.div>
          )}

          {activeRole === 'teacher' && state.teachers.length > 0 && (
            <motion.div
              key="teacher-space"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="space-y-4"
            >
              <div className="flex items-center gap-2 mb-2">
                <User className="text-blue-600 w-5 h-5 animate-pulse" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Espace Enseignant • Transmission des notes & suivi d’assiduité</h2>
              </div>
              <TeacherPortal
                currentTeacher={loggedRole === 'teacher' && currentUserDetail ? (currentUserDetail as Teacher) : currentTeacher}
                teachers={state.teachers}
                students={state.students}
                grades={state.grades}
                homework={state.homework}
                attendance={state.attendance}
                onSwitchTeacher={(id) => setCurrentTeacherId(id)}
                onAddGrade={handleAddGrade}
                onDeleteGrade={handleDeleteGrade}
                onAddHomework={handleAddHomework}
                onSaveAttendance={handleSaveAttendance}
                hideTeacherSwitcher={loggedRole !== 'admin'}
                onUpdateAvatar={(newUrl) => handleUpdateAvatar('teacher', loggedRole === 'teacher' && currentUserDetail ? currentUserDetail.id : currentTeacher.id, newUrl)}
              />
            </motion.div>
          )}

          {activeRole === 'admin' && (
            <motion.div
              key="admin-space"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="space-y-4"
            >
              <div className="flex items-center gap-2 mb-2">
                <School className="text-blue-600 w-5 h-5 animate-pulse" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Supervision Administration Générale • Gestion Globale de l&apos;Établissement</h2>
              </div>
              <AdminPortal
                students={state.students}
                teachers={state.teachers}
                classes={state.classes}
                grades={state.grades}
                announcements={state.announcements}
                onAddStudent={handleAddStudent}
                onDeleteStudent={handleDeleteStudent}
                onUpdateStudent={handleUpdateStudent}
                onAddTeacher={handleAddTeacher}
                onDeleteTeacher={handleDeleteTeacher}
                onAddAnnouncement={handleAddAnnouncement}
                onDeleteAnnouncement={handleDeleteAnnouncement}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* 4. FOOTER */}
      <footer className="bg-white border-t border-slate-100 py-6 text-center text-xs text-slate-400">
        <p>© 2026 The Genie School — Extranet Universitaire de Gestion. Développé pour des performances et une réactivité maximale.</p>
      </footer>

    </div>
  );
}

