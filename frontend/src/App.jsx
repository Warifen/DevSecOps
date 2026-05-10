import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';
import VaultList from './components/Vault/VaultList';
import AddEntry from './components/Vault/AddEntry';
import EditEntry from './components/Vault/EditEntry';
import ProtectedRoute from './components/Layout/ProtectedRoute';
import AnimatedBackground from './components/Layout/AnimatedBackground';

export default function App() {
  const location = useLocation();
  return (
    <>
      <AnimatedBackground />
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<VaultList />} />
            <Route path="/add" element={<AddEntry />} />
            <Route path="/edit/:id" element={<EditEntry />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
    </>
  );
}
