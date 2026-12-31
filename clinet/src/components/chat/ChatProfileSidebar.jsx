import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import {
  BriefcaseIcon,
  CheckCircleIcon,
  HeartGlyph,
  MapPinIcon,
} from '../signup/AuthIcons';
import HoldToConfirmButton from '../motion/HoldToConfirmButton';
import TabPillGlide from '../motion/TabPillGlide';
import { FileTextIcon, FilmIcon, MicIcon, PhoneIcon } from './ChatIcons';
import { resolveRealisticPhoto } from '../../utils/profilePhotos';
import {
  computeMatchReasons,
  filterDatingInterests,
  getSafeBioSnippet,
  getVisibleAge,
  getVisibleCity,
} from '../../utils/discoverHelpers';

const PANEL_TABS = [
  { id: 'about', label: 'Profile' },
  { id: 'media', label: 'Shared Media' },
];

function ChatProfileSidebar({
  partner,
  me,
  matchId,
  conversationMeta = {},
  isOnline = false,
  onOpenCallHistory,
  onManageConversation,
  onRequestConfirm,
  onUnmatch,
  onBlock,
  onReport,
  onClose,
  isDrawer = false,
}) {
  const [tab, setTab] = useState('about');
  const [media, setMedia] = useState([]);
  const [mediaLoading, setMediaLoading] = useState(false);

  useEffect(() => {
    if (tab !== 'media' || !matchId) return undefined;
    let active = true;
    const load = async () => {
      try {
        setMediaLoading(true);
        const { data } = await api.get(`/messages/${matchId}/media`);
        if (active) setMedia(data.media || []);
      } catch {
        if (active) setMedia([]);
      } finally {
        if (active) setMediaLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [tab, matchId]);

  if (!partner) return null;

  const visibleAge = getVisibleAge(partner);
  const visibleCity = getVisibleCity(partner);
  const cleanInterests = filterDatingInterests(partner.interests);
  const { sharedInterests } = computeMatchReasons(partner, {
    myInterests: me?.interests || [],
    myCity: me?.city || '',
    myAge: me?.age || null,
  });
  const sharedSet = new Set(sharedInterests.map((s) => s.toLowerCase()));
  const showProfession =
    partner.profession &&
    !/^(mern|full[- ]?stack|node|react)\b/i.test(partner.profession.trim());

  return (
    <aside
      aria-label="Conversation profile details"
      className={`bg-white flex flex-col overflow-y-auto ${
        isDrawer ? 'h-full w-full' : 'border-l border-[#E9DCE5] w-[288px] shrink-0'
      }`}
    >
      {isDrawer && (
        <div className="px-4 py-3.5 border-b border-[#E9DCE5] flex items-center justify-between bg-[#FFF9F6]">
          <h3 className="font-display text-lg text-[#29202B]">Profile Details</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile panel"
            className="w-8 h-8 rounded-full border border-[#E9DCE5] text-[#56344F] hover:text-[#D96B88] flex items-center justify-center cursor-pointer"
          >
            &times;
          </button>
        </div>
      )}

      {/* Portrait */}
      <div className="p-4 sm:p-5 text-center border-b border-[#E9DCE5] min-w-0">
        <div className="relative w-24 h-24 mx-auto rounded-full overflow-hidden border-4 border-[#F3E8EF] shadow-md bg-[#F3E8EF]">
          <img
            src={resolveRealisticPhoto(partner)}
            alt={partner.name}
            className="w-full h-full object-cover object-[center_22%]"
          />
        </div>

        <div className="mt-3 flex items-center justify-center gap-1.5 min-w-0">
          <h3 className="font-display text-xl text-[#29202B] leading-tight truncate max-w-full">
            {partner.name}
            {visibleAge ? `, ${visibleAge}` : ''}
          </h3>
          {partner.isVerified && (
            <CheckCircleIcon className="w-4 h-4 text-[#D96B88] shrink-0" />
          )}
        </div>

        <p
          className={`text-xs mt-1 font-medium inline-flex items-center gap-1.5 ${
            isOnline ? 'text-emerald-700' : 'text-[#746A75]'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-[#E9DCE5]'
            }`}
          />
          {isOnline ? 'Active now' : 'Offline'}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[11.5px] text-[#746A75] mt-2 min-w-0">
          {visibleCity && (
            <span className="inline-flex items-center gap-1 max-w-full">
              <MapPinIcon className="w-3.5 h-3.5 text-[#D96B88] shrink-0" />
              <span className="truncate">{visibleCity}</span>
            </span>
          )}
          {showProfession && (
            <span className="inline-flex items-center gap-1 max-w-full">
              <BriefcaseIcon className="w-3.5 h-3.5 text-[#56344F] shrink-0" />
              <span className="truncate">{partner.profession}</span>
            </span>
          )}
        </div>

        {partner._id && (
          <Link
            to={`/profile/${partner._id}`}
            onClick={onClose}
            className="inline-block mt-4 w-full py-2 px-4 rounded-xl bg-[#56344F] hover:bg-[#3E2339] text-white text-xs font-semibold transition"
          >
            View Full Profile
          </Link>
        )}

        <div className="mt-3 flex justify-center">
          <TabPillGlide
            items={PANEL_TABS}
            activeId={tab}
            onSelect={setTab}
            layoutId="chat-right-panel-tab"
          />
        </div>
      </div>

      {/* Body */}
      <div className="p-4 space-y-4 flex-1 min-w-0">
        {tab === 'about' ? (
          <>
            <div>
              <h4 className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#56344F] mb-1.5">
                About
              </h4>
              <p className="text-xs text-[#29202B]/85 leading-relaxed">
                {getSafeBioSnippet(partner)}
              </p>
            </div>

            {cleanInterests.length > 0 && (
              <div>
                <h4 className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#56344F] mb-2">
                  {sharedInterests.length > 0
                    ? `Interests (${sharedInterests.length} shared)`
                    : 'Interests'}
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {cleanInterests.slice(0, 8).map((tag) => {
                    const isShared = sharedSet.has(tag.toLowerCase());
                    return (
                      <span
                        key={tag}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-semibold border ${
                          isShared
                            ? 'bg-[#D96B88] text-white border-[#D96B88]'
                            : 'bg-[#F3E8EF]/80 text-[#56344F] border-[#E9DCE5]'
                        }`}
                      >
                        {isShared && <HeartGlyph className="w-2.5 h-2.5 text-white" />}
                        {tag}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quick Chat Management */}
            <div className="pt-2 border-t border-[#E9DCE5] space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#746A75] mb-1">
                Conversation
              </p>
              <button
                type="button"
                onClick={onOpenCallHistory}
                className="w-full flex items-center gap-2 text-left px-3 py-2 rounded-xl border border-[#E9DCE5] bg-[#FFF9F6] text-xs font-semibold text-[#56344F] hover:border-[#D96B88] hover:text-[#D96B88] transition-colors cursor-pointer"
              >
                <PhoneIcon className="w-3.5 h-3.5" />
                <span>Call History</span>
              </button>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onManageConversation?.(matchId, conversationMeta.muted ? 'unmute' : 'mute')}
                  className="px-2.5 py-1.5 rounded-xl border border-[#E9DCE5] bg-white text-[11px] font-semibold text-[#56344F] hover:bg-[#FFF9F6] cursor-pointer"
                >
                  {conversationMeta.muted ? 'Unmute' : 'Mute'}
                </button>
                <button
                  type="button"
                  onClick={() => onManageConversation?.(matchId, conversationMeta.pinned ? 'unpin' : 'pin')}
                  className="px-2.5 py-1.5 rounded-xl border border-[#E9DCE5] bg-white text-[11px] font-semibold text-[#56344F] hover:bg-[#FFF9F6] cursor-pointer"
                >
                  {conversationMeta.pinned ? 'Unpin' : 'Pin'}
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  onRequestConfirm?.({
                    type: 'clearChat',
                    matchId,
                    name: partner.name,
                  })
                }
                className="w-full text-left px-3 py-1.5 rounded-xl text-[11.5px] font-semibold text-[#D96B88] hover:bg-[#FFF9F6] cursor-pointer"
              >
                Clear Chat History
              </button>
            </div>
          </>
        ) : mediaLoading ? (
          <div className="grid grid-cols-3 gap-2 animate-pulse">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="aspect-square rounded-xl bg-[#F3E8EF]" />
            ))}
          </div>
        ) : media.length === 0 ? (
          <p className="text-xs text-[#746A75] text-center py-6">
            Shared photos, videos, voice notes, and documents will appear here.
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {media.map((item) => {
              const url = item.attachment?.url || item.imageUrl;
              if (!url) return null;
              if (item.messageType === 'image' || (!item.messageType && item.imageUrl)) {
                return (
                  <a
                    key={item._id}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="aspect-square rounded-xl overflow-hidden bg-[#F3E8EF] border border-[#E9DCE5]"
                  >
                    <img src={url} alt="Shared media" className="w-full h-full object-cover" />
                  </a>
                );
              }
              return (
                <a
                  key={item._id}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="aspect-square rounded-xl bg-[#FFF9F6] border border-[#E9DCE5] flex flex-col items-center justify-center p-1 text-center text-[10px] font-semibold text-[#56344F]"
                >
                  <span className="text-[#56344F]">
                    {item.messageType === 'video' ? (
                      <FilmIcon className="w-5 h-5" />
                    ) : item.messageType === 'voice' ? (
                      <MicIcon className="w-5 h-5" />
                    ) : (
                      <FileTextIcon className="w-5 h-5" />
                    )}
                  </span>
                  <span className="truncate w-full mt-0.5">{item.messageType}</span>
                </a>
              );
            })}
          </div>
        )}
      </div>

      {/* Trust & Safety */}
      <div className="p-4 border-t border-[#E9DCE5] bg-[#FFF9F6]/70 space-y-2">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#746A75] px-1">
          Safety &amp; Privacy
        </p>
        <HoldToConfirmButton
          durationMs={950}
          ringColor="#56344F"
          title="Hold to unmatch"
          onConfirm={onUnmatch}
          className="w-full justify-start px-3 py-2 rounded-xl border border-[#E9DCE5] bg-white text-xs font-semibold text-[#56344F] hover:bg-[#F3E8EF]"
        >
          Unmatch {partner.name?.split(' ')[0]}
        </HoldToConfirmButton>
        <button
          type="button"
          onClick={onReport}
          className="w-full text-left px-3 py-2 rounded-xl border border-[#E9DCE5] bg-white text-xs font-semibold text-[#D96B88] hover:bg-[#FFF9F6] cursor-pointer"
        >
          Report Profile
        </button>
        <HoldToConfirmButton
          durationMs={950}
          ringColor="#BE485E"
          title="Hold to block user"
          onConfirm={onBlock}
          className="w-full justify-start px-3 py-2 rounded-xl border border-rose-200 bg-white text-xs font-semibold text-rose-600 hover:bg-rose-50"
        >
          Block User
        </HoldToConfirmButton>
      </div>
    </aside>
  );
}

export default ChatProfileSidebar;
