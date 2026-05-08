import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const CATEGORY_COLORS = {
  'général': 'bg-gray-600',
  'travail': 'bg-blue-700',
  'banque': 'bg-green-700',
  'réseaux sociaux': 'bg-pink-700',
  'email': 'bg-yellow-700',
};

export default function VaultItem({ entry, onDelete }) {
  const navigate = useNavigate();
  const [revealedPassword, setRevealedPassword] = useState(null);
  const [loading, setLoading] = useState(false);
  const [copyMsg, setCopyMsg] = useState('');

  async function revealPassword() {
    if (revealedPassword) {
      setRevealedPassword(null);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get(`/vault/${entry.id}/password`);
      setRevealedPassword(data.password);
    } catch {
      alert('Impossible de déchiffrer le mot de passe');
    } finally {
      setLoading(false);
    }
  }

  async function copyPassword() {
    try {
      const pwd = revealedPassword ?? await (async () => {
        const { data } = await api.get(`/vault/${entry.id}/password`);
        return data.password;
      })();
      await navigator.clipboard.writeText(pwd);
      setCopyMsg('Copié !');
      setTimeout(() => setCopyMsg(''), 2000);
    } catch {
      setCopyMsg('Erreur');
    }
  }

  const badgeColor = CATEGORY_COLORS[entry.category?.toLowerCase()] || 'bg-gray-600';

  return (
    <div className="bg-gray-800 rounded-xl p-5 flex flex-col gap-3 shadow">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-white font-semibold text-base">{entry.site_name}</h3>
          {entry.site_url && (
            <p className="text-indigo-400 text-xs truncate">{entry.site_url}</p>
          )}
        </div>
        <span className={`text-xs px-2 py-0.5 rounded-full text-white whitespace-nowrap ${badgeColor}`}>
          {entry.category}
        </span>
      </div>

      {entry.username && (
        <p className="text-gray-400 text-sm">
          <span className="text-gray-500">Identifiant : </span>{entry.username}
        </p>
      )}

      <div className="flex items-center gap-2">
        <span className="text-gray-300 text-sm font-mono bg-gray-900 px-3 py-1 rounded flex-1 overflow-hidden">
          {revealedPassword ? revealedPassword : '••••••••••••'}
        </span>
        <button
          onClick={revealPassword}
          disabled={loading}
          title={revealedPassword ? 'Masquer' : 'Révéler'}
          className="text-gray-400 hover:text-white text-lg transition px-1"
        >
          {revealedPassword ? '🙈' : '👁️'}
        </button>
        <button
          onClick={copyPassword}
          title="Copier"
          className="text-gray-400 hover:text-white text-sm transition px-1"
        >
          {copyMsg || '📋'}
        </button>
      </div>

      {entry.notes && (
        <p className="text-gray-500 text-xs italic line-clamp-2">{entry.notes}</p>
      )}

      <div className="flex gap-2 pt-1 border-t border-gray-700">
        <button
          onClick={() => navigate(`/edit/${entry.id}`)}
          className="flex-1 text-sm bg-gray-700 hover:bg-gray-600 text-white py-1.5 rounded-lg transition"
        >
          Modifier
        </button>
        <button
          onClick={() => onDelete(entry.id, entry.site_name)}
          className="flex-1 text-sm bg-red-900/50 hover:bg-red-800 text-red-300 py-1.5 rounded-lg transition"
        >
          Supprimer
        </button>
      </div>
    </div>
  );
}
