import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <nav className="bg-gray-900 text-white px-6 py-3 flex items-center justify-between shadow-lg">
      <Link to="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
        <span className="text-indigo-400">🔐</span> Password Manager
      </Link>
      <div className="flex items-center gap-4 text-sm">
        {user && <span className="text-gray-400">{user.email}</span>}
        <button
          onClick={logout}
          className="bg-red-600 hover:bg-red-700 px-3 py-1.5 rounded transition"
        >
          Déconnexion
        </button>
      </div>
    </nav>
  );
}
