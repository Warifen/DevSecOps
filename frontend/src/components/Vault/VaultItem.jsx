import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Eye, EyeOff, Copy, Pencil, Trash2, Check,
  Briefcase, Wallet, AtSign, Globe, Sparkles, Tag,
} from 'lucide-react';
import api from '../../services/api';
import TiltCard from '../Layout/TiltCard';

const CATEGORY_META = {
  'général':         { gradient: 'from-slate-500 to-slate-700',  Icon: Tag },
  'travail':         { gradient: 'from-accent-500 to-blue-600',  Icon: Briefcase },
  'banque':          { gradient: 'from-emerald-500 to-teal-600', Icon: Wallet },
  'réseaux sociaux': { gradient: 'from-pink-500 to-rose-600',    Icon: Sparkles },
  'email':           { gradient: 'from-amber-500 to-orange-600', Icon: AtSign },
  'autre':           { gradient: 'from-purple-500 to-indigo-600',Icon: Globe },
};

function siteInitials(name) {
  if (!name) return '??';
  const words = name.trim().split(/\s+/);
  return (words[0][0] + (words[1]?.[0] || words[0][1] || '')).toUpperCase();
}

export default function VaultItem({ entry, onDelete }) {
  const navigate = useNavigate();
  const [revealedPassword, setRevealedPassword] = useState(null);
  const [loadingReveal, setLoadingReveal] = useState(false);
  const [copied, setCopied] = useState(false);

  const meta = CATEGORY_META[entry.category?.toLowerCase()] || CATEGORY_META['général'];
  const { Icon: CategoryIcon, gradient } = meta;

  async function revealPassword() {
    if (revealedPassword) { setRevealedPassword(null); return; }
    setLoadingReveal(true);
    try {
      const { data } = await api.get(`/vault/${entry.id}/password`);
      setRevealedPassword(data.password);
    } catch {
      alert('Impossible de déchiffrer le mot de passe');
    } finally { setLoadingReveal(false); }
  }

  async function copyPassword() {
    try {
      let pwd = revealedPassword;
      if (!pwd) {
        const { data } = await api.get(`/vault/${entry.id}/password`);
        pwd = data.password;
      }
      await navigator.clipboard.writeText(pwd);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* silent */ }
  }

  return (
    <TiltCard maxTilt={4} className="will-change-transform h-full">
      <motion.div
        whileHover={{ y: -4 }}
        transition={{ type: 'spring', stiffness: 300, damping: 22 }}
        className="glass bordered-glow rounded-2xl p-5 h-full flex flex-col gap-4"
      >
        {/* Header */}
        <div className="flex items-start gap-3">
          <div className={`shrink-0 w-12 h-12 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center font-display font-bold text-white shadow-lg`}>
            {siteInitials(entry.site_name)}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-white font-display font-semibold truncate">{entry.site_name}</h3>
            {entry.site_url && (
              <a
                href={entry.site_url} target="_blank" rel="noopener noreferrer"
                className="text-xs text-accent-300 hover:text-accent-200 transition truncate flex items-center gap-1"
              >
                <Globe className="w-3 h-3" />
                <span className="truncate">{entry.site_url.replace(/^https?:\/\//,'')}</span>
              </a>
            )}
          </div>
          <span className={`chip bg-gradient-to-r ${gradient} text-white`}>
            <CategoryIcon className="w-3 h-3" />
            {entry.category}
          </span>
        </div>

        {/* Username */}
        {entry.username && (
          <div className="flex items-center gap-2 text-sm">
            <span className="text-gray-500 text-xs uppercase tracking-wider">User</span>
            <span className="text-gray-200 truncate font-mono text-xs">{entry.username}</span>
          </div>
        )}

        {/* Password row */}
        <div className="flex items-center gap-2">
          <div className="flex-1 min-w-0 bg-black/30 border border-white/[0.06] rounded-lg px-3 py-2">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={revealedPassword ? 'shown' : 'hidden'}
                initial={{ opacity: 0, filter: 'blur(6px)' }}
                animate={{ opacity: 1, filter: 'blur(0px)' }}
                exit={{ opacity: 0, filter: 'blur(6px)' }}
                transition={{ duration: 0.2 }}
                className="block font-mono text-sm text-gray-100 truncate"
              >
                {revealedPassword || '••••••••••••'}
              </motion.span>
            </AnimatePresence>
          </div>
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={revealPassword} disabled={loadingReveal}
            title={revealedPassword ? 'Masquer' : 'Révéler'}
            className="w-9 h-9 rounded-lg bg-white/[0.05] border border-white/[0.06] hover:bg-white/[0.1] text-gray-300 hover:text-white flex items-center justify-center transition"
          >
            {revealedPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={copyPassword}
            title="Copier"
            className="w-9 h-9 rounded-lg bg-white/[0.05] border border-white/[0.06] hover:bg-white/[0.1] text-gray-300 hover:text-white flex items-center justify-center transition relative"
          >
            <AnimatePresence mode="wait" initial={false}>
              {copied ? (
                <motion.span key="ok" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                  <Check className="w-4 h-4 text-emerald-400" />
                </motion.span>
              ) : (
                <motion.span key="cp" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                  <Copy className="w-4 h-4" />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>

        {/* Notes */}
        {entry.notes && (
          <p className="text-gray-500 text-xs italic line-clamp-2">{entry.notes}</p>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-3 mt-auto border-t border-white/[0.06]">
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate(`/edit/${entry.id}`)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-gray-200 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] py-2 rounded-lg transition"
          >
            <Pencil className="w-3.5 h-3.5" /> Modifier
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => onDelete(entry.id, entry.site_name)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 py-2 rounded-lg transition"
          >
            <Trash2 className="w-3.5 h-3.5" /> Supprimer
          </motion.button>
        </div>
      </motion.div>
    </TiltCard>
  );
}
