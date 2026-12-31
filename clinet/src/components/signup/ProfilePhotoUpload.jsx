import { useRef, useState } from 'react';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CameraIcon,
  StarIcon,
  TrashIcon,
} from './AuthIcons';
import { MAX_PHOTO_BYTES } from '../../utils/signupValidation';

const MAX_PHOTOS = 6;

function ProfilePhotoUpload({ photos = [], onChange }) {
  const inputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [localError, setLocalError] = useState('');

  const addFiles = (fileList) => {
    setLocalError('');
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    const remaining = MAX_PHOTOS - photos.length;
    if (remaining <= 0) {
      setLocalError(`You can upload up to ${MAX_PHOTOS} photos.`);
      return;
    }

    const accepted = [];
    for (const file of incoming.slice(0, remaining)) {
      if (!file.type.startsWith('image/')) {
        setLocalError('Only image files (JPG, PNG, WebP) are allowed.');
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        setLocalError('Each photo must be 2 MB or smaller.');
        continue;
      }
      accepted.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        name: file.name,
      });
    }

    if (accepted.length > 0) {
      onChange([...photos, ...accepted]);
    }
  };

  const removePhoto = (id) => {
    const target = photos.find((p) => p.id === id);
    if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
    onChange(photos.filter((p) => p.id !== id));
  };

  const makePrimary = (index) => {
    if (index === 0) return;
    const next = [...photos];
    const [picked] = next.splice(index, 1);
    next.unshift(picked);
    onChange(next);
  };

  const movePhoto = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= photos.length) return;
    const next = [...photos];
    [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
    onChange(next);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    addFiles(e.dataTransfer.files);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#29202B]">
          Show your best self
        </h2>
        <p className="text-sm text-[#706472] mt-1">
          Add at least one clear photo. Your first photo becomes your primary profile picture.
        </p>
      </div>

      {/* Drag & drop upload zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`rounded-3xl border-2 border-dashed p-6 text-center transition-all duration-200 ${
          dragActive
            ? 'border-[#D96B88] bg-[#FFF9F6]'
            : 'border-[#E9DCE5] bg-gradient-to-br from-[#FFF9F6]/45 via-white to-[#F3E8EF]/45 hover:border-[#D96B88]/50'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/jpg"
          multiple
          className="hidden"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <div className="w-12 h-12 mx-auto rounded-2xl bg-[#D96B88] text-white flex items-center justify-center shadow-md shadow-[#D96B88]/25 mb-3">
          <CameraIcon className="w-6 h-6" />
        </div>
        <p className="text-sm font-semibold text-[#29202B]">
          Drag &amp; drop photos here, or{' '}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="text-[#D96B88] underline underline-offset-2 hover:text-[#29202B] cursor-pointer"
          >
            browse files
          </button>
        </p>
        <p className="text-[11.5px] text-[#706472] mt-1">
          JPG, PNG or WebP &middot; Max 2 MB each &middot; Up to {MAX_PHOTOS} photos ({photos.length}/{MAX_PHOTOS} added)
        </p>
      </div>

      {localError && (
        <p role="alert" className="text-xs text-rose-600 font-medium bg-rose-50 border border-rose-200 rounded-2xl px-3.5 py-2.5">
          {localError}
        </p>
      )}

      {/* Photo Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
        {Array.from({ length: MAX_PHOTOS }).map((_, idx) => {
          const photo = photos[idx];
          const isPrimary = idx === 0;

          if (!photo) {
            return (
              <button
                key={`slot-${idx}`}
                type="button"
                onClick={() => inputRef.current?.click()}
                className="aspect-[3/4] rounded-2xl border-2 border-dashed border-[#F3E8EF] bg-[#FFFFFF] hover:border-[#D96B88]/45 hover:bg-[#FFF9F6]/40 transition-all flex flex-col items-center justify-center gap-1.5 text-[#706472] hover:text-[#D96B88] cursor-pointer"
              >
                <span className="w-8 h-8 rounded-full bg-[#F3E8EF] flex items-center justify-center text-lg font-light leading-none">
                  +
                </span>
                <span className="text-[11px] font-semibold">
                  {isPrimary ? 'Primary Photo' : `Photo ${idx + 1}`}
                </span>
              </button>
            );
          }

          return (
            <div
              key={photo.id}
              className={`group relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#F3E8EF]/40 border-2 shadow-sm ${
                isPrimary ? 'border-[#D96B88]' : 'border-white'
              }`}
            >
              <img
                src={photo.previewUrl}
                alt={`Profile upload ${idx + 1}`}
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#29202B]/80 via-transparent to-[#29202B]/20 opacity-90 sm:opacity-80 group-hover:opacity-100 transition-opacity" />

              {isPrimary && (
                <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D96B88] text-white text-[10px] font-bold shadow-sm">
                  <StarIcon className="w-3 h-3" />
                  Primary
                </span>
              )}

              <button
                type="button"
                onClick={() => removePhoto(photo.id)}
                aria-label={`Remove photo ${idx + 1}`}
                className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/95 text-rose-600 hover:bg-rose-600 hover:text-white flex items-center justify-center shadow-sm transition-colors cursor-pointer"
              >
                <TrashIcon className="w-3.5 h-3.5" />
              </button>

              {/* Reorder & Make Primary controls */}
              <div className="absolute bottom-2 inset-x-2 flex items-center justify-between gap-1">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => movePhoto(idx, -1)}
                    aria-label="Move photo left"
                    className="w-7 h-7 rounded-full bg-white/90 text-[#29202B] hover:bg-white flex items-center justify-center disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowLeftIcon className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === photos.length - 1}
                    onClick={() => movePhoto(idx, 1)}
                    aria-label="Move photo right"
                    className="w-7 h-7 rounded-full bg-white/90 text-[#29202B] hover:bg-white flex items-center justify-center disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowRightIcon className="w-3.5 h-3.5" />
                  </button>
                </div>

                {!isPrimary && (
                  <button
                    type="button"
                    onClick={() => makePrimary(idx)}
                    className="px-2 py-1 rounded-full bg-white/90 text-[#D96B88] text-[10px] font-bold hover:bg-[#D96B88] hover:text-white transition-colors cursor-pointer"
                  >
                    Set Primary
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-[11px] text-[#706472] bg-[#F3E8EF]/45 border border-[#F3E8EF] rounded-2xl px-3.5 py-2.5 leading-relaxed">
        Your <strong className="text-[#29202B]">Primary Photo</strong> is uploaded directly to your Duoza account via the existing profile upload API. Additional photos are shown in your preview and ready for multi-photo gallery sync.
      </p>
    </div>
  );
}

export default ProfilePhotoUpload;
