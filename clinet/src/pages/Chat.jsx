import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { io } from 'socket.io-client';
import { toast } from 'react-toastify';
import api from '../api/axios';
import {
  blockUserApi,
  fetchMatches,
  reportUserApi,
} from '../api/discoveryService';
import { useUnread } from '../context/unreadContext';
import ProgressButton from '../components/motion/ProgressButton';
import SkeletonHandoff from '../components/motion/SkeletonHandoff';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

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

function Chat() {
  const { matchId } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const myId = useMemo(() => getCurrentUserId(), []);
  const { unreadByMatch, markMatchRead } = useUnread();

  const [matchList, setMatchList] = useState([]);
  const [matchesLoaded, setMatchesLoaded] = useState(false);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [fetchedPartner, setFetchedPartner] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [alertText, setAlertText] = useState('');
  const [error, setError] = useState(null);
  const [messagesLoading, setMessagesLoading] = useState(false);

  const socketRef = useRef(null);
  const bottomRef = useRef(null);
  const typingTimerRef = useRef(null);

  useEffect(() => {
    if (!token) return;
    let active = true;

    fetchMatches()
      .then((list) => {
        if (!active) return;
        setMatchList(list);
        setMatchesLoaded(true);
      })
      .catch(() => {
        if (active) setMatchesLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const activeMatch = useMemo(
    () => matchList.find((m) => m.matchId === matchId),
    [matchList, matchId]
  );

  const activePartner =
    state?.partner || activeMatch?.user || activeMatch?.partner || fetchedPartner;
  const partnerName = activePartner?.name || 'Matched User';

  useEffect(() => {
    if (!token || !matchId) return;
    let active = true;

    api
      .get(`/messages/${matchId}`)
      .then(({ data }) => {
        if (!active) return;
        setError(null);
        setIsTyping(false);
        setMessages(data.messages || []);
        setMessagesLoading(false);
        markMatchRead(matchId);
        if (data.partnerId) {
          return api.get(`/users/public/${data.partnerId}`).then((res) => {
            if (active && res.data?.user) {
              setFetchedPartner(res.data.user);
            }
          });
        }
        return null;
      })
      .catch((err) => {
        if (active) {
          setMessagesLoading(false);
          setError(err.response?.data?.message || 'Unable to load chat messages.');
        }
      });

    const socket = io(SOCKET_URL, { auth: { token } });
    socketRef.current = socket;

    const joinActiveRoom = () => {
      socket.emit('joinRoom', matchId);
    };
    socket.on('connect', joinActiveRoom);
    if (socket.connected) joinActiveRoom();

    let remoteTypingReset = null;

    socket.on('receiveMessage', (msg) => {
      setMessages((prev) => {
        if (msg?._id && prev.some((m) => m._id === msg._id)) return prev;
        return [...prev, msg];
      });
      setIsTyping(false);
      if (msg?.senderId !== myId) {
        api.patch(`/messages/${matchId}/read`).catch(() => {});
        markMatchRead(matchId);
      }
    });

    socket.on('messagesRead', (payload) => {
      if (payload?.matchId !== matchId || payload?.readBy === myId) return;
      setMessages((prev) =>
        prev.map((m) =>
          m.senderId === myId || m.senderId?._id === myId ? { ...m, isRead: true } : m
        )
      );
    });

    socket.on('userTyping', () => {
      setIsTyping(true);
      clearTimeout(remoteTypingReset);
      remoteTypingReset = setTimeout(() => setIsTyping(false), 3000);
    });
    socket.on('userStoppedTyping', () => {
      clearTimeout(remoteTypingReset);
      setIsTyping(false);
    });
    socket.on('newMessageAlert', (payload) => {
      if (payload?.senderId !== myId) {
        setAlertText('New message received');
        setTimeout(() => setAlertText(''), 2200);
      }
    });

    return () => {
      active = false;
      clearTimeout(typingTimerRef.current);
      clearTimeout(remoteTypingReset);
      socket.disconnect();
    };
  }, [matchId, token, myId, markMatchRead]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleInputChange = (e) => {
    setText(e.target.value);
    if (!socketRef.current || !matchId) return;

    socketRef.current.emit('typing', { matchId });
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      socketRef.current?.emit('stopTyping', { matchId });
    }, 2200);
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!text.trim() || !socketRef.current || !matchId) return;

    socketRef.current.emit('sendMessage', {
      matchId,
      senderId: myId,
      text: text.trim(),
    });
    socketRef.current.emit('stopTyping', { matchId });
    setText('');
  };

  const handleImageShare = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !matchId) return;
    try {
      setUploadingImg(true);
      const fd = new FormData();
      fd.append('image', file);
      if (text.trim()) fd.append('text', text.trim());
      await api.post(`/messages/${matchId}/image`, fd);
      setText('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to share photo.');
    } finally {
      setUploadingImg(false);
      e.target.value = '';
    }
  };

  const handleBlockActivePartner = async () => {
    if (!activePartner?._id) return;
    try {
      await blockUserApi(activePartner._id);
      toast.info(`${partnerName} blocked.`);
      setMatchList((prev) => prev.filter((m) => m.matchId !== matchId));
      navigate('/chat');
    } catch {
      toast.error('Unable to block user.');
    }
  };

  const handleQuickReport = async () => {
    if (!activePartner?._id) return;
    try {
      await reportUserApi(activePartner._id, 'Inappropriate Content', 'Reported from chat');
      toast.success('User reported to moderation team.');
    } catch {
      toast.error('Unable to submit report.');
    }
  };

  if (!token) {
    return (
      <main className="max-w-md mx-auto mt-16 px-4 text-center">
        <div className="p-8 bg-white rounded-3xl shadow-sm border border-[#F3E8EF]">
          <h1 className="font-display text-2xl font-bold text-[#29202B]">Sign in to Chat</h1>
          <Link
            to="/login"
            className="inline-block mt-4 px-6 py-2.5 rounded-full bg-[#D96B88] text-white text-sm font-semibold"
          >
            Go to Login
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-gradient-to-b from-[#F3E8EF]/35 via-white to-[#F3E8EF]/35 py-6 px-4">
      <div className="max-w-5xl mx-auto bg-white border border-[#F3E8EF] rounded-3xl shadow-sm flex h-[590px] overflow-hidden">
        {/* Left Sidebar — Matched Profiles List */}
        <aside
          className={`${
            matchId ? 'hidden md:flex' : 'flex'
          } w-full md:w-80 border-r border-[#F3E8EF] flex-col bg-white shrink-0`}
        >
          <div className="px-5 py-4 border-b border-[#F3E8EF] flex items-center justify-between bg-[#FFF9F6]/70">
            <div>
              <h1 className="font-display font-bold text-[#29202B] text-lg">Messages</h1>
              <p className="text-xs text-[#29202B]/60">
                {matchList.length} matched {matchList.length === 1 ? 'profile' : 'profiles'}
              </p>
            </div>
            <Link
              to="/matches"
              className="text-xs font-semibold text-[#D96B88] hover:underline"
            >
              Matches
            </Link>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#F3E8EF]/60">
            {!matchesLoaded ? (
              <p className="p-4 text-xs text-[#29202B]/60">Loading matched profiles...</p>
            ) : matchList.length === 0 ? (
              <div className="p-6 text-center">
                <p className="font-display text-base font-bold text-[#29202B]">No matches yet</p>
                <p className="text-xs text-[#29202B]/60 mt-1">
                  Like profiles in Discover to start chatting!
                </p>
                <Link
                  to="/discover"
                  className="inline-block mt-4 px-5 py-2 rounded-full bg-[#D96B88] text-white text-xs font-semibold"
                >
                  Go to Discover
                </Link>
              </div>
            ) : (
              matchList.map((m) => {
                const p = m.user || m.partner;
                const isSelected = m.matchId === matchId;
                return (
                  <Link
                    key={m.matchId}
                    to={`/chat/${m.matchId}`}
                    state={{ partner: p }}
                    className={`flex items-center gap-3 px-4 py-3.5 transition ${
                      isSelected
                        ? 'bg-[#F3E8EF]/60 border-l-4 border-l-[#D96B88]'
                        : 'hover:bg-[#F3E8EF]/30'
                    }`}
                  >
                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#F3E8EF] to-[#F3E8EF] text-[#29202B] font-bold flex items-center justify-center overflow-hidden shrink-0">
                      {p?.avatarUrl ? (
                        <img
                          src={p.avatarUrl}
                          alt={p.name}
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        p?.name?.[0]?.toUpperCase() || 'U'
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-sm text-[#29202B] truncate">
                        {p?.name || 'User'}
                      </p>
                      <p className="text-xs text-[#29202B]/60 truncate">
                        {m.lastMessage?.text ||
                          (m.lastMessage?.imageUrl ? 'Photo' : p?.bio || 'Click to open chat')}
                      </p>
                    </div>
                    {(unreadByMatch[m.matchId] || 0) > 0 && (
                      <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-[#D96B88] text-white shrink-0">
                        {unreadByMatch[m.matchId]}
                      </span>
                    )}
                  </Link>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Panel */}
        <section
          className={`${
            matchId ? 'flex' : 'hidden md:flex'
          } flex-1 flex-col bg-[#FFF9F6]/65 min-w-0`}
        >
          {!matchId ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#F3E8EF] to-[#F3E8EF] text-[#D96B88] flex items-center justify-center mb-4">
                <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                  />
                </svg>
              </div>
              <h2 className="font-display text-2xl text-[#29202B]">
                Good Conversations Start Here.
              </h2>
              <p className="text-sm text-[#29202B]/65 mt-1.5 max-w-xs">
                Select a match on the left to share messages, photos, and live updates.
              </p>
            </div>
          ) : (
            <>
              <div className="px-5 py-3.5 border-b border-[#F3E8EF] flex items-center justify-between gap-2 bg-white">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#F3E8EF] to-[#F3E8EF] text-[#29202B] font-bold text-sm flex items-center justify-center overflow-hidden shrink-0">
                    {activePartner?.avatarUrl ? (
                      <img
                        src={activePartner.avatarUrl}
                        alt={partnerName}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      partnerName?.[0]?.toUpperCase() || 'U'
                    )}
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display font-bold text-[#29202B] truncate">
                      {partnerName}
                    </h2>
                    <p
                      className={`text-xs h-4 font-medium ${
                        isTyping ? 'text-[#D96B88] animate-pulse' : 'text-[#29202B]'
                      }`}
                    >
                      {isTyping
                        ? `${partnerName} is typing...`
                        : alertText || 'Connected · Active now'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleQuickReport}
                    className="hidden sm:inline-block text-[11px] font-semibold text-[#D96B88] px-2.5 py-1.5 rounded-full hover:bg-[#F3E8EF]/50 cursor-pointer"
                  >
                    Report
                  </button>
                  <button
                    type="button"
                    onClick={handleBlockActivePartner}
                    className="hidden sm:inline-block text-[11px] font-semibold text-rose-600 px-2.5 py-1.5 rounded-full hover:bg-rose-50 cursor-pointer"
                  >
                    Block
                  </button>
                  <Link
                    to="/chat"
                    className="text-xs font-semibold text-[#29202B] px-3 py-1.5 rounded-full border border-[#F3E8EF] bg-white hover:bg-[#F3E8EF]/50"
                  >
                    All Chats
                  </Link>
                </div>
              </div>

              {error && (
                <div className="px-4 py-2 bg-rose-50 text-rose-700 text-xs border-b border-rose-100">
                  {error}
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                <SkeletonHandoff
                  loading={messagesLoading}
                  skeleton={
                    <div className="space-y-3 animate-pulse">
                      <div className="flex justify-start"><div className="h-10 w-48 rounded-2xl bg-[#F3E8EF]/70" /></div>
                      <div className="flex justify-end"><div className="h-10 w-56 rounded-2xl bg-[#D96B88]/25" /></div>
                      <div className="flex justify-start"><div className="h-12 w-40 rounded-2xl bg-[#F3E8EF]/70" /></div>
                    </div>
                  }
                >
                {messages.length === 0 ? (
                  <p className="text-center text-xs text-[#29202B]/50 mt-12">
                    No messages yet. Say hello or share a photo to break the ice!
                  </p>
                ) : (
                  messages.map((m, idx) => {
                    const isOwn = m.senderId === myId || m.senderId?._id === myId;
                    return (
                      <motion.div
                        key={m._id || idx}
                        initial={{ opacity: 0, y: 10, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[75%] px-4 py-2.5 rounded-3xl text-sm shadow-2xs ${
                            isOwn
                              ? 'bg-[#D96B88] text-white rounded-br-xs'
                              : 'bg-white border border-[#E9DCE5] text-[#29202B] rounded-bl-xs'
                          }`}
                        >
                          {m.imageUrl && (
                            <img
                              src={m.imageUrl}
                              alt="Shared attachment"
                              className="max-h-52 rounded-2xl mb-1.5 object-cover"
                            />
                          )}
                          {m.text && <p>{m.text}</p>}
                          <div
                            className={`flex items-center justify-end gap-1.5 text-[10px] mt-1 ${
                              isOwn ? 'text-white/85' : 'text-[#706472]'
                            }`}
                          >
                            <span>
                              {m.createdAt
                                ? new Date(m.createdAt).toLocaleTimeString([], {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : 'Now'}
                            </span>
                            {isOwn && (
                              <AnimatePresence mode="wait" initial={false}>
                                <motion.span
                                  key={m.isRead ? 'seen' : 'sent'}
                                  initial={{ opacity: 0, y: 2 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, y: -2 }}
                                  transition={{ duration: 0.16 }}
                                  title={m.isRead ? 'Seen' : 'Sent'}
                                >
                                  {m.isRead ? '✓✓ Seen' : '✓ Sent'}
                                </motion.span>
                              </AnimatePresence>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })
                )}

                {isTyping && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex justify-start"
                  >
                    <div className="px-4 py-2.5 rounded-2xl rounded-bl-xs bg-white border border-[#E9DCE5] text-xs text-[#D96B88] font-medium flex items-center gap-1.5 shadow-xs">
                      <span>{partnerName} is typing</span>
                      <span className="inline-flex gap-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#D96B88] animate-bounce" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#56344F] animate-bounce [animation-delay:150ms]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#D96B88] animate-bounce [animation-delay:300ms]" />
                      </span>
                    </div>
                  </motion.div>
                )}
                <div ref={bottomRef} />
                </SkeletonHandoff>
              </div>

              <form
                onSubmit={handleSend}
                className="p-3.5 border-t border-[#F3E8EF] bg-white flex items-center gap-2"
              >
                <label
                  title="Share Photo"
                  className="w-10 h-10 rounded-full bg-[#F3E8EF]/80 text-[#29202B] hover:bg-[#F3E8EF] hover:text-[#D96B88] flex items-center justify-center cursor-pointer transition shrink-0"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.9} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0022.5 18.75V5.25A2.25 2.25 0 0020.25 3H3.75A2.25 2.25 0 001.5 5.25v13.5A2.25 2.25 0 003.75 21z" />
                  </svg>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageShare}
                    disabled={uploadingImg}
                    className="hidden"
                  />
                </label>

                <input
                  type="text"
                  value={text}
                  onChange={handleInputChange}
                  placeholder={uploadingImg ? 'Uploading image...' : 'Type a message...'}
                  className="flex-1 px-4 py-2.5 rounded-full border border-[#F3E8EF] text-sm focus:outline-none focus:border-[#D96B88]"
                />
                <ProgressButton
                  type="submit"
                  status={uploadingImg ? 'loading' : 'idle'}
                  loadingLabel="Sending..."
                  disabled={!text.trim()}
                  className="px-6 py-2.5 rounded-full bg-[#D96B88] hover:bg-[#C55774] text-white text-sm font-semibold"
                >
                  Send
                </ProgressButton>
              </form>
            </>
          )}
        </section>
      </div>
    </main>
  );
}

export default Chat;
