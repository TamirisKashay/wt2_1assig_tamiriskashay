const crypto = require('node:crypto');
const eventsRepository = require('../models/events.repository');
const ALLOWED_CATEGORIES = ['conference', 'concert', 'workshop', 'theater', 'sports', 'exhibition'];
const ALLOWED_SORT_FIELDS = ['title', 'startsAt', 'price', 'capacity', 'city', 'createdAt'];
function createHttpError(status, code, message, details) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  if (details) err.details = details;
  return err;
}
function parseListQuery(query = {}) {
  const q = typeof query.q === 'string' ? query.q.trim() : '';
  const category = typeof query.category === 'string' ? query.category.trim() : '';
  const sort = typeof query.sort === 'string' && query.sort.trim() !== '' ? query.sort.trim() : 'startsAt';
  const order = typeof query.order === 'string' && query.order.trim() !== '' ? query.order.trim().toLowerCase() : 'asc';
  const errors = {};
  if (category && !ALLOWED_CATEGORIES.includes(category)) errors.category = `category must be one of: ${ALLOWED_CATEGORIES.join(', ')}`;
  if (!ALLOWED_SORT_FIELDS.includes(sort)) errors.sort = `sort must be one of: ${ALLOWED_SORT_FIELDS.join(', ')}`;
  if (!['asc', 'desc'].includes(order)) errors.order = 'order must be asc or desc';
  if (Object.keys(errors).length > 0) throw createHttpError(400, 'ValidationError', 'Invalid query parameters', errors);
  return { q, category, sort, order };
}
function compareValues(a, b, field, order) {
  const dir = order === 'desc' ? -1 : 1;
  if (typeof a[field] === 'number' && typeof b[field] === 'number') return (a[field] - b[field]) * dir;
  return String(a[field] ?? '').localeCompare(String(b[field] ?? '')) * dir;
}
async function listEvents(query = {}) {
  const { q, category, sort, order } = parseListQuery(query);
  let items = await eventsRepository.readAll();
  if (q) {
    const needle = q.toLowerCase();
    items = items.filter((item) => [item.title, item.city, item.venue, item.category].some((f) => String(f ?? '').toLowerCase().includes(needle)));
  }
  if (category) items = items.filter((item) => item.category === category);
  items = [...items].sort((a, b) => compareValues(a, b, sort, order));
  return { items, filters: { q, category, sort, order } };
}
async function getEventById(id) {
  const item = await eventsRepository.findById(id);
  if (!item) throw createHttpError(404, 'NotFound', 'Event not found');
  return item;
}
function validateDomainRules(data, allItems, excludeId = null) {
  const startsAtTs = Date.parse(data.startsAt);
  if (!Number.isNaN(startsAtTs) && startsAtTs <= Date.now()) {
    throw createHttpError(400, 'ValidationError', 'Event start time must be in the future', { startsAt: 'startsAt must be a future date and time' });
  }
  const duplicate = allItems.find((item) =>
    item.id !== excludeId &&
    String(item.title).trim().toLowerCase() === String(data.title).trim().toLowerCase() &&
    String(item.venue).trim().toLowerCase() === String(data.venue).trim().toLowerCase() &&
    String(item.startsAt).trim() === String(data.startsAt).trim()
  );
  if (duplicate) throw createHttpError(409, 'Conflict', 'An event with the same title, venue, and start time already exists');
}
async function createEvent(input) {
  const allItems = await eventsRepository.readAll();
  validateDomainRules(input, allItems);
  const now = new Date().toISOString();
  return eventsRepository.create({
    id: crypto.randomUUID(),
    title: String(input.title).trim(),
    category: String(input.category).trim(),
    startsAt: String(input.startsAt).trim(),
    city: String(input.city).trim(),
    venue: String(input.venue).trim(),
    price: Number(input.price),
    capacity: Number(input.capacity),
    createdAt: now,
    updatedAt: now,
  });
}
async function updateEvent(id, input) {
  const existing = await eventsRepository.findById(id);
  if (!existing) throw createHttpError(404, 'NotFound', 'Event not found');
  const allItems = await eventsRepository.readAll();
  validateDomainRules(input, allItems, id);
  return eventsRepository.update(id, {
    title: String(input.title).trim(),
    category: String(input.category).trim(),
    startsAt: String(input.startsAt).trim(),
    city: String(input.city).trim(),
    venue: String(input.venue).trim(),
    price: Number(input.price),
    capacity: Number(input.capacity),
    updatedAt: new Date().toISOString(),
  });
}
async function deleteEvent(id) {
  const deleted = await eventsRepository.remove(id);
  if (!deleted) throw createHttpError(404, 'NotFound', 'Event not found');
  return true;
}
module.exports = { ALLOWED_CATEGORIES, ALLOWED_SORT_FIELDS, listEvents, getEventById, createEvent, updateEvent, deleteEvent };
