import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MessageSquare, ArrowLeft } from 'lucide-react';
import { authAPI } from '../hooks/useApi';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) { setError('Enter your email'); return; }
    setLoading(true); setError('');
    try {
      await authAPI.forgotPassword(email);
      setSent(true);
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center" style={{ background: 'var(--bg-deep)' }}>
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="bg-orb bg-orb-1" /><div className="bg-orb bg-orb-2" />
      </div>
      <div className="relative z-10 w-full max-w-md mx-4 p-10 rounded-2xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-light)' }}>
        <div className="roaming-border"><div className="rl-t" /><div className="rl-r" /><div className="rl-b" /><div className="rl-l" /></div>
        <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-6 avatar-gradient">
          <MessageSquare size={22} color="white" />
        </div>
        {sent ? (
          <>
            <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Check your email</h1>
            <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>We sent a password reset link to <strong>{email}</strong></p>
            <Link to="/login" className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--accent)' }}><ArrowLeft size={14} /> Back to Login</Link>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Forgot Password?</h1>
            <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>Enter your email and we'll send you a reset link.</p>
            {error && <div className="mb-4 px-4 py-3 rounded-xl text-sm" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#f87171' }}>{error}</div>}
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="relative">
                <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                <input type="email" placeholder="your@email.com" value={email} onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl text-sm chat-input"
                  style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-primary)' }} />
              </div>
              <button type="submit" disabled={loading} className="btn-gradient w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2">
                {loading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'Send Reset Link'}
              </button>
            </form>
            <Link to="/login" className="flex items-center gap-2 text-sm font-semibold mt-5" style={{ color: 'var(--text-secondary)' }}><ArrowLeft size={14} /> Back to Login</Link>
          </>
        )}
      </div>
    </div>
  );
}
