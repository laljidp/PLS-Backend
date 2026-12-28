export type AuthUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  phoneVerified: boolean;
  emailVerified: boolean;
  roles: ('customer' | 'staff' | 'admin')[];
};

type AuthResult = {
  verified?: boolean;
  user?: AuthUser;
  mfaRequired?: boolean;
};

async function request<T>(path: string, init: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...init.headers },
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as
      | { message?: string | string[] }
      | null;
    const message = Array.isArray(body?.message)
      ? body.message.join(' ')
      : body?.message;
    throw new Error(message || 'Something went wrong. Please try again.');
  }

  return response.json() as Promise<T>;
}

export const authApi = {
  currentUser() {
    return request<AuthUser>('/users/me', { method: 'GET' });
  },

  signOut() {
    return request<{ signedOut: boolean }>('/auth/sign-out', { method: 'POST' });
  },

  signUp(input: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  }) {
    return request<{ phoneVerificationRequired: boolean }>('/auth/sign-up', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  requestOtp(phone: string, mode: 'sign-in' | 'sign-up') {
    const endpoint = mode === 'sign-in' ? 'phone/sign-in/otp' : 'phone/otp';
    return request<{ accepted: boolean }>(`/auth/${endpoint}`, {
      method: 'POST',
      body: JSON.stringify({ phone }),
    });
  },

  verifyOtp(phone: string, code: string, mode: 'sign-in' | 'sign-up') {
    const endpoint = mode === 'sign-in' ? 'phone/sign-in/verify' : 'phone/verify';
    return request<AuthResult>(`/auth/${endpoint}`, {
      method: 'POST',
      body: JSON.stringify({ phone, code }),
    });
  },

  verifyMfa(code: string) {
    return request<{ mfa: string }>('/auth/mfa/verify', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
  },
};
