import axios from "axios";

/* ============================
   Gutendex API
   ============================ */
export const gutendex = axios.create({
    baseURL: "https://gutendex.com/",
    timeout: 10000,
    headers: {
        "Content-Type": "application/json",
    },
});

/* ============================
   My Backend API
   ============================ */
export const api = axios.create({
    baseURL: "http://192.168.1.104:8080", // your backend URL
    timeout: 10000,
    headers: {
        "Content-Type": "application/json",
    },
});

export const setAuthToken = (token?: string) => {
    if (token) {
        api.defaults.headers.common.Authorization = `Bearer ${token}`;
    } else {
        delete api.defaults.headers.common.Authorization;
    }
};

// Optional: attach interceptors for backend API
// api.interceptors.request.use(
//   async config => {
//     // attach token if you have authentication
//     // if (token) config.headers.Authorization = `Bearer ${token}`;
//     return config;
//   },
//   error => Promise.reject(error)
// );

// api.interceptors.response.use(
//   response => response,
//   error => {
//     if (error.response?.status === 401) {
//       console.warn("Unauthorized. Redirecting to login...");
//     }
//     return Promise.reject(error);
//   }
// );
