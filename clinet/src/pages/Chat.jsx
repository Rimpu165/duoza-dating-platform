import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { io } from 'socket.io-client';
import { toast } from 'react-toastify';
import api from '../api/axios';
import {
  blockUserApi,
  fetchMatches,
  removeMatchApi,
  reportUserApi,
} from '../api/discoveryService';
import { useUnread } from '../context/unreadContext';
import { useWebRTCCall } from '../hooks/useWebRTCCall';
import ChatSidebar from '../components/chat/ChatSidebar';
import ChatProfileSidebar from '../components/chat/ChatProfileSidebar';
import ChatMessageBubble from '../components/chat/ChatMessageBubble';
import ChatComposer from '../components/chat/ChatComposer';
import CallOverlay from '../components/chat/CallOverlay';
import CallHistoryDrawer from '../components/chat/CallHistoryDrawer';
import OriginAwareMenu from '../components/motion/OriginAwareMenu';
import SkeletonHandoff from '../components/motion/SkeletonHandoff';
import {
  MoreVerticalIcon,
  PhoneIcon,
  SearchIcon,
  VideoIcon,
} from '../components/chat/ChatIcons';
import { resolveRealisticPhoto } from '../utils/profilePhotos';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
const PAGE_SIZE = 40;

const REPORT_REASONS = [
  'Fake profile or impersonation',
  'Inappropriate messages or photos',
  'Harassment or spam',
  'Safety concern',
];

function getCurrentUserId() {
  try {
    const token = localStorage.getItem('token');
    if (!token) return null;
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.id || null;
  } catch {
    return null;
  }
}

function formatDateSeparator(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
  });
}

