import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Settings, LogOut, Users, MessageSquare, Bell, Search, Plus } from 'lucide-react';
import { setActiveConversation, setActiveTab, setProfilePanel, logout } from '../../context/store';
import { authAPI, conversationAPI } from '../../hooks/useApi';
import ConversationList from './ConversationList';
import FriendsList from './FriendsList';
import RequestsList from './RequestsList';
import NewGroupModal from '../modals/NewGroupModal';
import UserSearchModal from '../modals/UserSearchModal';

const TABS = [
  { id: 'chats', label: 'Chats', icon: MessageSquare },
  { id: 'friends', label: 'Friends', icon: Users },
  { id: 'requests', label: 'Requests', icon: Bell },
];

export default function Sidebar() {
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);
  const { activeTab } = useSelector((s) => s.ui);
  const { incoming } = useSelector((s) => s.requests);
  const [search, setSearch] = useState('');
  const [showNewGroup, setShowNewGroup] = useState(false);
  const [showUserSearch, setShowUserSearch] = useState(false);

  const handleLogout = async () => {
    try { await authAPI.logout(); } catch {}
    dispatch(logout());
  };

  const getInitials = (name = '') => name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  const avatarColor = ['#7c3aed', '#0ea5e9', '#ec4899', '#f59e0b', '#10b981'][user?._id?.charCodeAt(0) % 5 || 0];

  return (
    <>
      <div className="flex flex-col flex-shrink-0 relative z-10" style={{ width: 300, background: 'var(--bg-dark)', borderRight: '1px solid var(--border)' }}>

        {/* Header */}
        <div className="flex items-center gap-2.5 p-3.5 flex-shrink-0" style={{ borderBottom: '1px solid var(--border)' }}>
          <button onClick={() => dispatch(setProfilePanel(true))}
            className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 transition-all hover:opacity-80"
            style={{ background: avatarColor, color: 'white' }}>
            {getInitials(user?.fullName)}
          </button>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>{user?.fullName}</div>
            <div className="text-xs flex items-center gap-1" style={{ color: '#22c55e' }}>
              <span className="w-2 h-2 bg-green-500 rounded-full inline-block" />Online
            </div>
          </div>
          <button onClick={() => setShowUserSearch(true)} className="p-2 rounded-lg transition-all" style={{ color: 'var(--text-secondary)' }}
            onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
            <Search size={16} />
          </button>
          <button onClick={() => setShowNewGroup(true)} className="p-2 rounded-lg transition-all" style={{ color: 'var(--text-secondary)' }}
            onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
            <Plus size={16} />
          </button>
          <button onClick={() => dispatch(setProfilePanel(true))} className="p-2 rounded-lg transition-all" style={{ color: 'var(--text-secondary)' }}
            onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
            <Settings size={16} />
          </button>
        </div>

        {/* Search */}
        <div className="px-3 py-2 flex-shrink-0" style={{ borderBottom: '1px solid var(--border)' }}>
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search users or chats..."
              className="w-full pl-8 pr-3 py-2 rounded-lg text-xs chat-input"
              style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-primary)' }} />
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-shrink-0" style={{ borderBottom: '1px solid var(--border)' }}>
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => dispatch(setActiveTab(id))}
              className="flex-1 py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 relative transition-all"
              style={{ background: 'none', border: 'none', cursor: 'pointer', borderBottom: activeTab === id ? '2px solid var(--accent)' : '2px solid transparent', color: activeTab === id ? 'var(--accent)' : 'var(--text-muted)' }}>
              <Icon size={13} />
              {label}
              {id === 'requests' && incoming.length > 0 && (
                <span className="w-4 h-4 rounded-full text-xs flex items-center justify-center font-bold" style={{ background: 'var(--accent)', color: 'white', fontSize: 9 }}>{incoming.length}</span>
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {activeTab === 'chats' && <ConversationList search={search} />}
          {activeTab === 'friends' && <FriendsList />}
          {activeTab === 'requests' && <RequestsList />}
        </div>

        {/* Footer */}
        <div className="flex-shrink-0" style={{ borderTop: '1px solid var(--border)' }}>
          <button onClick={() => dispatch(setProfilePanel(true))}
            className="w-full flex items-center gap-2.5 px-4 py-3 text-xs transition-all"
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
            onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
            <Settings size={15} /><span>Profile &amp; Settings</span>
          </button>
          <button onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-4 py-3 text-xs transition-all"
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.08)'; e.currentTarget.style.color = '#f87171'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-secondary)'; }}>
            <LogOut size={15} /><span>Logout</span>
          </button>
        </div>
      </div>

      {showNewGroup && <NewGroupModal onClose={() => setShowNewGroup(false)} />}
      {showUserSearch && <UserSearchModal onClose={() => setShowUserSearch(false)} />}
    </>
  );
}
