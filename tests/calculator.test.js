import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calculateTicketPrice } from '../lib/calculator.js';

describe('Variant 5 — Event Ticketing Calculator', () => {
  it('1. Typical regular buyer without discounts', () => {
    const res = calculateTicketPrice({
      basePrice: 5000,
      quantity: 2,
      buyerType: 'regular',
      daysBefore: 10
    });
    assert.equal(res.pricePerTicket, 5000);
    assert.equal(res.subtotal, 10000);
    assert.equal(res.serviceFee, 500);
    assert.equal(res.total, 10500);
    assert.equal(res.category, 'standard');
    assert.deepEqual(res.discountsApplied, ['None']);
  });

  it('2. Typical student buyer with single discount', () => {
    const res = calculateTicketPrice({
      basePrice: 4000,
      quantity: 3,
      buyerType: 'student',
      daysBefore: 5
    });
    assert.equal(res.pricePerTicket, 3200);
    assert.equal(res.subtotal, 9600);
    assert.equal(res.serviceFee, 480);
    assert.equal(res.total, 10080);
    assert.equal(res.category, 'discounted');
    assert.deepEqual(res.discountsApplied, ['Student (-20%)']);
  });

  it('3. Boundary: daysBefore = 29 (no early bird) vs 30 (early bird applies)', () => {
    const noEarly = calculateTicketPrice({
      basePrice: 10000,
      quantity: 1,
      buyerType: 'regular',
      daysBefore: 29
    });
    assert.equal(noEarly.pricePerTicket, 10000);
    assert.equal(noEarly.category, 'standard');

    const withEarly = calculateTicketPrice({
      basePrice: 10000,
      quantity: 1,
      buyerType: 'regular',
      daysBefore: 30
    });
    assert.equal(withEarly.pricePerTicket, 8500);
    assert.equal(withEarly.total, 8925);
    assert.equal(withEarly.category, 'discounted');
    assert.deepEqual(withEarly.discountsApplied, ['Early Bird (-15%)']);
  });

  it('4. Boundary: quantity = 9 (no group discount) vs 10 (group discount applies)', () => {
    const nineTickets = calculateTicketPrice({
      basePrice: 2000,
      quantity: 9,
      buyerType: 'regular',
      daysBefore: 0
    });
    assert.equal(nineTickets.pricePerTicket, 2000);
    assert.equal(nineTickets.category, 'standard');

    const tenTickets = calculateTicketPrice({
      basePrice: 2000,
      quantity: 10,
      buyerType: 'regular',
      daysBefore: 0
    });
    assert.equal(tenTickets.pricePerTicket, 1800);
    assert.equal(tenTickets.subtotal, 18000);
    assert.equal(tenTickets.serviceFee, 900);
    assert.equal(tenTickets.total, 18900);
    assert.equal(tenTickets.category, 'discounted');
    assert.deepEqual(tenTickets.discountsApplied, ['Group 10+ (-10%)']);
  });

  it('5. Multi-discount category (max-savings): senior + early bird + group 10+', () => {
    const res = calculateTicketPrice({
      basePrice: 10000,
      quantity: 10,
      buyerType: 'senior',
      daysBefore: 45
    });
    assert.equal(res.pricePerTicket, 5355);
    assert.equal(res.subtotal, 53550);
    assert.equal(res.serviceFee, 2677.5);
    assert.equal(res.total, 56227.5);
    assert.equal(res.category, 'max-savings');
    assert.deepEqual(res.discountsApplied, [
      'Senior (-30%)',
      'Early Bird (-15%)',
      'Group 10+ (-10%)'
    ]);
  });

  it('6. Senior buyer with single discount (verifies -30% formula)', () => {
    const res = calculateTicketPrice({
      basePrice: 6000,
      quantity: 1,
      buyerType: 'senior',
      daysBefore: 14
    });
    assert.equal(res.pricePerTicket, 4200);
    assert.equal(res.serviceFee, 210);
    assert.equal(res.total, 4410);
    assert.equal(res.category, 'discounted');
  });
});