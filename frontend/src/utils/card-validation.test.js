import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatCardNumber, validateCardDetails } from './card-validation.js';

const now = new Date(2026, 11, 12);

describe('card checkout validation', () => {
  it('accepts a Luhn-valid card with a current expiry and security code', () => {
    assert.deepEqual(
      validateCardDetails({
        number: '4111 1111 1111 1111',
        expiry: '12/26',
        cvv: '123',
        name: 'Test Customer',
      }, now),
      {}
    );
  });

  it('rejects invalid numbers, expired dates, and malformed security codes', () => {
    const errors = validateCardDetails({
      number: '4111 1111 1111 1112',
      expiry: '11/26',
      cvv: '12',
      name: '',
    }, now);

    assert.deepEqual(Object.keys(errors).sort(), ['cvv', 'expiry', 'name', 'number']);
  });

  it('requires a four-digit security code for American Express card numbers', () => {
    const errors = validateCardDetails({
      number: '378282246310005',
      expiry: '12/30',
      cvv: '123',
      name: 'Test Customer',
    }, now);

    assert.equal(errors.cvv, 'Enter the 4-digit security code.');
  });

  it('formats the card number without allowing more than 19 digits', () => {
    assert.equal(formatCardNumber('4111-1111 1111 1111 1234'), '4111 1111 1111 1111 123');
  });
});
