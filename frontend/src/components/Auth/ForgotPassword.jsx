import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, ArrowLeft, ArrowRight, Loader2, MailCheck, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import PageTransition from '../Layout/PageTransition';
import TiltCard from '../Layout/TiltCard';

export default function ForgotPassword() {
  const { forgotPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await forgotPassword(email);
    } catch { /* always show success — no enumeration */ }
    finally {
      setSubmitted(true);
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
              <div className="absolute inset-0 bg-cyan-400 rounded-2xl blur-xl opacity-50 animate-pulse-soft" />
              <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-400 to-accent-500 flex items-center justify-center shadow-glow-cyan">
                <ShieldCheck className="w-8 h-8 text-white" strokeWidth={2.2} />
              </div>
            </div>
            <h1 className="mt-5 text-3xl font-display font-bold text-gradient">Mot de passe oublié</h1>
            <p className="text-gray-400 text-sm mt-1">Pas de souci, on s'en occupe</p>
          </motion.div>

          <TiltCard className="will-change-transform" maxTilt={6}>
            <div className="glass-strong bordered-glow rounded-3xl p-8">
              <Link
                to="/login"
                className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition mb-4"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Retour à la connexion
              </Link>

              {submitted ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-4"
                >
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center mx-auto mb-4">
                    <MailCheck className="w-8 h-8 text-white" strokeWidth={2.2} />
                  </div>
                  <h2 className="text-xl font-display font-semibold text-white mb-2">Vérifie ta boîte mail</h2>
                  <p className="text-sm text-gray-400 leading-relaxed">
                    Si <strong className="text-gray-200">{email}</strong> est associé à un compte, tu vas recevoir un lien
                    de réinitialisation dans quelques instants.
                  </p>
                  <p className="text-xs text-gray-500 mt-4">⏱ Le lien expire dans 1 heure.</p>
                  <Link to="/login" className="btn-ghost mt-6 inline-flex">
                    Retour
                  </Link>
                </motion.div>
              ) : (
                <>
                  <div className="mb-6">
                    <h2 className="text-xl font-display font-semibold text-white">Réinitialiser</h2>
                    <p className="text-sm text-gray-400 mt-1">
                      Saisis ton email et on t'envoie un lien pour choisir un nouveau mot de passe.
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label className="label">Email</label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                        <input
                          type="email" required autoComplete="email"
                          value={email} onChange={e => setEmail(e.target.value)}
                          className="field pl-10" placeholder="toi@exemple.com"
                        />
                      </div>
                    </div>

                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      type="submit" disabled={loading}
                      className="btn-glow w-full py-3 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading
                        ? <><Loader2 className="w-4 h-4 animate-spin" /> Envoi…</>
                        : <>Envoyer le lien <ArrowRight className="w-4 h-4" /></>}
                    </motion.button>
                  </form>
                </>
              )}
            </div>
          </TiltCard>

          <p className="text-center text-xs text-gray-600 mt-6">
            🔐 Lien à usage unique · Expire en 1h
          </p>
        </div>
      </div>
    </PageTransition>
  );
}
