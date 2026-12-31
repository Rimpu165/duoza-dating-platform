import { useState } from 'react';
import {
  AcademicCapIcon,
  BriefcaseIcon,
  CheckCircleIcon,
  EditIcon,
  HeartGlyph,
  MapPinIcon,
} from './AuthIcons';
import { calculateAgeFromDob } from '../../utils/signupValidation';

function ProfilePreview({ fullName, data, onEditStep }) {
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const age = calculateAgeFromDob(data.dob);
  const photos = data.photos || [];
  const activePhoto = photos[activePhotoIdx] || photos[0] || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#29202B]">
            Preview your Duoza profile
          </h2>
          <p className="text-sm text-[#706472] mt-1">
            This is how you&apos;ll appear in Discover. Tap edit on any section before launching.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
          <CheckCircleIcon className="w-3.5 h-3.5" />
          Email Verified
        </span>
      </div>

      {/* Main Dating Card Preview */}
      <div className="max-w-sm mx-auto rounded-[28px] overflow-hidden bg-white border border-[#F3E8EF] shadow-[0_24px_60px_-20px_rgba(41,32,43,0.22)]">
        <div className="relative aspect-[3/4] bg-gradient-to-br from-[#FFF9F6] via-white to-[#F3E8EF]">
          {activePhoto ? (
            <img
              src={activePhoto.previewUrl}
              alt={fullName}
              className="w-full h-full object-cover object-top"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
              <span className="w-20 h-20 rounded-full bg-[#D96B88] text-white font-display font-bold text-3xl flex items-center justify-center shadow-lg">
                {fullName?.[0]?.toUpperCase() || 'D'}
              </span>
              <p className="text-xs text-[#706472] mt-3">No photo uploaded yet</p>
            </div>
          )}

          {/* Story-style photo indicator bars */}
          {photos.length > 1 && (
            <div className="absolute top-3 inset-x-3 flex gap-1 z-10">
              {photos.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActivePhotoIdx(idx)}
                  aria-label={`View photo ${idx + 1}`}
                  className={`h-1 flex-1 rounded-full transition-all cursor-pointer ${
                    idx === activePhotoIdx ? 'bg-white' : 'bg-white/45 hover:bg-white/70'
                  }`}
                />
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => onEditStep(3)}
            className="absolute top-7 right-3 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-xs text-[#29202B] text-[10.5px] font-bold flex items-center gap-1 hover:bg-white shadow-sm cursor-pointer"
          >
            <EditIcon className="w-3 h-3" />
            Photos
          </button>

          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#29202B]/92 via-[#29202B]/45 to-transparent p-5 pt-16 text-white">
            <div className="flex items-center gap-2">
              <h3 className="font-display text-2xl font-bold leading-tight">
                {fullName}
                {age ? `, ${age}` : ''}
              </h3>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/90">
              {data.city && (
                <span className="inline-flex items-center gap-1">
                  <MapPinIcon className="w-3.5 h-3.5 text-[#E3C3B0]" />
                  {data.city}
                </span>
              )}
              {data.profession && (
                <span className="inline-flex items-center gap-1">
                  <BriefcaseIcon className="w-3.5 h-3.5 text-[#E9DCE5]" />
                  {data.profession}
                </span>
              )}
            </div>
            {data.lookingFor && (
              <span className="mt-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/18 backdrop-blur-xs border border-white/25 text-[10.5px] font-semibold">
                <HeartGlyph className="w-3 h-3 text-[#E3C3B0]" />
                {data.lookingFor}
              </span>
            )}
          </div>
        </div>

        <div className="p-5 space-y-4">
          {data.bio && (
            <p className="text-sm text-[#29202B]/85 leading-relaxed">{data.bio}</p>
          )}
          {data.education && (
            <div className="flex items-center gap-2 text-xs text-[#706472]">
              <AcademicCapIcon className="w-4 h-4 text-[#29202B]" />
              <span>{data.education}</span>
            </div>
          )}
          {(data.interests || []).length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {data.interests.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 rounded-full bg-[#FFF9F6] text-[#D96B88] border border-[#D96B88]/15 text-[11px] font-semibold"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Editable Summary Sections */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {[
          {
            step: 1,
            label: 'Basic Info',
            value: `${age ? `${age} yrs` : '—'} · ${data.gender || '—'} · Seeking ${data.interestedIn || '—'}`,
          },
          {
            step: 2,
            label: 'Preferences',
            value: `${data.lookingFor || '—'} · Ages ${data.minAge}–${data.maxAge}`,
          },
          {
            step: 4,
            label: 'About & Interests',
            value: `${(data.interests || []).length} interests · ${data.profession || 'No role added'}`,
          },
          {
            step: 5,
            label: 'Location',
            value: `${data.city || '—'} · Within ${data.distance} km`,
          },
        ].map((item) => (
          <div
            key={item.step}
            className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#FFFFFF] border border-[#F3E8EF]"
          >
            <div className="min-w-0">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#29202B]">
                {item.label}
              </p>
              <p className="text-xs text-[#29202B] font-medium truncate mt-0.5">
                {item.value}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onEditStep(item.step)}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#FFF9F6] text-[#D96B88] text-[11px] font-bold hover:bg-[#D96B88] hover:text-white transition-colors cursor-pointer"
            >
              <EditIcon className="w-3 h-3" />
              Edit
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default ProfilePreview;
