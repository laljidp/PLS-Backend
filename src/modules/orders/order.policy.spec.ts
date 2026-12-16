import { Types } from 'mongoose';
import { describe, expect, it } from 'vitest';
import type { AuthUser } from '../users/user.interface.js';
import { OrderPolicy } from './order.policy.js';
import type { Order } from './schemas/order.schema.js';

const ownerId = new Types.ObjectId();
const otherId = new Types.ObjectId();

const owner: AuthUser = {
  id: ownerId.toString(),
  email: 'owner@example.com',
  firstName: 'Owner',
  lastName: 'User',
  emailVerified: true,
  phoneVerified: true,
  isActive: true,
  roles: ['customer'],
  addresses: [],
};

const otherCustomer: AuthUser = {
  ...owner,
  id: otherId.toString(),
  email: 'other@example.com',
};

const staff: AuthUser = {
  ...owner,
  id: new Types.ObjectId().toString(),
  roles: ['staff'],
};

const makeOrder = (status: Order['status']): Order => ({
  orderNumber: 'ORD-20261208-ABC123',
  userId: ownerId,
  items: [],
  shippingAddress: {
    fullName: 'Owner User',
    line1: '123 Main St',
    city: 'Austin',
    state: 'TX',
    postalCode: '78701',
    country: 'US',
    phone: '5551234567',
  },
  pricing: {
    subtotal: 5000,
    discountTotal: 0,
    shippingFee: 799,
    taxTotal: 400,
    grandTotal: 6199,
    currency: 'USD',
  },
  payment: { method: 'card', status: 'pending' },
  status,
  statusHistory: [],
});

describe('OrderPolicy', () => {
  const policy = new OrderPolicy();

  it('allows only the owner or staff to view an order', () => {
    const order = makeOrder('pending');
    expect(policy.view(owner, order)).toBe(true);
    expect(policy.view(staff, order)).toBe(true);
    expect(policy.view(otherCustomer, order)).toBe(false);
    expect(policy.view(null, order)).toBe(false);
  });

  it('allows cancelling pending/confirmed orders only, and denies shipped orders', () => {
    expect(policy.cancel(owner, makeOrder('pending'))).toBe(true);
    expect(policy.cancel(owner, makeOrder('confirmed'))).toBe(true);
    expect(policy.cancel(owner, makeOrder('shipped'))).toBe(false);
    expect(policy.cancel(staff, makeOrder('shipped'))).toBe(false);
    expect(policy.cancel(otherCustomer, makeOrder('pending'))).toBe(false);
  });
});
