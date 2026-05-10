import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, Mail, Eye, EyeOff, ShieldCheck, ArrowRight, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import PageTransition from '../Layout/PageTransition';
import TiltCard from '../Layout/TiltCard';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Connexion échouée');
    } finally {
      setLoading(false);
    }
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
              <div className="absolute inset-0 bg-accent-500 rounded-2xl blur-xl opacity-50 animate-pulse-soft" />
              <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-accent-500 to-neon-violet flex items-center justify-center shadow-glow">
                <ShieldCheck className="w-8 h-8 text-white" strokeWidth={2.2} />
              </div>
            </div>
            <h1 className="mt-5 text-3xl font-display font-bold text-gradient">Vault</h1>
            <p className="text-gray-400 text-sm mt-1">Le coffre-fort qui t'oublie pas</p>
          </motion.div>

          <TiltCard className="will-change-transform" maxTilt={6}>
            <div className="glass-strong bordered-glow rounded-3xl p-8">
              <div className="mb-6">
                <h2 className="text-xl font-display font-semibold text-white">Connexion</h2>
                <p className="text-sm text-gray-400 mt-1">Accède à ton coffre-fort</p>
              </div>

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
                      type="email" required autoComplete="email"
                      value={form.email}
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
                      type={showPwd ? 'text' : 'password'} required autoComplete="current-password"
                      value={form.password}
                      onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                      className="field pl-10 pr-10" placeholder="••••••••"
                    />
                    <button
                      type="button" onClick={() => setShowPwd(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition"
                      aria-label={showPwd ? 'Masquer' : 'Afficher'}
                    >
                      {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="submit" disabled={loading}
                  className="btn-glow w-full mt-6 py-3 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (<><Loader2 className="w-4 h-4 animate-spin" /> Connexion…</>)
                           : (<>Se connecter <ArrowRight className="w-4 h-4" /></>)}
                </motion.button>
              </form>

              <div className="mt-6 pt-6 border-t border-white/[0.06] text-center text-sm text-gray-400">
                Pas encore de compte ?{' '}
                <Link to="/register" className="text-accent-300 hover:text-accent-100 font-medium transition">
                  Créer un compte
                </Link>
              </div>
            </div>
          </TiltCard>

          <p className="text-center text-xs text-gray-600 mt-6">
            🔐 Chiffrement AES-256-GCM · JWT · TLS 1.3
          </p>
        </div>
      </div>
    </PageTransition>
  );
}
