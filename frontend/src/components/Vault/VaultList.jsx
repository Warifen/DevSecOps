import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import Navbar from '../Layout/Navbar';
import VaultItem from './VaultItem';

export default function VaultList() {
  const [entries, setEntries] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchEntries = useCallback(async () => {
    try {
      const { data } = await api.get('/vault');
      setEntries(data);
    } catch {
      setError('Impossible de charger le coffre-fort');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchEntries(); }, [fetchEntries]);

  useEffect(() => {
    let result = entries;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(e =>
        e.site_name.toLowerCase().includes(q) ||
        e.username?.toLowerCase().includes(q),
      );
    }
    if (category) {
      result = result.filter(e => e.category === category);
    }
    setFiltered(result);
  }, [entries, search, category]);

  async function handleDelete(id, name) {
    if (!window.confirm(`Supprimer "${name}" ?`)) return;
    try {
      await api.delete(`/vault/${id}`);
      setEntries(prev => prev.filter(e => e.id !== id));
    } catch {
      alert('Erreur lors de la suppression');
    }
  }

  const categories = [...new Set(entries.map(e => e.category).filter(Boolean))];

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">
            Mon coffre-fort
            <span className="ml-2 text-sm font-normal text-gray-400">
              ({filtered.length} entrée{filtered.length !== 1 ? 's' : ''})
            </span>
          </h2>
          <Link
            to="/add"
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition"
          >
            + Ajouter
          </Link>
        </div>

        {/* Filters */}
        <div className="flex gap-3 mb-6 flex-wrap">
          <input
            type="search"
            placeholder="Rechercher…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 min-w-0 bg-gray-800 text-white border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
          />
          <select
            value={category}
            onChange={e => setCategory(e.target.value)}
            className="bg-gray-800 text-white border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
          >
            <option value="">Toutes catégories</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {error && (
          <div className="bg-red-900/50 border border-red-500 text-red-300 px-4 py-3 rounded mb-4 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <p className="text-gray-500 text-center py-12">Chargement…</p>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-gray-500 mb-4">
              {entries.length === 0 ? 'Votre coffre-fort est vide.' : 'Aucun résultat.'}
            </p>
            {entries.length === 0 && (
              <Link to="/add" className="text-indigo-400 hover:underline text-sm">
                Ajouter votre première entrée →
              </Link>
            )}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {filtered.map(entry => (
              <VaultItem key={entry.id} entry={entry} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
