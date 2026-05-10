import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, Filter, ShieldCheck, FolderOpen, Loader2, AlertCircle, Lock } from 'lucide-react';
import api from '../../services/api';
import Navbar from '../Layout/Navbar';
import PageTransition from '../Layout/PageTransition';
import VaultItem from './VaultItem';

export default function VaultList() {
  const [entries, setEntries] = useState([]);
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
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchEntries(); }, [fetchEntries]);

  const filtered = useMemo(() => {
    let result = entries;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(e =>
        e.site_name.toLowerCase().includes(q) ||
        e.username?.toLowerCase().includes(q),
      );
    }
    if (category) result = result.filter(e => e.category === category);
    return result;
  }, [entries, search, category]);

  async function handleDelete(id, name) {
    if (!window.confirm(`Supprimer "${name}" ?`)) return;
    try {
      await api.delete(`/vault/${id}`);
      setEntries(prev => prev.filter(e => e.id !== id));
    } catch { alert('Erreur lors de la suppression'); }
  }

  const categories = [...new Set(entries.map(e => e.category).filter(Boolean))];

  // Stats for header
  const stats = useMemo(() => ({
    total: entries.length,
    categories: categories.length,
  }), [entries, categories]);

  return (
    <PageTransition>
      <div className="min-h-screen">
        <Navbar />

        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          {/* Hero header */}
          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mb-8"
          >
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-medium tracking-widest uppercase text-accent-300 mb-1">
                  Coffre-fort personnel
                </p>
                <h1 className="text-3xl sm:text-4xl font-display font-bold text-gradient leading-tight">
                  Mes mots de passe
                </h1>
                <p className="text-gray-400 text-sm mt-2 flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5" />
                  Chiffrés AES-256-GCM · TLS 1.3
                </p>
              </div>

              <Link to="/add">
                <motion.button
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  className="btn-glow"
                >
                  <Plus className="w-4 h-4" />
                  Nouvelle entrée
                </motion.button>
              </Link>
            </div>

            {/* Stat cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <StatCard icon={ShieldCheck}  label="Entrées"     value={stats.total}      color="from-accent-500 to-neon-violet" />
              <StatCard icon={FolderOpen}   label="Catégories"  value={stats.categories} color="from-cyan-400 to-blue-600" />
              <StatCard icon={Lock}         label="Sécurité"    value="A+"               color="from-emerald-500 to-teal-600" />
            </div>
          </motion.div>

          {/* Filters */}
          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="glass rounded-2xl p-3 mb-6 flex flex-col sm:flex-row gap-2"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="search" placeholder="Rechercher un site, un identifiant…"
                value={search} onChange={e => setSearch(e.target.value)}
                className="field pl-10"
              />
            </div>
            <div className="relative sm:w-56">
              <Filter className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
              <select
                value={category} onChange={e => setCategory(e.target.value)}
                className="field pl-10 appearance-none cursor-pointer"
              >
                <option value="">Toutes les catégories</option>
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </motion.div>

          {/* Content */}
          {error && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="mb-4 flex items-start gap-2.5 bg-rose-500/10 border border-rose-500/30 text-rose-200 px-4 py-3 rounded-xl text-sm"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center py-24 text-gray-500">
              <Loader2 className="w-8 h-8 animate-spin mb-3 text-accent-400" />
              <p className="text-sm">Chargement de ton coffre-fort…</p>
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState hasEntries={entries.length > 0} />
          ) : (
            <motion.div
              layout
              className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              <AnimatePresence mode="popLayout">
                {filtered.map((entry, i) => (
                  <motion.div
                    key={entry.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0, transition: { delay: i * 0.04 } }}
                    exit={{ opacity: 0, scale: 0.9 }}
                  >
                    <VaultItem entry={entry} onDelete={handleDelete} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </main>
      </div>
    </PageTransition>
  );
}

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <motion.div
      whileHover={{ y: -2 }}
      className="glass rounded-2xl p-4 flex items-center gap-3"
    >
      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center shrink-0`}>
        <Icon className="w-5 h-5 text-white" strokeWidth={2.2} />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-widest text-gray-500">{label}</p>
        <p className="text-xl font-display font-semibold text-white">{value}</p>
      </div>
    </motion.div>
  );
}

function EmptyState({ hasEntries }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="text-center py-16"
    >
      <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-accent-500/20 to-neon-violet/20 border border-white/[0.08] mb-4">
        <ShieldCheck className="w-10 h-10 text-accent-300" strokeWidth={1.5} />
      </div>
      <h3 className="text-xl font-display font-semibold text-white mb-2">
        {hasEntries ? 'Aucun résultat' : 'Coffre-fort vide'}
      </h3>
      <p className="text-gray-500 text-sm mb-6">
        {hasEntries
          ? 'Essaie une autre recherche ou catégorie.'
          : 'Ajoute ta première entrée pour commencer.'}
      </p>
      {!hasEntries && (
        <Link to="/add">
          <motion.button
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
            className="btn-glow"
          >
            <Plus className="w-4 h-4" /> Ajouter ma première entrée
          </motion.button>
        </Link>
      )}
    </motion.div>
  );
}
