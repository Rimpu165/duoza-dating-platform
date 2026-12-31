import api from './axios';

export const fetchDiscoveryFeed = async (params = {}) => {
  const { data } = await api.get('/users/feed', { params });
  return data.profiles || [];
};

export const fetchSmartRecommendations = async (params = {}) => {
  const { data } = await api.get('/users/recommendations', { params });
  return data.recommendations || [];
};

export const sendSwipeAction = async (targetUserId, direction) => {
  let endpoint = `/swipes/dislike/${targetUserId}`;
  if (direction === 'right') endpoint = `/swipes/like/${targetUserId}`;
  if (direction === 'super') endpoint = `/swipes/super-like/${targetUserId}`;
  const { data } = await api.post(endpoint);
  return data;
};

export const undoSwipeAction = async (targetUserId) => {
  const { data } = await api.post('/swipes/undo', { targetUserId });
  return data;
};

export const fetchMatches = async () => {
  const { data } = await api.get('/matches');
  return data.matches || [];
};

export const fetchLikesReceived = async () => {
  const { data } = await api.get('/matches/likes-received');
  return data;
};

export const removeMatchApi = async (matchId) => {
  const { data } = await api.delete(`/matches/${matchId}`);
  return data;
};

export const fetchActivityStats = async () => {
  const { data } = await api.get('/users/stats');
  return data;
};

export const blockUserApi = async (targetId) => {
  const { data } = await api.post(`/users/block/${targetId}`);
  return data;
};

export const unblockUserApi = async (targetId) => {
  const { data } = await api.delete(`/users/block/${targetId}`);
  return data;
};

export const reportUserApi = async (targetId, reason, details = '') => {
  const { data } = await api.post(`/users/report/${targetId}`, {
    reason,
    details,
  });
  return data;
};
