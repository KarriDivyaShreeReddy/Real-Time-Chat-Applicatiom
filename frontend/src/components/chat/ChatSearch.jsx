import React, { useState } from 'react';
import { Search, X } from 'lucide-react';
import { messageAPI } from '../../hooks/useApi';

export default function ChatSearch({ conversationId, onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  async function handleSearch(q) {
    setQuery(q);
    if (!q.trim()) { setResults([]); return; }
    setLoading(true);
    try {
      const data = await messageAPI.searchMessages(q);
      setResults(data.results.filter(r => r.conversation?._id === conversationId || r.conversation === conversationId));
    } catch {} finally { setLoading(false); }
  }

  function highlight(text, q) {
    if (!q) return text;
    const parts = text.split(new RegExp(`(${q})`, 'gi'));
    return parts.map((part, i) => part.toLowerCase() === q.toLowerCase()
      ? <mark key={i} style={{ background: 'rgba(59,110,245,0.3)', color: 'var(--accent)', borderRadius: 3 }}>{part}</mark>
      : part);
  }

  return (
    <div className="absolute inset-0 flex flex-col z-20 animate-fadeIn"
      style={{ background: 'var(--bg-deep)' }}>
      <div className="flex items-center gap-3 px-4 py-3 flex-shrink-0"
        style={{ background: 'var(--bg-dark)', borderBottom: '1px solid var(--border)' }}>
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <input autoFocus value={query} onChange={e => handleSearch(e.target.value)}
            placeholder="Search messages..." className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm chat-input"
            style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-primary)' }} />
        </div>
        <button onClick={onClose} className="w-9 h-9 flex items-center justify-center rounded-xl transition-all"
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
          onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
          <X size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {loading && <div className="text-center py-8 text-sm" style={{ color: 'var(--text-muted)' }}>Searching...</div>}
        {!loading && query && results.length === 0 && (
          <div className="text-center py-8 text-sm" style={{ color: 'var(--text-muted)' }}>No results for "{query}"</div>
        )}
        {results.map(msg => (
          <div key={msg._id} className="flex items-start gap-3 p-3 rounded-xl mb-2 cursor-pointer transition-all"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
            onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent)'}
            onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}>
            <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs text-white flex-shrink-0"
              style={{ background: '#3b6ef5' }}>
              {msg.sender?.fullName?.slice(0, 2).toUpperCase() || '??'}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>{msg.sender?.fullName}</span>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{msg.createdAt ? new Date(msg.createdAt).toLocaleDateString() : ''}</span>
              </div>
              <p className="text-sm" style={{ color: 'var(--text-primary)' }}>{highlight(msg.content || '', query)}</p>
            </div>
          </div>
        ))}
        {!query && (
          <div className="flex flex-col items-center justify-center h-full gap-3" style={{ color: 'var(--text-muted)', paddingTop: 60 }}>
            <Search size={40} style={{ opacity: 0.2 }} />
            <p className="text-sm">Type to search messages</p>
          </div>
        )}
      </div>
    </div>
  );
}
