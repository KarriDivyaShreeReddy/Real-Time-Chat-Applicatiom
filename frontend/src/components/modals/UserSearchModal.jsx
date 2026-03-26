import React, { useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { X, Search, UserPlus, MessageSquare } from 'lucide-react';
import { addConversation, setActiveConversation, setMessages } from '../../context/store';
import { userAPI, conversationAPI, messageAPI } from '../../hooks/useApi';
import useSocket from '../../hooks/useSocket';

export default function UserSearchModal({ onClose }) {
  const { user } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const { joinConversation } = useSocket();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(new Set());
  const [dmLoading, setDmLoading] = useState(null);
  let searchTimer = null;

  const handleSearch = useCallback((q) => {
    setQuery(q);
    clearTimeout(searchTimer);
    if (!q.trim()) { setResults([]); return; }
    searchTimer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await userAPI.search(q);
        setResults(data.users);
      } catch {} finally { setLoading(false); }
    }, 400);
  }, []);

  async function sendRequest(userId) {
    try {
      await userAPI.sendRequest(userId);
      setSent(s => new Set([...s, userId]));
    } catch (e) { console.error(e); }
  }

  async function openDM(u) {
    setDmLoading(u._id);
    try {
      const data = await conversationAPI.getDM(u._id);
      dispatch(addConversation(data.conversation));
      dispatch(setActiveConversation(data.conversation._id));
      joinConversation(data.conversation._id);
      const msgs = await messageAPI.getMessages(data.conversation._id);
      dispatch(setMessages({ conversationId: data.conversation._id, messages: msgs.messages }));
      onClose();
    } catch (e) { console.error(e); }
    finally { setDmLoading(null); }
  }

  const colors = ['#7c3aed', '#0ea5e9', '#ec4899', '#f59e0b', '#10b981', '#3b6ef5'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center animate-fadeIn"
      style={{ background: 'rgba(5,10,20,0.85)' }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-sm mx-4 rounded-2xl p-6 animate-scaleIn"
        style={{ background: 'var(--bg-card)', border: '1px solid var(--border-light)' }}>
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Search size={18} style={{ color: 'var(--accent)' }} />
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>Find People</h2>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}><X size={16} /></button>
        </div>

        <div className="relative mb-4">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <input autoFocus value={query} onChange={e => handleSearch(e.target.value)}
            placeholder="Search by name or username..." className="w-full pl-9 pr-4 py-3 rounded-xl text-sm chat-input"
            style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-primary)' }} />
        </div>

        <div className="max-h-72 overflow-y-auto">
          {loading && <div className="text-center py-8 text-sm" style={{ color: 'var(--text-muted)' }}>Searching...</div>}
          {!loading && query && results.length === 0 && (
            <div className="text-center py-8 text-sm" style={{ color: 'var(--text-muted)' }}>No users found</div>
          )}
          {!query && (
            <div className="text-center py-8 text-sm" style={{ color: 'var(--text-muted)' }}>
              <Search size={32} style={{ opacity: 0.2, margin: '0 auto 8px' }} />
              Search for users to connect
            </div>
          )}
          {results.map(u => {
            const initials = u.fullName?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
            const color = colors[u._id?.charCodeAt(0) % colors.length];
            const alreadySent = sent.has(u._id);
            return (
              <div key={u._id} className="flex items-center gap-3 p-3 rounded-xl mb-1 animate-fadeIn"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border)' }}>
                <div className="relative flex-shrink-0">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm text-white" style={{ background: color }}>{initials}</div>
                  {u.isOnline && <div className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2" style={{ background: '#22c55e', borderColor: 'var(--bg-input)' }} />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{u.fullName}</div>
                  <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>@{u.username}</div>
                </div>
                <div className="flex gap-1.5">
                  <button onClick={() => openDM(u)} disabled={dmLoading === u._id}
                    className="w-8 h-8 rounded-lg flex items-center justify-center transition-all"
                    style={{ background: 'rgba(59,110,245,0.15)', border: '1px solid rgba(59,110,245,0.2)', cursor: 'pointer', color: 'var(--accent)' }}>
                    {dmLoading === u._id ? <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin" /> : <MessageSquare size={13} />}
                  </button>
                  <button onClick={() => sendRequest(u._id)} disabled={alreadySent}
                    className="w-8 h-8 rounded-lg flex items-center justify-center transition-all"
                    style={{ background: alreadySent ? 'rgba(34,197,94,0.15)' : 'rgba(59,110,245,0.1)', border: alreadySent ? '1px solid rgba(34,197,94,0.3)' : '1px solid rgba(59,110,245,0.2)', cursor: alreadySent ? 'default' : 'pointer', color: alreadySent ? '#4ade80' : 'var(--accent)' }}>
                    {alreadySent ? '✓' : <UserPlus size={13} />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
