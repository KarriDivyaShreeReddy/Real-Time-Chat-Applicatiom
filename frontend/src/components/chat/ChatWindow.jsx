import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Phone, Video, Search, MoreVertical, Pin, MessageSquare } from 'lucide-react';
import { appendMessage, updateMessage, prependMessages, setMessages } from '../../context/store';
import { messageAPI } from '../../hooks/useApi';
import useSocket from '../../hooks/useSocket';
import MessageBubble from './MessageBubble';
import MessageInput from './MessageInput';
import ChatSearch from './ChatSearch';

export default function ChatWindow() {
  const dispatch = useDispatch();
  const { activeId, list } = useSelector((s) => s.conversations);
  const { byConversation } = useSelector((s) => s.messages);
  const { typing, onlineUsers } = useSelector((s) => s.ui);
  const { user } = useSelector((s) => s.auth);
  const [showSearch, setShowSearch] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [ctxMsg, setCtxMsg] = useState(null);
  const [replyTo, setReplyTo] = useState(null);
  const [pinnedMsg, setPinnedMsg] = useState(null);
  const [now, setNow] = useState(new Date());
  const messagesEndRef = useRef(null);
  const messagesAreaRef = useRef(null);
  const { joinConversation, markRead } = useSocket();

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  const normalizeDateKey = (date) => {
    const d = new Date(date);
    if (Number.isNaN(d)) return 'invalid';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const getGroupLabel = (date) => {
    const d = new Date(date);
    if (Number.isNaN(d)) return '';

    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const messageDay = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const diffMs = today - messageDay;
    const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';

    const sameYear = d.getFullYear() === now.getFullYear();
    if (sameYear) {
      return d.toLocaleDateString(undefined, { month: 'long', day: 'numeric' });
    }

    return d.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
  };

  const conv = list.find(c => c._id === activeId);
  const messages = byConversation[activeId] || [];
  const typingUsers = activeId ? Object.keys(typing[activeId] || {}) : [];

  const groupedMessages = messages.reduce((groups, message) => {
    const createdAt = message.createdAt || message.time || message.timestamp;
    const key = normalizeDateKey(createdAt || new Date());
    const label = getGroupLabel(createdAt || new Date());
    if (!groups.length || groups[groups.length - 1].dateKey !== key) {
      groups.push({ dateKey: key, label, messages: [message] });
    } else {
      groups[groups.length - 1].messages.push(message);
    }
    return groups;
  }, []);

  function getConvName() {
    if (!conv) return '';
    if (conv.isGroup) return conv.groupName;
    const other = conv.participants?.find(p => p._id !== user?._id);
    return other?.fullName || 'Unknown';
  }

  function getConvInitials() {
    const name = getConvName();
    return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  }

  function getConvColor() {
    if (!conv) return '#3b6ef5';
    if (conv.isGroup) return '#f59e0b';
    const other = conv.participants?.find(p => p._id !== user?._id);
    const colors = ['#7c3aed', '#0ea5e9', '#ec4899', '#f59e0b', '#10b981', '#3b6ef5'];
    return colors[(other?._id?.charCodeAt(0) || 0) % colors.length];
  }

  function getStatus() {
    if (!conv) return '';
    if (conv.isGroup) return `${conv.participants?.length || 0} members`;
    const other = conv.participants?.find(p => p._id !== user?._id);
    if (!other) return '';
    const isOnline = onlineUsers[other._id]?.isOnline ?? other.isOnline;
    return isOnline ? 'Online' : `Last seen ${other.lastSeen ? new Date(other.lastSeen).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'recently'}`;
  }

  function getStatusColor() {
    if (!conv || conv.isGroup) return 'var(--text-secondary)';
    const other = conv.participants?.find(p => p._id !== user?._id);
    const isOnline = onlineUsers[other?._id]?.isOnline ?? other?.isOnline;
    return isOnline ? '#22c55e' : 'var(--text-muted)';
  }

  useEffect(() => {
    if (messagesEndRef.current) messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  useEffect(() => {
    if (activeId) { markRead(activeId); setPage(1); setHasMore(false); setReplyTo(null); setPinnedMsg(null); }
  }, [activeId]);

  async function loadMore() {
    if (!activeId || !hasMore) return;
    const nextPage = page + 1;
    try {
      const data = await messageAPI.getMessages(activeId, nextPage);
      dispatch(prependMessages({ conversationId: activeId, messages: data.messages }));
      setPage(nextPage);
      setHasMore(data.hasMore);
    } catch (e) {}
  }

  function handleScroll(e) {
    if (e.target.scrollTop === 0 && hasMore) loadMore();
  }

  if (!activeId || !conv) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-4 relative" style={{ background: 'var(--bg-deep)' }}>
        <div style={{ opacity: 0.15 }}><MessageSquare size={72} color="var(--accent)" /></div>
        <div className="text-center">
          <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Welcome to Nexus Chat</h2>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Select a conversation to start messaging</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden relative" style={{ background: 'var(--bg-deep)' }}>
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 flex-shrink-0"
        style={{ background: 'var(--bg-dark)', borderBottom: '1px solid var(--border)' }}>
        <div className="flex items-center gap-3">
          <div className="relative flex-shrink-0">
            <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm text-white"
              style={{ background: getConvColor() }}>{getConvInitials()}</div>
            {getStatusColor() === '#22c55e' && (
              <div className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2"
                style={{ background: '#22c55e', borderColor: 'var(--bg-dark)' }} />
            )}
          </div>
          <div>
            <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{getConvName()}</div>
            <div className="text-xs" style={{ color: getStatusColor() }}>
              {typingUsers.length > 0 ? '● typing...' : `● ${getStatus()}`}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {[
            { icon: Phone, action: () => window.dispatchEvent(new CustomEvent('startCall', { detail: { type: 'voice', conv } })) },
            { icon: Video, action: () => window.dispatchEvent(new CustomEvent('startCall', { detail: { type: 'video', conv } })) },
            { icon: Search, action: () => setShowSearch(!showSearch) },
            { icon: MoreVertical, action: () => {} },
          ].map(({ icon: Icon, action }, i) => (
            <button key={i} onClick={action}
              className="w-9 h-9 flex items-center justify-center rounded-xl transition-all"
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
              <Icon size={16} />
            </button>
          ))}
        </div>
      </div>

      {/* Pinned message banner */}
      {pinnedMsg && (
        <div className="flex items-center gap-2 px-5 py-2 text-xs cursor-pointer flex-shrink-0"
          style={{ background: 'rgba(59,110,245,0.08)', borderBottom: '1px solid rgba(59,110,245,0.15)', color: 'var(--accent)' }}
          onClick={() => {}}>
          <Pin size={12} /> <span className="font-semibold">Pinned:</span>
          <span style={{ color: 'var(--text-secondary)' }} className="truncate">{pinnedMsg.content?.slice(0, 60)}</span>
        </div>
      )}

      {/* Chat search overlay */}
      {showSearch && <ChatSearch conversationId={activeId} onClose={() => setShowSearch(false)} />}

      {/* Messages */}
      <div ref={messagesAreaRef} onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-1"
        style={{ scrollbarWidth: 'thin' }}>
        {hasMore && (
          <button onClick={loadMore} className="self-center px-4 py-1.5 rounded-full text-xs mb-2 transition-all"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-secondary)', cursor: 'pointer' }}>
            Load earlier messages
          </button>
        )}

        {groupedMessages.map((group) => (
          <div key={group.dateKey}>
            <div className="flex justify-center my-3">
              <div className="px-3 py-1 text-xs font-semibold" style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '999px', color: 'var(--text-muted)' }}>
                {group.label}
              </div>
            </div>
            {group.messages.map((msg, idx) => {
              const prevMsg = idx > 0 ? group.messages[idx - 1] : null;
              const showAvatar = !prevMsg || prevMsg.sender?._id !== msg.sender?._id;
              return (
                <MessageBubble key={msg._id || msg.tempId} message={msg} isMe={msg.sender?._id === user?._id || msg.sender === user?._id}
                  showAvatar={showAvatar} conversationId={activeId}
                  onReply={(m) => setReplyTo(m)}
                  onPin={(m) => setPinnedMsg(m)}
                  conv={conv} />
              );
            })}
          </div>
        ))}

        {/* Typing indicator */}
        {typingUsers.length > 0 && (
          <div className="flex items-end gap-2 animate-messageIn">
            <div className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs text-white"
              style={{ background: getConvColor(), flexShrink: 0 }}>{getConvInitials()}</div>
            <div className="flex items-center gap-1 px-4 py-3 rounded-2xl rounded-bl-sm"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <div className="typing-dot" /><div className="typing-dot" /><div className="typing-dot" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Reply preview */}
      {replyTo && (
        <div className="flex items-center justify-between px-4 py-2 flex-shrink-0"
          style={{ background: 'rgba(59,110,245,0.08)', borderTop: '1px solid rgba(59,110,245,0.2)' }}>
          <div className="flex items-center gap-2">
            <div className="w-0.5 h-8 rounded-full" style={{ background: 'var(--accent)' }} />
            <div>
              <div className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                {replyTo.sender?._id === user?._id ? 'You' : replyTo.sender?.fullName}
              </div>
              <div className="text-xs truncate max-w-xs" style={{ color: 'var(--text-secondary)' }}>
                {replyTo.content?.slice(0, 60)}
              </div>
            </div>
          </div>
          <button onClick={() => setReplyTo(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 18 }}>✕</button>
        </div>
      )}

      {/* Input */}
      <MessageInput conversationId={activeId} replyTo={replyTo} onReplyClear={() => setReplyTo(null)} />
    </div>
  );
}