function Chat() {
  const { matchId } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const myId = useMemo(() => getCurrentUserId(), []);
  const { unreadByMatch, markMatchRead } = useUnread();

  const [myProfile, setMyProfile] = useState(null);
  const [matchList, setMatchList] = useState([]);
  const [matchesLoaded, setMatchesLoaded] = useState(false);

  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [fetchedPartner, setFetchedPartner] = useState(null);
  const [conversationMeta, setConversationMeta] = useState({});

  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [editingMsg, setEditingMsg] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState(() => new Set());
  const [socketConnected, setSocketConnected] = useState(true);
  const [socketReady, setSocketReady] = useState(false);
  const [error, setError] = useState(null);

  const [msgSearchOpen, setMsgSearchOpen] = useState(false);
  const [msgSearchQuery, setMsgSearchQuery] = useState('');
  const [msgSearchResults, setMsgSearchResults] = useState([]);
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const [showProfileDrawer, setShowProfileDrawer] = useState(false);
  const [showCallHistory, setShowCallHistory] = useState(false);
  const [forwardingMsg, setForwardingMsg] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportBusy, setReportBusy] = useState(false);

  const socketRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const typingTimerRef = useRef(null);
  const remoteTypingResetRef = useRef(null);
  const activeMatchIdRef = useRef(matchId);

  useEffect(() => {
    activeMatchIdRef.current = matchId;
  }, [matchId]);

  const call = useWebRTCCall({ socketRef, myId: socketReady ? myId : null });

  // Load current user profile + matched conversations list
  useEffect(() => {
    if (!token) return undefined;
    let active = true;

    Promise.all([
      fetchMatches().catch(() => []),
      api.get('/users/profile').catch(() => ({ data: { user: null } })),
    ]).then(([list, profRes]) => {
      if (!active) return;
      setMatchList(Array.isArray(list) ? list : []);
      setMyProfile(profRes?.data?.user || null);
      setMatchesLoaded(true);
    });

    return () => {
      active = false;
    };
  }, [token]);

  // Persistent single Socket.IO connection
  useEffect(() => {
    if (!token) return undefined;
    const socket = io(SOCKET_URL, {
      auth: { token },
      reconnectionAttempts: 8,
      reconnectionDelay: 1200,
    });
    socketRef.current = socket;

    const handleConnect = () => {
      setSocketConnected(true);
      setSocketReady(true);
      socket.emit('getOnlineUsers');
      if (activeMatchIdRef.current) {
        socket.emit('joinRoom', activeMatchIdRef.current);
      }
    };
    const handleDisconnect = () => setSocketConnected(false);
    const handleOnlineUsers = (ids) => {
      setOnlineUserIds(new Set((Array.isArray(ids) ? ids : []).map(String)));
    };
    const handlePresence = ({ userId, online }) => {
      if (!userId) return;
      setOnlineUserIds((prev) => {
        const next = new Set(prev);
        if (online) next.add(String(userId));
        else next.delete(String(userId));
        return next;
      });
    };

    const handleReceiveMessage = (msg) => {
      if (!msg) return;
      const incomingMatchId = String(msg.matchId || '');

      setMatchList((prev) =>
        prev.map((m) =>
          String(m.matchId) === incomingMatchId ? { ...m, lastMessage: msg } : m
        )
      );

      if (incomingMatchId !== String(activeMatchIdRef.current || '')) return;

      setMessages((prev) => {
        if (msg.clientTempId && prev.some((m) => m.clientTempId === msg.clientTempId)) {
          return prev.map((m) =>
            m.clientTempId === msg.clientTempId ? { ...msg, pending: false, failed: false } : m
          );
        }
        if (msg._id && prev.some((m) => String(m._id) === String(msg._id))) return prev;
        const senderIsMe = String(msg.senderId?._id || msg.senderId) === String(myId);
        if (senderIsMe && msg.text) {
          const pendingIdx = prev.findIndex((m) => m.pending && m.text === msg.text);
          if (pendingIdx >= 0) {
            return prev.map((m, idx) =>
              idx === pendingIdx ? { ...msg, pending: false, failed: false } : m
            );
          }
        }
        return [...prev, msg];
      });

      setIsTyping(false);
      if (String(msg.senderId?._id || msg.senderId) !== String(myId)) {
        api.patch(`/messages/${incomingMatchId}/read`).catch(() => {});
        markMatchRead(incomingMatchId);
      }
    };

    const handleDelivered = ({ matchId: mId, messageId }) => {
      if (String(mId) !== String(activeMatchIdRef.current || '')) return;
      setMessages((prev) =>
        prev.map((m) =>
          String(m._id) === String(messageId) && !m.isRead ? { ...m, status: 'delivered' } : m
        )
      );
    };

    const handleMessagesRead = (payload) => {
      if (
        !payload?.matchId ||
        String(payload.matchId) !== String(activeMatchIdRef.current || '') ||
        String(payload.readBy) === String(myId)
      ) {
        return;
      }
      setMessages((prev) =>
        prev.map((m) =>
          String(m.senderId?._id || m.senderId) === String(myId)
            ? { ...m, isRead: true, status: 'read' }
            : m
        )
      );
    };

    const handleEdited = ({ messageId, matchId: mId, text: newText, editedAt }) => {
      if (String(mId) !== String(activeMatchIdRef.current || '')) return;
      setMessages((prev) =>
        prev.map((m) =>
          String(m._id) === String(messageId) ? { ...m, text: newText, editedAt } : m
        )
      );
    };

    const handleDeleted = ({ messageId, matchId: mId, deletedAt }) => {
      if (String(mId) !== String(activeMatchIdRef.current || '')) return;
      setMessages((prev) =>
        prev.map((m) =>
          String(m._id) === String(messageId)
            ? { ...m, deletedAt, text: '', imageUrl: '', attachment: null, reactions: [] }
            : m
        )
      );
    };

    const handleReaction = (payload) => {
      if (!payload?.messageId || String(payload.matchId) !== String(activeMatchIdRef.current || '')) return;
      setMessages((prev) =>
        prev.map((m) =>
          String(m._id) === String(payload.messageId)
            ? { ...m, reactions: payload.reactions || [] }
            : m
        )
      );
    };

    const handleTyping = (payload) => {
      if (payload?.matchId && String(payload.matchId) !== String(activeMatchIdRef.current || '')) return;
      if (payload?.userId && String(payload.userId) === String(myId)) return;
      setIsTyping(true);
      clearTimeout(remoteTypingResetRef.current);
      remoteTypingResetRef.current = setTimeout(() => setIsTyping(false), 3000);
    };

    const handleStopTyping = (payload) => {
      if (payload?.matchId && String(payload.matchId) !== String(activeMatchIdRef.current || '')) return;
      clearTimeout(remoteTypingResetRef.current);
      setIsTyping(false);
    };

    const handleCallMessageUpdated = (msg) => {
      if (!msg?._id) return;
      const incomingMatchId = String(msg.matchId || '');
      setMatchList((prev) =>
        prev.map((m) =>
          String(m.matchId) === incomingMatchId ? { ...m, lastMessage: msg } : m
        )
      );
      if (incomingMatchId !== String(activeMatchIdRef.current || '')) return;
      setMessages((prev) => {
        if (prev.some((m) => String(m._id) === String(msg._id))) {
          return prev.map((m) => (String(m._id) === String(msg._id) ? msg : m));
        }
        return [...prev, msg];
      });
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('onlineUsers', handleOnlineUsers);
    socket.on('userPresence', handlePresence);
    socket.on('receiveMessage', handleReceiveMessage);
    socket.on('callMessageUpdated', handleCallMessageUpdated);
    socket.on('message:delivered', handleDelivered);
    socket.on('messagesRead', handleMessagesRead);
    socket.on('messageEdited', handleEdited);
    socket.on('messageDeleted', handleDeleted);
    socket.on('messageReaction', handleReaction);
    socket.on('userTyping', handleTyping);
    socket.on('userStoppedTyping', handleStopTyping);

    if (socket.connected) handleConnect();

    return () => {
      clearTimeout(typingTimerRef.current);
      clearTimeout(remoteTypingResetRef.current);
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('onlineUsers', handleOnlineUsers);
      socket.off('userPresence', handlePresence);
      socket.off('receiveMessage', handleReceiveMessage);
      socket.off('callMessageUpdated', handleCallMessageUpdated);
      socket.off('message:delivered', handleDelivered);
      socket.off('messagesRead', handleMessagesRead);
      socket.off('messageEdited', handleEdited);
      socket.off('messageDeleted', handleDeleted);
      socket.off('messageReaction', handleReaction);
      socket.off('userTyping', handleTyping);
      socket.off('userStoppedTyping', handleStopTyping);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, myId, markMatchRead]);

  // Load history when active match changes
  useEffect(() => {
    if (!token || !matchId) return undefined;
    let active = true;
    const socket = socketRef.current;
    socket?.emit('joinRoom', matchId);

    const loadHistory = async () => {
      try {
        setMessagesLoading(true);
        setError(null);
        setIsTyping(false);
        setReplyTo(null);
        setEditingMsg(null);
        setMsgSearchOpen(false);
        setMsgSearchQuery('');
        setMsgSearchResults([]);
        const { data } = await api.get(`/messages/${matchId}`, { params: { limit: PAGE_SIZE } });
        if (!active) return;
        setMessages(data.messages || []);
        setHasMore(Boolean(data.hasMore));
        setConversationMeta(data.conversationMeta || {});
        markMatchRead(matchId);

        if (data.partnerId) {
          const profRes = await api.get(`/users/public/${data.partnerId}`).catch(() => null);
          if (active && profRes?.data?.user) {
            setFetchedPartner(profRes.data.user);
          }
        }
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Unable to load chat messages.');
      } finally {
        if (active) setMessagesLoading(false);
      }
    };

    loadHistory();
    return () => {
      active = false;
      socket?.emit('leaveRoom', matchId);
    };
  }, [matchId, token, markMatchRead]);

  // Inner-only scroll to latest message (never jumps browser window)
  useEffect(() => {
    if (loadingOlder || messagesLoading || !matchId) return;
    if (messages.length === 0 && !isTyping) return;
    const el = messagesContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages.length, isTyping, loadingOlder, messagesLoading, matchId]);

  // In-conversation message search
  useEffect(() => {
    if (!msgSearchOpen || !matchId || !msgSearchQuery.trim()) {
      return undefined;
    }
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get(`/messages/${matchId}/search`, {
          params: { q: msgSearchQuery.trim() },
        });
        if (active) setMsgSearchResults(data.messages || []);
      } catch {
        if (active) setMsgSearchResults([]);
      }
    }, 240);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [msgSearchOpen, matchId, msgSearchQuery]);

  const handleLoadOlder = async () => {
    if (!matchId || loadingOlder || !hasMore || messages.length === 0) return;
    const oldest = messages[0]?.createdAt;
    if (!oldest) return;
    try {
      setLoadingOlder(true);
      const { data } = await api.get(`/messages/${matchId}`, {
        params: { limit: PAGE_SIZE, before: oldest },
      });
      const older = data.messages || [];
      setMessages((prev) => {
        const seen = new Set(prev.map((m) => String(m._id || m.clientTempId)));
        return [...older.filter((m) => !seen.has(String(m._id))), ...prev];
      });
      setHasMore(Boolean(data.hasMore));
    } catch {
      toast.error('Could not load older messages.');
    } finally {
      setLoadingOlder(false);
    }
  };

  const activeMatch = useMemo(
    () => matchList.find((m) => m.matchId === matchId),
    [matchList, matchId]
  );
  const activePartner =
    fetchedPartner?._id &&
    String(fetchedPartner._id) ===
      String(activeMatch?.user?._id || state?.partner?._id || fetchedPartner._id)
      ? { ...(activeMatch?.user || state?.partner || {}), ...fetchedPartner }
      : state?.partner || activeMatch?.user || activeMatch?.partner || fetchedPartner;

  const partnerName = activePartner?.name || 'Match';
  const partnerId = activePartner?._id ? String(activePartner._id) : '';
  const isPartnerOnline = Boolean(
    partnerId && activePartner?.showOnlineStatus !== false && onlineUserIds.has(partnerId)
  );

  const handleInputChange = (val) => {
    setText(val);
    if (!socketRef.current || !matchId || editingMsg) return;
    socketRef.current.emit('typing:start', { matchId });
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      socketRef.current?.emit('typing:stop', { matchId });
    }, 2000);
  };

  const sendTextWithOptimism = useCallback(
    (content, existingTempId = null) => {
      const trimmed = String(content || '').trim();
      if (!trimmed || !matchId) return;

      const replyPayload = replyTo
        ? {
            messageId: replyTo._id,
            senderId: replyTo.senderId?._id || replyTo.senderId,
            text: replyTo.text || replyTo.messageType || 'Attachment',
            messageType: replyTo.messageType || 'text',
          }
        : null;

      const tempId = existingTempId || `temp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const optimisticMsg = {
        _id: tempId,
        clientTempId: tempId,
        matchId,
        senderId: myId,
        messageType: 'text',
        text: trimmed,
        replyTo: replyPayload,
        createdAt: new Date().toISOString(),
        isRead: false,
        status: 'sent',
        pending: true,
        failed: false,
        reactions: [],
      };

      setMessages((prev) =>
        existingTempId
          ? prev.map((m) => (m.clientTempId === existingTempId ? optimisticMsg : m))
          : [...prev, optimisticMsg]
      );
      setReplyTo(null);

      const socket = socketRef.current;
      if (socket && socket.connected) {
        socket.emit('typing:stop', { matchId });
        socket.emit(
          'message:send',
          { matchId, text: trimmed, replyTo: replyPayload, clientTempId: tempId },
          (ack) => {
            if (ack?.ok && ack.message) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.clientTempId === tempId ? { ...ack.message, pending: false, failed: false } : m
                )
              );
            } else {
              setMessages((prev) =>
                prev.map((m) =>
                  m.clientTempId === tempId ? { ...m, pending: false, failed: true } : m
                )
              );
            }
          }
        );
      } else {
        api
          .post(`/messages/${matchId}`, { text: trimmed, replyTo: replyPayload })
          .then(({ data }) => {
            if (data?.message) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.clientTempId === tempId ? { ...data.message, pending: false, failed: false } : m
                )
              );
            }
          })
          .catch(() => {
            setMessages((prev) =>
              prev.map((m) =>
                m.clientTempId === tempId ? { ...m, pending: false, failed: true } : m
              )
            );
          });
      }
    },
    [matchId, myId, replyTo]
  );

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !matchId) return;

    if (editingMsg) {
      const updatedText = text.trim();
      const targetId = editingMsg._id;
      setEditingMsg(null);
      setText('');
      try {
        const { data } = await api.patch(`/messages/${targetId}/edit`, { text: updatedText });
        if (data?.message) {
          setMessages((prev) =>
            prev.map((m) => (String(m._id) === String(targetId) ? data.message : m))
          );
        }
      } catch (err) {
        toast.error(err.response?.data?.message || 'Unable to edit message.');
      }
      return;
    }

    const toSend = text;
    setText('');
    sendTextWithOptimism(toSend);
  };

  const handleAttachmentSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !matchId) return;
    try {
      setUploading(true);
      const fd = new FormData();
      fd.append('file', file);
      if (text.trim()) fd.append('text', text.trim());
      if (replyTo?._id) {
        fd.append(
          'replyTo',
          JSON.stringify({
            messageId: replyTo._id,
            senderId: replyTo.senderId?._id || replyTo.senderId,
            text: replyTo.text || replyTo.messageType || 'Attachment',
            messageType: replyTo.messageType || 'text',
          })
        );
      }
      await api.post(`/messages/${matchId}/attachment`, fd);
      setText('');
      setReplyTo(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload file.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSendVoiceNote = async (file, durationSec) => {
    if (!file || !matchId) return;
    try {
      setUploading(true);
      const fd = new FormData();
      fd.append('file', file);
      fd.append('duration', String(durationSec || 0));
      await api.post(`/messages/${matchId}/attachment`, fd);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send voice note.');
    } finally {
      setUploading(false);
    }
  };

  const handleReact = async (messageId, emoji) => {
    try {
      const { data } = await api.patch(`/messages/${messageId}/react`, { emoji });
      if (data?.reactions) {
        setMessages((prev) =>
          prev.map((m) =>
            String(m._id) === String(messageId) ? { ...m, reactions: data.reactions } : m
          )
        );
      }
    } catch {
      toast.error('Could not save reaction.');
    }
  };

  const handleDeleteForMe = async (messageId) => {
    try {
      await api.delete(`/messages/${messageId}?scope=me`);
      setMessages((prev) => prev.filter((m) => String(m._id) !== String(messageId)));
      toast.info('Message removed for you.');
    } catch {
      toast.error('Unable to delete message.');
    }
  };

  const handleUnsend = async (messageId) => {
    try {
      await api.delete(`/messages/${messageId}?scope=everyone`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to unsend message.');
    }
  };

  const handleCopy = (content) => {
    navigator.clipboard?.writeText(content).then(
      () => toast.info('Message copied.'),
      () => toast.error('Could not copy message.')
    );
  };

  const handleForwardTo = async (targetMatchId) => {
    if (!forwardingMsg?._id || !targetMatchId) return;
    try {
      await api.post(`/messages/${targetMatchId}/forward`, {
        sourceMessageId: forwardingMsg._id,
      });
      toast.success('Message forwarded!');
      setForwardingMsg(null);
    } catch {
      toast.error('Unable to forward message.');
    }
  };

  const handleManageConversation = async (targetMatchId, action) => {
    if (!targetMatchId) return;
    try {
      const { data } = await api.patch(`/messages/${targetMatchId}/conversation`, { action });
      const meta = data.conversationMeta || {};

      if (action === 'deleteConversation') {
        setMatchList((prev) => prev.filter((m) => m.matchId !== targetMatchId));
        if (targetMatchId === matchId) navigate('/chat');
        toast.info('Conversation removed from your inbox.');
        return;
      }

      if (action === 'clearChat') {
        if (targetMatchId === matchId) setMessages([]);
        setMatchList((prev) =>
          prev.map((m) => (m.matchId === targetMatchId ? { ...m, lastMessage: null } : m))
        );
        toast.info('Chat history cleared for you.');
        return;
      }

      setMatchList((prev) =>
        prev.map((m) => (m.matchId === targetMatchId ? { ...m, ...meta } : m))
      );
      if (targetMatchId === matchId) setConversationMeta(meta);
    } catch {
      toast.error('Unable to update conversation.');
    }
  };

  const handleExecuteConfirm = async () => {
    if (!confirmAction) return;
    const { type, matchId: targetId } = confirmAction;
    setConfirmAction(null);
    await handleManageConversation(targetId, type);
  };

  const handleUnmatch = async () => {
    if (!matchId) return;
    try {
      await removeMatchApi(matchId);
      setMatchList((prev) => prev.filter((m) => m.matchId !== matchId));
      setShowProfileDrawer(false);
      toast.info(`Unmatched with ${partnerName}.`);
      navigate('/chat');
    } catch {
      toast.error('Unable to unmatch right now.');
    }
  };

  const handleBlockActivePartner = async () => {
    if (!partnerId) return;
    try {
      await blockUserApi(partnerId);
      toast.info(`${partnerName} blocked safely.`);
      setMatchList((prev) => prev.filter((m) => m.matchId !== matchId));
      setShowProfileDrawer(false);
      navigate('/chat');
    } catch {
      toast.error('Unable to block user.');
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!partnerId) return;
    try {
      setReportBusy(true);
      await reportUserApi(partnerId, reportReason, 'Reported from Duoza Chat');
      toast.success('Report submitted to our safety team.');
      setShowReportModal(false);
    } catch {
      toast.error('Unable to submit report.');
    } finally {
      setReportBusy(false);
    }
  };

  if (!token) {
    return (
      <main className="min-h-[calc(100vh-8rem)] bg-[#FFF9F6] px-4 py-16 flex items-center justify-center">
        <div className="max-w-md w-full p-8 bg-white rounded-[30px] border border-[#E9DCE5] shadow-sm text-center">
          <h1 className="font-display text-3xl text-[#29202B]">Sign in to Chat</h1>
          <p className="text-sm text-[#746A75] mt-2">
            Log in to read messages, send voice notes, and call your matches.
          </p>
          <Link
            to="/login"
            className="inline-block mt-6 px-7 py-3 rounded-full bg-[#D96B88] hover:bg-[#C55774] text-white text-sm font-semibold transition"
          >
            Go to Login
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#FFF9F6] py-3 sm:py-6 px-2 sm:px-4">
      <div className="max-w-[1360px] mx-auto bg-white border border-[#E9DCE5] rounded-[24px] sm:rounded-[30px] shadow-[0_22px_58px_-28px_rgba(86,52,79,0.22)] flex h-[calc(100dvh-5.5rem)] sm:h-[calc(100vh-7.5rem)] min-h-[540px] max-h-[820px] overflow-hidden">
        {/* 1. LEFT CONVERSATIONS SIDEBAR */}
        <ChatSidebar
          matches={matchList}
          matchesLoaded={matchesLoaded}
          activeMatchId={matchId}
          unreadByMatch={unreadByMatch}
          onlineUserIds={onlineUserIds}
          onManageConversation={handleManageConversation}
          onRequestConfirm={setConfirmAction}
          className={`${matchId ? 'hidden md:flex' : 'flex'} w-full md:w-[300px] lg:w-[320px]`}
        />

        {/* 2. CENTER CHAT WINDOW */}
        <section
          className={`${
            matchId ? 'flex' : 'hidden md:flex'
          } flex-1 flex-col bg-[#FFF9F6]/65 min-w-0 relative`}
        >
          {!matchId ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="relative w-20 h-20 rounded-full bg-[#F3E8EF] text-[#D96B88] flex items-center justify-center mb-5 shadow-xs">
                <svg className="w-9 h-9" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
                </svg>
              </div>
              <h2 className="font-display text-3xl text-[#29202B] max-w-sm leading-tight">
                Your next conversation starts here.
              </h2>
              <p className="text-sm text-[#746A75] mt-2.5 max-w-sm leading-relaxed">
                Discover people, find a mutual connection and start getting to know someone special.
              </p>
              <Link
                to="/discover/all"
                className="mt-6 inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#D96B88] hover:bg-[#C55774] text-white text-sm font-semibold shadow-[0_12px_26px_-10px_rgba(217,107,136,0.5)] transition"
              >
                Explore People &rarr;
              </Link>
            </div>
          ) : (
            <>
              {/* Conversation Header */}
              <header className="px-4 sm:px-5 py-3 border-b border-[#E9DCE5] flex items-center justify-between gap-2 bg-white shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <Link
                    to="/chat"
                    aria-label="Back to conversations"
                    className="md:hidden w-8.5 h-8.5 rounded-full border border-[#E9DCE5] text-[#56344F] flex items-center justify-center shrink-0"
                  >
                    &larr;
                  </Link>

                  <button
                    type="button"
                    onClick={() => setShowProfileDrawer(true)}
                    className="relative w-10 h-10 rounded-full shrink-0 cursor-pointer"
                    aria-label={`Open ${partnerName}'s profile`}
                  >
                    <img
                      src={resolveRealisticPhoto(activePartner)}
                      alt={partnerName}
                      className="w-10 h-10 rounded-full object-cover object-[center_22%] border border-[#E9DCE5]"
                    />
                    {isPartnerOnline && (
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />
                    )}
                  </button>

                  <div className="min-w-0">
                    <h2 className="font-display text-xl text-[#29202B] truncate leading-tight">
                      {partnerName}
                    </h2>
                    <p
                      className={`text-[11px] font-medium h-4 ${
                        isTyping
                          ? 'text-[#D96B88]'
                          : isPartnerOnline
                          ? 'text-emerald-700'
                          : 'text-[#746A75]'
                      }`}
                    >
                      {isTyping ? 'Typing...' : isPartnerOnline ? 'Active now' : 'Offline'}
                    </p>
                  </div>
                </div>

                {/* Call, Search & More Actions */}
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      call.initiateCall({ matchId, partner: activePartner, type: 'voice' })
                    }
                    title="Voice call"
                    aria-label="Start voice call"
                    className="w-9 h-9 rounded-full bg-[#FFF9F6] border border-[#E9DCE5] text-[#56344F] hover:bg-[#F3E8EF]/65 hover:border-[#D96B88] hover:text-[#D96B88] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <PhoneIcon />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      call.initiateCall({ matchId, partner: activePartner, type: 'video' })
                    }
                    title="Video call"
                    aria-label="Start video call"
                    className="w-9 h-9 rounded-full bg-[#FFF9F6] border border-[#E9DCE5] text-[#56344F] hover:bg-[#F3E8EF]/65 hover:border-[#D96B88] hover:text-[#D96B88] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <VideoIcon />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMsgSearchOpen((o) => !o)}
                    title="Search messages"
                    aria-label="Search messages"
                    className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                      msgSearchOpen
                        ? 'bg-[#56344F] border-[#56344F] text-white'
                        : 'bg-[#FFF9F6] border-[#E9DCE5] text-[#56344F] hover:bg-[#F3E8EF]/65 hover:border-[#D96B88] hover:text-[#D96B88]'
                    }`}
                  >
                    <SearchIcon />
                  </button>

                  <OriginAwareMenu
                    open={headerMenuOpen}
                    onClose={() => setHeaderMenuOpen(false)}
                    align="right"
                    menuClassName="w-48"
                    trigger={
                      <button
                        type="button"
                        onClick={() => setHeaderMenuOpen((o) => !o)}
                        aria-label="More conversation actions"
                        className="w-9 h-9 rounded-full bg-[#FFF9F6] border border-[#E9DCE5] text-[#56344F] hover:bg-[#F3E8EF]/65 hover:border-[#D96B88] hover:text-[#D96B88] flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <MoreVerticalIcon />
                      </button>
                    }
                  >
                    <div className="bg-white rounded-2xl border border-[#E9DCE5] shadow-xl p-1.5 space-y-0.5 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => {
                          setHeaderMenuOpen(false);
                          setShowProfileDrawer(true);
                        }}
                        className="xl:hidden w-full text-left px-3 py-1.5 rounded-xl text-[#29202B] hover:bg-[#FFF9F6] cursor-pointer"
                      >
                        Profile Details
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setHeaderMenuOpen(false);
                          setShowCallHistory(true);
                        }}
                        className="w-full text-left px-3 py-1.5 rounded-xl text-[#29202B] hover:bg-[#FFF9F6] cursor-pointer"
                      >
                        Call History
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setHeaderMenuOpen(false);
                          handleManageConversation(matchId, conversationMeta.muted ? 'unmute' : 'mute');
                        }}
                        className="w-full text-left px-3 py-1.5 rounded-xl text-[#29202B] hover:bg-[#FFF9F6] cursor-pointer"
                      >
                        {conversationMeta.muted ? 'Unmute Notifications' : 'Mute Notifications'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setHeaderMenuOpen(false);
                          handleManageConversation(matchId, conversationMeta.archived ? 'unarchive' : 'archive');
                        }}
                        className="w-full text-left px-3 py-1.5 rounded-xl text-[#29202B] hover:bg-[#FFF9F6] cursor-pointer"
                      >
                        {conversationMeta.archived ? 'Unarchive Chat' : 'Archive Chat'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setHeaderMenuOpen(false);
                          setConfirmAction({ type: 'clearChat', matchId, name: partnerName });
                        }}
                        className="w-full text-left px-3 py-1.5 rounded-xl text-[#D96B88] hover:bg-[#FFF9F6] cursor-pointer"
                      >
                        Clear Chat History
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setHeaderMenuOpen(false);
                          setConfirmAction({ type: 'deleteConversation', matchId, name: partnerName });
                        }}
                        className="w-full text-left px-3 py-1.5 rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        Delete Conversation
                      </button>
                    </div>
                  </OriginAwareMenu>
                </div>
              </header>

              {/* In-Conversation Message Search Bar */}
              <AnimatePresence>
                {msgSearchOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden border-b border-[#E9DCE5] bg-[#FFF9F6] px-4 py-2.5 shrink-0"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={msgSearchQuery}
                        onChange={(e) => {
                          const val = e.target.value;
                          setMsgSearchQuery(val);
                          if (!val.trim()) setMsgSearchResults([]);
                        }}
                        placeholder="Search messages in this chat..."
                        className="flex-1 px-3.5 py-1.5 rounded-full border border-[#E9DCE5] bg-white text-xs focus:outline-none focus:border-[#D96B88]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setMsgSearchOpen(false);
                          setMsgSearchQuery('');
                          setMsgSearchResults([]);
                        }}
                        className="text-xs font-semibold text-[#746A75] hover:text-[#D96B88] cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                    {msgSearchQuery.trim() && (
                      <div className="mt-2 max-h-32 overflow-y-auto space-y-1">
                        {msgSearchResults.length === 0 ? (
                          <p className="text-[11px] text-[#746A75]">No matching messages found.</p>
                        ) : (
                          msgSearchResults.map((r) => (
                            <div key={r._id} className="px-3 py-1.5 rounded-lg bg-white border border-[#E9DCE5] text-xs flex justify-between gap-2">
                              <span className="truncate text-[#29202B]">{r.text}</span>
                              <span className="text-[10px] text-[#746A75] shrink-0">
                                {formatDateSeparator(r.createdAt)}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Reconnecting Banner */}
              {!socketConnected && (
                <div className="px-4 py-1.5 bg-[#FFF9F6] border-b border-[#E3C3B0]/50 text-[11px] font-semibold text-[#56344F] text-center">
                  Reconnecting to live chat... Messages will send via secure fallback.
                </div>
              )}

              {error && (
                <div className="px-4 py-2 bg-rose-50 text-rose-700 text-xs border-b border-rose-100">
                  {error}
                </div>
              )}

              {/* Messages Feed */}
              <div
                ref={messagesContainerRef}
                className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-2.5"
              >
                <SkeletonHandoff
                  loading={messagesLoading}
                  skeleton={
                    <div className="space-y-3 animate-pulse">
                      <div className="flex justify-start"><div className="h-11 w-48 rounded-2xl bg-[#F3E8EF]" /></div>
                      <div className="flex justify-end"><div className="h-11 w-56 rounded-2xl bg-[#56344F]/20" /></div>
                      <div className="flex justify-start"><div className="h-12 w-40 rounded-2xl bg-[#F3E8EF]" /></div>
                    </div>
                  }
                >
                  {hasMore && (
                    <div className="flex justify-center pb-2">
                      <button
                        type="button"
                        disabled={loadingOlder}
                        onClick={handleLoadOlder}
                        className="px-4 py-1.5 rounded-full bg-white border border-[#E9DCE5] text-[11px] font-semibold text-[#56344F] hover:border-[#D96B88] cursor-pointer disabled:opacity-50"
                      >
                        {loadingOlder ? 'Loading older messages...' : 'Load older messages'}
                      </button>
                    </div>
                  )}

                  {messages.length === 0 ? (
                    <div className="py-12 text-center">
                      <p className="font-display text-2xl text-[#29202B]">
                        Say hello to {partnerName.split(' ')[0]}!
                      </p>
                      <p className="text-xs text-[#746A75] mt-1">
                        Send a message, emoji, voice note, or photo to break the ice.
                      </p>
                    </div>
                  ) : (
                    messages.map((m, idx) => {
                      const senderKey = String(m.senderId?._id || m.senderId || '');
                      const isOwn = senderKey === String(myId);
                      const dateLabel = formatDateSeparator(m.createdAt);
                      const prevDateLabel =
                        idx > 0 ? formatDateSeparator(messages[idx - 1]?.createdAt) : '';
                      const showSeparator = dateLabel && dateLabel !== prevDateLabel;

                      return (
                        <Fragment key={m._id || m.clientTempId || idx}>
                          {showSeparator && (
                            <div className="flex items-center justify-center py-2">
                              <span className="px-3 py-0.5 rounded-full bg-white border border-[#E9DCE5] text-[10.5px] font-semibold text-[#746A75]">
                                {dateLabel}
                              </span>
                            </div>
                          )}
                          <ChatMessageBubble
                            message={m}
                            isOwn={isOwn}
                            myId={myId}
                            onReact={handleReact}
                            onReply={(msg) => {
                              setEditingMsg(null);
                              setReplyTo(msg);
                            }}
                            onForward={setForwardingMsg}
                            onEdit={(msg) => {
                              setReplyTo(null);
                              setEditingMsg(msg);
                              setText(msg.text || '');
                            }}
                            onDeleteForMe={handleDeleteForMe}
                            onUnsend={handleUnsend}
                            onCopy={handleCopy}
                            onRetry={(msg) => sendTextWithOptimism(msg.text, msg.clientTempId)}
                            onCallBack={(type) =>
                              call.initiateCall({ matchId, partner: activePartner, type })
                            }
                          />
                        </Fragment>
                      );
                    })
                  )}

                  {isTyping && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex justify-start pt-1"
                    >
                      <div className="px-4 py-2.5 rounded-2xl rounded-bl-sm bg-[#F3E8EF] text-xs text-[#56344F] font-medium flex items-center gap-2">
                        <span>{partnerName.split(' ')[0]} is typing</span>
                        <span className="inline-flex gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#D96B88] animate-bounce" />
                          <span className="w-1.5 h-1.5 rounded-full bg-[#56344F] animate-bounce [animation-delay:150ms]" />
                          <span className="w-1.5 h-1.5 rounded-full bg-[#D96B88] animate-bounce [animation-delay:300ms]" />
                        </span>
                      </div>
                    </motion.div>
                  )}
                </SkeletonHandoff>
              </div>

              {/* Message Composer */}
              <ChatComposer
                text={text}
                onTextChange={handleInputChange}
                onSend={handleSend}
                onAttachmentSelect={handleAttachmentSelect}
                onSendVoiceNote={handleSendVoiceNote}
                replyTo={replyTo}
                editingMsg={editingMsg}
                onCancelReply={() => setReplyTo(null)}
                onCancelEdit={() => {
                  setEditingMsg(null);
                  setText('');
                }}
                uploading={uploading}
              />
            </>
          )}
        </section>

        {/* 3. RIGHT PROFILE SIDEBAR (Desktop xl:) */}
        {matchId && activePartner && (
          <div className="hidden xl:flex">
            <ChatProfileSidebar
              partner={activePartner}
              me={myProfile}
              matchId={matchId}
              conversationMeta={conversationMeta}
              isOnline={isPartnerOnline}
              onOpenCallHistory={() => setShowCallHistory(true)}
              onManageConversation={handleManageConversation}
              onRequestConfirm={setConfirmAction}
              onUnmatch={handleUnmatch}
              onBlock={handleBlockActivePartner}
              onReport={() => setShowReportModal(true)}
            />
          </div>
        )}
      </div>

      {/* Tablet / Mobile Profile Details Drawer */}
      <AnimatePresence>
        {showProfileDrawer && activePartner && (
          <div className="fixed inset-0 z-50 flex justify-end xl:hidden" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowProfileDrawer(false)}
              className="absolute inset-0 bg-[#29202B]/50 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="relative z-10 w-full max-w-xs h-full shadow-2xl"
            >
              <ChatProfileSidebar
                partner={activePartner}
                me={myProfile}
                matchId={matchId}
                conversationMeta={conversationMeta}
                isOnline={isPartnerOnline}
                isDrawer
                onClose={() => setShowProfileDrawer(false)}
                onOpenCallHistory={() => {
                  setShowProfileDrawer(false);
                  setShowCallHistory(true);
                }}
                onManageConversation={handleManageConversation}
                onRequestConfirm={setConfirmAction}
                onUnmatch={handleUnmatch}
                onBlock={handleBlockActivePartner}
                onReport={() => {
                  setShowProfileDrawer(false);
                  setShowReportModal(true);
                }}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Call History Drawer */}
      <CallHistoryDrawer
        open={showCallHistory}
        matchId={matchId}
        myId={myId}
        partnerName={partnerName}
        onClose={() => setShowCallHistory(false)}
      />

      {/* Forward Message Modal */}
      <AnimatePresence>
        {forwardingMsg && (
          <div className="fixed inset-0 z-[65] flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setForwardingMsg(null)}
              className="absolute inset-0 bg-[#29202B]/55 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative z-10 w-full max-w-sm rounded-[26px] bg-white border border-[#E9DCE5] p-5 shadow-2xl space-y-3"
            >
              <h2 className="font-display text-2xl text-[#29202B]">Forward Message</h2>
              <div className="max-h-60 overflow-y-auto space-y-1.5">
                {matchList.length === 0 ? (
                  <p className="text-xs text-[#746A75]">No other matches available.</p>
                ) : (
                  matchList.map((m) => {
                    const p = m.user || m.partner;
                    return (
                      <button
                        key={m.matchId}
                        type="button"
                        onClick={() => handleForwardTo(m.matchId)}
                        className="w-full flex items-center gap-3 p-2.5 rounded-xl border border-[#E9DCE5] hover:bg-[#FFF9F6] cursor-pointer text-left"
                      >
                        <img
                          src={resolveRealisticPhoto(p)}
                          alt={p?.name}
                          className="w-9 h-9 rounded-full object-cover"
                        />
                        <span className="text-sm font-semibold text-[#29202B] truncate flex-1">
                          {p?.name}
                        </span>
                        <span className="text-xs font-semibold text-[#D96B88]">Send</span>
                      </button>
                    );
                  })
                )}
              </div>
              <button
                type="button"
                onClick={() => setForwardingMsg(null)}
                className="w-full py-2 rounded-xl border border-[#E9DCE5] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Confirmation Dialog for Clear Chat / Delete Conversation */}
      <AnimatePresence>
        {confirmAction && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmAction(null)}
              className="absolute inset-0 bg-[#29202B]/55 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative z-10 w-full max-w-sm rounded-[26px] bg-white border border-[#E9DCE5] p-6 shadow-2xl space-y-4"
            >
              <h2 className="font-display text-2xl text-[#29202B]">
                {confirmAction.type === 'clearChat' ? 'Clear Chat History?' : 'Delete Conversation?'}
              </h2>
              <p className="text-xs text-[#746A75] leading-relaxed">
                {confirmAction.type === 'clearChat'
                  ? `This clears your copy of the chat with ${confirmAction.name}. Their copy remains intact.`
                  : `This removes ${confirmAction.name} from your inbox and clears your history.`}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmAction(null)}
                  className="flex-1 py-2.5 rounded-xl border border-[#E9DCE5] text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleExecuteConfirm}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Confirm
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Report Modal */}
      <AnimatePresence>
        {showReportModal && activePartner && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowReportModal(false)}
              className="absolute inset-0 bg-[#29202B]/55 backdrop-blur-[2px]"
            />
            <motion.form
              onSubmit={handleReportSubmit}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative z-10 w-full max-w-sm rounded-[26px] bg-white border border-[#E9DCE5] p-6 shadow-2xl space-y-4"
            >
              <h2 className="font-display text-2xl text-[#29202B]">Report {partnerName}</h2>
              <div className="space-y-2">
                {REPORT_REASONS.map((r) => (
                  <label
                    key={r}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-medium cursor-pointer ${
                      reportReason === r
                        ? 'bg-[#FFF9F6] border-[#D96B88] text-[#29202B]'
                        : 'bg-white border-[#E9DCE5] text-[#746A75]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="chat-report"
                      checked={reportReason === r}
                      onChange={() => setReportReason(r)}
                      className="accent-[#D96B88]"
                    />
                    {r}
                  </label>
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-[#E9DCE5] text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reportBusy}
                  className="flex-1 py-2.5 rounded-xl bg-[#D96B88] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {reportBusy ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* WebRTC 1-to-1 Voice & Video Call Overlay */}
      <CallOverlay
        callState={call.callState}
        callType={call.callType}
        peerInfo={call.peerInfo}
        micMuted={call.micMuted}
        cameraOff={call.cameraOff}
        durationSec={call.durationSec}
        connectionQuality={call.connectionQuality}
        errorMsg={call.errorMsg}
        localVideoRef={call.localVideoRef}
        remoteVideoRef={call.remoteVideoRef}
        onAccept={call.acceptIncomingCall}
        onReject={call.rejectIncomingCall}
        onEnd={call.endCall}
        onToggleMic={call.toggleMic}
        onToggleCamera={call.toggleCamera}
        onSwitchCamera={call.switchCamera}
      />
    </main>
  );
}

export default Chat;
