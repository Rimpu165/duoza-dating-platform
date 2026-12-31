import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import api from '../../api/axios';
import { formatRelativeDate } from '../../utils/connectionHelpers';
import { PhoneIcon, VideoIcon } from './ChatIcons';

function formatSecs(sec = 0) {
  if (!sec) return '—';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function CallHistoryDrawer({ open, matchId, myId, partnerName, onClose }) {
  const [calls, setCalls] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !matchId) return undefined;
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const { data } = await api.get(`/messages/${matchId}/calls`);
        if (active) setCalls(data.calls || []);
      } catch {
        if (active) setCalls([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [open, matchId]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Call history">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#29202B]/50 backdrop-blur-[2px]"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="relative z-10 w-full max-w-sm h-full bg-white shadow-2xl border-l border-[#E9DCE5] flex flex-col"
          >
            <header className="px-5 py-4 border-b border-[#E9DCE5] bg-[#FFF9F6] flex items-center justify-between">
              <div>
                <h3 className="font-display text-xl text-[#29202B]">Call History</h3>
                <p className="text-xs text-[#746A75]">With {partnerName}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close call history"
                className="w-8 h-8 rounded-full border border-[#E9DCE5] text-[#56344F] hover:text-[#D96B88] flex items-center justify-center cursor-pointer"
              >
                &times;
              </button>
            </header>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {loading ? (
                <div className="space-y-2.5 animate-pulse">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="h-16 rounded-2xl bg-[#F3E8EF]/70" />
                  ))}
                </div>
              ) : calls.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="font-display text-lg text-[#29202B]">No calls yet</p>
                  <p className="text-xs text-[#746A75] mt-1">
                    Voice and video calls with {partnerName} will appear here.
                  </p>
                </div>
              ) : (
                calls.map((c) => {
                  const outgoing = String(c.callerId) === String(myId);
                  const isMissed = c.status === 'missed' || c.status === 'rejected' || c.status === 'failed';
                  return (
                    <div
                      key={c._id}
                      className="p-3.5 rounded-2xl bg-[#FFF9F6] border border-[#E9DCE5] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#29202B] flex items-center gap-1.5">
                          <span className="text-[#56344F]">
                            {c.callType === 'video' ? (
                              <VideoIcon className="w-4 h-4" />
                            ) : (
                              <PhoneIcon className="w-4 h-4" />
                            )}
                          </span>
                          <span>{outgoing ? 'Outgoing' : 'Incoming'} {c.callType}</span>
                        </p>
                        <p className="text-[11px] text-[#746A75] mt-0.5">
                          {formatRelativeDate(c.startedAt || c.createdAt)} · Duration {formatSecs(c.durationSec)}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                          isMissed
                            ? 'bg-rose-50 text-rose-600 border border-rose-200'
                            : c.status === 'completed'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-[#F3E8EF] text-[#56344F]'
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

export default CallHistoryDrawer;
