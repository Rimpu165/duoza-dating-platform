import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import TabPillGlide from '../motion/TabPillGlide';
import OriginAwareMenu from '../motion/OriginAwareMenu';
import { MoreVerticalIcon } from './ChatIcons';
import { resolveRealisticPhoto } from '../../utils/profilePhotos';
import { formatRelativeDate } from '../../utils/connectionHelpers';

function PinIcon({ className = 'w-3 h-3' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M16 3a1 1 0 011 1v4.586l1.707 1.707A1 1 0 0118 12h-5v8l-1 1-1-1v-8H6a1 1 0 01-.707-1.707L7 8.586V4a1 1 0 011-1h8z" />
    </svg>
  );
}

function MuteIcon({ className = 'w-3 h-3' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 9.75L19.5 12m0 0l2.25 2.25M19.5 12l2.25-2.25M19.5 12l-2.25 2.25m-10.5-6l4.72-4.72a.75.75 0 011.28.531V19.94a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.506-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.395C2.806 8.757 3.63 8.25 4.51 8.25H6.75z" />
    </svg>
  );
}

function getPreviewLabel(lastMsg, unread = 0, markedUnread = false) {
  if (unread > 0) {
    return `${unread} new ${unread === 1 ? 'message' : 'messages'}`;
  }
  if (markedUnread) return 'Marked as unread';
  if (!lastMsg) return 'Say hello and break the ice!';
  if (lastMsg.deletedAt) return 'Message unsent';
  if (lastMsg.messageType === 'call') return lastMsg.text || 'Call';
  if (lastMsg.messageType === 'voice') return 'Voice note';
  if (lastMsg.messageType === 'video') return 'Video';
  if (lastMsg.messageType === 'document') return 'Document';
  if (lastMsg.imageUrl || lastMsg.messageType === 'image') return 'Photo';
  return 'Tap to view messages';
}

