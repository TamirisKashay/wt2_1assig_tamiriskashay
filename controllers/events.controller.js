const eventsService = require('../services/events.service');
const MESSAGES = { created: 'Event created.', updated: 'Event updated.', deleted: 'Event deleted.' };
async function indexPage(req, res) {
  const { items, filters } = await eventsService.listEvents(req.query);
  return res.render('events/list', { events: items, filters, categories: eventsService.ALLOWED_CATEGORIES, sortFields: eventsService.ALLOWED_SORT_FIELDS, message: MESSAGES[req.query.msg] || null });
}
function newForm(req, res) { return res.render('events/form', { mode: 'create', item: {}, errors: {} }); }
async function createPage(req, res) { const created = await eventsService.createEvent(req.validatedBody); return res.redirect(303, `/events/${created.id}?msg=created`); }
function showPage(req, res) { return res.render('events/show', { event: req.item, message: MESSAGES[req.query.msg] || null }); }
function editForm(req, res) { return res.render('events/form', { mode: 'edit', item: req.item, errors: {} }); }
async function updatePage(req, res) { const updated = await eventsService.updateEvent(req.params.id, req.validatedBody); return res.redirect(303, `/events/${updated.id}?msg=updated`); }
async function deletePage(req, res) { await eventsService.deleteEvent(req.params.id); return res.redirect(303, '/events?msg=deleted'); }
async function apiList(req, res) { const { items, filters } = await eventsService.listEvents(req.query); return res.json({ data: items, filters }); }
function apiShow(req, res) { return res.json({ data: req.item }); }
module.exports = { indexPage, newForm, createPage, showPage, editForm, updatePage, deletePage, apiList, apiShow };
