export function validateInput(raw) {
  const errors = {};
  const values = {};

  const allowedBuyerTypes = ['regular', 'student', 'senior'];

  const rawPrice = raw.basePrice !== undefined ? String(raw.basePrice).trim() : '';
  if (rawPrice === '') {
    errors.basePrice = 'Base price is required';
  } else {
    const numPrice = Number(rawPrice);
    if (!Number.isFinite(numPrice) || numPrice <= 0 || numPrice > 10000000) {
      errors.basePrice = 'Base price must be a positive number up to 10,000,000 KZT';
    } else {
      values.basePrice = numPrice;
    }
  }

  const rawQty = raw.quantity !== undefined ? String(raw.quantity).trim() : '';
  if (rawQty === '') {
    errors.quantity = 'Quantity is required';
  } else {
    const numQty = Number(rawQty);
    if (!Number.isInteger(numQty) || numQty < 1 || numQty > 500) {
      errors.quantity = 'Quantity must be an integer between 1 and 500';
    } else {
      values.quantity = numQty;
    }
  }

  const rawType = raw.buyerType !== undefined ? String(raw.buyerType).trim().toLowerCase() : '';
  if (rawType === '') {
    errors.buyerType = 'Buyer type is required';
  } else if (!allowedBuyerTypes.includes(rawType)) {
    errors.buyerType = 'Buyer type must be regular, student, or senior';
  } else {
    values.buyerType = rawType;
  }

  const rawDays = raw.daysBefore !== undefined ? String(raw.daysBefore).trim() : '';
  if (rawDays === '') {
    errors.daysBefore = 'Days before event is required';
  } else {
    const numDays = Number(rawDays);
    if (!Number.isInteger(numDays) || numDays < 0 || numDays > 3650) {
      errors.daysBefore = 'Days before event must be an integer between 0 and 3650';
    } else {
      values.daysBefore = numDays;
    }
  }

  return {
    ok: Object.keys(errors).length === 0,
    values,
    errors
  };
}