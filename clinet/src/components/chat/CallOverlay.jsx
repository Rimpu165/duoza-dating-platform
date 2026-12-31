import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { resolveRealisticPhoto } from '../../utils/profilePhotos';
import {
  MicIcon,
  MicOffIcon,
  SwitchCameraIcon,
  VideoIcon,
  VideoOffIcon,
  VolumeIcon,
} from './ChatIcons';

function formatDuration(sec = 0) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function CallOverlay({
  callState,
  callType,
  peerInfo,
  micMuted,
  cameraOff,
  durationSec,
  connectionQuality,
  errorMsg,
  localVideoRef,
  remoteVideoRef,
  onAccept,
  onReject,
  onEnd,
  onToggleMic,
  onToggleCamera,
  onSwitchCamera,
}) {
  const [speakerBoost, setSpeakerBoost] = useState(true);
  const isVideo = callType === 'video';
  const showOverlay = callState !== 'idle';

  return (
    <AnimatePresence>
      {showOverlay && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] bg-[#29202B]/94 backdrop-blur-md flex flex-col items-center justify-center p-4 text-white"
          role="dialog"
          aria-modal="true"
          aria-label={`${isVideo ? 'Video' : 'Voice'} call`}
        >
          {/* Remote Video Background (active video calls) */}
          {isVideo && (
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}

          {/* Local Video PiP Preview */}
          {isVideo && callState !== 'incoming' && (
            <div className="absolute top-5 right-5 z-20 w-28 sm:w-36 aspect-[3/4] rounded-2xl overflow-hidden border-2 border-white/40 shadow-2xl bg-[#56344F]">
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className={`w-full h-full object-cover ${cameraOff ? 'opacity-0' : 'opacity-100'}`}
              />
              {cameraOff && (
                <div className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-white/80">
                  Camera off
                </div>
              )}
            </div>
          )}

          {/* Subtle dark scrim over remote video */}
          {isVideo && (
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#29202B]/60 via-transparent to-[#29202B]/80" />
          )}

          {/* Central Identity (Voice & Ringing states) */}
          {(!isVideo || callState !== 'active') && (
            <div className="relative z-10 flex flex-col items-center text-center">
              <div className="relative mb-5">
                {(callState === 'incoming' || callState === 'outgoing') && (
                  <motion.span
                    animate={{ scale: [1, 1.35], opacity: [0.55, 0] }}
                    transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
                    className="absolute inset-0 rounded-full border-2 border-[#D96B88]"
                  />
                )}
                <img
                  src={resolveRealisticPhoto(peerInfo)}
                  alt={peerInfo?.name || 'Caller'}
                  className="relative w-28 h-28 rounded-full object-cover object-[center_22%] border-4 border-white/85 shadow-2xl"
                />
              </div>

              <h2 className="font-display text-3xl text-white">
                {peerInfo?.name || 'Duoza Match'}
              </h2>

              <p className="text-sm text-[#FFF9F6]/80 mt-1.5 font-medium">
                {callState === 'incoming'
                  ? `Incoming ${isVideo ? 'video' : 'voice'} call...`
                  : callState === 'outgoing'
                  ? 'Ringing...'
                  : callState === 'connecting'
                  ? 'Connecting...'
                  : formatDuration(durationSec)}
              </p>

              {errorMsg && (
                <p className="mt-3 px-4 py-1.5 rounded-full bg-rose-500/25 border border-rose-300/40 text-xs text-rose-100">
                  {errorMsg}
                </p>
              )}
            </div>
          )}

          {/* Active Video Top Pill */}
          {isVideo && callState === 'active' && (
            <div className="absolute top-5 left-5 z-20 flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#29202B]/70 backdrop-blur-sm border border-white/15">
              <span
                className={`w-2 h-2 rounded-full ${
                  connectionQuality === 'good'
                    ? 'bg-emerald-400'
                    : connectionQuality === 'fair'
                    ? 'bg-amber-400'
                    : 'bg-rose-400'
                }`}
              />
              <span className="font-semibold text-sm">{peerInfo?.name}</span>
              <span className="text-xs text-white/75 tabular-nums">
                {formatDuration(durationSec)}
              </span>
            </div>
          )}

          {/* Controls Bar */}
          <div className="relative z-20 mt-10 flex items-center justify-center gap-4">
            {callState === 'incoming' ? (
              <>
                <button
                  type="button"
                  onClick={onReject}
                  className="px-7 py-3.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold shadow-lg cursor-pointer transition"
                >
                  Decline
                </button>
                <button
                  type="button"
                  onClick={onAccept}
                  className="px-7 py-3.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-lg cursor-pointer transition"
                >
                  Accept
                </button>
              </>
            ) : (
              <div className="flex items-center gap-3 px-5 py-3 rounded-full bg-[#56344F]/85 backdrop-blur-md border border-white/15 shadow-2xl">
                <button
                  type="button"
                  onClick={onToggleMic}
                  aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
                  className={`w-12 h-12 rounded-full flex items-center justify-center cursor-pointer transition ${
                    micMuted ? 'bg-[#D96B88] text-white' : 'bg-white/15 hover:bg-white/25 text-white'
                  }`}
                >
                  {micMuted ? <MicOffIcon className="w-5 h-5" /> : <MicIcon className="w-5 h-5" />}
                </button>

                {isVideo ? (
                  <>
                    <button
                      type="button"
                      onClick={onToggleCamera}
                      aria-label={cameraOff ? 'Turn camera on' : 'Turn camera off'}
                      className={`w-12 h-12 rounded-full flex items-center justify-center cursor-pointer transition ${
                        cameraOff ? 'bg-[#D96B88] text-white' : 'bg-white/15 hover:bg-white/25 text-white'
                      }`}
                    >
                      {cameraOff ? (
                        <VideoOffIcon className="w-5 h-5" />
                      ) : (
                        <VideoIcon className="w-5 h-5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={onSwitchCamera}
                      aria-label="Switch camera"
                      title="Switch camera"
                      className="w-12 h-12 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer transition"
                    >
                      <SwitchCameraIcon className="w-5 h-5" />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSpeakerBoost((s) => !s)}
                    aria-label="Toggle speaker mode"
                    title="Speaker"
                    className={`w-12 h-12 rounded-full flex items-center justify-center cursor-pointer transition ${
                      speakerBoost ? 'bg-white/25 text-white' : 'bg-white/10 text-white/60'
                    }`}
                  >
                    <VolumeIcon className="w-5 h-5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={onEnd}
                  aria-label="End call"
                  className="px-6 h-12 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold cursor-pointer transition"
                >
                  End
                </button>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default CallOverlay;
