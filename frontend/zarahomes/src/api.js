import axios from "axios";

export const api = axios.create({
  baseURL: (import.meta.env.VITE_API_URL || "https://booking-backend-3fpj.onrender.com").replace(/\/$/, ""),
  headers: { "Content-Type": "application/json" },
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access");
  if (token) config.headers.Authorization = `Token ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("access");
      localStorage.removeItem("zara-homes-user");
    }
    return Promise.reject(error);
  }
);
