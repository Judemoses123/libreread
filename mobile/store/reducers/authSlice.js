import { createSlice } from "@reduxjs/toolkit";

const initialState = {
    user: null,
    accessToken: null,
    isAuthenticated: false,
    isGuest: false, // For users who want to skip login but save local progress
};

const authSlice = createSlice({
    name: "auth",
    initialState,
    reducers: {
        authSuccess: (state, action) => {
            const { user, accessToken } = action.payload;
            state.user = user;
            state.accessToken = accessToken;
            state.isAuthenticated = true;
        },
        authLogout: (state) => {
            state.user = null;
            state.accessToken = null;
            state.isAuthenticated = false;
        },
    },
});

export const { authSuccess, authLogout } = authSlice.actions;
export default authSlice.reducer;
