/**
 * Validate whether a user-supplied avatarUrl is a usable real photo URL
 * (blocks empty strings, SVG cartoons, and known avatar generator placeholders).
 */
export function isCartoonOrSvgAvatar(url = '') {
  if (!url) return true;
  return /^(data:image\/svg\+xml)|dicebear|avataaars|robohash|\.svg(\?|$)/i.test(
    String(url).trim()
  );
}

export function isValidPhotoUrl(url = '') {
  const cleaned = String(url || '').trim();
  if (!cleaned || isCartoonOrSvgAvatar(cleaned)) return false;
  return /^(https?:\/\/|data:image\/(jpeg|jpg|png|webp|gif);base64,|\/)/i.test(cleaned);
}

function getInitials(name = '') {
  const parts = String(name || 'D')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'D';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Neutral Soft Midnight Romance portrait placeholder (no random stock faces, no cartoon characters).
 */
export function createNeutralPortraitPlaceholder(name = 'Member') {
  const initials = getInitials(name).replace(/[<>&'"]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#F3E8EF"/>
        <stop offset="55%" stop-color="#EDE0E9"/>
        <stop offset="100%" stop-color="#E3D0DE"/>
      </linearGradient>
    </defs>
    <rect width="400" height="500" fill="url(#bg)"/>
    <circle cx="200" cy="175" r="58" fill="#56344F" fill-opacity="0.14"/>
    <path d="M90 420 C90 315, 310 315, 310 420 L310 500 L90 500 Z" fill="#56344F" fill-opacity="0.12"/>
    <text x="200" y="191" text-anchor="middle" font-family="Georgia, serif" font-size="44" fill="#56344F" fill-opacity="0.55">${initials}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Return the real uploaded photo bound to this user record if valid,
 * otherwise a clean neutral portrait placeholder. Never maps unrelated stock photos to users.
 */
export function resolveRealisticPhoto(user) {
  const url = user?.avatarUrl;
  if (isValidPhotoUrl(url)) {
    return String(url).trim();
  }
  return createNeutralPortraitPlaceholder(user?.name || 'Member');
}
