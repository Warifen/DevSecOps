import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';
import VaultList from './components/Vault/VaultList';
import AddEntry from './components/Vault/AddEntry';
import EditEntry from './components/Vault/EditEntry';
import ProtectedRoute from './components/Layout/ProtectedRoute';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<VaultList />} />
        <Route path="/add" element={<AddEntry />} />
        <Route path="/edit/:id" element={<EditEntry />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
