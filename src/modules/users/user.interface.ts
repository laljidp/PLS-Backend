export type UserRole = 'customer' | 'staff' | 'admin';

export interface UserAddressView {
  id: string;
  label: string;
  fullName: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
  isDefault: boolean;
}

/** Public-safe authenticated user object (never exposes passwordHash). */
export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  phoneVerified: boolean;
  emailVerified: boolean;
  isActive: boolean;
  roles: UserRole[];
  addresses: UserAddressView[];
}
