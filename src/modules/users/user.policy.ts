import { Policy } from '@nestjs/authorization';
import type { AuthUser } from './user.interface.js';

@Policy()
export class UserPolicy {
  viewSelf(user: AuthUser | null): boolean {
    return user !== null;
  }

  updateSelf(user: AuthUser | null): boolean {
    return user !== null;
  }

  manageUsers(user: AuthUser | null): boolean {
    return Boolean(user?.roles.includes('admin'));
  }
}
