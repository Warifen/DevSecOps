import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldCheck, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <motion.nav
      initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="sticky top-0 z-40 backdrop-blur-2xl bg-ink-950/60 border-b border-white/[0.06]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="relative">
            <div className="absolute inset-0 bg-accent-500 rounded-xl blur-md opacity-50 group-hover:opacity-80 transition-opacity" />
            <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-accent-500 to-neon-violet flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-white" strokeWidth={2.4} />
            </div>
          </div>
          <div className="flex flex-col leading-tight">
            <span className="font-display font-bold text-white text-base">Vault</span>
            <span className="text-[10px] text-gray-500 uppercase tracking-widest">Password Manager</span>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          {user?.email && (
            <div className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.06]">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-accent-500 to-neon-violet flex items-center justify-center text-xs font-semibold text-white">
                {user.email.charAt(0).toUpperCase()}
              </div>
              <span className="text-sm text-gray-300 font-medium">{user.email}</span>
            </div>
          )}
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={logout}
            className="btn-ghost"
            title="Se déconnecter"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Déconnexion</span>
          </motion.button>
        </div>
      </div>
    </motion.nav>
  );
}
