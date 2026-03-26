import React, { useState, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { X, Camera, Save, Bell, Eye, EyeOff, Shield, Users } from 'lucide-react';
import { setProfilePanel, updateUser } from '../../context/store';
import { userAPI, uploadAPI } from '../../hooks/useApi';

export default function ProfilePanel() {
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    username: user?.username || '',
    bio: user?.bio || '',
    statusMessage: user?.statusMessage || '',
    profilePicture: user?.profilePicture || '',
  });
  const [privacy, setPrivacy] = useState(user?.privacy || { showOnlineStatus: true, showLastSeen: true, readReceipts: true });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [uploadingPic, setUploadingPic] = useState(false);
  const fileInputRef = useRef(null);

  async function handleSave() {
    setSaving(true);
    try {
      const data = await userAPI.updateProfile({ ...form, privacy });
      dispatch(updateUser(data.user));
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) { console.error(e); }
    finally { setSaving(false); }
  }

  async function handleProfilePicChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPic(true);
    try {
      const data = await uploadAPI.uploadImage(file);
      setForm((prev) => ({ ...prev, profilePicture: data.url || data.url || data?.result?.secure_url || data?.url || '' }));
    } catch (err) {
      console.error('Profile upload failed', err);
    } finally {
      setUploadingPic(false);
    }
  }

  const initials = user?.fullName?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || 'ME';

  return (
    <div className="flex flex-col flex-shrink-0 animate-slideIn"
      style={{ width: 300, background: 'var(--bg-card)', borderLeft: '1px solid var(--border-light)', overflow: 'hidden' }}>

      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 flex-shrink-0" style={{ borderBottom: '1px solid var(--border)' }}>
        <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Profile & Settings</h2>
        <button onClick={() => dispatch(setProfilePanel(false))}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
          <X size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        {/* Avatar */}
        <div className="flex flex-col items-center mb-6">
          <div className="relative">
            <div className="w-20 h-20 rounded-full overflow-hidden flex items-center justify-center font-bold text-xl text-white avatar-gradient mb-3" style={{ background: form.profilePicture ? 'transparent' : undefined }}>
              {form.profilePicture ? (
                <img src={form.profilePicture} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                initials
              )}
            </div>
            <button onClick={() => fileInputRef.current?.click()} className="absolute bottom-2 right-0 w-7 h-7 rounded-full flex items-center justify-center"
              style={{ background: 'var(--accent)', border: 'none', cursor: 'pointer' }}>
              <Camera size={12} color="white" />
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleProfilePicChange} />
          </div>
          {uploadingPic && <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Uploading avatar...</div>}
          <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{user?.fullName}</div>
          <div className="text-xs" style={{ color: '#22c55e' }}>● Online</div>
        </div>

        {/* Fields */}
        {[
          { key: 'fullName', label: 'Full Name', placeholder: 'Your name' },
          { key: 'username', label: 'Username', placeholder: '@username' },
          { key: 'bio', label: 'Bio', placeholder: 'About yourself...' },
          { key: 'statusMessage', label: 'Status', placeholder: "What's on your mind?" },
        ].map(({ key, label, placeholder }) => (
          <div key={key} className="mb-4">
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-secondary)' }}>{label}</label>
            <input value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })}
              placeholder={placeholder} className="w-full px-3 py-2.5 rounded-xl text-sm chat-input"
              style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-primary)' }} />
          </div>
        ))}

        {/* Privacy */}
        <div className="mt-2 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <Shield size={14} style={{ color: 'var(--accent)' }} />
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>Privacy</span>
          </div>
          {[
            { key: 'showOnlineStatus', label: 'Show online status' },
            { key: 'showLastSeen', label: 'Show last seen' },
            { key: 'readReceipts', label: 'Read receipts' },
          ].map(({ key, label }) => (
            <div key={key} className="flex items-center justify-between py-2.5"
              style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
              <span className="text-sm" style={{ color: 'var(--text-primary)' }}>{label}</span>
              <button onClick={() => setPrivacy({ ...privacy, [key]: !privacy[key] })}
                className="relative transition-all"
                style={{ width: 38, height: 20, borderRadius: 10, background: privacy[key] ? 'var(--accent)' : 'var(--border)', border: 'none', cursor: 'pointer', transition: 'background 0.2s' }}>
                <div style={{ position: 'absolute', width: 16, height: 16, background: 'white', borderRadius: '50%', top: 2, left: privacy[key] ? 20 : 2, transition: 'left 0.2s' }} />
              </button>
            </div>
          ))}
        </div>

        <button onClick={handleSave} disabled={saving}
          className="btn-gradient w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2">
          {saving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : saved ? '✓ Saved!' : <><Save size={14} /> Save Changes</>}
        </button>
      </div>
    </div>
  );
}
