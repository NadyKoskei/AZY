// types/index.ts
// Shapes returned by the API. These mirror server/src/models/* — if you change
// a schema there, change it here too.

export type UserRole = 'artist' | 'collective' | 'space' | 'enthusiast' | 'admin'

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
  mediaType: 'image' | 'video' | 'audio'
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
