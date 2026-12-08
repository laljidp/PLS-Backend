import { Policy } from '@nestjs/authorization';
import type { AuthUser } from '../users/user.interface.js';

@Policy()
export class CategoryPolicy {
  view(_user: AuthUser | null): boolean {
    return true;
  }

  manage(user: AuthUser | null): boolean {
    return Boolean(
      user?.roles.includes('staff') || user?.roles.includes('admin'),
    );
  }
}
