import { describe, expect, it } from 'vitest';
import { compassPaymentReady } from '@/lib/compass-payment-gate';

describe('Compass purchase and retake agreement gate', () => {
  it('rejects payment for a child outside the family account', () => {
    expect(compassPaymentReady(false, true, true)).toBe(false);
  });
  it('requires a signed parental agreement before payment', () => {
    expect(compassPaymentReady(true, false, true)).toBe(false);
  });
  it('blocks payment when Compass consent is missing or withdrawn', () => {
    expect(compassPaymentReady(true, true, false)).toBe(false);
  });
  it('allows payment after agreement and Compass consent', () => {
    expect(compassPaymentReady(true, true, true)).toBe(true);
  });
});