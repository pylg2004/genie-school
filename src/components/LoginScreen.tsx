/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Student, Teacher } from '../types';
import { School, GraduationCap, User, Lock, ArrowRight, UserCheck, KeyRound, AlertCircle } from 'lucide-react';

interface LoginScreenProps {
  students: Student[];
  teachers: Teacher[];
  onLoginSuccess: (role: 'student' | 'teacher' | 'admin', userIdOrEmail: string) => void;
  onChangePassword: (role: 'student' | 'teacher', userId: string, newPassword: string) => void;
}

export default function LoginScreen({ students, teachers, onLoginSuccess, onChangePassword }: LoginScreenProps) {
  const [selectedRoleTab, setSelectedRoleTab] = useState<'student' | 'teacher' | 'admin'>('student');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Classroom-style first connection force reset
  const [passwordChangeUser, setPasswordChangeUser] = useState<{ role: 'student' | 'teacher'; user: Student | Teacher } | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changeError, setChangeError] = useState<string | null>(null);

  // Toggle helper test logins accordion
  const [showHelperList, setShowHelperList] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const typedEmail = emailInput.trim().toLowerCase();

    if (selectedRoleTab === 'student') {
      if (!typedEmail) {
        setErrorMsg('Veuillez renseigner votre adresse email scolaire.');
        return;
      }
      if (!passwordInput) {
        setErrorMsg('Veuillez entrer votre mot de passe de connexion.');
        return;
      }
      const foundStudent = students.find(s => s.email.toLowerCase() === typedEmail);
      if (foundStudent) {
        const storedPassword = foundStudent.password || 'genie2026';
        if (passwordInput === storedPassword) {
          const forceChange = foundStudent.mustChangePassword !== false;
          if (forceChange) {
            setPasswordChangeUser({ role: 'student', user: foundStudent });
            setChangeError(null);
          } else {
            onLoginSuccess('student', foundStudent.id);
          }
        } else {
          setErrorMsg("Identifiant ou mot de passe incorrect.");
        }
      } else {
        setErrorMsg("Identifiant ou mot de passe incorrect.");
      }
    } else if (selectedRoleTab === 'teacher') {
      if (!typedEmail) {
        setErrorMsg('Veuillez renseigner votre adresse email professionnelle.');
        return;
      }
      if (!passwordInput) {
        setErrorMsg('Veuillez entrer votre mot de passe professionnel.');
        return;
      }
      const foundTeacher = teachers.find(t => t.email.toLowerCase() === typedEmail);
      if (foundTeacher) {
        const storedPassword = foundTeacher.password || 'genie2026';
        if (passwordInput === storedPassword) {
          const forceChange = foundTeacher.mustChangePassword !== false;
          if (forceChange) {
            setPasswordChangeUser({ role: 'teacher', user: foundTeacher });
            setChangeError(null);
          } else {
            onLoginSuccess('teacher', foundTeacher.id);
          }
        } else {
          setErrorMsg("Identifiant ou mot de passe incorrect.");
        }
      } else {
        setErrorMsg("Identifiant ou mot de passe incorrect.");
      }
    } else {
      // Admin login logic
      if (!typedEmail) {
        setErrorMsg('Veuillez saisir votre email administrateur.');
        return;
      }
      if (!passwordInput) {
        setErrorMsg('Veuillez entrer votre mot de passe administrateur.');
        return;
      }
      if (passwordInput === 'admin' && (typedEmail === 'admin@ecole.fr' || typedEmail === 'admin' || typedEmail === 'admin@genieschool.edu')) {
        onLoginSuccess('admin', 'admin');
      } else {
        setErrorMsg("Identifiant ou mot de passe incorrect.");
      }
    }
  };

  const handleConfirmPasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    setChangeError(null);

    const pwd = newPassword.trim();
    if (pwd.length < 5) {
      setChangeError('Par mesure de sécurité, votre mot de passe doit contenir au moins 5 caractères.');
      return;
    }

    if (pwd === 'lycee2026') {
      setChangeError('Le nouveau mot de passe doit être différent du mot de passe temporaire par défaut.');
      return;
    }

    if (pwd !== confirmPassword.trim()) {
      setChangeError('La confirmation ne correspond pas au nouveau mot de passe saisi.');
      return;
    }

    // Call the master update handler
    onChangePassword(passwordChangeUser!.role, passwordChangeUser!.user.id, pwd);

    // Save values for immediate sign-in
    const userRole = passwordChangeUser!.role;
    const userId = passwordChangeUser!.user.id;

    // Reset flow states
    setPasswordChangeUser(null);
    setNewPassword('');
    setConfirmPassword('');
    
    // Auto login
    onLoginSuccess(userRole, userId);
  };

  const handleQuickSelectUser = (role: 'student' | 'teacher' | 'admin', email: string, password = '') => {
    setSelectedRoleTab(role);
    setEmailInput(email);
    setPasswordInput(password);
    setErrorMsg(null);
  };

  return (
    <div id="login-screen-root" className="min-h-[80vh] flex items-center justify-center py-10 px-4">
      <div className="max-w-md w-full bg-white rounded-3xl border border-slate-100 shadow-xl overflow-hidden flex flex-col">
        
        {/* LOGO AND BRANDING */}
        <div className="bg-slate-900 p-8 text-center text-white relative">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-600/20 via-transparent to-slate-900 pointer-events-none"></div>
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.4 }}
            className="inline-flex p-4 bg-blue-600 rounded-2xl mx-auto shadow-lg shadow-blue-500/20 border border-blue-400/25 mb-4"
          >
            <School className="w-8 h-8 text-white" />
          </motion.div>
          <h2 className="text-2xl font-bold font-sans tracking-tight">Portail Académique</h2>
          <p className="text-xs text-slate-400 mt-1">The Genie School</p>
        </div>

        {/* CONDITIONALLY RENDER REGULAR LOGIN OR CLASSROOM SÉCURISATION FLOW */}
        <AnimatePresence mode="wait">
          {!passwordChangeUser ? (
            <motion.div
              key="login-form-state"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {/* ROLE TABS */}
              <div className="flex border-b border-slate-100 p-2 bg-slate-50">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRoleTab('student');
                    setEmailInput('');
                    setPasswordInput('');
                    setErrorMsg(null);
                  }}
                  className={`flex-1 py-3 text-xs font-bold rounded-xl transition-all duration-300 flex items-center justify-center gap-1.5 ${
                    selectedRoleTab === 'student'
                      ? 'bg-white text-blue-600 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <GraduationCap className="w-4 h-4" />
                  Élève
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRoleTab('teacher');
                    setEmailInput('');
                    setPasswordInput('');
                    setErrorMsg(null);
                  }}
                  className={`flex-1 py-3 text-xs font-bold rounded-xl transition-all duration-300 flex items-center justify-center gap-1.5 ${
                    selectedRoleTab === 'teacher'
                      ? 'bg-white text-blue-600 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <User className="w-4 h-4" />
                  Professeur
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRoleTab('admin');
                    setEmailInput('');
                    setPasswordInput('');
                    setErrorMsg(null);
                  }}
                  className={`flex-1 py-3 text-xs font-bold rounded-xl transition-all duration-300 flex items-center justify-center gap-1.5 ${
                    selectedRoleTab === 'admin'
                      ? 'bg-white text-blue-600 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <KeyRound className="w-4 h-4" />
                  Admin
                </button>
              </div>

              {/* FORM CONTAINER */}
              <div className="p-6 sm:p-8">
                <form onSubmit={handleLogin} className="space-y-5">
                  {errorMsg && (
                    <div className="p-3.5 bg-red-50 border border-red-100 text-red-700 text-xs rounded-xl flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-500" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {/* EMAIL INPUT */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                      {selectedRoleTab === 'student' ? 'Identifiant Email Élève' : 
                       selectedRoleTab === 'teacher' ? 'Email Académique Enseignant' : 
                       'Identifiant Email Administrateur'}
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        placeholder={selectedRoleTab === 'student' ? 'lucas.dubois@ecole.fr' : 
                                     selectedRoleTab === 'teacher' ? 'jean.dupont@ecole.fr' : 
                                     'admin@ecole.fr'}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white rounded-xl py-3 pl-4 pr-10 text-sm text-slate-800 transition placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                      />
                      <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                        {selectedRoleTab === 'student' ? <GraduationCap className="w-4 h-4" /> : <User className="w-4 h-4" />}
                      </div>
                    </div>
                  </div>

                  {/* PASSWORD INPUT - FOR ALL ROLES */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                      {selectedRoleTab === 'admin' ? 'Mot de passe administrateur' : 'Mot de passe de connexion'}
                    </label>
                    <div className="relative">
                      <input
                        type="password"
                        placeholder={selectedRoleTab === 'admin' ? '••••••••' : 'Saisir votre mot de passe'}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white rounded-xl py-3 pl-4 pr-10 text-sm text-slate-800 transition placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                      />
                      <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                        <Lock className="w-4 h-4" />
                      </div>
                    </div>
                    {selectedRoleTab !== 'admin' && (
                      <p className="text-[10px] text-slate-400 mt-1 font-sans">
                        S&apos;il s&apos;agit de votre première connexion, utilisez le mot de passe temporaire par défaut.
                      </p>
                    )}
                  </div>

                  {/* SUBMIT BUTTON */}
                  <button
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-3.5 rounded-xl transition-all shadow-md shadow-blue-100 flex items-center justify-center gap-2 hover:translate-y-[-1px] active:translate-y-0"
                  >
                    <UserCheck className="w-4.5 h-4.5" />
                    <span>Se connecter à mon espace</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="password-change-state"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="p-6 sm:p-8"
            >
              <div className="text-center mb-6">
                <span className="inline-flex p-3 bg-amber-50 text-amber-600 rounded-xl mb-3 border border-amber-200">
                  <Lock className="w-6 h-6 animate-pulse" />
                </span>
                <h3 className="text-lg font-bold text-slate-800">
                  Sécurisation Obligatoire
                </h3>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                  C&apos;est votre première authentification sur l&apos;Académie. Par mesure de cybersécurité (type Google Classroom), vous devez remplacer votre mot de passe temporaire default par un mot de passe personnel robuste.
                </p>
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 mb-5 text-xs text-slate-650">
                <div className="flex justify-between mb-1">
                  <span>Compte :</span>
                  <strong className="text-slate-800">{passwordChangeUser.user.name}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Rôle d&apos;accès :</span>
                  <span className="font-bold text-blue-600 uppercase tracking-widest text-[10px]">
                    {passwordChangeUser.role === 'student' ? 'Élève' : 'Enseignant'}
                  </span>
                </div>
              </div>

              <form onSubmit={handleConfirmPasswordChange} className="space-y-4">
                {changeError && (
                  <div className="p-3 bg-red-50 border border-red-100 text-red-700 text-xs rounded-xl flex items-start gap-1.5">
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-500" />
                    <span>{changeError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Nouveau mot de passe personnel
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Min. 5 caractères..."
                    className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white rounded-xl py-2.5 px-3 text-sm text-slate-800 focus:outline-none"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Confirmer le nouveau mot de passe
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Confirmez-le à l'identique..."
                    className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white rounded-xl py-2.5 px-3 text-sm text-slate-800 focus:outline-none"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPasswordChangeUser(null);
                      setEmailInput('');
                      setPasswordInput('');
                    }}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3 rounded-xl transition text-xs"
                  >
                    Retour
                  </button>
                  <button
                    type="submit"
                    className="flex-[2] bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl transition text-xs shadow-md shadow-emerald-100 flex items-center justify-center gap-1.5"
                  >
                    <span>Valider & Se connecter</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Helper entries section omitted for security and preference */}
        
      </div>
    </div>
  );
}
