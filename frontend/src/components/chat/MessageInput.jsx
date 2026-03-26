import React, { useState, useRef, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { Paperclip, Mic, Send, Smile, Image, FileText, X } from 'lucide-react';
import { appendMessage, updateMessage } from '../../context/store';
import { uploadAPI } from '../../hooks/useApi';
import useSocket from '../../hooks/useSocket';

const EMOJIS = ['😄','😂','😍','👍','🔥','❤️','🎉','😢','🙏','😮','🤔','😎','🥳','💪','✨','🌟','😊','🫡','💯','👏'];

export default function MessageInput({ conversationId, replyTo, onReplyClear }) {
  const dispatch = useDispatch();
  const [text, setText] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [realTimeVoice, setRealTimeVoice] = useState(false);
  const [voicePeer, setVoicePeer] = useState(null);
  const [voiceStream, setVoiceStream] = useState(null);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingTimerRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const { sendMessage, startTyping, stopTyping, voicePeerRef, voiceStreamRef } = useSocket();

  const handleTyping = useCallback(() => {
    startTyping(conversationId);
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => stopTyping(conversationId), 2000);
  }, [conversationId, startTyping, stopTyping]);

  async function startRealTimeVoice() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      voiceStreamRef.current = stream;
      setVoiceStream(stream);
      setRealTimeVoice(true);

      // Create WebRTC peer for real-time audio
      const peer = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
      });
      voicePeerRef.current = peer;
      setVoicePeer(peer);

      // Add audio track to peer
      stream.getTracks().forEach(track => peer.addTrack(track, stream));

      // Handle ICE candidates
      peer.onicecandidate = (event) => {
        if (event.candidate) {
          // Send ICE candidate to other participants via socket
          sendMessage({
            conversationId,
            type: 'voice:ice',
            content: JSON.stringify(event.candidate),
            tempId: Date.now().toString()
          });
        }
      };

      // Create offer
      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);

      // Send offer to other participants
      sendMessage({
        conversationId,
        type: 'voice:offer',
        content: JSON.stringify(offer),
        tempId: Date.now().toString()
      });

    } catch (error) {
      console.error('Error starting real-time voice:', error);
      alert('Microphone access denied');
    }
  }

  function stopRealTimeVoice() {
    if (voiceStreamRef.current) {
      voiceStreamRef.current.getTracks().forEach(track => track.stop());
      voiceStreamRef.current = null;
      setVoiceStream(null);
    }
    if (voicePeerRef.current) {
      voicePeerRef.current.close();
      voicePeerRef.current = null;
      setVoicePeer(null);
    }
    setRealTimeVoice(false);

    // Send stop signal
    sendMessage({
      conversationId,
      type: 'voice:stop',
      tempId: Date.now().toString()
    });
  }

  function autoResize(el) {
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 120) + 'px';
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMsg(); }
  }

  function sendMsg() {
    const content = text.trim();
    if (!content || !conversationId) return;
    const tempId = Date.now().toString();
    const tempMsg = { tempId, _id: tempId, conversation: conversationId, sender: { _id: 'me' }, content, type: 'text', status: 'sent', createdAt: new Date().toISOString(), replyTo: replyTo ? { content: replyTo.content, sender: replyTo.sender } : null };
    dispatch(appendMessage({ conversationId, message: tempMsg }));
    sendMessage({ conversationId, content, type: 'text', replyTo: replyTo?._id, tempId });
    setText(''); if (onReplyClear) onReplyClear();
    stopTyping(conversationId);
    if (textareaRef.current) { textareaRef.current.style.height = 'auto'; textareaRef.current.focus(); }
    setShowEmoji(false);
  }

  async function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file || !conversationId) return;
    setUploading(true);
    try {
      let uploadFn, msgType;
      if (file.type.startsWith('image/')) { uploadFn = uploadAPI.uploadImage; msgType = 'image'; }
      else if (file.type.startsWith('video/')) { uploadFn = uploadAPI.uploadVideo; msgType = 'video'; }
      else { uploadFn = uploadAPI.uploadDocument; msgType = 'document'; }
      const data = await uploadFn(file);
      const tempId = Date.now().toString();
      const tempMsg = { tempId, _id: tempId, conversation: conversationId, sender: { _id: 'me' }, content: file.name, type: msgType, mediaUrl: data.url, status: 'sent', createdAt: new Date().toISOString(), mediaMetadata: { fileName: file.name, fileSize: file.size } };
      dispatch(appendMessage({ conversationId, message: tempMsg }));
      sendMessage({ conversationId, content: file.name, type: msgType, mediaUrl: data.url, mediaMetadata: { fileName: file.name, fileSize: file.size }, tempId });
    } catch (err) { console.error(err); }
    finally { setUploading(false); e.target.value = ''; }
  }

  async function toggleRecording() {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mr = new MediaRecorder(stream);
        mediaRecorderRef.current = mr;
        audioChunksRef.current = [];
        mr.ondataavailable = e => audioChunksRef.current.push(e.data);
        mr.onstop = async () => {
          stream.getTracks().forEach(t => t.stop());
          const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const file = new File([blob], `voice_${Date.now()}.webm`, { type: 'audio/webm' });
          setUploading(true);
          try {
            const data = await uploadAPI.uploadAudio(file);
            const tempId = Date.now().toString();
            const tempMsg = { tempId, _id: tempId, conversation: conversationId, sender: { _id: 'me' }, content: '🎙 Voice note', type: 'voice', mediaUrl: data.url, status: 'sent', createdAt: new Date().toISOString() };
            dispatch(appendMessage({ conversationId, message: tempMsg }));
            sendMessage({ conversationId, content: '🎙 Voice note', type: 'voice', mediaUrl: data.url, tempId });
          } catch {} finally { setUploading(false); }
        };
        mr.start();
        setRecording(true);
      } catch { alert('Microphone access denied'); }
    }
  }

  return (
    <div className="flex-shrink-0" style={{ background: 'var(--bg-dark)', borderTop: '1px solid var(--border)' }}>
      {/* Emoji row */}
      <div className="flex gap-1.5 px-4 pt-3 pb-1 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
        {EMOJIS.map(e => (
          <button key={e} onClick={() => { setText(t => t + e); textareaRef.current?.focus(); }}
            className="text-lg transition-transform flex-shrink-0 hover:scale-125"
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px 3px', borderRadius: 6 }}>{e}</button>
        ))}
      </div>

      <div className="flex items-end gap-2 px-4 pb-4">
        {/* Attach */}
        <div className="flex items-center gap-1">
          <button onClick={() => fileInputRef.current?.click()} disabled={uploading}
            className="w-9 h-9 flex items-center justify-center rounded-xl transition-all"
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: uploading ? 'var(--text-muted)' : 'var(--text-secondary)' }}
            onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
            {uploading ? <div className="w-4 h-4 border-2 rounded-full animate-spin" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} /> : <Paperclip size={17} />}
          </button>
          <input ref={fileInputRef} type="file" className="hidden" onChange={handleFile} accept="image/*,video/*,application/pdf,.doc,.docx" />
        </div>

        {/* Text area */}
        <textarea ref={textareaRef} value={text}
          onChange={e => { setText(e.target.value); autoResize(e.target); handleTyping(); }}
          onKeyDown={handleKeyDown}
          placeholder="Type your message..." rows={1}
          className="flex-1 px-4 py-2.5 rounded-2xl text-sm resize-none chat-input"
          style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-primary)', maxHeight: 120, lineHeight: 1.5, fontFamily: 'inherit' }} />

        {/* Voice */}
        <button onClick={realTimeVoice ? stopRealTimeVoice : startRealTimeVoice}
          className="w-9 h-9 flex items-center justify-center rounded-xl transition-all"
          style={{ background: realTimeVoice ? 'rgba(239,68,68,0.15)' : 'none', border: realTimeVoice ? '1px solid rgba(239,68,68,0.3)' : 'none', cursor: 'pointer', color: realTimeVoice ? '#f87171' : 'var(--text-secondary)' }}
          onMouseEnter={e => { if (!realTimeVoice) e.currentTarget.style.background = 'var(--bg-hover)'; }}
          onMouseLeave={e => { if (!realTimeVoice) e.currentTarget.style.background = 'transparent'; }}>
          <Mic size={17} className={realTimeVoice ? 'animate-pulse' : ''} />
        </button>

        {/* Send */}
        <button onClick={sendMsg} disabled={!text.trim()}
          className="w-10 h-10 flex items-center justify-center rounded-full transition-all flex-shrink-0"
          style={{ background: text.trim() ? 'linear-gradient(135deg,#3b6ef5,#5b3de8)' : 'var(--bg-input)', border: 'none', cursor: text.trim() ? 'pointer' : 'not-allowed', color: 'white', boxShadow: text.trim() ? '0 4px 14px var(--accent-glow)' : 'none', transform: 'scale(1)', transition: 'all 0.15s' }}
          onMouseEnter={e => { if (text.trim()) e.currentTarget.style.transform = 'scale(1.08)'; }}
          onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}>
          <Send size={16} />
        </button>
      </div>
    </div>
  );
}
