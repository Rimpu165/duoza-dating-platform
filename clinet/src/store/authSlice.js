import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '../api/axios';

export const fetchCurrentUser = createAsyncThunk(
  'auth/fetchCurrentUser',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/users/profile');
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to load profile');
    }
  }
);

const initialState = {
  token: localStorage.getItem('token') || null,
  user: null,
  completionPercentage: 0,
  loading: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, action) {
      const { token, user } = action.payload || {};
      if (token) {
        state.token = token;
        localStorage.setItem('token', token);
        window.dispatchEvent(new Event('auth-changed'));
      }
      if (user) {
        state.user = user;
      }
    },
    setProfileData(state, action) {
      if (action.payload?.user) state.user = action.payload.user;
      if (typeof action.payload?.completionPercentage === 'number') {
        state.completionPercentage = action.payload.completionPercentage;
      }
    },
    logoutUser(state) {
      state.token = null;
      state.user = null;
      state.completionPercentage = 0;
      localStorage.removeItem('token');
      window.dispatchEvent(new Event('auth-changed'));
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCurrentUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload?.user || null;
        state.completionPercentage = action.payload?.completionPercentage || 0;
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.loading = false;
      });
  },
});

export const { setCredentials, setProfileData, logoutUser } = authSlice.actions;
export default authSlice.reducer;
