const { createValidationError } = require('../middlewares/validate');
let calculateTicketPrice = null;
try {
  const m = require('../lib/calculator');
  calculateTicketPrice = m.calculateTicketPrice || m.calculate || m.default || m;
} catch { calculateTicketPrice = null; }
function validateCalculatorInput(source) {
  const details = {}, values = {};
  for (const [k, min, max, intOnly] of [['basePrice', 0, 10000000, false], ['quantity', 1, 500, true], ['daysBefore', 0, 3650, true]]) {
    const raw = source[k];
    if (raw === undefined || String(raw).trim() === '') details[k] = `${k} is required`;
    else if (!/^\d+(\.\d+)?$/.test(String(raw).trim())) details[k] = `${k} must be a non-negative number`;
    else {
      const n = Number(String(raw).trim());
      if (intOnly && !Number.isInteger(n)) details[k] = `${k} must be an integer`;
      else if (n < min || n > max) details[k] = `${k} must be between ${min} and ${max}`;
      values[k] = n;
    }
  }
  const buyerType = String(source.buyerType ?? '').trim();
  if (!['regular', 'student', 'senior'].includes(buyerType)) details.buyerType = 'buyerType must be regular, student, or senior';
  values.buyerType = buyerType || 'regular';
  return { ok: Object.keys(details).length === 0, values, details };
}
function runCalculation({ basePrice, quantity, buyerType, daysBefore }) {
  if (typeof calculateTicketPrice === 'function') return calculateTicketPrice({ basePrice, quantity, buyerType, daysBefore });
  let rate = 0;
  const discountsApplied = [];
  if (buyerType === 'student') { rate += 0.2; discountsApplied.push('student (-20%)'); }
  else if (buyerType === 'senior') { rate += 0.3; discountsApplied.push('senior (-30%)'); }
  if (daysBefore >= 30) { rate += 0.15; discountsApplied.push('early-bird (-15%)'); }
  if (quantity >= 10) { rate += 0.1; discountsApplied.push('group-10+ (-10%)'); }
  const pricePerTicket = basePrice * (1 - rate);
  const subtotal = pricePerTicket * quantity;
  const serviceFee = subtotal * 0.05;
  return { pricePerTicket: Number(pricePerTicket.toFixed(2)), subtotal: Number(subtotal.toFixed(2)), serviceFee: Number(serviceFee.toFixed(2)), total: Number((subtotal + serviceFee).toFixed(2)), discountsApplied };
}
function calculatorPage(req, res, next) {
  if (Object.keys(req.query).length === 0) return res.render('calculator', { input: { basePrice: '', quantity: '', buyerType: 'regular', daysBefore: '' }, result: null, errors: {} });
  const check = validateCalculatorInput(req.query);
  if (!check.ok) return res.status(400).render('calculator', { input: req.query, result: null, errors: check.details });
  try { return res.render('calculator', { input: check.values, result: runCalculation(check.values), errors: {} }); } catch (err) { return next(err); }
}
function apiCalculate(req, res, next) {
  const check = validateCalculatorInput(req.query);
  if (!check.ok) return next(createValidationError(check.details, req.query));
  return res.json({ input: check.values, result: runCalculation(check.values), calculatedAt: new Date().toISOString() });
}
module.exports = { calculatorPage, apiCalculate };
