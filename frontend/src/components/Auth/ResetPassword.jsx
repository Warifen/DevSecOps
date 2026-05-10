import { useState, useMemo } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Lock, Eye, EyeOff, ArrowRight, Loader2, ShieldCheck,
  AlertCircle, CheckCircle2, Check,
} from 'lucide-react';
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

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const { resetPassword } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ password: '', confirm: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const score = useMemo(() => strengthScore(form.password), [form.password]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!token) return setError('Lien invalide ou expiré');
    if (form.password !== form.confirm) return setError('Les mots de passe ne correspondent pas');
    if (form.password.length < 8)        return setError('Le mot de passe doit faire 8 caractères minimum');
    setLoading(true);
    try {
      await resetPassword(token, form.password);
      setDone(true);
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      setError(err.response?.data?.error || 'Lien invalide ou expiré');
    } finally { setLoading(false); }
  }

  if (!token) {
    return (
      <PageTransition>
        <div className="min-h-screen flex items-center justify-center px-4">
          <div className="max-w-md w-full glass-strong rounded-3xl p-8 text-center">
            <AlertCircle className="w-12 h-12 text-rose-400 mx-auto mb-4" />
            <h1 className="text-xl font-display font-semibold text-white mb-2">Lien invalide</h1>
            <p className="text-sm text-gray-400 mb-6">
              Ce lien n'est pas valide ou a expiré. Demande un nouveau lien.
            </p>
            <Link to="/forgot-password" className="btn-glow inline-flex">
              Demander un nouveau lien
            </Link>
          </div>
        </div>
      </PageTransition>
    );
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
              <div className="absolute inset-0 bg-emerald-400 rounded-2xl blur-xl opacity-50 animate-pulse-soft" />
              <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center shadow-glow-cyan">
                <ShieldCheck className="w-8 h-8 text-white" strokeWidth={2.2} />
              </div>
            </div>
            <h1 className="mt-5 text-3xl font-display font-bold text-gradient">Nouveau mot de passe</h1>
            <p className="text-gray-400 text-sm mt-1">Choisis un mot de passe fort</p>
          </motion.div>

          <TiltCard className="will-change-transform" maxTilt={6}>
            <div className="glass-strong bordered-glow rounded-3xl p-8">
              {done ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-4"
                >
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center mx-auto mb-4">
                    <CheckCircle2 className="w-9 h-9 text-white" strokeWidth={2.2} />
                  </div>
                  <h2 className="text-xl font-display font-semibold text-white mb-2">Mot de passe mis à jour</h2>
                  <p className="text-sm text-gray-400">Redirection vers la connexion…</p>
                </motion.div>
              ) : (
                <>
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
                      <label className="label">Nouveau mot de passe</label>
                      <div className="relative">
                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                        <input
                          type={showPwd ? 'text' : 'password'} required autoComplete="new-password"
                          value={form.password}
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
                      <label className="label">Confirmer</label>
                      <div className="relative">
                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                        <input
                          type={showPwd ? 'text' : 'password'} required
                          value={form.confirm}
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
                      className="btn-glow w-full py-3 mt-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading
                        ? <><Loader2 className="w-4 h-4 animate-spin" /> Mise à jour…</>
                        : <>Réinitialiser <ArrowRight className="w-4 h-4" /></>}
                    </motion.button>
                  </form>
                </>
              )}
            </div>
          </TiltCard>
        </div>
      </div>
    </PageTransition>
  );
}