function ChatSidebar({
  matches = [],
  matchesLoaded = false,
  activeMatchId = '',
  unreadByMatch = {},
  onlineUserIds = new Set(),
  onManageConversation,
  onRequestConfirm,
  className = '',
}) {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('all');
  const [openMenuId, setOpenMenuId] = useState('');

  const { unreadCount, archivedCount } = useMemo(() => {
    let unread = 0;
    let archived = 0;
    for (const m of matches) {
      if (m.archived) archived += 1;
      if ((unreadByMatch[m.matchId] || 0) > 0 || m.markedUnread) unread += 1;
    }
    return { unreadCount: unread, archivedCount: archived };
  }, [matches, unreadByMatch]);

  const tabs = useMemo(
    () => [
      { id: 'all', label: 'All' },
      { id: 'unread', label: unreadCount > 0 ? `Unread (${unreadCount})` : 'Unread' },
      { id: 'archived', label: archivedCount > 0 ? `Archived (${archivedCount})` : 'Archived' },
    ],
    [unreadCount, archivedCount]
  );

  const filteredMatches = useMemo(() => {
    const q = search.trim().toLowerCase();

    return matches
      .filter((m) => {
        if (tab === 'archived') {
          if (!m.archived) return false;
        } else if (m.archived) {
          return false;
        }
        if (tab === 'unread' && (unreadByMatch[m.matchId] || 0) === 0 && !m.markedUnread) {
          return false;
        }
        if (!q) return true;
        const p = m.user || m.partner;
        const name = String(p?.name || '').toLowerCase();
        const preview = String(m.lastMessage?.text || '').toLowerCase();
        return name.includes(q) || preview.includes(q);
      })
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return b.pinned ? 1 : -1;
        const aTime = new Date(a.lastMessage?.createdAt || a.matchedAt || 0).getTime();
        const bTime = new Date(b.lastMessage?.createdAt || b.matchedAt || 0).getTime();
        return bTime - aTime;
      });
  }, [matches, search, tab, unreadByMatch]);

  return (
    <aside
      aria-label="Conversations"
      className={`border-r border-[#E9DCE5] flex-col bg-white shrink-0 ${className}`}
    >
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-[#E9DCE5] bg-[#FFF9F6]/65 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-2xl text-[#29202B] leading-none">
              Messages
            </h1>
            <p className="text-[11px] text-[#746A75] mt-1">
              {matches.length} mutual {matches.length === 1 ? 'match' : 'matches'}
            </p>
          </div>
          <Link
            to="/matches"
            className="text-xs font-semibold text-[#D96B88] hover:text-[#C55774] transition"
          >
            Matches &rarr;
          </Link>
        </div>

        {/* Search */}
        <div className="relative">
          <svg
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#746A75]"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search conversations..."
            aria-label="Search conversations"
            className="w-full pl-8.5 pr-7 py-2 rounded-xl border border-[#E9DCE5] bg-white text-xs text-[#29202B] placeholder:text-[#746A75]/75 focus:outline-none focus:border-[#D96B88]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear conversation search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-[#746A75] hover:text-[#D96B88] cursor-pointer"
            >
              &times;
            </button>
          )}
        </div>

        {/* All / Unread / Archived Tabs */}
        <div className="overflow-x-auto -mx-1 px-1">
          <TabPillGlide
            items={tabs}
            activeId={tab}
            onSelect={setTab}
            layoutId="chat-sidebar-tab-pill"
          />
        </div>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto divide-y divide-[#E9DCE5]/55">
        {!matchesLoaded ? (
          <div className="p-3 space-y-2.5">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="flex items-center gap-3 p-2 animate-pulse">
                <div className="w-11 h-11 rounded-full bg-[#F3E8EF] shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3.5 w-1/2 rounded bg-[#F3E8EF]" />
                  <div className="h-3 w-3/4 rounded bg-[#FFF9F6]" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredMatches.length === 0 ? (
          <div className="p-6 text-center">
            <p className="font-display text-lg text-[#29202B]">
              {matches.length === 0
                ? 'No matches yet'
                : tab === 'archived'
                ? 'No archived chats'
                : tab === 'unread'
                ? 'All caught up!'
                : 'No chats found'}
            </p>
            <p className="text-xs text-[#746A75] mt-1">
              {matches.length === 0
                ? 'Explore profiles to spark a mutual connection.'
                : 'Adjust your filter or search to find a conversation.'}
            </p>
            {matches.length === 0 && (
              <Link
                to="/discover/all"
                className="inline-block mt-4 px-5 py-2 rounded-full bg-[#D96B88] hover:bg-[#C55774] text-white text-xs font-semibold transition"
              >
                Explore People
              </Link>
            )}
          </div>
        ) : (
          filteredMatches.map((m) => {
            const p = m.user || m.partner;
            const partnerId = p?._id ? String(p._id) : '';
            const isSelected = m.matchId === activeMatchId;
            const rawUnread = unreadByMatch[m.matchId] || 0;
            const unread = rawUnread || (m.markedUnread ? 1 : 0);
            const isOnline =
              partnerId && p?.showOnlineStatus !== false && onlineUserIds.has(partnerId);
            const lastTime = m.lastMessage?.createdAt || m.matchedAt;

            return (
              <div
                key={m.matchId}
                className={`group relative flex items-center gap-2.5 px-3.5 py-3 transition ${
                  isSelected
                    ? 'bg-[#F3E8EF]/75 border-l-[3px] border-l-[#D96B88]'
                    : 'hover:bg-[#FFF9F6]'
                }`}
              >
                <Link
                  to={`/chat/${m.matchId}`}
                  state={{ partner: p }}
                  className="flex items-center gap-3 min-w-0 flex-1"
                >
                  <div className="relative w-11 h-11 rounded-full shrink-0">
                    <img
                      src={resolveRealisticPhoto(p)}
                      alt={p?.name || 'Match'}
                      className="w-11 h-11 rounded-full object-cover object-[center_22%] border border-[#E9DCE5]"
                    />
                    {isOnline && (
                      <span
                        className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white"
                        aria-label="Online"
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <p className="text-sm font-semibold text-[#29202B] truncate flex items-center gap-1">
                        {m.pinned && <PinIcon className="w-3 h-3 text-[#D96B88] shrink-0" />}
                        <span className="truncate">{p?.name || 'Member'}</span>
                        {m.muted && (
                          <MuteIcon className="w-3 h-3 text-[#746A75] shrink-0" />
                        )}
                      </p>
                      {lastTime && (
                        <span className="text-[10px] text-[#746A75] shrink-0">
                          {formatRelativeDate(lastTime)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p
                        className={`text-xs truncate ${
                          unread > 0 ? 'font-semibold text-[#D96B88]' : 'text-[#746A75]'
                        }`}
                      >
                        {getPreviewLabel(m.lastMessage, rawUnread, m.markedUnread)}
                      </p>
                      {unread > 0 && (
                        <span className="min-w-[20px] h-5 px-1.5 text-[10.5px] font-bold rounded-full bg-[#D96B88] text-white flex items-center justify-center shrink-0">
                          {unread}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>

                {/* Conversation Menu */}
                <OriginAwareMenu
                  open={openMenuId === m.matchId}
                  onClose={() => setOpenMenuId('')}
                  align="right"
                  menuClassName="w-44"
                  trigger={
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenMenuId((cur) => (cur === m.matchId ? '' : m.matchId));
                      }}
                      aria-label="Conversation options"
                      className="opacity-0 group-hover:opacity-100 focus:opacity-100 w-7 h-7 rounded-lg text-[#746A75] hover:bg-[#F3E8EF] hover:text-[#56344F] flex items-center justify-center cursor-pointer transition shrink-0"
                    >
                      <MoreVerticalIcon className="w-4 h-4" />
                    </button>
                  }
                >
                  <div className="bg-white rounded-2xl border border-[#E9DCE5] shadow-lg p-1.5 space-y-0.5 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenuId('');
                        onManageConversation?.(m.matchId, m.pinned ? 'unpin' : 'pin');
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-xl text-[#29202B] hover:bg-[#FFF9F6] cursor-pointer"
                    >
                      {m.pinned ? 'Unpin' : 'Pin'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenuId('');
                        onManageConversation?.(m.matchId, m.archived ? 'unarchive' : 'archive');
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-xl text-[#29202B] hover:bg-[#FFF9F6] cursor-pointer"
                    >
                      {m.archived ? 'Unarchive' : 'Archive'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenuId('');
                        onManageConversation?.(m.matchId, m.muted ? 'unmute' : 'mute');
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-xl text-[#29202B] hover:bg-[#FFF9F6] cursor-pointer"
                    >
                      {m.muted ? 'Unmute' : 'Mute'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenuId('');
                        onManageConversation?.(m.matchId, 'markUnread');
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-xl text-[#29202B] hover:bg-[#FFF9F6] cursor-pointer"
                    >
                      Mark as Unread
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenuId('');
                        onRequestConfirm?.({
                          type: 'clearChat',
                          matchId: m.matchId,
                          name: p?.name || 'this chat',
                        });
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-xl text-[#D96B88] hover:bg-[#FFF9F6] cursor-pointer"
                    >
                      Clear Chat History
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenuId('');
                        onRequestConfirm?.({
                          type: 'deleteConversation',
                          matchId: m.matchId,
                          name: p?.name || 'this conversation',
                        });
                      }}
                      className="w-full text-left px-3 py-1.5 rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      Delete Conversation
                    </button>
                  </div>
                </OriginAwareMenu>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}

export default ChatSidebar;
