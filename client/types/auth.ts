// types/auth.ts
// Shared types for authentication — used by RegisterForm, LoginForm, and useAuth.

// The four self-selectable roles from SRS section 2.2.
// "admin" is deliberately excluded — admins are provisioned directly in the
// database, never through public registration.
export type UserRole = "artist" | "collective" | "space" | "enthusiast";

export interface RoleOption {
  value: UserRole;
  label: string;
  /** Name of the lucide-react icon the register page renders for this role. */
  icon: "Palette" | "Users" | "Building2" | "Heart";
  /** One line explaining who this role is for, shown under the label. */
  blurb: string;
}

// Options rendered as the role-selector cards on the register page.
export const ROLE_OPTIONS: RoleOption[] = [
  { value: "artist", label: "Artist", icon: "Palette",
    blurb: "Painters, poets, sculptors, photographers" },
  { value: "collective", label: "Collective", icon: "Users",
    blurb: "Art clubs, writing groups, movements" },
  { value: "space", label: "Creative space", icon: "Building2",
    blurb: "Galleries, studios, rehearsal rooms" },
  { value: "enthusiast", label: "Enthusiast", icon: "Heart",
    blurb: "Fans, collectors and supporters" },
];

// Shape of the payload sent to POST /api/auth/register (see System Architecture, 3.2)
export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

// Shape of the payload sent to POST /api/auth/login
export interface LoginPayload {
  email: string;
  password: string;
}

// Decoded shape of the JWT the backend issues on login/register.
// The token itself lives in an HttpOnly cookie (never readable from JS) —
// this type only describes what useAuth() gets back after the backend
// exposes it via a "whoami"-style call or a short-lived readable claim.
export interface DecodedUser {
  id: string;
  name: string;
  role: UserRole;
}