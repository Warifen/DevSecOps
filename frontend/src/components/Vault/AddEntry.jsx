import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Globe, User, Lock, Eye, EyeOff, Tag, FileText,
  AlertCircle, Loader2, Save, Sparkles, RefreshCw,
} from 'lucide-react';
import api from '../../services/api';
import Navbar from '../Layout/Navbar';
import PageTransition from '../Layout/PageTransition';

const CATEGORIES = ['général', 'travail', 'banque', 'réseaux sociaux', 'email', 'autre'];

function generatePassword(len = 18) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*-_=+';
  const a = new Uint32Array(len);
  crypto.getRandomValues(a);
  return Array.from(a, n => chars[n % chars.length]).join('');
}

export default function AddEntry() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    site_name: '', site_url: '', username: '',
    password: '', notes: '', category: 'général',
  });
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/vault', form);
      navigate('/');
    } catch (err) {
      const errs = err.response?.data?.errors;
      setError(errs ? errs.map(e => e.msg).join(', ') : 'Erreur lors de la création');
    } finally { setLoading(false); }
  }

  return (
    <PageTransition>
      <div className="min-h-screen">
        <Navbar />
        <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
          <motion.div
            initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3 mb-6"
          >
            <Link to="/" className="btn-ghost px-3 py-2">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <p className="text-xs uppercase tracking-widest text-accent-300">Nouvelle entrée</p>
              <h1 className="text-2xl font-display font-bold text-white">Ajouter au coffre-fort</h1>
            </div>
          </motion.div>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
              className="mb-4 flex items-start gap-2.5 bg-rose-500/10 border border-rose-500/30 text-rose-200 px-4 py-3 rounded-xl text-sm"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}

          <motion.form
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            onSubmit={handleSubmit}
            className="glass-strong bordered-glow rounded-3xl p-6 sm:p-8 space-y-5"
          >
            <Field
              icon={Sparkles} label="Nom du site *"
              value={form.site_name} onChange={set('site_name')}
              required placeholder="Ex: GitHub, Netflix, BNP…"
            />

            <Field
              icon={Globe} label="URL" type="url"
              value={form.site_url} onChange={set('site_url')}
              placeholder="https://exemple.com"
            />

            <Field
              icon={User} label="Identifiant / email"
              value={form.username} onChange={set('username')} autoComplete="off"
              placeholder="utilisateur@exemple.com"
            />

            <div>
              <label className="label">Mot de passe *</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  type={showPwd ? 'text' : 'password'}
                  required autoComplete="new-password"
                  value={form.password} onChange={set('password')}
                  className="field pl-10 pr-24 font-mono"
                  placeholder="Mot de passe à chiffrer"
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setForm(f => ({ ...f, password: generatePassword() }))}
                    className="p-1.5 rounded-lg text-gray-500 hover:text-accent-300 hover:bg-white/[0.05] transition"
                    title="Générer un mot de passe fort"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                  <button
                    type="button" onClick={() => setShowPwd(v => !v)}
                    className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-white/[0.05] transition"
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-1.5 flex items-center gap-1.5">
                <Sparkles className="w-3 h-3" />
                Le bouton ↻ génère un mot de passe fort de 18 caractères
              </p>
            </div>

            <div>
              <label className="label">Catégorie</label>
              <div className="relative">
                <Tag className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
                <select
                  value={form.category} onChange={set('category')}
                  className="field pl-10 appearance-none cursor-pointer"
                >
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="label">Notes</label>
              <div className="relative">
                <FileText className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-500 pointer-events-none" />
                <textarea
                  rows={3} value={form.notes} onChange={set('notes')}
                  className="field pl-10 resize-none"
                  placeholder="Optionnel : code de récupération, indice, etc."
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Link to="/" className="btn-ghost flex-1 py-3">Annuler</Link>
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="submit" disabled={loading}
                className="btn-glow flex-1 py-3 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (<><Loader2 className="w-4 h-4 animate-spin" /> Chiffrement…</>)
                         : (<><Save className="w-4 h-4" /> Enregistrer</>)}
              </motion.button>
            </div>
          </motion.form>
        </main>
      </div>
    </PageTransition>
  );
}

function Field({ icon: Icon, label, value, onChange, required, type = 'text', autoComplete, placeholder }) {
  return (
    <div>
      <label className="label">{label}</label>
      <div className="relative">
        <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
        <input
          type={type} required={required} autoComplete={autoComplete}
          value={value} onChange={onChange} placeholder={placeholder}
          className="field pl-10"
        />
      </div>
    </div>
  );
}
