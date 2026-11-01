// types/index.ts
// Shapes returned by the API. These mirror server/src/models/* — if you change
// a schema there, change it here too.

export type UserRole = 'artist' | 'collective' | 'space' | 'enthusiast' | 'admin'

// --- Media (Cloudinary) ----------------------------------------------------
// Mirrors server/src/models/Media.js. A photo or video the user has uploaded
// to their own library. Uploading and posting are two separate steps: media
// is private until it is published to one of the destinations below.

export type MediaKind = 'image' | 'video'

// Where a piece of media can be posted. Matches the `target` enum on the
// server's placement sub-schema.
export type MediaTarget = 'canverse' | 'portfolio' | 'converse'

export interface MediaPlacement {
  target: MediaTarget
  targetId: string
}

export interface MediaAsset {
  _id: string
  url: string
  resourceType: MediaKind
  format: string
  bytes: number
  width: number
  height: number
  duration: number   // seconds; 0 for images
  title: string
  caption: string
  postedTo: MediaPlacement[]
  isPosted: boolean
  createdAt: string
}

// Labels for the "post it to…" picker, kept beside the type so the two can
// never drift apart.
export const MEDIA_TARGET_LABELS: Record<MediaTarget, string> = {
  canverse: 'Canverses',
  portfolio: 'My portfolio',
  converse: 'Converse',
}

// Every response that references a user populates just these fields.
export interface UserRef {
  _id: string
  name: string
  role?: UserRole
}

export interface SessionUser {
  id: string
  name: string
  email: string
  role: UserRole
}

export interface Profile {
  _id: string
  userId: string
  bio: string
  location: string
  discipline: string
  profileImage: string
  socialLinks: { instagram: string; website: string; x: string }
}

export interface PortfolioItem {
  _id: string
  userId: string
  title: string
  description: string
  mediaUrl: string
  mediaType: MediaKind
  publicId?: string
  year?: number
  medium: string
  createdAt: string
}

export interface Collective {
  _id: string
  ownerId: UserRef | string
  name: string
  description: string
  category: string
  location: string
  logoUrl: string
  followers?: string[]
  // Added by the API per-viewer, not stored in MongoDB.
  memberCount?: number
  followerCount?: number
  isFollowedByMe?: boolean
  isMine?: boolean
}

export interface Membership {
  _id: string
  userId: string | UserRef
  collectiveId: Collective | null
  status: 'pending' | 'approved' | 'rejected'
  requestedAt: string
}

export interface Space {
  _id: string
  ownerId: UserRef | string
  name: string
  description: string
  address: string
  spaceType: string
  contactInfo: { phone: string; email: string }
  imageUrl: string
  // The API flattens GeoJSON into plain lat/lng for us — see spaceController's
  // decorate(). MongoDB stores it as [lng, lat], which is the reverse.
  lat: number | null
  lng: number | null
  followerCount?: number
  isFollowedByMe?: boolean
  isMine?: boolean
}

export interface Event {
  _id: string
  creatorId: UserRef
  creatorType: 'collective' | 'space'
  collectiveId?: { _id: string; name: string; logoUrl?: string } | null
  spaceId?: { _id: string; name: string; address?: string } | null
  title: string
  description: string
  date: string
  location: string
  imageUrl: string
  ticketUrl?: string
  isMine?: boolean
}

export interface Notification {
  _id: string
  message: string
  type: 'event' | 'membership' | 'enquiry' | 'reply' | 'system'
  link: string
  isRead: boolean
  createdAt: string
}

export interface Reply {
  _id: string
  authorId: UserRef
  content: string
  createdAt: string
}

export interface ConversePost {
  _id: string
  authorId: UserRef
  content: string
  imageUrl: string
  mediaType?: MediaKind
  replies: Reply[]
  createdAt: string
  likeCount: number
  likedByMe: boolean
  replyCount: number
  isMine: boolean
}

export interface Canverse {
  _id: string
  artistId: UserRef
  imageUrl: string
  mediaType?: MediaKind
  caption: string
  createdAt: string
  likeCount: number
  likedByMe: boolean
  isMine: boolean
}

export type ListingCategory =
  | 'Painting' | 'Photography' | 'Sculpture' | 'Digital' | 'Print' | 'Craft' | 'Other'

export interface Enquiry {
  _id: string
  fromUserId: UserRef
  message: string
  contact: string
  createdAt: string
}

export interface Listing {
  _id: string
  artistId: UserRef
  title: string
  description: string
  imageUrls: string[]
  price: number
  currency: 'KES' | 'USD'
  category: ListingCategory
  status: 'available' | 'reserved' | 'sold'
  // Only present when the viewer is the listing's artist (or an admin).
  enquiries?: Enquiry[]
  enquiryCount?: number
  isMine?: boolean
  createdAt: string
}

export type DiscoverCategory =
  | 'Art Movements' | 'Techniques' | 'Kenyan Art History' | 'Careers' | 'Materials'

export interface DiscoverEntry {
  _id: string
  title: string
  category: DiscoverCategory
  body: string
  imageUrl: string
  createdBy: UserRef
  createdAt: string
}

// --- Shared option lists (kept here so forms and filters never drift apart) --

export const LISTING_CATEGORIES: ListingCategory[] = [
  'Painting', 'Photography', 'Sculpture', 'Digital', 'Print', 'Craft', 'Other',
]

export const DISCOVER_CATEGORIES: DiscoverCategory[] = [
  'Art Movements', 'Techniques', 'Kenyan Art History', 'Careers', 'Materials',
]

export const SPACE_TYPES = ['Studio', 'Gallery', 'Workshop', 'Co-working', 'Venue', 'Other']

// Human-readable labels for the role badges shown across the platform.
export const ROLE_LABELS: Record<UserRole, string> = {
  artist: 'Artist',
  collective: 'Collective',
  space: 'Creative space',
  enthusiast: 'Enthusiast',
  admin: 'Admin',
}
