import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Eye, EyeOff, Mail, Lock, User, AtSign, MessageSquare, ShieldCheck } from 'lucide-react';
import { setCredentials } from '../context/store';
import { authAPI } from '../hooks/useApi';
import SignupIllustration from '../images/signup.png';

const strengthConfig = [
  { label: 'Weak', color: '#ef4444', width: '25%' },
  { label: 'Fair', color: '#f97316', width: '50%' },
  { label: 'Good', color: '#eab308', width: '75%' },
  { label: 'Strong', color: '#22c55e', width: '100%' },
];

function getStrength(pwd) {
  let s = 0;
  if (pwd.length > 7) s++;
  if (/[A-Z]/.test(pwd)) s++;
  if (/[0-9]/.test(pwd)) s++;
  if (/[^a-zA-Z0-9]/.test(pwd)) s++;
  return s - 1;
}

export default function SignupPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', username: '', email: '', password: '', confirmPassword: '' });
  const [show, setShow] = useState({ pwd: false, pwd2: false });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const strength = form.password ? getStrength(form.password) : -1;
  const sc = strength >= 0 ? strengthConfig[strength] : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (Object.values(form).some(v => !v)) { setError('Please fill all fields'); return; }
    if (form.password !== form.confirmPassword) { setError('Passwords do not match'); return; }
    if (form.password.length < 6) { setError('Password must be at least 6 characters'); return; }
    setLoading(true); setError('');
    try {
      const data = await authAPI.signup({ fullName: form.fullName, username: form.username, email: form.email, password: form.password });
      dispatch(setCredentials({ user: data.user, token: data.token }));
      navigate('/');
    } catch (err) {
      setError(err.message || 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center overflow-hidden" style={{ background: 'var(--bg-deep)' }}>
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="bg-orb bg-orb-1" /><div className="bg-orb bg-orb-2" /><div className="bg-orb bg-orb-3" />
      </div>

      <div className="relative z-10 w-full max-w-4xl mx-4 rounded-2xl overflow-hidden flex"
        style={{ background: 'var(--bg-card)', border: '1px solid var(--border-light)', minHeight: 580 }}>
        <div className="roaming-border">
          <div className="rl-t" /><div className="rl-r" /><div className="rl-b" /><div className="rl-l" />
        </div>

        {/* Left form */}
        <div className="flex flex-col justify-center px-12 py-10 w-96 flex-shrink-0">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-5 avatar-gradient">
            <MessageSquare size={22} color="white" />
          </div>
          <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Create Account</h1>
          <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>Sign up for a new account</p>

          {error && (
            <div className="mb-4 px-4 py-3 rounded-xl text-sm" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#f87171' }}>{error}</div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            {[
              { key: 'fullName', label: 'Full Name', icon: User, type: 'text', placeholder: 'John Doe' },
              { key: 'username', label: 'Username', icon: AtSign, type: 'text', placeholder: 'johndoe' },
              { key: 'email', label: 'Email', icon: Mail, type: 'email', placeholder: 'johndoe@gmail.com' },
            ].map(({ key, label, icon: Icon, type, placeholder }) => (
              <div key={key}>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-secondary)' }}>{label}</label>
                <div className="relative">
                  <Icon size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                  <input type={type} placeholder={placeholder} value={form[key]}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm chat-input"
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-primary)' }} />
                </div>
              </div>
            ))}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-secondary)' }}>Password</label>
              <div className="relative">
                <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                <input type={show.pwd ? 'text' : 'password'} placeholder="Create a password" value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full pl-9 pr-9 py-2.5 rounded-xl text-sm chat-input"
                  style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-primary)' }} />
                <button type="button" onClick={() => setShow({ ...show, pwd: !show.pwd })} className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}>
                  {show.pwd ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              {form.password && sc && (
                <div className="mt-1.5">
                  <div className="h-1 rounded-full" style={{ background: 'var(--border)' }}>
                    <div className="h-full rounded-full transition-all duration-300" style={{ width: sc.width, background: sc.color }} />
                  </div>
                  <p className="text-xs mt-1" style={{ color: sc.color }}>{sc.label} password</p>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-secondary)' }}>Confirm Password</label>
              <div className="relative">
                <ShieldCheck size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                <input type={show.pwd2 ? 'text' : 'password'} placeholder="Re-enter password" value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  className="w-full pl-9 pr-9 py-2.5 rounded-xl text-sm chat-input"
                  style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-primary)', borderColor: form.confirmPassword && form.password !== form.confirmPassword ? '#ef4444' : '' }} />
                <button type="button" onClick={() => setShow({ ...show, pwd2: !show.pwd2 })} className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}>
                  {show.pwd2 ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-gradient w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 mt-1">
              {loading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-xs mt-4" style={{ color: 'var(--text-secondary)' }}>
            Already have an account?{' '}
            <Link to="/login" className="font-semibold" style={{ color: 'var(--accent)' }}>Login</Link>
          </p>
        </div>

        {/* Right illustration */}
        <div className="flex-1 flex flex-col items-center justify-center p-8" style={{ background: '#080d18', borderLeft: '1px solid var(--border)' }}>
          <div className="w-72 h-52 rounded-2xl overflow-hidden mb-5" style={{ border: '1px solid var(--border)' }}>
            <img src={SignupIllustration} alt="Signup illustration" className="w-full h-full object-cover" />
          </div>
          <h2 className="text-lg font-bold mb-3" style={{ color: 'var(--accent)' }}>Start Your Journey Today</h2>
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
