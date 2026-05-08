import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api from '../../services/api';
import Navbar from '../Layout/Navbar';

const CATEGORIES = ['général', 'travail', 'banque', 'réseaux sociaux', 'email', 'autre'];

export default function EditEntry() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const { data: entries } = await api.get('/vault');
        const entry = entries.find(e => e.id === parseInt(id));
        if (!entry) { navigate('/'); return; }
        setForm({
          site_name: entry.site_name,
          site_url: entry.site_url || '',
          username: entry.username || '',
          password: '',
          notes: entry.notes || '',
          category: entry.category || 'général',
        });
      } catch {
        navigate('/');
      }
    }
    load();
  }, [id, navigate]);

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = { ...form };
      if (!payload.password) delete payload.password; // keep existing if blank
      await api.put(`/vault/${id}`, payload);
      navigate('/');
    } catch (err) {
      const errs = err.response?.data?.errors;
      setError(errs ? errs.map(e => e.msg).join(', ') : 'Erreur lors de la mise à jour');
    } finally {
      setLoading(false);
    }
  }

  if (!form) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <p className="text-gray-500">Chargement…</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <main className="max-w-lg mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-6">
          <Link to="/" className="text-gray-400 hover:text-white text-sm">← Retour</Link>
          <h2 className="text-xl font-bold text-white">Modifier l'entrée</h2>
        </div>

        {error && (
          <div className="mb-4 bg-red-900/50 border border-red-500 text-red-300 px-4 py-2 rounded text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-gray-900 rounded-xl p-6 space-y-4">
          <div>
            <label className="block text-sm text-gray-300 mb-1">Nom du site *</label>
            <input
              type="text" required value={form.site_name} onChange={set('site_name')}
              className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-300 mb-1">URL</label>
            <input
              type="url" value={form.site_url} onChange={set('site_url')}
              className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-300 mb-1">Identifiant</label>
            <input
              type="text" value={form.username} onChange={set('username')} autoComplete="off"
              className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-1">
              Nouveau mot de passe <span className="text-gray-500">(laisser vide pour conserver)</span>
            </label>
            <div className="flex gap-2">
              <input
                type={showPwd ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.password}
                onChange={set('password')}
                className="flex-1 bg-gray-800 text-white border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={() => setShowPwd(v => !v)}
                className="text-gray-400 hover:text-white px-2 text-lg"
              >
                {showPwd ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-1">Catégorie</label>
            <select
              value={form.category} onChange={set('category')}
              className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
            >
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-1">Notes</label>
            <textarea
              rows={3} value={form.notes} onChange={set('notes')}
              className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500 resize-none"
            />
          </div>

          <button
            type="submit" disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold py-2 rounded-lg transition"
          >
            {loading ? 'Mise à jour…' : 'Mettre à jour'}
          </button>
        </form>
      </main>
    </div>
  );
}
