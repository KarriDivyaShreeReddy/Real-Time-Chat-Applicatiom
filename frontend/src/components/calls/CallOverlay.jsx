import React, { useState, useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import {
  Phone,
  PhoneOff,
  Video,
  VideoOff,
  Mic,
  MicOff,
  Volume2,
} from "lucide-react";
import useSocket from "../../hooks/useSocket";
import SimplePeer from "simple-peer";

export default function CallOverlay() {
  const { user } = useSelector((s) => s.auth);
  const [callState, setCallState] = useState(null); // null | { type, phase, peer, conv, caller }
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [timer, setTimer] = useState(0);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const peerRef = useRef(null);
  const streamRef = useRef(null);
  const timerRef = useRef(null);
  const {
    getSocket,
    sendCallOffer,
    sendCallAnswer,
    sendIceCandidate,
    rejectCall,
    endCall: endCallSignal,
  } = useSocket();

  const [socketInstance, setSocketInstance] = useState(null);

  useEffect(() => {
    const s = getSocket();
    if (s) {
      setSocketInstance(s);
      return;
    }

    const interval = setInterval(() => {
      const current = getSocket();
      if (current) {
        setSocketInstance(current);
        clearInterval(interval);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [getSocket]);

  useEffect(() => {
    const socket = socketInstance;
    if (!socket) return;

    const onIncoming = ({ from, offer, callType, caller }) => {
      console.log("📞 Incoming call from", caller);
      setCallState({ type: callType, phase: "incoming", from, offer, caller });
    };

    const onAnswered = ({ answer }) => {
      peerRef.current?.signal(answer);
    };

    const onIceCandidate = ({ candidate }) => {
      try {
        peerRef.current?.signal(candidate);
      } catch (err) {
        console.error("ICE signal error", err);
      }
    };

    const onRejected = () => {
      cleanupCall();
      setCallState((prev) => (prev ? { ...prev, phase: "rejected" } : null));
    };

    const onEnded = () => {
      cleanupCall();
      setCallState(null);
    };

    socket.on("call:incoming", onIncoming);
    socket.on("call:answered", onAnswered);
    socket.on("call:ice-candidate", onIceCandidate);
    socket.on("call:rejected", onRejected);
    socket.on("call:ended", onEnded);

    return () => {
      socket.off("call:incoming", onIncoming);
      socket.off("call:answered", onAnswered);
      socket.off("call:ice-candidate", onIceCandidate);
      socket.off("call:rejected", onRejected);
      socket.off("call:ended", onEnded);
    };
  }, [socketInstance]);

  useEffect(() => {
    const handler = async (e) => {
      const { type, conv } = e.detail;
      const other = conv.participants?.find((p) => p._id !== user?._id);
      if (!other) return;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: type === "video",
        });
        streamRef.current = stream;
        if (localVideoRef.current && type === "video")
          localVideoRef.current.srcObject = stream;

        const peer = new SimplePeer({
          initiator: true,
          trickle: false,
          stream,
        });
        peerRef.current = peer;

        peer.on("signal", (data) => {
          if (data.type === "offer") sendCallOffer(other._id, data, type);
          else sendIceCandidate(other._id, data);
        });

        peer.on("stream", (remoteStream) => {
          if (remoteVideoRef.current)
            remoteVideoRef.current.srcObject = remoteStream;
        });

        peer.on("connect", () => {
          timerRef.current = setInterval(() => setTimer((t) => t + 1), 1000);
        });

        peer.on("close", () => cleanupCall());
        peer.on("error", () => cleanupCall());

        setCallState({ type, phase: "calling", conv, other, stream });
        console.log("CALL BUTTON CLICKED", type, conv);
      } catch (err) {
        console.error('getUserMedia startCall failed', err);
        const reason = err?.name ? `${err.name}: ${err.message}` : 'Could not access camera/microphone';
        alert(reason);
      }
    };

    window.addEventListener("startCall", handler);
    return () => window.removeEventListener("startCall", handler);
  }, [user, sendCallOffer, sendIceCandidate]);

  async function acceptCall() {
    if (!callState?.offer) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callState.type === "video",
      });
      streamRef.current = stream;
      if (localVideoRef.current && callState.type === "video")
        localVideoRef.current.srcObject = stream;

      const peer = new SimplePeer({ initiator: false, trickle: false, stream });
      peerRef.current = peer;

      peer.on("signal", (data) => {
        if (data.type === "answer") sendCallAnswer(callState.from, data);
        else sendIceCandidate(callState.from, data);
      });

      peer.on("stream", (remoteStream) => {
        if (remoteVideoRef.current)
          remoteVideoRef.current.srcObject = remoteStream;
      });

      peer.on("connect", () => {
        timerRef.current = setInterval(() => setTimer((t) => t + 1), 1000);
      });

      peer.signal(callState.offer);
      setCallState((prev) => ({ ...prev, phase: "connected", stream }));
    } catch (err) {
      console.error('getUserMedia acceptCall failed', err);
      const reason = err?.name ? `${err.name}: ${err.message}` : 'Could not access media devices';
      alert(reason);
    }
  }

  function declineCall() {
    if (callState?.from) rejectCall(callState.from);
    cleanupCall();
    setCallState(null);
  }

  function hangUp() {
    const to = callState?.other?._id || callState?.from;
    if (to) endCallSignal(to);
    cleanupCall();
    setCallState(null);
  }

  function cleanupCall() {
    clearInterval(timerRef.current);
    setTimer(0);
    peerRef.current?.destroy();
    peerRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
  }

  function toggleMute() {
    if (streamRef.current)
      streamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = muted;
      });
    setMuted(!muted);
  }

  function toggleCam() {
    if (streamRef.current)
      streamRef.current.getVideoTracks().forEach((t) => {
        t.enabled = camOff;
      });
    setCamOff(!camOff);
  }

  function formatTime(s) {
    const m = Math.floor(s / 60),
      sec = s % 60;
    return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }

  if (!callState) return null;

  const isVideo = callState.type === "video";
  const name =
    callState.caller?.fullName ||
    callState.other?.fullName ||
    callState.conv?.groupName ||
    "Unknown";
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center animate-fadeIn"
      style={{ background: "rgba(5,10,20,0.96)" }}
    >
      {/* Video frames */}
      {isVideo && callState.phase === "connected" && (
        <>
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="absolute inset-0 w-full h-full object-cover"
            style={{ opacity: 0.9 }}
          />
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className="absolute bottom-24 right-6 w-32 h-24 rounded-xl object-cover"
            style={{ border: "2px solid var(--border-light)", zIndex: 10 }}
          />
        </>
      )}
      {isVideo && callState.phase !== "connected" && (
        <video
          ref={localVideoRef}
          autoPlay
          playsInline
          muted
          className="absolute inset-0 w-full h-full object-cover"
          style={{ opacity: 0.5 }}
        />
      )}

      {/* Call card */}
      <div
        className="relative z-20 text-center p-10 rounded-3xl animate-scaleIn"
        style={{
          background:
            isVideo && callState.phase === "connected"
              ? "rgba(7,11,20,0.6)"
              : "var(--bg-card)",
          border: "1px solid var(--border-light)",
          minWidth: 300,
          backdropFilter: "blur(10px)",
        }}
      >
        {/* Avatar */}
        {!(isVideo && callState.phase === "connected") && (
          <div className="w-20 h-20 rounded-full flex items-center justify-center font-bold text-2xl text-white mx-auto mb-4 avatar-gradient">
            {initials}
          </div>
        )}

        <h2
          className="text-xl font-bold mb-2"
          style={{ color: "var(--text-primary)" }}
        >
          {name}
        </h2>

        <p className="text-sm mb-6" style={{ color: "var(--text-secondary)" }}>
          {callState.phase === "incoming" &&
            `Incoming ${callState.type} call...`}
          {callState.phase === "calling" && "Calling..."}
          {callState.phase === "connected" && formatTime(timer)}
          {callState.phase === "rejected" && "Call declined"}
        </p>

        {/* Buttons */}
        <div className="flex items-center justify-center gap-4">
          {callState.phase === "incoming" ? (
            <>
              <button
                onClick={declineCall}
                className="w-14 h-14 rounded-full flex items-center justify-center transition-all hover:scale-110"
                style={{
                  background: "#ef4444",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                <PhoneOff size={22} color="white" />
              </button>
              <button
                onClick={acceptCall}
                className="w-14 h-14 rounded-full flex items-center justify-center transition-all hover:scale-110"
                style={{
                  background: "#22c55e",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                <Phone size={22} color="white" />
              </button>
            </>
          ) : (
            <>
              <button
                onClick={toggleMute}
                className="w-12 h-12 rounded-full flex items-center justify-center transition-all hover:scale-110"
                style={{
                  background: muted ? "rgba(239,68,68,0.2)" : "var(--bg-input)",
                  border: "1px solid var(--border)",
                  cursor: "pointer",
                  color: muted ? "#f87171" : "var(--text-secondary)",
                }}
              >
                {muted ? <MicOff size={18} /> : <Mic size={18} />}
              </button>
              {isVideo && (
                <button
                  onClick={toggleCam}
                  className="w-12 h-12 rounded-full flex items-center justify-center transition-all hover:scale-110"
                  style={{
                    background: camOff
                      ? "rgba(239,68,68,0.2)"
                      : "var(--bg-input)",
                    border: "1px solid var(--border)",
                    cursor: "pointer",
                    color: camOff ? "#f87171" : "var(--text-secondary)",
                  }}
                >
                  {camOff ? <VideoOff size={18} /> : <Video size={18} />}
                </button>
              )}
              <button
                onClick={hangUp}
                className="w-14 h-14 rounded-full flex items-center justify-center transition-all hover:scale-110"
                style={{
                  background: "#ef4444",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                <PhoneOff size={20} color="white" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
