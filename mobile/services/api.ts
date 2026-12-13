import axios from "axios";
import * as SecureStore from "expo-secure-store";
import { authLogout } from "@/store/reducers/authSlice";
import store from "@/store/store";

export const gutendex = axios.create({
    baseURL: "https://gutendex.com/",
    timeout: 10000,
    headers: { "Content-Type": "application/json" },
});

export const api = axios.create({
    baseURL: process.env.EXPO_PUBLIC_API_URL || "https://librereadbackend.onrender.com",
    timeout: 10000,
    headers: { "Content-Type": "application/json" },
});

export const setAuthToken = (token?: string) => {
    if (token) {
        api.defaults.headers.common.Authorization = `Bearer ${token}`;
    } else {
        delete api.defaults.headers.common.Authorization;
    }
};

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        if (error.response?.status === 401 || error.response?.status === 403) {

            await SecureStore.deleteItemAsync("accessToken");
            await SecureStore.deleteItemAsync("userProfile");

            setAuthToken(undefined);

            store.dispatch(authLogout());
        }

        return Promise.reject(error);
    }
);
