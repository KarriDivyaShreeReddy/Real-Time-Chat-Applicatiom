import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { X, Users } from 'lucide-react';
import { addConversation, setActiveConversation, setMessages } from '../../context/store';
import { conversationAPI, messageAPI } from '../../hooks/useApi';
import useSocket from '../../hooks/useSocket';

export default function NewGroupModal({ onClose }) {
  const { user } = useSelector((s) => s.auth);
  const { list } = useSelector((s) => s.conversations);
  const dispatch = useDispatch();
  const { joinConversation } = useSocket();
  const [name, setName] = useState('');
  const [selected, setSelected] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const friends = list.filter(c => !c.isGroup).map(c => c.participants?.find(p => p._id !== user?._id)).filter(Boolean);
  const colors = ['#7c3aed', '#0ea5e9', '#ec4899', '#f59e0b', '#10b981'];

  function toggle(id) {
    const s = new Set(selected);
    s.has(id) ? s.delete(id) : s.add(id);
    setSelected(s);
  }

  async function handleCreate() {
    if (!name.trim()) { setError('Enter a group name'); return; }
    if (selected.size < 1) { setError('Select at least 1 member'); return; }
    setLoading(true); setError('');
    try {
      const data = await conversationAPI.createGroup({ name: name.trim(), members: [...selected] });
      dispatch(addConversation(data.conversation));
      dispatch(setActiveConversation(data.conversation._id));
      joinConversation(data.conversation._id);
      const msgs = await messageAPI.getMessages(data.conversation._id);
      dispatch(setMessages({ conversationId: data.conversation._id, messages: msgs.messages }));
      onClose();
    } catch (e) { setError(e.message || 'Failed to create group'); }
    finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center animate-fadeIn"
      style={{ background: 'rgba(5,10,20,0.85)' }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-sm mx-4 rounded-2xl p-6 animate-scaleIn"
        style={{ background: 'var(--bg-card)', border: '1px solid var(--border-light)' }}>
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Users size={18} style={{ color: 'var(--accent)' }} />
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>Create Group Chat</h2>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}><X size={16} /></button>
        </div>

        {error && <div className="mb-4 px-3 py-2 rounded-lg text-xs" style={{ background: 'rgba(239,68,68,0.1)', color: '#f87171' }}>{error}</div>}

        <input value={name} onChange={e => setName(e.target.value)} placeholder="Group name..."
          className="w-full px-4 py-3 rounded-xl text-sm mb-4 chat-input"
          style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-primary)' }} />

        <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--text-secondary)' }}>Add Members</p>

        <div className="max-h-52 overflow-y-auto mb-5">
          {friends.length === 0 && (
            <p className="text-sm text-center py-6" style={{ color: 'var(--text-muted)' }}>No friends to add yet</p>
          )}
          {friends.map(f => {
            const initials = f.fullName?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
            const color = colors[f._id?.charCodeAt(0) % colors.length];
            const sel = selected.has(f._id);
            return (
              <div key={f._id} onClick={() => toggle(f._id)}
                className="flex items-center gap-3 p-2.5 rounded-xl cursor-pointer transition-all mb-1"
                style={{ background: sel ? 'rgba(59,110,245,0.1)' : 'transparent', border: sel ? '1px solid rgba(59,110,245,0.2)' : '1px solid transparent' }}
                onMouseEnter={e => { if (!sel) e.currentTarget.style.background = 'var(--bg-hover)'; }}
                onMouseLeave={e => { if (!sel) e.currentTarget.style.background = 'transparent'; }}>
                <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs text-white flex-shrink-0" style={{ background: color }}>{initials}</div>
                <div className="flex-1 text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{f.fullName}</div>
                <div className="w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all"
                  style={{ borderColor: sel ? 'var(--accent)' : 'var(--border)', background: sel ? 'var(--accent)' : 'transparent' }}>
                  {sel && <span style={{ color: 'white', fontSize: 10 }}>✓</span>}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all"
            style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-secondary)', cursor: 'pointer' }}>Cancel</button>
          <button onClick={handleCreate} disabled={loading}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold btn-gradient flex items-center justify-center gap-2">
            {loading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'Create Group'}
          </button>
        </div>
      </div>
    </div>
  );
}
