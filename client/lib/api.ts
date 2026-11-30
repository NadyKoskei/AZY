// lib/api.ts
// One typed function per backend endpoint. Every page imports from here rather
// than calling axios directly, so if a URL changes there is exactly one place
// to edit — and TypeScript tells you what each call returns.

import axiosInstance from './axios'
import type {
  Canverse, Collective, ConversePost, DiscoverEntry, Event, Listing,
  MediaAsset, MediaKind, MediaTarget, Membership, Notification, PortfolioItem, Profile,
  SessionUser, Space, UserRole,
} from '@/types'

// Unwraps `response.data` so callers get the payload, not the Axios envelope.
const get = async <T>(url: string, params?: object): Promise<T> =>
  (await axiosInstance.get<T>(url, { params })).data
const post = async <T>(url: string, body?: object): Promise<T> =>
  (await axiosInstance.post<T>(url, body)).data
const put = async <T>(url: string, body?: object): Promise<T> =>
  (await axiosInstance.put<T>(url, body)).data
const patch = async <T>(url: string, body?: object): Promise<T> =>
  (await axiosInstance.patch<T>(url, body)).data
const del = async <T>(url: string): Promise<T> =>
  (await axiosInstance.delete<T>(url)).data

// Turns any Axios failure into a plain string a component can render.
// The backend's error shape is { message, errors? } — see middleware/errorHandler.js.
export function apiError(err: unknown): string {
  const e = err as { response?: { data?: { message?: string } } }
  return e?.response?.data?.message ?? 'Something went wrong. Please try again.'
}

// Field-level errors for form highlighting, when the API sent them.
export function fieldErrors(err: unknown): Record<string, string> {
  const e = err as { response?: { data?: { errors?: Record<string, string> } } }
  return e?.response?.data?.errors ?? {}
}

// --- Auth (FR-01, FR-02) ---------------------------------------------------
export const auth = {
  register: (b: { name: string; email: string; password: string; role: UserRole }) =>
    post<{ user: SessionUser }>('/api/auth/register', b),
  login: (b: { email: string; password: string }) =>
    post<{ user: SessionUser }>('/api/auth/login', b),
  // How the app learns who is signed in — the JWT cookie is HttpOnly and
  // therefore invisible to JavaScript.
  me: () => get<{ user: SessionUser }>('/api/auth/me'),
  logout: () => post<{ message: string }>('/api/auth/logout'),
}

// --- Users & profiles (FR-04) ---------------------------------------------
export const users = {
  get: (id: string) => get<{
    user: { id: string; name: string; role: UserRole; joinedAt: string; isFollowedByMe: boolean; isMe: boolean }
    profile: Profile | null
    ownedCollectives: Collective[]
    ownedSpaces: Space[]
    memberOf: Collective[]
  }>(`/api/users/${id}`),
  update: (id: string, b: Partial<Profile> & { name?: string }) =>
    put<{ profile: Profile }>(`/api/users/${id}`, b),
  toggleFollow: (id: string) => post<{ following: boolean }>(`/api/users/${id}/follow`),
  summary: () => get<{
    followingCount: number; ownedCollectives: number; ownedSpaces: number; pendingRequests: number
  }>('/api/users/me/summary'),
}

// --- Media library (Cloudinary) -------------------------------------------
// The upload section on a user's own profile. Uploading and posting are two
// separate steps — see server/src/models/Media.js for why.
export const media = {
  /**
   * Uploads one photo or video.
   *
   * Sent as FormData, NOT JSON: a file is binary and JSON can only carry text.
   * The Content-Type header is deliberately set to undefined so the browser
   * writes it itself — it has to append a `boundary` value that marks where
   * each part of the multipart body ends, and it can only do that if we don't
   * overwrite the header with the axios instance's default application/json.
   *
   * `onProgress` receives 0-100 so the UI can show a real progress bar; on a
   * Kenyan mobile connection a 30MB video is not a spinner-sized wait.
   */
  upload: async (
    file: File,
    opts?: { title?: string; caption?: string; onProgress?: (percent: number) => void }
  ): Promise<{ media: MediaAsset }> => {
    const form = new FormData()
    form.append('file', file)
    if (opts?.title) form.append('title', opts.title)
    if (opts?.caption) form.append('caption', opts.caption)

    const res = await axiosInstance.post<{ media: MediaAsset }>('/api/media', form, {
      headers: { 'Content-Type': undefined },
      onUploadProgress: (e) => {
        // e.total is undefined when the server doesn't report a length, so
        // guard rather than dividing by undefined and rendering NaN%.
        if (!opts?.onProgress || !e.total) return
        opts.onProgress(Math.round((e.loaded * 100) / e.total))
      },
    })
    return res.data
  },

  // Your own library. There is no endpoint for anyone else's — unpublished
  // uploads are private until posted.
  mine: () => get<{ media: MediaAsset[] }>('/api/media/mine'),

  update: (id: string, b: { title?: string; caption?: string }) =>
    patch<{ media: MediaAsset }>(`/api/media/${id}`, b),

  // Fails with 409 if the media is still published somewhere — unpublish first.
  remove: (id: string) => del<{ message: string }>(`/api/media/${id}`),

  // "Post it." Creates the Canverse / Portfolio / Converse document that
  // carries this media's URL, and returns where to send the user next.
  publish: (id: string, b: {
    target: MediaTarget
    caption?: string; content?: string
    title?: string; description?: string; medium?: string; year?: number
  }) => post<{ media: MediaAsset; link: string }>(`/api/media/${id}/publish`, b),

  // Takes the published post back down and frees the media to be posted again.
  unpublish: (id: string, target: MediaTarget) =>
    del<{ media: MediaAsset }>(`/api/media/${id}/publish/${target}`),
}

