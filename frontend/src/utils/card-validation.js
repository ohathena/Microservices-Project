export function normalizeCardNumber(value) {
  return String(value || '').replace(/\D/g, '').slice(0, 19);
}

export function formatCardNumber(value) {
  return normalizeCardNumber(value).replace(/(.{4})/g, '$1 ').trim();
}

function passesLuhn(number) {
  let sum = 0;
  let doubleDigit = false;

  for (let index = number.length - 1; index >= 0; index -= 1) {
    let digit = Number(number[index]);
    if (doubleDigit) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    doubleDigit = !doubleDigit;
  }

  return sum % 10 === 0;
}

export function validateCardDetails({ number = '', expiry = '', cvv = '', name = '' }, now = new Date()) {
  const digits = normalizeCardNumber(number);
  const errors = {};

  if (!/^\d{12,19}$/.test(digits) || /^(\d)\1+$/.test(digits) || !passesLuhn(digits)) {
    errors.number = 'Enter a valid card number.';
  }

  const expiryMatch = String(expiry).match(/^(0[1-9]|1[0-2])\/(\d{2}|\d{4})$/);
  if (expiryMatch) {
    const month = Number(expiryMatch[1]);
    const rawYear = Number(expiryMatch[2]);
    const year = rawYear < 100 ? 2000 + rawYear : rawYear;
    if (
      year < now.getFullYear() ||
      (year === now.getFullYear() && month < now.getMonth() + 1)
    ) {
      errors.expiry = 'This card has expired.';
    }
  } else {
    errors.expiry = 'Use a valid expiry date (MM/YY).';
  }

  const isAmex = /^3[47]/.test(digits);
  const validCvv = isAmex ? /^\d{4}$/ : /^\d{3}$/;
  if (!validCvv.test(String(cvv))) {
    errors.cvv = isAmex ? 'Enter the 4-digit security code.' : 'Enter the 3-digit security code.';
  }

  if (String(name).trim().length < 2) {
    errors.name = 'Enter the cardholder name.';
  }

  return errors;
}
