import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { MessageSquare, CheckCircle, XCircle, ShieldX } from 'lucide-react';
import { removeRequest } from '../../context/store';
import { userAPI, conversationAPI } from '../../hooks/useApi';
import { setActiveConversation, setMessages, addConversation } from '../../context/store';
import { messageAPI } from '../../hooks/useApi';
import useSocket from '../../hooks/useSocket';

export function FriendsList() {
  const { list } = useSelector((s) => s.conversations);
  const { user } = useSelector((s) => s.auth);
  const { onlineUsers } = useSelector((s) => s.ui);
  const dispatch = useDispatch();
  const { joinConversation } = useSocket();

  const friends = list.filter(c => !c.isGroup).map(c => {
    const other = c.participants?.find(p => p._id !== user?._id);
    return other ? { ...other, convId: c._id } : null;
  }).filter(Boolean);

  async function openDM(friend) {
    try {
      const data = await conversationAPI.getDM(friend._id);
      dispatch(addConversation(data.conversation));
      dispatch(setActiveConversation(data.conversation._id));
      joinConversation(data.conversation._id);
      const msgs = await messageAPI.getMessages(data.conversation._id);
      dispatch(setMessages({ conversationId: data.conversation._id, messages: msgs.messages }));
    } catch (e) { console.error(e); }
  }

  const colors = ['#7c3aed', '#0ea5e9', '#ec4899', '#f59e0b', '#10b981'];

  if (friends.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3" style={{ color: 'var(--text-muted)' }}>
        <span style={{ fontSize: 40, opacity: 0.3 }}>👥</span>
        <p className="text-sm">No friends yet</p>
        <p className="text-xs text-center px-4">Search for users and send a message request to connect</p>
      </div>
    );
  }

  return (
    <div>
      {friends.map(friend => {
        const isOnline = onlineUsers[friend._id]?.isOnline ?? friend.isOnline;
        const color = colors[friend._id?.charCodeAt(0) % colors.length];
        const initials = friend.fullName?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '??';
        return (
          <div key={friend._id} className="flex items-center gap-3 px-3 py-3 cursor-pointer transition-all"
            style={{ borderBottom: '1px solid rgba(255,255,255,0.025)' }}
            onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
            <div className="relative flex-shrink-0">
              <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm text-white" style={{ background: color }}>{initials}</div>
              {isOnline && <div className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2" style={{ background: '#22c55e', borderColor: 'var(--bg-dark)' }} />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{friend.fullName}</div>
              <div className="text-xs" style={{ color: isOnline ? '#22c55e' : 'var(--text-muted)' }}>{isOnline ? 'Online' : 'Offline'}</div>
            </div>
            <button onClick={() => openDM(friend)} className="p-2 rounded-lg transition-all"
              style={{ background: 'rgba(59,110,245,0.1)', border: 'none', cursor: 'pointer', color: 'var(--accent)' }}>
              <MessageSquare size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function RequestsList() {
  const dispatch = useDispatch();
  const { incoming } = useSelector((s) => s.requests);
  const { joinConversation } = useSocket();

  async function handle(requestId, action) {
    try {
      await userAPI.handleRequest(requestId, action);
      dispatch(removeRequest(requestId));
      if (action === 'accept') {
        // Refresh conversations after accepting
        const { conversationAPI: cAPI } = await import('../../hooks/useApi');
        const data = await cAPI.getAll();
        const { setConversations } = await import('../../context/store');
        dispatch(setConversations(data.conversations));
      }
    } catch (e) { console.error(e); }
  }

  const colors = ['#7c3aed', '#0ea5e9', '#ec4899', '#f59e0b', '#10b981'];

  if (incoming.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3" style={{ color: 'var(--text-muted)' }}>
        <span style={{ fontSize: 40, opacity: 0.3 }}>📩</span>
        <p className="text-sm">No pending requests</p>
      </div>
    );
  }

  return (
    <div>
      {incoming.map(req => {
        const sender = req.from;
        const color = colors[sender?._id?.charCodeAt(0) % colors.length];
        const initials = sender?.fullName?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '??';
        return (
          <div key={req._id} className="px-3 py-3 animate-fadeIn" style={{ borderBottom: '1px solid rgba(255,255,255,0.025)' }}>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm text-white flex-shrink-0" style={{ background: color }}>{initials}</div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{sender?.fullName}</div>
                <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>@{sender?.username} · wants to message you</div>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => handle(req._id, 'accept')}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all"
                style={{ background: 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.3)', color: '#4ade80', cursor: 'pointer' }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(34,197,94,0.25)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(34,197,94,0.15)'}>
                <CheckCircle size={13} /> Accept
              </button>
              <button onClick={() => handle(req._id, 'decline')}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-secondary)', cursor: 'pointer' }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                onMouseLeave={e => e.currentTarget.style.background = 'var(--bg-input)'}>
                <XCircle size={13} /> Decline
              </button>
              <button onClick={() => handle(req._id, 'block')}
                className="flex items-center justify-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold transition-all"
                style={{ background: 'rgba(127,29,29,0.3)', border: '1px solid rgba(239,68,68,0.2)', color: '#fca5a5', cursor: 'pointer' }}>
                <ShieldX size={13} />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default FriendsList;
