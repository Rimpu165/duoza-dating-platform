export function formatRelativeDate(dateInput) {
  if (!dateInput) return 'Recently';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return 'Recently';

  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function isNewMatch(dateInput) {
  if (!dateInput) return false;
  const diffMs = Date.now() - new Date(dateInput).getTime();
  return diffMs >= 0 && diffMs < 72 * 60 * 60 * 1000;
}

export function isProfileRecentlyActive(profile) {
  if (!profile || profile.showOnlineStatus === false || !profile.updatedAt) {
    return false;
  }
  const diffMs = Date.now() - new Date(profile.updatedAt).getTime();
  return diffMs >= 0 && diffMs < 48 * 60 * 60 * 1000;
}