// --- Portfolios (FR-05) ---------------------------------------------------
export const portfolios = {
  list: (userId: string) => get<{ items: PortfolioItem[] }>(`/api/portfolios/${userId}`),
  create: (b: Partial<PortfolioItem>) => post<{ item: PortfolioItem }>('/api/portfolios', b),
  remove: (id: string) => del<{ message: string }>(`/api/portfolios/${id}`),
}

// --- Collectives & memberships (FR-06, FR-07) -----------------------------
export const collectives = {
  list: (q?: string) => get<{ collectives: Collective[] }>('/api/collectives', { q }),
  get: (id: string) => get<{
    collective: Collective
    isOwner: boolean
    isFollowedByMe: boolean
    members: Membership[]
    pending: Membership[]
    myMembershipStatus: 'pending' | 'approved' | 'rejected' | null
  }>(`/api/collectives/${id}`),
  create: (b: Partial<Collective>) => post<{ collective: Collective }>('/api/collectives', b),
  remove: (id: string) => del<{ message: string }>(`/api/collectives/${id}`),
  toggleFollow: (id: string) => post<{ following: boolean }>(`/api/collectives/${id}/follow`),
  // The collective's own admin approves or rejects a join request.
  decide: (id: string, membershipId: string, action: 'approve' | 'reject') =>
    post<{ membership: Membership }>(`/api/collectives/${id}/members`, { membershipId, action }),
}

export const memberships = {
  request: (collectiveId: string) => post<{ membership: Membership }>('/api/memberships/request', { collectiveId }),
  mine: () => get<{ memberships: Membership[] }>('/api/memberships/mine'),
}

// --- Spaces & map (FR-08, FR-11) ------------------------------------------
export const spaces = {
  list: (params?: { q?: string; type?: string }) => get<{ spaces: Space[] }>('/api/spaces', params),
  // radius is in kilometres; lat/lng in the usual human order.
  nearby: (lat: number, lng: number, radius = 10) =>
    get<{ spaces: Space[]; radiusKm: number }>('/api/spaces/nearby', { lat, lng, radius }),
  get: (id: string) => get<{ space: Space }>(`/api/spaces/${id}`),
  create: (b: Record<string, unknown>) => post<{ space: Space }>('/api/spaces', b),
  remove: (id: string) => del<{ message: string }>(`/api/spaces/${id}`),
  toggleFollow: (id: string) => post<{ following: boolean }>(`/api/spaces/${id}/follow`),
}

// --- Events (FR-09) -------------------------------------------------------
export const events = {
  list: (scope: 'upcoming' | 'past' = 'upcoming') =>
    get<{ events: Event[] }>('/api/events', { scope }),
  create: (b: Record<string, unknown>) => post<{ event: Event }>('/api/events', b),
  remove: (id: string) => del<{ message: string }>(`/api/events/${id}`),
}

// --- Notifications (FR-10) ------------------------------------------------
export const notifications = {
  list: () => get<{ notifications: Notification[]; unreadCount: number }>('/api/notifications'),
  markRead: (id: string) => patch<{ notification: Notification }>(`/api/notifications/${id}/read`),
  markAllRead: () => patch<{ message: string }>('/api/notifications/read-all'),
}

