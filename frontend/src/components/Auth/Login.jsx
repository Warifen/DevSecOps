import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Lock, Mail, Eye, EyeOff, ShieldCheck, ArrowRight, AlertCircle,
  Loader2, KeyRound, ArrowLeft, MailCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import PageTransition from '../Layout/PageTransition';
import TiltCard from '../Layout/TiltCard';
import OtpInput from './OtpInput';

export default function Login() {
  const { loginRequestCode, loginVerifyCode } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState('creds'); // 'creds' | 'code'
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [challenge, setChallenge] = useState(null);
  const [code, setCode] = useState('');

  async function handleCredsSubmit(e) {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const ch = await loginRequestCode(form.email, form.password);
      setChallenge(ch);
      setCode('');
      setStep('code');
    } catch (err) {
      setError(err.response?.data?.error || 'Connexion échouée');
    } finally { setLoading(false); }
  }

  async function handleCodeSubmit(submittedCode) {
    setError(''); setLoading(true);
    try {
      await loginVerifyCode(challenge.challengeToken, submittedCode || code, challenge.email);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Code invalide');
      setLoading(false);
    }
  }

  function backToCreds() {
    setStep('creds');
    setChallenge(null);
    setCode('');
    setError('');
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
              <AnimatePresence mode="wait">
                {step === 'creds' ? (
                  <motion.div
                    key="creds"
                    initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.25 }}
                  >
                    <div className="mb-6">
                      <h2 className="text-xl font-display font-semibold text-white">Connexion</h2>
                      <p className="text-sm text-gray-400 mt-1">Étape 1 / 2 — identifiants</p>
                    </div>

                    {error && <ErrorBanner>{error}</ErrorBanner>}

                    <form onSubmit={handleCredsSubmit} className="space-y-4">
                      <FieldEmail value={form.email} onChange={v => setForm(f => ({ ...f, email: v }))} />
                      <FieldPassword
                        value={form.password} onChange={v => setForm(f => ({ ...f, password: v }))}
                        show={showPwd} toggleShow={() => setShowPwd(v => !v)}
                        autoComplete="current-password"
                      />

                      <div className="flex justify-end">
                        <Link to="/forgot-password" className="text-xs text-accent-300 hover:text-accent-100 transition">
                          Mot de passe oublié ?
                        </Link>
                      </div>

                      <motion.button
                        whileTap={{ scale: 0.98 }}
                        type="submit" disabled={loading}
                        className="btn-glow w-full py-3 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {loading
                          ? <><Loader2 className="w-4 h-4 animate-spin" /> Vérification…</>
                          : <>Continuer <ArrowRight className="w-4 h-4" /></>}
                      </motion.button>
                    </form>

                    <div className="mt-6 pt-6 border-t border-white/[0.06] text-center text-sm text-gray-400">
                      Pas encore de compte ?{' '}
                      <Link to="/register" className="text-accent-300 hover:text-accent-100 font-medium transition">
                        Créer un compte
                      </Link>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="code"
                    initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
                    transition={{ duration: 0.25 }}
                  >
                    <button
                      onClick={backToCreds}
                      className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition mb-4"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" /> Retour
                    </button>

                    <div className="flex flex-col items-center text-center mb-6">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-400 to-accent-500 flex items-center justify-center mb-3 shadow-glow-cyan">
                        <MailCheck className="w-6 h-6 text-white" strokeWidth={2.2} />
                      </div>
                      <h2 className="text-xl font-display font-semibold text-white">Vérification 2FA</h2>
                      <p className="text-sm text-gray-400 mt-1">
                        Code envoyé à <strong className="text-gray-200 font-medium">{challenge?.email}</strong>
                      </p>
                    </div>

                    {error && <ErrorBanner>{error}</ErrorBanner>}

                    <form onSubmit={(e) => { e.preventDefault(); handleCodeSubmit(); }} className="space-y-6">
                      <div>
                        <label className="label text-center mb-3">Code à 6 chiffres</label>
                        <OtpInput
                          value={code}
                          onChange={setCode}
                          onComplete={handleCodeSubmit}
                          disabled={loading}
                        />
                        <p className="text-center text-[11px] text-gray-500 mt-3 flex items-center justify-center gap-1">
                          <KeyRound className="w-3 h-3" />
                          Le code expire dans 5 minutes
                        </p>
                      </div>

                      <motion.button
                        whileTap={{ scale: 0.98 }}
                        type="submit" disabled={loading || code.length < 6}
                        className="btn-glow w-full py-3 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {loading
                          ? <><Loader2 className="w-4 h-4 animate-spin" /> Connexion…</>
                          : <>Se connecter <ArrowRight className="w-4 h-4" /></>}
                      </motion.button>
                    </form>

                    <div className="mt-6 pt-6 border-t border-white/[0.06] text-center text-sm text-gray-400">
                      Pas reçu de code ?{' '}
                      <button onClick={backToCreds} className="text-accent-300 hover:text-accent-100 font-medium transition">
                        Recommencer
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </TiltCard>

          <p className="text-center text-xs text-gray-600 mt-6">
            🔐 Chiffrement AES-256-GCM · 2FA · TLS 1.3
          </p>
        </div>
      </div>
    </PageTransition>
  );
}

function ErrorBanner({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
      className="mb-4 flex items-start gap-2.5 bg-rose-500/10 border border-rose-500/30 text-rose-200 px-4 py-3 rounded-xl text-sm"
    >
      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
      <span>{children}</span>
    </motion.div>
  );
}

function FieldEmail({ value, onChange }) {
  return (
    <div>
      <label className="label">Email</label>
      <div className="relative">
        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
        <input
          type="email" required autoComplete="email"
          value={value} onChange={e => onChange(e.target.value)}
          className="field pl-10" placeholder="toi@exemple.com"
        />
      </div>
    </div>
  );
}

function FieldPassword({ value, onChange, show, toggleShow, autoComplete = 'new-password', label = 'Mot de passe maître' }) {
  return (
    <div>
      <label className="label">{label}</label>
      <div className="relative">
        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
        <input
          type={show ? 'text' : 'password'} required autoComplete={autoComplete}
          value={value} onChange={e => onChange(e.target.value)}
          className="field pl-10 pr-10" placeholder="••••••••"
        />
        <button
          type="button" onClick={toggleShow}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition"
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
