import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Eye, EyeOff, Mail, Lock, MessageSquare } from 'lucide-react';
import { setCredentials, setAuthError } from '../context/store';
import { authAPI } from '../hooks/useApi';
import LoginIllustration from '../images/login.png';

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) { setError('Please fill all fields'); return; }
    setLoading(true); setError('');
    try {
      const data = await authAPI.login(form);
      dispatch(setCredentials({ user: data.user, token: data.token }));
      navigate('/');
    } catch (err) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center overflow-hidden" style={{ background: 'var(--bg-deep)' }}>
      {/* Background orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="bg-orb bg-orb-1" />
        <div className="bg-orb bg-orb-2" />
        <div className="bg-orb bg-orb-3" />
      </div>

      <div className="relative z-10 w-full max-w-4xl mx-4 rounded-2xl overflow-hidden flex"
        style={{ background: 'var(--bg-card)', border: '1px solid var(--border-light)', height: 560 }}>
        {/* Roaming border */}
        <div className="roaming-border">
          <div className="rl-t" /><div className="rl-r" /><div className="rl-b" /><div className="rl-l" />
        </div>

        {/* Left — Form */}
        <div className="flex flex-col justify-center p-12 w-96 flex-shrink-0">
          {/* Logo */}
          <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-6 avatar-gradient">
            <MessageSquare size={22} color="white" />
          </div>
          <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Welcome Back</h1>
          <p className="text-sm mb-8" style={{ color: 'var(--text-secondary)' }}>Login to access your account</p>

          {error && (
            <div className="mb-4 px-4 py-3 rounded-xl text-sm" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#f87171' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>Email</label>
              <div className="relative">
                <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                <input type="email" placeholder="johndoe@gmail.com" value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 rounded-xl text-sm font-medium chat-input"
                  style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-primary)' }} />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>Password</label>
              <div className="relative">
                <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                <input type={showPwd ? 'text' : 'password'} placeholder="Enter your password" value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full pl-10 pr-10 py-3 rounded-xl text-sm font-medium chat-input"
                  style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-primary)' }} />
                <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}>
                  {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <Link to="/forgot-password" className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>Forgot password?</Link>
            </div>

            <button type="submit" disabled={loading}
              className="btn-gradient w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2">
              {loading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'Sign In'}
            </button>
          </form>

          <p className="text-center text-xs mt-5" style={{ color: 'var(--text-secondary)' }}>
            Don't have an account?{' '}
            <Link to="/signup" className="font-semibold" style={{ color: 'var(--accent)' }}>Sign Up</Link>
          </p>
        </div>

        {/* Right — Illustration */}
        <div className="flex-1 flex flex-col items-center justify-center p-8" style={{ background: '#080d18', borderLeft: '1px solid var(--border)' }}>
          <div className="w-72 h-52 rounded-2xl overflow-hidden mb-5" style={{ border: '1px solid var(--border)' }}>
            <img src={LoginIllustration} alt="Login illustration" className="w-full h-full object-cover" />
          </div>
          <h2 className="text-lg font-bold mb-3" style={{ color: 'var(--accent)' }}>Connect anytime, anywhere</h2>
          <div className="flex gap-2">
            {['Free', 'Easy Setup', 'Private'].map(tag => (
              <span key={tag} className="text-xs px-3 py-1 rounded-full" style={{ background: 'rgba(59,110,245,.1)', border: '1px solid rgba(59,110,245,.2)', color: 'var(--text-secondary)' }}>{tag}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
