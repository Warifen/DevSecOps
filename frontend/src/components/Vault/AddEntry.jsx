import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import Navbar from '../Layout/Navbar';

const CATEGORIES = ['général', 'travail', 'banque', 'réseaux sociaux', 'email', 'autre'];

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
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <main className="max-w-lg mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-6">
          <Link to="/" className="text-gray-400 hover:text-white text-sm">← Retour</Link>
          <h2 className="text-xl font-bold text-white">Nouvelle entrée</h2>
        </div>

        {error && (
          <div className="mb-4 bg-red-900/50 border border-red-500 text-red-300 px-4 py-2 rounded text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-gray-900 rounded-xl p-6 space-y-4">
          <Field label="Nom du site *" value={form.site_name} onChange={set('site_name')} required />
          <Field label="URL" value={form.site_url} onChange={set('site_url')} type="url" />
          <Field label="Identifiant / email" value={form.username} onChange={set('username')} autoComplete="off" />

          <div>
            <label className="block text-sm text-gray-300 mb-1">Mot de passe *</label>
            <div className="flex gap-2">
              <input
                type={showPwd ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={form.password}
                onChange={set('password')}
                className="flex-1 bg-gray-800 text-white border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={() => setShowPwd(v => !v)}
                className="text-gray-400 hover:text-white px-2 text-lg"
                title={showPwd ? 'Masquer' : 'Afficher'}
              >
                {showPwd ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-1">Catégorie</label>
            <select
              value={form.category}
              onChange={set('category')}
              className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
            >
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-1">Notes</label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={set('notes')}
              className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500 resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold py-2 rounded-lg transition"
          >
            {loading ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </form>
      </main>
    </div>
  );
}

function Field({ label, value, onChange, required, type = 'text', autoComplete }) {
  return (
    <div>
      <label className="block text-sm text-gray-300 mb-1">{label}</label>
      <input
        type={type}
        required={required}
        autoComplete={autoComplete}
        value={value}
        onChange={onChange}
        className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
      />
    </div>
  );
}
