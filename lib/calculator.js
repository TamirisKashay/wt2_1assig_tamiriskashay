export function calculateTicketPrice({ basePrice, quantity, buyerType, daysBefore }) {
  const buyerDiscounts = {
    regular: 0,
    student: 0.20,
    senior: 0.30
  };

  const buyerDiscountRate = buyerDiscounts[buyerType] ?? 0;
  const earlyBirdRate = daysBefore >= 30 ? 0.15 : 0;
  const groupRate = quantity >= 10 ? 0.10 : 0;

  let pricePerTicket = basePrice * (1 - buyerDiscountRate);
  pricePerTicket = pricePerTicket * (1 - earlyBirdRate);
  pricePerTicket = pricePerTicket * (1 - groupRate);

  const subtotal = pricePerTicket * quantity;
  const serviceFee = subtotal * 0.05;
  const total = subtotal + serviceFee;

  const discountsApplied = [];
  if (buyerType === 'student') discountsApplied.push('Student (-20%)');
  if (buyerType === 'senior') discountsApplied.push('Senior (-30%)');
  if (earlyBirdRate > 0) discountsApplied.push('Early Bird (-15%)');
  if (groupRate > 0) discountsApplied.push('Group 10+ (-10%)');

  let category = 'standard';
  if (discountsApplied.length >= 2) {
    category = 'max-savings';
  } else if (discountsApplied.length === 1) {
    category = 'discounted';
  }

  return {
    pricePerTicket: Number(pricePerTicket.toFixed(2)),
    discountsApplied: discountsApplied.length > 0 ? discountsApplied : ['None'],
    subtotal: Number(subtotal.toFixed(2)),
    serviceFee: Number(serviceFee.toFixed(2)),
    total: Number(total.toFixed(2)),
    category
  };
}