/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Camera, X, Save, Sparkles, AlertCircle, Link } from 'lucide-react';

interface ProfileSettingsProps {
  currentAvatarUrl: string;
  userName: string;
  userRole: 'student' | 'teacher';
  onSave: (newUrl: string) => void;
  onClose: () => void;
}

export default function ProfileSettings({
  currentAvatarUrl,
  userName,
  userRole,
  onSave,
  onClose
}: ProfileSettingsProps) {
  const [avatarUrl, setAvatarUrl] = useState(currentAvatarUrl);
  const [previewError, setPreviewError] = useState(false);

  // Ready-to-use premium high-contrast education/academic avatars for rapid visual customisation
  const presetAvatars = [
    { url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80', label: 'Moderne' },
    { url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80', label: 'Classique' },
    { url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80', label: 'Créatif' },
    { url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80', label: 'Sérieux' },
    { url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80', label: 'Prof. A' },
    { url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80', label: 'Prof. B' }
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!avatarUrl.trim()) return;
    onSave(avatarUrl.trim());
  };

  return (
    <div id="profile-settings-overlay" className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-[9999] flex items-center justify-center p-4">
      <motion.div
        id="profile-settings-modal"
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-100 flex flex-col"
      >
        {/* Modal Header */}
        <div className="bg-slate-550 border-b border-slate-100 p-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">Photo de profil</h3>
              <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider font-mono">
                {userRole === 'student' ? 'Espace Étudiant' : 'Corpse Enseignant'} • {userName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 flex-1">
          
          {/* Avatar Live Preview */}
          <div className="flex flex-col items-center justify-center space-y-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest block font-mono">Prévisualisation</span>
            <div className="relative">
              <img
                src={previewError ? 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80' : avatarUrl}
                alt="Profile Preview"
                onError={() => setPreviewError(true)}
                onLoad={() => setPreviewError(false)}
                className="w-28 h-28 rounded-full object-cover ring-4 ring-blue-50 border border-blue-200 shadow-md"
              />
              {previewError && (
                <div className="absolute inset-0 bg-red-50/90 rounded-full flex flex-col items-center justify-center text-center p-2 text-red-600">
                  <AlertCircle className="w-5 h-5 mb-0.5" />
                  <span className="text-[8px] font-bold uppercase leading-none font-sans">Lien invalide</span>
                </div>
              )}
            </div>
            <p className="text-[11px] text-slate-450 text-center leading-relaxed">
              La prévisualisation se mettra automatiquement à jour dès que l&apos;URL d&apos;image sera valide.
            </p>
          </div>

          {/* Preset Suggested Avatars */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Séléctions Rapides (Modèles Recommandés)
            </label>
            <div className="grid grid-cols-6 gap-2">
              {presetAvatars.map((preset, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setAvatarUrl(preset.url);
                    setPreviewError(false);
                  }}
                  className={`relative aspect-square rounded-lg overflow-hidden border-2 transition ${
                    avatarUrl === preset.url ? 'border-blue-600 ring-2 ring-blue-105' : 'border-slate-100 hover:border-slate-300'
                  }`}
                  title={preset.label}
                >
                  <img src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          {/* Image URL Input */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <Link className="w-3.5 h-3.5 text-blue-500" />
              Saisir l&apos;URL de votre photo de profil :
            </label>
            <input
              type="url"
              required
              placeholder="https://images.unsplash.com/photo-..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
              value={avatarUrl}
              onChange={(e) => {
                setAvatarUrl(e.target.value);
                setPreviewError(false);
              }}
            />
            <span className="text-[10px] text-slate-400 leading-none block font-semibold">
              Saisissez l&apos;adresse web d&apos;une image JPG, PNG ou d&apos;un hébergeur d&apos;images.
            </span>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-slate-105 hover:bg-slate-150 text-slate-700 font-semibold py-2.5 rounded-xl transition text-xs"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={previewError}
              className={`flex-1 flex items-center justify-center gap-1.5 font-semibold py-2.5 rounded-xl transition text-xs shadow-md ${
                previewError 
                  ? 'bg-slate-100 text-slate-405 cursor-not-allowed border border-slate-200 shadow-none' 
                  : 'bg-blue-600 hover:bg-blue-550 text-white'
              }`}
            >
              <Save className="w-4 h-4" />
              Mettre à jour
            </button>
          </div>

        </form>
      </motion.div>
    </div>
  );
}
