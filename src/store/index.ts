import { configureStore } from '@reduxjs/toolkit';
import uiReducer from './slices/uiSlice';
import superAdminReducer from './slices/superAdminSlice';

export const store = configureStore({
  reducer: {
    ui: uiReducer,
    superAdmin: superAdminReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
