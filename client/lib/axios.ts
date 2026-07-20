// lib/axios.ts
// Central Axios instance for all API calls.
//
// withCredentials: true is required so the browser sends and receives the
// HttpOnly JWT cookie set by POST /api/auth/login and /api/auth/register.
// Without this, the cookie is silently dropped on cross-origin requests
// (frontend on Render Static Site, backend on Render Web Service).
import axios from "axios";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL, // set in .env.local, see Roadmap 10.1
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

export default api;