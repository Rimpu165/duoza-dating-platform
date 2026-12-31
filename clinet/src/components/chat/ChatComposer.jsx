import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'react-toastify';
import ProgressButton from '../motion/ProgressButton';
import {
  FileTextIcon,
  FilmIcon,
  ImageIcon,
  MicIcon,
  PlusIcon,
  SmileIcon,
} from './ChatIcons';

const EMOJI_PALETTE = [
  '😊', '😍', '❤️', '🥰', '😂', '😉',
  '✨', '🔥', '☕', '🎶', '🌹', '🫶',
  '😘', '🙌', '👏', '🥳', '😌', '🤗',
  '🌸', '💫', '🍕', '✈️', '🌅', '💬',
];

function ChatComposer({
  text,
  onTextChange,
  onSend,
  onAttachmentSelect,
  onSendVoiceNote,
  replyTo = null,
  editingMsg = null,
  onCancelReply,
  onCancelEdit,
  sending = false,
  uploading = false,
  disabled = false,
}) {
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);

  const pickerRef = useRef(null);
  const attachRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const recordTimerRef = useRef(null);
  const durationRef = useRef(0);

  useEffect(() => {
    const onOutside = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) setEmojiOpen(false);
      if (attachRef.current && !attachRef.current.contains(e.target)) setAttachOpen(false);
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') {
        setEmojiOpen(false);
        setAttachOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, []);

  useEffect(() => {
    return () => {
      clearInterval(recordTimerRef.current);
      if (mediaRecorderRef.current?.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const startRecording = async () => {
    if (!navigator?.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      toast.info('Voice recording is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      durationRef.current = 0;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        clearInterval(recordTimerRef.current);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSec(0);
      recordTimerRef.current = setInterval(() => {
        durationRef.current += 1;
        setRecordSec(durationRef.current);
      }, 1000);
    } catch {
      toast.error('Microphone permission denied.');
    }
  };

  const cancelRecording = () => {
    clearInterval(recordTimerRef.current);
    const rec = mediaRecorderRef.current;
    if (rec && rec.state === 'recording') {
      rec.onstop = () => {
        rec.stream?.getTracks().forEach((t) => t.stop());
      };
      rec.stop();
    }
    chunksRef.current = [];
    setRecording(false);
    setRecordSec(0);
  };

  const stopAndSendRecording = () => {
    clearInterval(recordTimerRef.current);
    const rec = mediaRecorderRef.current;
    if (!rec || rec.state !== 'recording') return;
    const finalDuration = durationRef.current;
    rec.onstop = () => {
      rec.stream?.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
      const file = new File([blob], `voice-${Date.now()}.webm`, { type: blob.type });
      chunksRef.current = [];
      setRecording(false);
      setRecordSec(0);
      if (blob.size > 0) {
        onSendVoiceNote?.(file, finalDuration);
      }
    };
    rec.stop();
  };

  return (
    <div className="relative border-t border-[#E9DCE5] bg-white px-3.5 sm:px-4 py-3 shrink-0">
      {/* Reply / Edit Context Banner */}
      <AnimatePresence>
        {(replyTo || editingMsg) && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            className="mb-2 px-3 py-2 rounded-xl bg-[#FFF9F6] border border-[#E9DCE5] flex items-center justify-between gap-2 text-xs"
          >
            <div className="min-w-0 border-l-2 border-[#D96B88] pl-2.5">
              <p className="text-[10.5px] font-bold text-[#D96B88] uppercase tracking-wider">
                {editingMsg ? 'Editing message' : 'Replying to'}
              </p>
              <p className="text-[#56344F] truncate">
                {editingMsg ? editingMsg.text : replyTo?.text || replyTo?.messageType}
              </p>
            </div>
            <button
              type="button"
              onClick={editingMsg ? onCancelEdit : onCancelReply}
              aria-label="Cancel"
              className="text-sm text-[#746A75] hover:text-[#D96B88] cursor-pointer px-1"
            >
              &times;
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Upload Progress */}
      {uploading && (
        <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-[#D96B88]">
          <span className="h-1.5 flex-1 rounded-full bg-[#F3E8EF] overflow-hidden">
            <span className="block h-full w-2/3 rounded-full bg-[#D96B88] animate-pulse" />
          </span>
          <span>Uploading attachment...</span>
        </div>
      )}

      {recording ? (
        <div className="flex items-center justify-between gap-3 py-1">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-[#56344F]">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
            <span>Recording voice note… {recordSec}s</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={cancelRecording}
              className="px-4 py-2 rounded-full border border-[#E9DCE5] text-xs font-semibold text-[#746A75] hover:bg-[#FFF9F6] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={stopAndSendRecording}
              className="px-5 py-2 rounded-full bg-[#D96B88] hover:bg-[#C55774] text-white text-xs font-semibold cursor-pointer"
            >
              Send Note
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={onSend} className="flex items-center gap-2">
          {/* Attachments Popover */}
          <div ref={attachRef} className="relative shrink-0">
            <button
              type="button"
              disabled={uploading || disabled}
              onClick={() => setAttachOpen((o) => !o)}
              aria-label="Attach file"
              title="Attach image, video, or document"
              className={`w-9.5 h-9.5 rounded-full flex items-center justify-center transition cursor-pointer ${
                attachOpen
                  ? 'bg-[#56344F] text-white'
                  : 'bg-[#F3E8EF]/85 text-[#56344F] hover:bg-[#F3E8EF] hover:text-[#D96B88]'
              }`}
            >
              <PlusIcon />
            </button>
            <AnimatePresence>
              {attachOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="absolute bottom-full left-0 mb-2.5 z-30 w-44 rounded-2xl bg-white border border-[#E9DCE5] shadow-xl p-1.5 space-y-0.5 text-xs font-semibold text-[#29202B]"
                >
                  {[
                    { label: 'Photo', accept: 'image/*', IconComp: ImageIcon },
                    {
                      label: 'Video',
                      accept: 'video/mp4,video/webm,video/quicktime',
                      IconComp: FilmIcon,
                    },
                    {
                      label: 'Document',
                      accept: '.pdf,.txt,.doc,.docx,.xls,.xlsx',
                      IconComp: FileTextIcon,
                    },
                  ].map((opt) => (
                    <label
                      key={opt.label}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#FFF9F6] cursor-pointer"
                    >
                      <span className="text-[#56344F]">
                        <opt.IconComp className="w-4 h-4" />
                      </span>
                      <span>{opt.label}</span>
                      <input
                        type="file"
                        accept={opt.accept}
                        className="hidden"
                        onChange={(e) => {
                          setAttachOpen(false);
                          onAttachmentSelect?.(e);
                        }}
                      />
                    </label>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Emoji Picker */}
          <div ref={pickerRef} className="relative shrink-0">
            <button
              type="button"
              disabled={disabled}
              onClick={() => setEmojiOpen((o) => !o)}
              aria-label="Toggle emoji picker"
              className={`w-9.5 h-9.5 rounded-full flex items-center justify-center transition cursor-pointer ${
                emojiOpen
                  ? 'bg-[#D96B88] text-white'
                  : 'bg-[#F3E8EF]/85 text-[#56344F] hover:bg-[#F3E8EF] hover:text-[#D96B88]'
              }`}
            >
              <SmileIcon />
            </button>
            <AnimatePresence>
              {emojiOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 8 }}
                  transition={{ duration: 0.16 }}
                  className="absolute bottom-full left-0 mb-2.5 z-30 w-60 p-3 rounded-2xl bg-white border border-[#E9DCE5] shadow-xl"
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#746A75] mb-2">
                    Quick Emojis
                  </p>
                  <div className="grid grid-cols-6 gap-1">
                    {EMOJI_PALETTE.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => onTextChange(`${text}${emoji}`)}
                        className="w-8 h-8 rounded-lg hover:bg-[#F3E8EF] text-lg flex items-center justify-center hover:scale-110 transition cursor-pointer"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Input */}
          <input
            type="text"
            value={text}
            disabled={disabled}
            onChange={(e) => onTextChange(e.target.value)}
            placeholder={
              editingMsg
                ? 'Update your message...'
                : uploading
                ? 'Uploading...'
                : 'Write a thoughtful message...'
            }
            aria-label="Message input"
            className="flex-1 min-w-0 px-4 py-2.5 rounded-full border border-[#E9DCE5] bg-[#FFF9F6] text-sm text-[#29202B] placeholder:text-[#746A75]/75 focus:outline-none focus:bg-white focus:border-[#D96B88] focus:ring-3 focus:ring-[#D96B88]/15"
          />

          {/* Voice Note or Send */}
          {!text.trim() && !editingMsg ? (
            <button
              type="button"
              disabled={uploading || disabled}
              onClick={startRecording}
              aria-label="Record voice note"
              title="Record voice note"
              className="w-10 h-10 rounded-full bg-[#F3E8EF] text-[#56344F] hover:bg-[#56344F] hover:text-white flex items-center justify-center transition cursor-pointer shrink-0 disabled:opacity-45"
            >
              <MicIcon />
            </button>
          ) : (
            <ProgressButton
              type="submit"
              status={uploading || sending ? 'loading' : 'idle'}
              loadingLabel="Saving..."
              disabled={!text.trim() || disabled}
              className="px-5 py-2.5 rounded-full bg-[#D96B88] hover:bg-[#C55774] text-white text-sm font-semibold shadow-[0_8px_18px_-8px_rgba(217,107,136,0.5)] shrink-0"
            >
              {editingMsg ? 'Save' : 'Send'}
            </ProgressButton>
          )}
        </form>
      )}
    </div>
  );
}

export default ChatComposer;
