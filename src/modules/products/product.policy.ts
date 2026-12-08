import { Policy } from '@nestjs/authorization';
import type { AuthUser } from '../users/user.interface.js';
import type { Product } from './schemas/product.schema.js';

const isStaff = (user: AuthUser | null): boolean =>
  Boolean(user?.roles.includes('staff') || user?.roles.includes('admin'));

@Policy()
export class ProductPolicy {
  view(user: AuthUser | null, product: Product): boolean {
    return product.status === 'published' || isStaff(user);
  }

  viewDrafts(user: AuthUser | null): boolean {
    return isStaff(user);
  }

  manage(user: AuthUser | null): boolean {
    return isStaff(user);
  }
}
