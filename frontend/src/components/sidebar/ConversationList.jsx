import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { formatDistanceToNow } from 'date-fns';
import { Pin, BellOff, Archive, Trash2, MoreVertical } from 'lucide-react';
import { setActiveConversation, setMessages } from '../../context/store';
import { messageAPI } from '../../hooks/useApi';
import useSocket from '../../hooks/useSocket';

export default function ConversationList({ search }) {
  const dispatch = useDispatch();
  const { list, activeId } = useSelector((s) => s.conversations);
  const { user } = useSelector((s) => s.auth);
  const { onlineUsers } = useSelector((s) => s.ui);
  const [pinned, setPinned] = useState(new Set());
  const [muted, setMuted] = useState(new Set());
  const [archived, setArchived] = useState(new Set());
  const [ctxMenu, setCtxMenu] = useState(null);
  const { joinConversation, leaveConversation } = useSocket();

  const filtered = list.filter(c => {
    if (archived.has(c._id)) return false;
    if (!search) return true;
    const name = getConvName(c, user);
    return name.toLowerCase().includes(search.toLowerCase());
  }).sort((a, b) => {
    if (pinned.has(a._id) && !pinned.has(b._id)) return -1;
    if (!pinned.has(a._id) && pinned.has(b._id)) return 1;
    return new Date(b.lastActivity) - new Date(a.lastActivity);
  });

  function getConvName(conv, me) {
    if (conv.isGroup) return conv.groupName;
    const other = conv.participants?.find(p => p._id !== me?._id);
    return other?.fullName || 'Unknown';
  }

  function getConvAvatar(conv, me) {
    if (conv.isGroup) return conv.groupName?.slice(0, 2).toUpperCase() || 'GR';
    const other = conv.participants?.find(p => p._id !== me?._id);
    return other?.fullName?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '??';
  }

  function getConvColor(conv, me) {
    const colors = ['#7c3aed', '#0ea5e9', '#ec4899', '#f59e0b', '#10b981', '#3b6ef5', '#f97316'];
    if (conv.isGroup) return '#f59e0b';
    const other = conv.participants?.find(p => p._id !== me?._id);
    return colors[(other?._id?.charCodeAt(0) || 0) % colors.length];
  }

  function isOnline(conv, me) {
    if (conv.isGroup) return false;
    const other = conv.participants?.find(p => p._id !== me?._id);
    return other ? (onlineUsers[other._id]?.isOnline ?? other.isOnline) : false;
  }

  function getLastMsg(conv) {
    const msg = conv.lastMessage;
    if (!msg) return 'Say hello! 👋';
    if (msg.isDeleted) return 'Message deleted';
    if (msg.type === 'image') return '📷 Photo';
    if (msg.type === 'video') return '🎥 Video';
    if (msg.type === 'audio' || msg.type === 'voice') return '🎙 Voice note';
    if (msg.type === 'document') return '📄 Document';
    const isMe = msg.sender?._id === user?._id || msg.sender === user?._id;
    return (isMe ? 'You: ' : '') + (msg.content?.slice(0, 35) || '');
  }

  function getTime(conv) {
    const t = conv.lastMessage?.createdAt || conv.lastActivity;
    if (!t) return '';
    try { return formatDistanceToNow(new Date(t), { addSuffix: false }).replace('about ', '').replace(' minutes', 'm').replace(' minute', 'm').replace(' hours', 'h').replace(' hour', 'h').replace(' days', 'd').replace(' day', 'd'); }
    catch { return ''; }
  }

  function getTick(msg, me) {
    if (!msg || msg.sender?._id !== me?._id) return null;
    if (msg.status === 'read') return <span style={{ color: '#60a5fa', fontSize: 11 }}>✓✓</span>;
    if (msg.status === 'delivered') return <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11 }}>✓✓</span>;
    return <span style={{ color: 'rgba(255,255,255,0.35)', fontSize: 11 }}>✓</span>;
  }

  async function openConv(conv) {
    if (activeId) leaveConversation(activeId);
    dispatch(setActiveConversation(conv._id));
    joinConversation(conv._id);
    try {
      const data = await messageAPI.getMessages(conv._id);
      dispatch(setMessages({ conversationId: conv._id, messages: data.messages }));
      await messageAPI.markAsRead(conv._id);
    } catch (e) { console.error(e); }
    setCtxMenu(null);
  }

  function handleCtx(e, convId) {
    e.preventDefault();
    e.stopPropagation();
    setCtxMenu({ id: convId, x: e.clientX, y: e.clientY });
  }

  function closeCtx() { setCtxMenu(null); }

  return (
    <div className="relative" onClick={closeCtx}>
      {filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 gap-3" style={{ color: 'var(--text-muted)' }}>
          <span style={{ fontSize: 40, opacity: 0.3 }}>💬</span>
          <p className="text-sm">No conversations yet</p>
        </div>
      )}

      {filtered.map(conv => {
        const name = getConvName(conv, user);
        const other = conv.participants?.find(p => p._id !== user?._id);
        const avatarSrc = other?.profilePicture;
        const ava = getConvAvatar(conv, user);
        const color = getConvColor(conv, user);
        const online = isOnline(conv, user);
        const lastMsg = getLastMsg(conv);
        const time = getTime(conv);
        const isActive = activeId === conv._id;
        const isPinned = pinned.has(conv._id);
        const isMuted = muted.has(conv._id);

        return (
          <div key={conv._id}
            onClick={() => openConv(conv)}
            onContextMenu={(e) => handleCtx(e, conv._id)}
            className="flex items-center gap-3 px-3 py-3 cursor-pointer transition-all relative animate-fadeIn"
            style={{
              background: isActive ? 'rgba(59,110,245,0.1)' : 'transparent',
              borderRight: isActive ? '2px solid var(--accent)' : '2px solid transparent',
              borderBottom: '1px solid rgba(255,255,255,0.025)',
            }}
            onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'var(--bg-hover)'; }}
            onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}>

            {/* Avatar */}
            <div className="relative flex-shrink-0">
              <div className="w-11 h-11 rounded-full overflow-hidden flex items-center justify-center font-bold text-sm text-white"
                style={{ background: avatarSrc ? 'transparent' : color }}>
                {avatarSrc ? <img src={avatarSrc} alt="avatar" className="w-full h-full object-cover" /> : ava}
              </div>
              {online && (
                <div className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2"
                  style={{ background: '#22c55e', borderColor: 'var(--bg-dark)' }} />
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{name}</span>
                  {isPinned && <Pin size={10} style={{ color: 'var(--accent)', flexShrink: 0 }} />}
                  {isMuted && <BellOff size={10} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />}
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  {getTick(conv.lastMessage, user)}
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{time}</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>{lastMsg}</span>
              </div>
            </div>
          </div>
        );
      })}

      {/* Context menu */}
      {ctxMenu && (
        <div className="fixed rounded-xl py-1 z-50 animate-scaleIn"
          style={{ left: Math.min(ctxMenu.x, window.innerWidth - 180), top: Math.min(ctxMenu.y, window.innerHeight - 200), background: 'var(--bg-card)', border: '1px solid var(--border-light)', minWidth: 170, boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }}
          onClick={e => e.stopPropagation()}>
          {[
            { icon: Pin, label: pinned.has(ctxMenu.id) ? 'Unpin' : 'Pin', action: () => { const s = new Set(pinned); s.has(ctxMenu.id) ? s.delete(ctxMenu.id) : s.add(ctxMenu.id); setPinned(s); closeCtx(); } },
            { icon: BellOff, label: muted.has(ctxMenu.id) ? 'Unmute' : 'Mute', action: () => { const s = new Set(muted); s.has(ctxMenu.id) ? s.delete(ctxMenu.id) : s.add(ctxMenu.id); setMuted(s); closeCtx(); } },
            { icon: Archive, label: 'Archive', action: () => { const s = new Set(archived); s.add(ctxMenu.id); setArchived(s); closeCtx(); } },
            { icon: Trash2, label: 'Delete', danger: true, action: () => closeCtx() },
          ].map(({ icon: Icon, label, danger, action }) => (
            <button key={label} onClick={action}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm transition-all"
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: danger ? '#f87171' : 'var(--text-primary)', textAlign: 'left' }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
              <Icon size={14} />{label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
