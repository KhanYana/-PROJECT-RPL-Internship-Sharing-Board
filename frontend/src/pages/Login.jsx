import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { 
  Briefcase, 
  Lock, 
  Mail, 
  GraduationCap, 
  Building2, 
  ShieldCheck, 
  AlertCircle, 
  Eye, 
  EyeOff, 
  ArrowRight,
  CheckCircle2
} from 'lucide-react';

export default function Login({ onNavigate }) {
  const { loginUser } = useAuth();
  
  // State form
  const [selectedRole, setSelectedRole] = useState('student'); // 'student', 'company', 'admin'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Mengganti tab peran tanpa menimpa input pengguna dengan kredensial demo lama
  const handleRoleSelect = (roleType) => {
    setSelectedRole(roleType);
    setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    // Validasi Sederhana Client-Side (Alur Alternatif A1)
    if (!email.trim() || !password.trim()) {
      setErrorMsg('Harap masukkan email dan kata sandi Anda.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await api.login(email, password, selectedRole);

      if (!response.success) {
        setErrorMsg(response.message || 'Kredensial tidak valid. Silakan periksa kembali.');
        setIsLoading(false);
        return;
      }

      setSuccessMsg(`Login berhasil! Selamat datang, ${response.user.name}.`);
      loginUser(response.user, response.token);

      // Redirect otomatis sesuai peran pengguna (FR-08 & FR-09)
      setTimeout(() => {
        if (response.user.role === 'admin') {
          onNavigate('admin-dashboard');
        } else if (response.user.role === 'company') {
          onNavigate('company-dashboard');
        } else {
          onNavigate('jobs');
        }
      }, 700);

    } catch (err) {
      console.error('Koneksi gagal:', err);
      // Pesan gagal jika backend belum terhubung/offline
      setErrorMsg('Gagal terhubung ke server backend (port 5000). Pastikan backend sudah dijalankan.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50 to-indigo-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      {/* Header & Logo */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-500/30 mb-4">
          <Briefcase className="w-8 h-8" />
        </div>
        <h2 className="text-3xl font-bold tracking-tight text-slate-900">
          Internship Sharing Board
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Portal Informasi & Verifikasi Lowongan Magang Terpercaya
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-xl shadow-slate-200/60 rounded-2xl sm:px-10 border border-slate-100">
          
          {/* Tab Pemilihan Peran (FR-08) */}
          <div className="mb-6">
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 text-center">
              Pilih Peran Akun Anda
            </label>
            <div className="grid grid-cols-3 gap-2 p-1.5 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => handleRoleSelect('student')}
                className={`flex flex-col items-center py-2 px-1 text-xs font-medium rounded-lg transition-all ${
                  selectedRole === 'student'
                    ? 'bg-white text-blue-600 shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <GraduationCap className="w-4 h-4 mb-1" />
                Mahasiswa
              </button>

              <button
                type="button"
                onClick={() => handleRoleSelect('company')}
                className={`flex flex-col items-center py-2 px-1 text-xs font-medium rounded-lg transition-all ${
                  selectedRole === 'company'
                    ? 'bg-white text-blue-600 shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Building2 className="w-4 h-4 mb-1" />
                Perusahaan
              </button>

              <button
                type="button"
                onClick={() => handleRoleSelect('admin')}
                className={`flex flex-col items-center py-2 px-1 text-xs font-medium rounded-lg transition-all ${
                  selectedRole === 'admin'
                    ? 'bg-white text-blue-600 shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShieldCheck className="w-4 h-4 mb-1" />
                Admin
              </button>
            </div>
          </div>

          {/* Notifikasi Error / Sukses */}
          {errorMsg && (
            <div className="mb-5 flex items-start p-3 text-sm text-red-700 bg-red-50 rounded-xl border border-red-200">
              <AlertCircle className="w-5 h-5 mr-2.5 flex-shrink-0 text-red-500 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-5 flex items-start p-3 text-sm text-emerald-700 bg-emerald-50 rounded-xl border border-emerald-200">
              <CheckCircle2 className="w-5 h-5 mr-2.5 flex-shrink-0 text-emerald-500 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Form Login */}
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Alamat Email
              </label>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="h-5 w-5" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="block w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Kata Sandi
              </label>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="h-5 w-5" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full pl-11 pr-11 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-3 flex items-center justify-center py-3 px-4 border border-transparent rounded-xl shadow-md text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition disabled:opacity-50"
            >
              {isLoading ? (
                <span className="inline-flex items-center">
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Memvalidasi Kredensial...
                </span>
              ) : (
                <span className="inline-flex items-center">
                  Masuk ke Sistem <ArrowRight className="ml-2 w-4 h-4" />
                </span>
              )}
            </button>
          </form>

          {/* Navigasi Pendaftaran Akun Baru */}
          <div className="mt-6 pt-5 border-t border-slate-100 text-center text-sm text-slate-600">
            Belum memiliki akun?{' '}
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="font-semibold text-blue-600 hover:text-blue-500 hover:underline"
            >
              Daftar Sekarang
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
