import { Policy } from '@nestjs/authorization';
import type { AuthUser } from '../users/user.interface.js';

@Policy()
export class CouponPolicy {
  validate(user: AuthUser | null): boolean {
    return user !== null;
  }

  manage(user: AuthUser | null): boolean {
    return Boolean(
      user?.roles.includes('staff') || user?.roles.includes('admin'),
    );
  }
}
