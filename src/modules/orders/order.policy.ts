import { Policy } from '@nestjs/authorization';
import type { AuthUser } from '../users/user.interface.js';
import type { Order } from './schemas/order.schema.js';

const isStaff = (user: AuthUser | null): boolean =>
  Boolean(user?.roles.includes('staff') || user?.roles.includes('admin'));

@Policy()
export class OrderPolicy {
  place(user: AuthUser | null): boolean {
    return user !== null;
  }

  listMine(user: AuthUser | null): boolean {
    return user !== null;
  }

  listAll(user: AuthUser | null): boolean {
    return isStaff(user);
  }

  view(user: AuthUser | null, order: Order): boolean {
    if (!user) return false;
    return isStaff(user) || order.userId.toString() === user.id;
  }

  cancel(user: AuthUser | null, order: Order): boolean {
    if (!user) return false;
    const isOwnerOrStaff = isStaff(user) || order.userId.toString() === user.id;
    return (
      isOwnerOrStaff &&
      (order.status === 'pending' || order.status === 'confirmed')
    );
  }

  updateStatus(user: AuthUser | null): boolean {
    return isStaff(user);
  }
}
