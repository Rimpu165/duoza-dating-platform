import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';

function parseIceServers() {
  try {
    const raw = import.meta.env.VITE_ICE_SERVERS;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback to public STUN if env var malformed
  }
  return [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];
}

export function useWebRTCCall({ socketRef, myId }) {
  const [callState, setCallState] = useState('idle'); // 'idle' | 'outgoing' | 'incoming' | 'connecting' | 'active'
  const [callType, setCallType] = useState('voice'); // 'voice' | 'video'
  const [activeCallId, setActiveCallId] = useState(null);
  const [activeCallMatchId, setActiveCallMatchId] = useState(null);
  const [peerInfo, setPeerInfo] = useState(null);
  const [micMuted, setMicMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [facingMode, setFacingMode] = useState('user');
  const [durationSec, setDurationSec] = useState(0);
  const [connectionQuality, setConnectionQuality] = useState('good'); // 'good' | 'fair' | 'poor'
  const [errorMsg, setErrorMsg] = useState('');

  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const pendingIceRef = useRef([]);
  const timerRef = useRef(null);

  const callMetaRef = useRef({ callId: null, matchId: null, callType: 'voice' });

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const cleanupMediaAndPc = useCallback(() => {
    stopTimer();
    pendingIceRef.current = [];
    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    remoteStreamRef.current = null;
  }, [stopTimer]);

  const resetCallUi = useCallback(() => {
    cleanupMediaAndPc();
    callMetaRef.current = { callId: null, matchId: null, callType: 'voice' };
    setCallState('idle');
    setActiveCallId(null);
    setActiveCallMatchId(null);
    setPeerInfo(null);
    setMicMuted(false);
    setCameraOff(false);
    setDurationSec(0);
    setErrorMsg('');
    setConnectionQuality('good');
  }, [cleanupMediaAndPc]);

  const acquireLocalMedia = useCallback(async (type, preferredFacing = 'user') => {
    if (!navigator?.mediaDevices?.getUserMedia) {
      throw new Error('Camera/microphone API is unavailable in this browser.');
    }
    const constraints =
      type === 'video'
        ? { audio: true, video: { facingMode: preferredFacing } }
        : { audio: true, video: false };
    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      localStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      return stream;
    } catch (err) {
      if (err.name === 'NotAllowedError') {
        throw new Error('Permission denied. Please allow microphone/camera access in your browser.', {
          cause: err,
        });
      }
      if (err.name === 'NotFoundError') {
        throw new Error('No microphone or camera device found.', { cause: err });
      }
      throw new Error('Unable to access media devices.', { cause: err });
    }
  }, []);

  const createPeerConnection = useCallback(
    (matchId, callId) => {
      const pc = new RTCPeerConnection({ iceServers: parseIceServers() });
      const remoteStream = new MediaStream();
      remoteStreamRef.current = remoteStream;
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStream;

      pc.ontrack = (event) => {
        event.streams[0]?.getTracks().forEach((track) => remoteStream.addTrack(track));
        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStream;
      };

      pc.onicecandidate = (event) => {
        if (event.candidate && socketRef.current) {
          socketRef.current.emit('call:ice-candidate', {
            matchId,
            callId,
            candidate: event.candidate,
          });
        }
      };

      pc.onconnectionstatechange = () => {
        const st = pc.connectionState;
        if (st === 'connected') {
          setCallState('active');
          setConnectionQuality('good');
          stopTimer();
          setDurationSec(0);
          timerRef.current = setInterval(() => setDurationSec((s) => s + 1), 1000);
        } else if (st === 'disconnected') {
          setConnectionQuality('poor');
        } else if (st === 'failed') {
          setErrorMsg('Call connection failed. Please check your network.');
          setConnectionQuality('poor');
        }
      };

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current);
        });
      }

      pcRef.current = pc;
      return pc;
    },
    [socketRef, stopTimer]
  );

  const flushPendingIce = useCallback(async () => {
    const pc = pcRef.current;
    if (!pc || !pc.remoteDescription) return;
    while (pendingIceRef.current.length > 0) {
      const candidate = pendingIceRef.current.shift();
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // Ignore stale candidate errors
      }
    }
  }, []);

  const initiateCall = useCallback(
    async ({ matchId, partner, type = 'voice' }) => {
      const socket = socketRef.current;
      if (!socket || !socket.connected) {
        toast.error('Chat connection offline. Wait to reconnect before calling.');
        return;
      }
      if (!matchId || !partner) return;

      setErrorMsg('');
      setCallType(type);
      setPeerInfo(partner);
      setActiveCallMatchId(matchId);
      setCallState('outgoing');

      try {
        await acquireLocalMedia(type, facingMode);
      } catch (err) {
        toast.error(err.message);
        resetCallUi();
        return;
      }

      socket.emit('call:initiate', { matchId, callType: type }, (ack) => {
        if (!ack?.ok) {
          toast.info(ack?.message || 'Unable to start call.');
          resetCallUi();
          return;
        }
        setActiveCallId(ack.callId);
        callMetaRef.current = { callId: ack.callId, matchId, callType: type };
      });
    },
    [socketRef, acquireLocalMedia, facingMode, resetCallUi]
  );

  const acceptIncomingCall = useCallback(async () => {
    const socket = socketRef.current;
    const { callId, matchId, callType: incomingType } = callMetaRef.current;
    if (!socket || !callId || !matchId) return;

    setCallState('connecting');
    try {
      await acquireLocalMedia(incomingType, facingMode);
      createPeerConnection(matchId, callId);
      socket.emit('call:accept', { callId, matchId });
    } catch (err) {
      toast.error(err.message);
      socket.emit('call:reject', { callId, matchId, reason: 'failed' });
      resetCallUi();
    }
  }, [socketRef, acquireLocalMedia, facingMode, createPeerConnection, resetCallUi]);

  const rejectIncomingCall = useCallback(() => {
    const socket = socketRef.current;
    const { callId, matchId } = callMetaRef.current;
    if (socket && callId && matchId) {
      socket.emit('call:reject', { callId, matchId, reason: 'rejected' });
    }
    resetCallUi();
  }, [socketRef, resetCallUi]);

  const endCall = useCallback(() => {
    const socket = socketRef.current;
    const { callId, matchId } = callMetaRef.current;
    if (socket && matchId) {
      socket.emit('call:end', { callId, matchId });
    }
    resetCallUi();
  }, [socketRef, resetCallUi]);

  const toggleMic = useCallback(() => {
    const track = localStreamRef.current?.getAudioTracks()?.[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setMicMuted(!track.enabled);
  }, []);

  const toggleCamera = useCallback(() => {
    const track = localStreamRef.current?.getVideoTracks()?.[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setCameraOff(!track.enabled);
  }, []);

  const switchCamera = useCallback(async () => {
    if (callType !== 'video' || !localStreamRef.current) return;
    const nextFacing = facingMode === 'user' ? 'environment' : 'user';
    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: nextFacing },
        audio: false,
      });
      const newTrack = newStream.getVideoTracks()[0];
      const oldTrack = localStreamRef.current.getVideoTracks()[0];
      if (oldTrack) {
        localStreamRef.current.removeTrack(oldTrack);
        oldTrack.stop();
      }
      localStreamRef.current.addTrack(newTrack);
      const sender = pcRef.current?.getSenders().find((s) => s.track?.kind === 'video');
      if (sender) await sender.replaceTrack(newTrack);
      if (localVideoRef.current) localVideoRef.current.srcObject = localStreamRef.current;
      setFacingMode(nextFacing);
    } catch {
      toast.info('Camera switching is not supported on this device.');
    }
  }, [callType, facingMode]);

  // Attach WebRTC signaling listeners safely to the shared socket
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !myId) return undefined;

    const onRinging = ({ callId, matchId, callType: type, caller }) => {
      if (callMetaRef.current.callId) {
        socket.emit('call:reject', { callId, matchId, reason: 'missed' });
        return;
      }
      callMetaRef.current = { callId, matchId, callType: type };
      setActiveCallId(callId);
      setActiveCallMatchId(matchId);
      setCallType(type);
      setPeerInfo(caller);
      setCallState('incoming');
    };

    const onAccept = async ({ callId, matchId }) => {
      try {
        setCallState('connecting');
        const pc = createPeerConnection(matchId, callId);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('call:offer', { matchId, callId, sdp: offer });
      } catch {
        toast.error('Failed to establish call connection.');
        resetCallUi();
      }
    };

    const onOffer = async ({ matchId, callId, sdp }) => {
      try {
        let pc = pcRef.current;
        if (!pc) pc = createPeerConnection(matchId, callId);
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        await flushPendingIce();
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('call:answer', { matchId, callId, sdp: answer });
      } catch {
        toast.error('Unable to answer call.');
        resetCallUi();
      }
    };

    const onAnswer = async ({ sdp }) => {
      try {
        if (!pcRef.current) return;
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(sdp));
        await flushPendingIce();
      } catch {
        // Ignore stale SDP
      }
    };

    const onIce = async ({ candidate }) => {
      if (!candidate) return;
      if (pcRef.current && pcRef.current.remoteDescription) {
        try {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        } catch {
          // Ignore stale ICE
        }
      } else {
        pendingIceRef.current.push(candidate);
      }
    };

    const onReject = () => {
      toast.info('Call declined.');
      resetCallUi();
    };

    const onEnd = () => {
      toast.info('Call ended.');
      resetCallUi();
    };

    const onMissed = ({ callerName, callType: type }) => {
      toast.info(`Missed ${type} call from ${callerName || 'a match'}.`);
    };

    socket.on('call:ringing', onRinging);
    socket.on('call:accept', onAccept);
    socket.on('call:offer', onOffer);
    socket.on('call:answer', onAnswer);
    socket.on('call:ice-candidate', onIce);
    socket.on('call:reject', onReject);
    socket.on('call:end', onEnd);
    socket.on('call:missed', onMissed);

    return () => {
      socket.off('call:ringing', onRinging);
      socket.off('call:accept', onAccept);
      socket.off('call:offer', onOffer);
      socket.off('call:answer', onAnswer);
      socket.off('call:ice-candidate', onIce);
      socket.off('call:reject', onReject);
      socket.off('call:end', onEnd);
      socket.off('call:missed', onMissed);
    };
  }, [socketRef, myId, createPeerConnection, flushPendingIce, resetCallUi]);

  useEffect(() => {
    return () => cleanupMediaAndPc();
  }, [cleanupMediaAndPc]);

  return {
    callState,
    callType,
    activeCallId,
    activeCallMatchId,
    peerInfo,
    micMuted,
    cameraOff,
    durationSec,
    connectionQuality,
    errorMsg,
    localVideoRef,
    remoteVideoRef,
    initiateCall,
    acceptIncomingCall,
    rejectIncomingCall,
    endCall,
    toggleMic,
    toggleCamera,
    switchCamera,
  };
}
