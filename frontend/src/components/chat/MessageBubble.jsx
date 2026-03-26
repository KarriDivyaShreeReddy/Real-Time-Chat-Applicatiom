import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Reply, Smile, Pin, Forward, Trash2, Edit2, MoreHorizontal } from 'lucide-react';
import { format } from 'date-fns';
import { deleteMessageAction, addReaction, updateMessage } from '../../context/store';
import { messageAPI } from '../../hooks/useApi';

const REACTIONS = ['❤️', '👍', '😂', '😮', '😢', '🔥'];

export default function MessageBubble({ message, isMe, showAvatar, conversationId, onReply, onPin, conv }) {
  const dispatch = useDispatch();
  const [showActions, setShowActions] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(message.content);

  const time = message.createdAt
    ? format(new Date(message.createdAt), 'h:mm a')
    : (message.time || '');

  function getTick() {
    if (!isMe) return null;
    if (message.status === 'read') return <span style={{ color: '#60a5fa', fontSize: 11 }}>✓✓</span>;
    if (message.status === 'delivered') return <span style={{ color: 'rgba(255,255,255,0.65)', fontSize: 11 }}>✓✓</span>;
    return <span style={{ color: 'rgba(255,255,255,0.35)', fontSize: 11 }}>✓</span>;
  }

  async function handleReact(emoji) {
    setShowEmojiPicker(false);
    try {
      const data = await messageAPI.reactToMessage(message._id, emoji);
      dispatch(addReaction({ conversationId, messageId: message._id, reactions: data.reactions }));
    } catch {}
  }

  async function handleDelete() {
    setShowActions(false);
    const deleteForEveryone = isMe && window.confirm('Delete for everyone? Click OK for everyone, Cancel for me.');
    const deleteFor = deleteForEveryone ? 'everyone' : 'me';
    try {
      await messageAPI.deleteMessage(message._id, deleteFor);
      dispatch(deleteMessageAction({ conversationId, messageId: message._id }));
    } catch {
      window.alert('Failed to delete message.');
    }
  }

  async function handleEdit() {
    if (!editText.trim() || editText === message.content) { setEditing(false); return; }
    try {
      const data = await messageAPI.editMessage(message._id, editText);
      dispatch(updateMessage({ conversationId, messageId: message._id, update: { content: editText, isEdited: true } }));
      setEditing(false);
    } catch {}
  }

  function renderContent() {
    if (message.isDeleted) return <span style={{ opacity: 0.5, fontStyle: 'italic' }}>This message was deleted</span>;
    if (message.type === 'image') return (
      <div>
        <div className="w-48 h-36 rounded-xl flex items-center justify-center mt-1 cursor-pointer overflow-hidden"
          style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)' }}>
          {message.mediaUrl
            ? <img src={message.mediaUrl} alt="shared" className="w-full h-full object-cover" />
            : <span style={{ fontSize: 32 }}>🖼️</span>}
        </div>
        {message.content && <p className="text-sm mt-1">{message.content}</p>}
      </div>
    );
    if (message.type === 'video') return (
      <div className="w-48 h-36 rounded-xl flex items-center justify-center mt-1 cursor-pointer"
        style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.1)' }}>
        <span style={{ fontSize: 36 }}>▶️</span>
      </div>
    );
    if (message.type === 'voice' || message.type === 'audio') return (
      <div className="flex items-center gap-2 py-1">
        <button className="w-8 h-8 rounded-full flex items-center justify-center text-xs"
          style={{ background: isMe ? 'rgba(255,255,255,0.2)' : 'var(--accent)', border: 'none', cursor: 'pointer', color: 'white' }}>▶</button>
        <div className="flex items-center gap-0.5 h-6">
          {Array(16).fill(0).map((_, i) => (
            <div key={i} className="wave-bar rounded-sm" style={{ animationDelay: `${i * 0.06}s`, height: Math.random() * 14 + 4 + 'px' }} />
          ))}
        </div>
        <span className="text-xs opacity-60">{message.mediaMetadata?.duration ? `0:${String(Math.floor(message.mediaMetadata.duration)).padStart(2, '0')}` : '0:05'}</span>
        {message.isRealTime && (
          <div className="flex items-center gap-1 ml-2">
            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
            <span className="text-xs text-red-500">LIVE</span>
          </div>
        )}
      </div>
    );
    if (message.type === 'document') return (
      <div className="flex items-center gap-2 py-1">
        <span style={{ fontSize: 28 }}>📄</span>
        <div>
          <div className="text-sm font-semibold">{message.mediaMetadata?.fileName || 'Document'}</div>
          <div className="text-xs opacity-60">{message.mediaMetadata?.fileSize ? `${Math.round(message.mediaMetadata.fileSize / 1024)} KB` : ''}</div>
        </div>
      </div>
    );
    if (editing) return (
      <div className="flex flex-col gap-1">
        <textarea value={editText} onChange={e => setEditText(e.target.value)} autoFocus
          className="text-sm rounded-lg px-2 py-1 resize-none"
          style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.2)', color: 'inherit', fontFamily: 'inherit', minWidth: 180 }}
          rows={2} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleEdit(); } if (e.key === 'Escape') setEditing(false); }} />
        <div className="flex gap-1">
          <button onClick={handleEdit} className="text-xs px-2 py-0.5 rounded" style={{ background: 'var(--accent)', color: 'white', border: 'none', cursor: 'pointer' }}>Save</button>
          <button onClick={() => setEditing(false)} className="text-xs px-2 py-0.5 rounded" style={{ background: 'rgba(255,255,255,0.1)', color: 'inherit', border: 'none', cursor: 'pointer' }}>Cancel</button>
        </div>
      </div>
    );
    return <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{message.content}</p>;
  }

  const initials = (message.sender?.fullName || '').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?';
  const colors = ['#7c3aed', '#0ea5e9', '#ec4899', '#f59e0b', '#10b981'];
  const color = colors[(message.sender?._id?.charCodeAt(0) || 0) % colors.length];

  return (
    <div className={`flex items-end gap-2 animate-messageIn ${isMe ? 'flex-row-reverse' : ''}`}
      onMouseEnter={() => setShowActions(true)} onMouseLeave={() => { setShowActions(false); setShowEmojiPicker(false); }}>

      {/* Avatar */}
      {!isMe && (
        <div className="flex-shrink-0 mb-1" style={{ width: 28 }}>
          {showAvatar && (
            <div className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs text-white"
              style={{ background: color }}>{initials}</div>
          )}
        </div>
      )}

      <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-xs lg:max-w-md`}>
        {/* Reply preview */}
        {message.replyTo && (
          <div className="px-3 py-1.5 rounded-xl mb-1 max-w-full"
            style={{ background: 'rgba(255,255,255,0.06)', borderLeft: '3px solid var(--accent)', opacity: 0.8 }}>
            <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>{message.replyTo.content?.slice(0, 50) || 'Message'}</p>
          </div>
        )}

        {/* Bubble */}
        <div className={`relative px-4 py-2.5 rounded-2xl ${isMe ? 'bubble-mine rounded-br-sm' : 'bubble-theirs rounded-bl-sm'}`}>
          {renderContent()}
          <div className={`flex items-center gap-1 mt-1 text-xs ${isMe ? 'justify-end' : 'justify-start'}`} style={{ opacity: 0.6 }}>
            <span>{time}</span>
            {message.isEdited && <span style={{ fontSize: 10 }}>edited</span>}
            {getTick()}
          </div>
        </div>

        {/* Reactions */}
        {message.reactions?.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {Object.entries(message.reactions.reduce((acc, r) => { acc[r.emoji] = (acc[r.emoji] || 0) + 1; return acc; }, {})).map(([emoji, count]) => (
              <button key={emoji} onClick={() => handleReact(emoji)}
                className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs transition-all"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text-primary)' }}>
                {emoji} <span style={{ color: 'var(--text-secondary)' }}>{count}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Action buttons */}
      {showActions && !message.isDeleted && (
        <div className={`flex items-center gap-1 mb-2 ${isMe ? 'flex-row-reverse' : ''}`}>
          {/* Emoji react */}
          <div className="relative">
            <button onClick={() => setShowEmojiPicker(!showEmojiPicker)}
              className="w-7 h-7 rounded-full flex items-center justify-center transition-all"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text-secondary)' }}>
              <Smile size={12} />
            </button>
            {showEmojiPicker && (
              <div className={`absolute bottom-8 flex gap-1 p-2 rounded-xl z-20 animate-scaleIn ${isMe ? 'right-0' : 'left-0'}`}
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border-light)', boxShadow: '0 8px 24px rgba(0,0,0,0.5)' }}>
                {REACTIONS.map(e => (
                  <button key={e} onClick={() => handleReact(e)}
                    className="text-base transition-transform hover:scale-125"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px' }}>{e}</button>
                ))}
              </div>
            )}
          </div>
          <button onClick={() => onReply(message)}
            className="w-7 h-7 rounded-full flex items-center justify-center transition-all"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text-secondary)' }}>
            <Reply size={12} />
          </button>
          {isMe && !message.isDeleted && message.type === 'text' && (
            <button onClick={() => { setEditing(true); setShowActions(false); }}
              className="w-7 h-7 rounded-full flex items-center justify-center transition-all"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text-secondary)' }}>
              <Edit2 size={12} />
            </button>
          )}
          <button onClick={() => onPin(message)}
            className="w-7 h-7 rounded-full flex items-center justify-center transition-all"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text-secondary)' }}>
            <Pin size={12} />
          </button>
          <button onClick={handleDelete}
            className="w-7 h-7 rounded-full flex items-center justify-center transition-all"
            style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', cursor: 'pointer', color: '#f87171' }}>
            <Trash2 size={12} />
          </button>
        </div>
      )}
    </div>
  );
}
