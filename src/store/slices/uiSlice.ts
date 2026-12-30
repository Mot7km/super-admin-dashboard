import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type LoadingDisplayMode = 'fullscreen' | 'spinner';

export interface SidebarBadges {
  pendingPayments: number;
  expiringTrials: number;
  failedAi: number;
  openTickets: number;
  newLeads: number;
  pendingDeletions: number;
}

interface UiState {
  globalLoading: boolean;
  loadingMode: LoadingDisplayMode;
  loadingText: string | null;
  activeRequestsCount: number;
  isDemoMode: boolean;
  badges: SidebarBadges;
}

const initialState: UiState = {
  globalLoading: false,
  loadingMode: 'fullscreen',
  loadingText: null,
  activeRequestsCount: 0,
  isDemoMode: true,
  badges: {
    pendingPayments: 0,
    expiringTrials: 0,
    failedAi: 0,
    openTickets: 0,
    newLeads: 0,
    pendingDeletions: 0,
  },
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    startLoading: (
      state,
      action: PayloadAction<{ mode?: LoadingDisplayMode; text?: string | null } | undefined>
    ) => {
      state.activeRequestsCount += 1;
      state.globalLoading = true;
      state.loadingMode = action.payload?.mode ?? 'fullscreen';
      state.loadingText = action.payload?.text ?? null;
    },
    stopLoading: (state) => {
      state.activeRequestsCount = Math.max(0, state.activeRequestsCount - 1);
      if (state.activeRequestsCount === 0) {
        state.globalLoading = false;
        state.loadingText = null;
      }
    },
    forceStopLoading: (state) => {
      state.activeRequestsCount = 0;
      state.globalLoading = false;
      state.loadingText = null;
    },
    setDemoMode: (state, action: PayloadAction<boolean>) => {
      state.isDemoMode = action.payload;
    },
    setSidebarBadges: (state, action: PayloadAction<SidebarBadges>) => {
      state.badges = action.payload;
    },
  },
});

export const {
  startLoading,
  stopLoading,
  forceStopLoading,
  setDemoMode,
  setSidebarBadges,
} = uiSlice.actions;

export default uiSlice.reducer;
