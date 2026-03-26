import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setConversations, setIncomingRequests } from '../context/store';
import { conversationAPI, userAPI } from '../hooks/useApi';
import useSocket from '../hooks/useSocket';
import Sidebar from '../components/sidebar/Sidebar';
import ChatWindow from '../components/chat/ChatWindow';
import CallOverlay from '../components/calls/CallOverlay';
import ProfilePanel from '../components/ui/ProfilePanel';

export default function ChatPage() {
  const dispatch = useDispatch();
  const { activeId } = useSelector((s) => s.conversations);
  const { profilePanelOpen } = useSelector((s) => s.ui);
  useSocket(); // initialise socket connection

  useEffect(() => {
    conversationAPI.getAll()
      .then((d) => dispatch(setConversations(d.conversations)))
      .catch(console.error);
    userAPI.getIncomingRequests()
      .then((d) => dispatch(setIncomingRequests(d.requests)))
      .catch(console.error);
  }, [dispatch]);

  return (
    <div className="fixed inset-0 flex flex-col" style={{ background: 'var(--bg-deep)' }}>
      {/* Background orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="bg-orb bg-orb-1" /><div className="bg-orb bg-orb-2" /><div className="bg-orb bg-orb-3" />
      </div>

      {/* Status bar */}
      <div className="status-bar flex-shrink-0 relative z-10" />

      {/* Main layout */}
      <div className="flex flex-1 overflow-hidden relative z-10">
        <Sidebar />
        <ChatWindow />
        {profilePanelOpen && <ProfilePanel />}
      </div>

      {/* Call overlay */}
      <CallOverlay />
    </div>
  );
}
