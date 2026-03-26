import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { MessageSquare, Bell, Phone } from 'lucide-react';
import { removeNotification } from '../../context/store';

function NotifPopup({ notif, onRemove }) {
  useEffect(() => {
    const t = setTimeout(() => onRemove(notif.id), 5000);
    return () => clearTimeout(t);
  }, [notif.id, onRemove]);

  const icons = { message: MessageSquare, request: Bell, call: Phone };
  const Icon = icons[notif.type] || Bell;
  const senderName = notif.sender?.fullName || 'Someone';
  const initials = senderName.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  const colors = ['#7c3aed', '#0ea5e9', '#ec4899', '#f59e0b', '#10b981'];
  const color = colors[(notif.sender?._id?.charCodeAt(0) || 0) % colors.length];

  return (
    <div className="notif-popup flex items-center gap-3 p-3 rounded-2xl cursor-pointer"
      style={{ background: 'var(--bg-card)', border: '1px solid var(--border-light)', maxWidth: 300, boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }}
      onClick={() => onRemove(notif.id)}>
      <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs text-white flex-shrink-0"
        style={{ background: color }}>{initials}</div>
      <div className="flex-1 min-w-0">
        <div className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>{senderName}</div>
        <div className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>{notif.text?.slice(0, 50) || '...'}</div>
      </div>
      <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ background: 'rgba(59,110,245,0.15)' }}>
        <Icon size={13} style={{ color: 'var(--accent)' }} />
      </div>
    </div>
  );
}

export default function NotificationManager() {
  const dispatch = useDispatch();
  const { notifications } = useSelector((s) => s.ui);
  const prevCount = React.useRef(notifications.length);

  const playNotificationSound = () => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(750, ctx.currentTime);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.08);
        osc.onended = () => ctx.close();
      } else {
        const beep = new Audio('data:audio/wav;base64,UklGRhQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQgAAAAA');
        beep.play().catch(() => {});
      }
    } catch (error) {
      // ignore sound errors
    }
  };

  useEffect(() => {
    if (notifications.length > prevCount.current) {
      const latest = notifications[0];
      if (latest?.type === 'message') {
        playNotificationSound();
      }
    }
    prevCount.current = notifications.length;
  }, [notifications]);

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none">
      {notifications.slice(0, 4).map(notif => (
        <div key={notif.id} className="pointer-events-auto">
          <NotifPopup notif={notif} onRemove={(id) => dispatch(removeNotification(id))} />
        </div>
      ))}
    </div>
  );
}
