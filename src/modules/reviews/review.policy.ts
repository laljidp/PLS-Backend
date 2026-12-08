import { Policy } from '@nestjs/authorization';
import type { AuthUser } from '../users/user.interface.js';
import type { Review } from './schemas/review.schema.js';

const isStaff = (user: AuthUser | null): boolean =>
  Boolean(user?.roles.includes('staff') || user?.roles.includes('admin'));

@Policy()
export class ReviewPolicy {
  create(user: AuthUser | null): boolean {
    return user !== null;
  }

  delete(user: AuthUser | null, review: Review): boolean {
    if (!user) return false;
    return isStaff(user) || review.userId.toString() === user.id;
  }
}
