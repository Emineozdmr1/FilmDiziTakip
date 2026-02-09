import axios from "axios";
import io from "socket.io-client"; 

const BASE_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";


export const socket = io(BASE_URL, {
  autoConnect: false, 
  reconnection: true, 
});

const tmdbApi = axios.create({
  baseURL: "https://api.themoviedb.org/3",
  params: {
    api_key: import.meta.env.VITE_TMDB_API_KEY, 
    language: "tr-TR", 
  },
});

export const backendApi = axios.create({
  baseURL: `${BASE_URL}/api`, 
  headers: {
    "Content-Type": "application/json",
  },
});

backendApi.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const imageBaseUrl = "https://image.tmdb.org/t/p/original";

export default tmdbApi;