// --- Converse (FR-15) ----------------------------------------------------
export const converse = {
  list: (page = 1) => get<{ posts: ConversePost[]; page: number; hasMore: boolean }>('/api/converse', { page }),
  create: (b: { content: string; imageUrl?: string; mediaType?: MediaKind }) =>
    post<{ post: ConversePost }>('/api/converse', b),
  reply: (id: string, content: string) => post<{ post: ConversePost }>(`/api/converse/${id}/reply`, { content }),
  toggleLike: (id: string) => post<{ liked: boolean; likeCount: number }>(`/api/converse/${id}/like`),
  flag: (id: string) => post<{ message: string }>(`/api/converse/${id}/flag`),
  remove: (id: string) => del<{ message: string }>(`/api/converse/${id}`),
}

// --- Canverses (FR-16) ---------------------------------------------------
export const canverses = {
  list: (page = 1) => get<{ items: Canverse[]; page: number; hasMore: boolean }>('/api/canverses', { page }),
  // mediaType tells the gallery whether to render an <img> or a <video>.
  share: (b: { imageUrl: string; mediaType?: MediaKind; caption?: string }) =>
    post<{ item: Canverse }>('/api/canverses', b),
  toggleLike: (id: string) => post<{ liked: boolean; likeCount: number }>(`/api/canverses/${id}/like`),
  remove: (id: string) => del<{ message: string }>(`/api/canverses/${id}`),
}

// --- Marketplace (FR-17..FR-19) ------------------------------------------
export const marketplace = {
  browse: (params?: {
    q?: string; category?: string; minPrice?: string; maxPrice?: string
    sort?: 'newest' | 'price-asc' | 'price-desc'
  }) => get<{ listings: Listing[] }>('/api/marketplace', params),
  get: (id: string) => get<{ listing: Listing }>(`/api/marketplace/${id}`),
  create: (b: Record<string, unknown>) => post<{ listing: Listing }>('/api/marketplace', b),
  update: (id: string, b: Record<string, unknown>) => put<{ listing: Listing }>(`/api/marketplace/${id}`, b),
  remove: (id: string) => del<{ message: string }>(`/api/marketplace/${id}`),
  enquire: (id: string, b: { message: string; contact?: string }) =>
    post<{ message: string }>(`/api/marketplace/${id}/enquiry`, b),
  mine: () => get<{ listings: Listing[] }>('/api/marketplace/mine/listings'),
}

// --- Discover (FR-20) ----------------------------------------------------
export const discover = {
  list: (category?: string) => get<{ entries: DiscoverEntry[] }>('/api/discover', { category }),
  create: (b: Record<string, unknown>) => post<{ entry: DiscoverEntry }>('/api/discover', b),
  update: (id: string, b: Record<string, unknown>) => put<{ entry: DiscoverEntry }>(`/api/discover/${id}`, b),
  remove: (id: string) => del<{ message: string }>(`/api/discover/${id}`),
}

// --- Admin (FR-12) -------------------------------------------------------
export interface FlaggedItem {
  kind: 'converse' | 'canverse' | 'listing'
  id: string
  text: string
  image?: string
  author: { _id: string; name: string; email: string }
}

export const admin = {
  stats: () => get<{
    totals: Record<string, number>
    usersByRole: Record<string, number>
  }>('/api/admin/stats'),
  users: (q?: string) => get<{
    users: Array<{ _id: string; name: string; email: string; role: UserRole; isSuspended: boolean; createdAt: string }>
  }>('/api/admin/users', { q }),
  toggleSuspend: (id: string) => patch<{ user: { id: string; isSuspended: boolean } }>(`/api/admin/users/${id}/suspend`),
  removeUser: (id: string) => del<{ message: string }>(`/api/admin/users/${id}`),
  flagged: () => get<{ flagged: FlaggedItem[] }>('/api/admin/flagged'),
  moderate: (b: { kind: string; id: string; action: 'remove' | 'dismiss' }) =>
    post<{ message: string }>('/api/admin/moderate', b),
}

// --- Search & feed (FR-13, FR-14) ----------------------------------------
export const search = (q: string) => get<{
  query: string
  results: {
    users?: Array<{ _id: string; name: string; role: UserRole }>
    collectives?: Collective[]
    spaces?: Space[]
    events?: Event[]
    listings?: Listing[]
    posts?: Array<{ _id: string; content: string; authorId: { name: string }; createdAt: string }>
  }
}>('/api/search', { q })

export const feed = () => get<{
  items: Array<{ kind: 'post' | 'event' | 'artwork'; at: string; data: Record<string, unknown> }>
  followingCount: number
}>('/api/feed')
