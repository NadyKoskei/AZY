// lib/axios.ts
// Central Axios instance for all API calls.
//
// withCredentials: true is required so the browser sends and receives the
// HttpOnly JWT cookie set by POST /api/auth/login and /api/auth/register.
// Requests use the frontend's origin; next.config.ts rewrites /api requests to
// the backend so the browser stores the cookie on the frontend's domain.
import axios from "axios";

const api = axios.create({
  baseURL: "/",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

export default api;