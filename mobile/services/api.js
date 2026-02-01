import axios from "axios";



// Replace with your actual backend URL
const BASE_URL = 'https://gutendex.com/';

const api = axios.create({
    baseURL: BASE_URL,
    timeout: 10000, // 10 seconds timeout
    headers: {
        'Content-Type': 'application/json',
    },
});

// api.interceptors.request.use(
//     async config => {
//         if (token) {
//             config.headers.Authorization = `Bearer ${token}`;
//         }
//         return config;
//     },
//     error => Promise.reject(error)
// );

// api.interceptors.response.use(
//     response => response,
//     error => {
//         if (error.response?.status === 401) {
//             console.warn('Unauthorized. Redirecting to login...');
//         }
//         return Promise.reject(error);
//     }
// );

export default api;
