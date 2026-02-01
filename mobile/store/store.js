import { configureStore } from '@reduxjs/toolkit';
import authReducer from './reducers/authSlice';
// import adReducer from './slices/adSlice';

const store = configureStore({
  reducer: {
    auth: authReducer,
    // ads: adReducer,
  },
});

export default store;
