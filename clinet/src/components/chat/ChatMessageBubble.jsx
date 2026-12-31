import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import api from '../../api/axios';
import {
  FileTextIcon,
  ForwardIcon,
  MicIcon,
  PhoneIcon,
  PhoneMissedIcon,
  PhoneOffIcon,
  VideoIcon,
} from './ChatIcons';

const QUICK_REACTIONS = ['❤️', '😍', '😂', '👍', '✨', '🔥'];
const EDIT_WINDOW_MS = 15 * 60 * 1000;
const URL_REGEX = /(https?:\/\/[^\s]+)/i;

function formatBytes(bytes = 0) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatCallDuration(sec = 0) {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function ChatMessageBubble({
  message,
  isOwn = false,
  myId = '',
  onReact,
  onReply,
  onForward,
  onEdit,
  onDeleteForMe,
  onUnsend,
  onCopy,
  onRetry,
  onCallBack,
}) {
  const [showReactions, setShowReactions] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [linkPreview, setLinkPreview] = useState(null);
  const [nowMs] = useState(() => Date.now());

  const isDeleted = Boolean(message.deletedAt);
  const canInteract = Boolean(message._id && !message.pending && !message.failed && !isDeleted);
  const canEdit =
    canInteract &&
    isOwn &&
    message.messageType === 'text' &&
    nowMs - new Date(message.createdAt).getTime() <= EDIT_WINDOW_MS;

  const firstUrl = !isDeleted && message.text ? message.text.match(URL_REGEX)?.[1] : null;

  useEffect(() => {
    if (!firstUrl) return undefined;
    let active = true;
    api
      .get('/messages/link-preview', { params: { url: firstUrl } })
      .then(({ data }) => {
        if (active && data?.preview) setLinkPreview(data.preview);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [firstUrl]);

  const groupedReactions = (message.reactions || []).reduce((acc, r) => {
    if (!acc[r.emoji]) acc[r.emoji] = { emoji: r.emoji, count: 0, reactedByMe: false };
    acc[r.emoji].count += 1;
    if (String(r.userId) === String(myId)) acc[r.emoji].reactedByMe = true;
    return acc;
  }, {});
  const reactionList = Object.values(groupedReactions);

  const mediaUrl = message.attachment?.url || message.imageUrl || '';
  const type = message.messageType || (mediaUrl ? 'image' : 'text');

  // Inline Call Timeline Card (started / ongoing / missed / declined / ended)
  if (type === 'call') {
    const meta = message.callMeta || {};
    const callType = meta.callType === 'video' ? 'video' : 'voice';
    const status = meta.status || 'completed';
    const isMissedOrBad = status === 'missed' || status === 'rejected' || status === 'cancelled' || status === 'failed';
    const isActive = status === 'started' || status === 'ongoing';
    const timeStr = message.createdAt
      ? new Date(message.createdAt).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })
      : '';

    const typeLabel = callType === 'video' ? 'Video call' : 'Voice call';
    let title = message.text || typeLabel;
    let subtitle = timeStr;
    if (status === 'started') {
      title = isOwn ? `Calling (${typeLabel.toLowerCase()})...` : `Incoming ${typeLabel.toLowerCase()}`;
      subtitle = timeStr ? `Started at ${timeStr}` : 'Ringing...';
    } else if (status === 'ongoing') {
      title = `${typeLabel} in progress`;
      subtitle = timeStr ? `Connected · ${timeStr}` : 'Connected';
    } else if (status === 'completed') {
      title = isOwn ? `Outgoing ${typeLabel.toLowerCase()}` : `Incoming ${typeLabel.toLowerCase()}`;
      subtitle = `Ended · ${formatCallDuration(meta.durationSec)}${timeStr ? ` · ${timeStr}` : ''}`;
    } else if (status === 'missed') {
      title = isOwn ? 'No answer' : `Missed ${typeLabel.toLowerCase()}`;
      subtitle = timeStr ? `${typeLabel} · ${timeStr}` : typeLabel;
    } else if (status === 'rejected') {
      title = `${typeLabel} declined`;
      subtitle = timeStr ? `${isOwn ? 'They declined' : 'You declined'} · ${timeStr}` : '';
    } else if (status === 'cancelled') {
      title = isOwn ? `${typeLabel} cancelled` : `Missed ${typeLabel.toLowerCase()}`;
      subtitle = timeStr;
    }

    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="flex justify-center my-1.5"
      >
        <div
          className={`flex items-center gap-3 px-4 py-2.5 rounded-2xl border shadow-[0_6px_18px_-14px_rgba(41,32,43,0.22)] max-w-[92%] sm:max-w-md ${
            isMissedOrBad
              ? 'bg-[#FFF5F7] border-[#F2CAD5]'
              : isActive
              ? 'bg-[#F3E8EF] border-[#D96B88]/40'
              : 'bg-white border-[#E9DCE5]'
          }`}
        >
          <span
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
              isMissedOrBad
                ? 'bg-[#D96B88]/15 text-[#C55774]'
                : isActive
                ? 'bg-[#D96B88] text-white'
                : 'bg-[#F3E8EF] text-[#56344F]'
            }`}
          >
            {isMissedOrBad ? (
              status === 'rejected' || status === 'cancelled' ? (
                <PhoneOffIcon className="w-4 h-4" />
              ) : (
                <PhoneMissedIcon className="w-4 h-4" />
              )
            ) : callType === 'video' ? (
              <VideoIcon className="w-4 h-4" />
            ) : (
              <PhoneIcon className="w-4 h-4" />
            )}
          </span>

          <div className="min-w-0">
            <p
              className={`text-xs font-semibold truncate ${
                isMissedOrBad ? 'text-[#A93F5B]' : 'text-[#29202B]'
              }`}
            >
              {title}
            </p>
            {subtitle && (
              <p className="text-[10.5px] text-[#746A75] tabular-nums">{subtitle}</p>
            )}
          </div>

          {!isActive && onCallBack && (
            <button
              type="button"
              onClick={() => onCallBack(callType)}
              className="ml-1 px-2.5 py-1 rounded-full bg-[#FFF9F6] border border-[#E9DCE5] text-[10.5px] font-semibold text-[#56344F] hover:border-[#D96B88] hover:text-[#D96B88] transition-colors cursor-pointer shrink-0"
            >
              Call back
            </button>
          )}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={`group flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}
      onMouseLeave={() => {
        setShowReactions(false);
        setShowMenu(false);
      }}
    >
      <div
        className={`relative flex items-end gap-1.5 max-w-[85%] sm:max-w-[74%] ${
          isOwn ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        <div
          className={`px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed shadow-[0_6px_16px_-12px_rgba(41,32,43,0.2)] ${
            isDeleted
              ? 'bg-white border border-dashed border-[#E9DCE5] text-[#746A75] italic'
              : isOwn
              ? 'bg-[#56344F] text-white rounded-br-sm'
              : 'bg-[#F3E8EF] text-[#29202B] rounded-bl-sm'
          } ${message.pending ? 'opacity-75' : ''} ${
            message.failed ? 'border border-rose-300' : ''
          }`}
        >
          {isDeleted ? (
            <p className="text-xs">This message was unsent.</p>
          ) : (
            <>
              {/* Forwarded label */}
              {message.forwardedFrom?.senderName && (
                <p className={`text-[10px] italic mb-1 flex items-center gap-1 ${isOwn ? 'text-[#E3C3B0]' : 'text-[#746A75]'}`}>
                  <ForwardIcon />
                  <span>Forwarded from {message.forwardedFrom.senderName}</span>
                </p>
              )}

              {/* Reply preview quote */}
              {message.replyTo?.text && (
                <div
                  className={`mb-1.5 px-2.5 py-1.5 rounded-xl border-l-2 text-[11px] line-clamp-2 ${
                    isOwn
                      ? 'bg-white/10 border-[#E3C3B0] text-[#FFF9F6]/85'
                      : 'bg-white/75 border-[#D96B88] text-[#56344F]'
                  }`}
                >
                  {message.replyTo.text}
                </div>
              )}

              {/* Media Content */}
              {type === 'image' && mediaUrl && (
                <img
                  src={mediaUrl}
                  alt={message.attachment?.fileName || 'Shared photo'}
                  className="max-h-64 rounded-xl mb-1.5 object-cover"
                />
              )}

              {type === 'video' && mediaUrl && (
                <video
                  src={mediaUrl}
                  controls
                  className="max-h-64 rounded-xl mb-1.5 w-full bg-black"
                />
              )}

              {type === 'voice' && mediaUrl && (
                <div className="mb-1">
                  <p className={`text-[10.5px] font-semibold mb-1 flex items-center gap-1 ${isOwn ? 'text-[#E3C3B0]' : 'text-[#56344F]'}`}>
                    <MicIcon className="w-3.5 h-3.5" />
                    <span>Voice note{message.attachment?.duration ? ` · ${message.attachment.duration}s` : ''}</span>
                  </p>
                  <audio src={mediaUrl} controls className="h-8 max-w-[230px]" />
                </div>
              )}

              {type === 'document' && mediaUrl && (
                <a
                  href={mediaUrl}
                  target="_blank"
                  rel="noreferrer"
                  download={message.attachment?.fileName || 'document'}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl mb-1.5 transition ${
                    isOwn ? 'bg-white/12 hover:bg-white/20 text-white' : 'bg-white border border-[#E9DCE5] text-[#29202B] hover:border-[#D96B88]'
                  }`}
                >
                  <span className="shrink-0">
                    <FileTextIcon className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate max-w-[170px]">
                      {message.attachment?.fileName || 'Document'}
                    </p>
                    {message.attachment?.size ? (
                      <p className="text-[10px] opacity-75">{formatBytes(message.attachment.size)}</p>
                    ) : null}
                  </div>
                </a>
              )}

              {message.text && (
                <p className="whitespace-pre-wrap break-words">{message.text}</p>
              )}

              {/* Link Preview Card */}
              {linkPreview && (
                <a
                  href={linkPreview.url}
                  target="_blank"
                  rel="noreferrer"
                  className={`block mt-2 rounded-xl overflow-hidden border transition ${
                    isOwn
                      ? 'bg-white/10 border-white/20 text-white'
                      : 'bg-white border-[#E9DCE5] text-[#29202B]'
                  }`}
                >
                  {linkPreview.image && (
                    <img src={linkPreview.image} alt="" className="w-full h-24 object-cover" />
                  )}
                  <div className="p-2">
                    <p className="text-[10px] opacity-75 truncate">{linkPreview.domain}</p>
                    <p className="text-xs font-semibold line-clamp-1">{linkPreview.title}</p>
                    {linkPreview.description && (
                      <p className="text-[10.5px] opacity-80 line-clamp-2 mt-0.5">{linkPreview.description}</p>
                    )}
                  </div>
                </a>
              )}
            </>
          )}

          {/* Timestamp + Edited + Receipt */}
          <div
            className={`flex items-center justify-end gap-1.5 text-[10px] mt-1 ${
              isDeleted
                ? 'text-[#746A75]'
                : isOwn
                ? 'text-[#FFF9F6]/75'
                : 'text-[#746A75]'
            }`}
          >
            {message.editedAt && !isDeleted && <span>Edited</span>}
            <span>
              {message.createdAt
                ? new Date(message.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : 'Now'}
            </span>
            {isOwn && !isDeleted && (
              <AnimatePresence mode="wait" initial={false}>
                {message.failed ? (
                  <button
                    key="failed"
                    type="button"
                    onClick={() => onRetry?.(message)}
                    className="text-rose-200 underline font-semibold cursor-pointer"
                  >
                    Retry
                  </button>
                ) : message.pending ? (
                  <motion.span key="pending">Sending...</motion.span>
                ) : (
                  <motion.span
                    key={message.isRead ? 'read' : message.status || 'sent'}
                    initial={{ opacity: 0, y: 2 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.14 }}
                  >
                    {message.isRead
                      ? '✓✓ Seen'
                      : message.status === 'delivered'
                      ? '✓✓ Delivered'
                      : '✓ Sent'}
                  </motion.span>
                )}
              </AnimatePresence>
            )}
          </div>
        </div>

        {/* Hover Reaction & Action Controls */}
        {canInteract && (
          <div className="relative flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition shrink-0">
            <button
              type="button"
              onClick={() => {
                setShowMenu(false);
                setShowReactions((p) => !p);
              }}
              aria-label="React"
              className="w-6.5 h-6.5 rounded-full bg-white border border-[#E9DCE5] text-[#746A75] hover:text-[#D96B88] flex items-center justify-center text-xs cursor-pointer"
            >
              ♡
            </button>
            <button
              type="button"
              onClick={() => {
                setShowReactions(false);
                setShowMenu((p) => !p);
              }}
              aria-label="Message actions"
              className="w-6.5 h-6.5 rounded-full bg-white border border-[#E9DCE5] text-[#746A75] hover:text-[#56344F] flex items-center justify-center text-xs cursor-pointer"
            >
              ⋯
            </button>

            <AnimatePresence>
              {showReactions && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.85, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  className={`absolute bottom-full mb-1.5 z-30 flex items-center gap-0.5 px-2 py-1 rounded-full bg-white border border-[#E9DCE5] shadow-lg ${
                    isOwn ? 'right-0' : 'left-0'
                  }`}
                >
                  {QUICK_REACTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => {
                        onReact?.(message._id, emoji);
                        setShowReactions(false);
                      }}
                      className="w-7 h-7 rounded-full hover:bg-[#F3E8EF] hover:scale-115 transition flex items-center justify-center text-sm cursor-pointer"
                    >
                      {emoji}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {showMenu && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.92, y: 4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  className={`absolute bottom-full mb-1.5 z-30 w-40 rounded-2xl bg-white border border-[#E9DCE5] shadow-xl p-1.5 space-y-0.5 text-xs font-semibold ${
                    isOwn ? 'right-0' : 'left-0'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setShowMenu(false);
                      onReply?.(message);
                    }}
                    className="w-full text-left px-3 py-1.5 rounded-xl text-[#29202B] hover:bg-[#FFF9F6] cursor-pointer"
                  >
                    Reply
                  </button>
                  {message.text && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        onCopy?.(message.text);
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-xl text-[#29202B] hover:bg-[#FFF9F6] cursor-pointer"
                    >
                      Copy
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShowMenu(false);
                      onForward?.(message);
                    }}
                    className="w-full text-left px-3 py-1.5 rounded-xl text-[#29202B] hover:bg-[#FFF9F6] cursor-pointer"
                  >
                    Forward
                  </button>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        onEdit?.(message);
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-xl text-[#56344F] hover:bg-[#F3E8EF] cursor-pointer"
                    >
                      Edit
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShowMenu(false);
                      onDeleteForMe?.(message._id);
                    }}
                    className="w-full text-left px-3 py-1.5 rounded-xl text-[#D96B88] hover:bg-[#FFF9F6] cursor-pointer"
                  >
                    Delete for me
                  </button>
                  {isOwn && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        onUnsend?.(message._id);
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      Unsend for all
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Reactions */}
      {reactionList.length > 0 && (
        <div className={`flex flex-wrap gap-1 mt-1 ${isOwn ? 'pr-1' : 'pl-1'}`}>
          {reactionList.map((r) => (
            <motion.button
              key={r.emoji}
              type="button"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              whileTap={{ scale: 0.88 }}
              onClick={() => canInteract && onReact?.(message._id, r.emoji)}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                r.reactedByMe
                  ? 'bg-[#FFF9F6] border-[#D96B88]/50 text-[#56344F]'
                  : 'bg-white border-[#E9DCE5] text-[#746A75]'
              }`}
            >
              <span>{r.emoji}</span>
              {r.count > 1 && <span>{r.count}</span>}
            </motion.button>
          ))}
        </div>
      )}
    </motion.div>
  );
}

export default ChatMessageBubble;
