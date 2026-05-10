import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, Mail, Eye, EyeOff, ShieldCheck, ArrowRight, AlertCircle, Loader2, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import PageTransition from '../Layout/PageTransition';
import TiltCard from '../Layout/TiltCard';

function strengthScore(pwd) {
  let s = 0;
  if (pwd.length >= 8) s++;
  if (pwd.length >= 12) s++;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) s++;
  if (/\d/.test(pwd)) s++;
  if (/[^A-Za-z0-9]/.test(pwd)) s++;
  return Math.min(s, 4);
}
const STRENGTH = [
  { label: 'Très faible', color: 'bg-rose-500' },
  { label: 'Faible',      color: 'bg-orange-500' },
  { label: 'Moyen',       color: 'bg-yellow-500' },
  { label: 'Bon',         color: 'bg-emerald-500' },
  { label: 'Excellent',   color: 'bg-cyan-400' },
];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '', confirm: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const score = useMemo(() => strengthScore(form.password), [form.password]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) return setError('Les mots de passe ne correspondent pas');
    if (form.password.length < 8) return setError('Le mot de passe doit contenir au moins 8 caractères');
    setLoading(true);
    try {
      await register(form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || "Échec de l'inscription");
    } finally { setLoading(false); }
  }

  return (
    <PageTransition>
      <div className="min-h-screen flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <motion.div
            initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center mb-8"
          >
            <div className="relative">
              <div className="absolute inset-0 bg-cyan-400 rounded-2xl blur-xl opacity-50 animate-pulse-soft" />
              <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-400 to-accent-500 flex items-center justify-center shadow-glow-cyan">
                <ShieldCheck className="w-8 h-8 text-white" strokeWidth={2.2} />
              </div>
            </div>
            <h1 className="mt-5 text-3xl font-display font-bold text-gradient">Crée ton compte</h1>
            <p className="text-gray-400 text-sm mt-1">Ton coffre-fort personnel, chiffré bout à bout</p>
          </motion.div>

          <TiltCard className="will-change-transform" maxTilt={6}>
            <div className="glass-strong bordered-glow rounded-3xl p-8">
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                  className="mb-4 flex items-start gap-2.5 bg-rose-500/10 border border-rose-500/30 text-rose-200 px-4 py-3 rounded-xl text-sm"
                >
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </motion.div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="label">Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <input
                      type="email" required value={form.email}
                      onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                      className="field pl-10" placeholder="toi@exemple.com"
                    />
                  </div>
                </div>

                <div>
                  <label className="label">Mot de passe maître</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <input
                      type={showPwd ? 'text' : 'password'} required value={form.password}
                      onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                      className="field pl-10 pr-10" placeholder="Minimum 8 caractères"
                    />
                    <button
                      type="button" onClick={() => setShowPwd(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition"
                    >
                      {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {form.password && (
                    <motion.div
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      className="mt-2 flex items-center gap-2"
                    >
                      <div className="flex-1 h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                        <motion.div
                          initial={false}
                          animate={{ width: `${(score / 4) * 100}%` }}
                          transition={{ type: 'spring', stiffness: 220, damping: 22 }}
                          className={`h-full ${STRENGTH[score].color}`}
                        />
                      </div>
                      <span className="text-[11px] text-gray-400 w-20 text-right">{STRENGTH[score].label}</span>
                    </motion.div>
                  )}
                </div>

                <div>
                  <label className="label">Confirmer le mot de passe</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <input
                      type={showPwd ? 'text' : 'password'} required value={form.confirm}
                      onChange={e => setForm(f => ({ ...f, confirm: e.target.value }))}
                      className="field pl-10 pr-10" placeholder="Re-saisir le mot de passe"
                    />
                    {form.confirm && form.confirm === form.password && (
                      <Check className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-400" />
                    )}
                  </div>
                </div>

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="submit" disabled={loading}
                  className="btn-glow w-full mt-6 py-3 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (<><Loader2 className="w-4 h-4 animate-spin" /> Création…</>)
                           : (<>Créer le compte <ArrowRight className="w-4 h-4" /></>)}
                </motion.button>
              </form>

              <div className="mt-6 pt-6 border-t border-white/[0.06] text-center text-sm text-gray-400">
                Déjà un compte ?{' '}
                <Link to="/login" className="text-accent-300 hover:text-accent-100 font-medium transition">
                  Se connecter
                </Link>
              </div>
            </div>
          </TiltCard>

          <p className="text-center text-xs text-gray-600 mt-6">
            🔐 Ton mot de passe maître ne quitte jamais ton appareil en clair
          </p>
        </div>
      </div>
    </PageTransition>
  );
}
