import { Types } from 'mongoose';
import { describe, expect, it } from 'vitest';
import type { AuthUser } from '../users/user.interface.js';
import { ProductPolicy } from './product.policy.js';
import type { Product } from './schemas/product.schema.js';

const customer: AuthUser = {
  id: '507f1f77bcf86cd799439011',
  email: 'cust@example.com',
  firstName: 'Cust',
  lastName: 'Omer',
  emailVerified: true,
  phoneVerified: true,
  isActive: true,
  roles: ['customer'],
  addresses: [],
};

const staff: AuthUser = {
  ...customer,
  id: '507f1f77bcf86cd799439012',
  roles: ['staff'],
};

const makeProduct = (status: Product['status']): Product => ({
  name: 'Classic Linen Shirt',
  slug: 'classic-linen-shirt',
  description: 'Breathable summer shirt',
  brand: 'PLS Essentials',
  categoryId: new Types.ObjectId(),
  gender: 'men',
  tags: ['linen'],
  basePrice: 4999,
  currency: 'USD',
  careInstructions: ['Machine wash cold'],
  fitType: 'regular',
  variants: [],
  images: [],
  averageRating: 0,
  reviewCount: 0,
  status,
});

describe('ProductPolicy', () => {
  const policy = new ProductPolicy();

  it('allows guests and customers to view published products only', () => {
    const published = makeProduct('published');
    expect(policy.view(null, published)).toBe(true);
    expect(policy.view(customer, published)).toBe(true);

    const draft = makeProduct('draft');
    expect(policy.view(null, draft)).toBe(false);
    expect(policy.view(customer, draft)).toBe(false);
  });

  it('allows staff to view drafts and manage products', () => {
    const draft = makeProduct('draft');
    expect(policy.view(staff, draft)).toBe(true);
    expect(policy.viewDrafts(staff)).toBe(true);
    expect(policy.manage(staff)).toBe(true);
    expect(policy.manage(customer)).toBe(false);
  });
});
