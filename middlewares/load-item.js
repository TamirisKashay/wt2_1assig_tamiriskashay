const eventsRepository = require('../models/events.repository');
async function loadItem(req, res, next) {
  const item = await eventsRepository.findById(req.params.id);
  if (!item) {
    const err = new Error('Event not found');
    err.status = 404;
    err.code = 'NotFound';
    return next(err);
  }
  req.item = item;
  res.locals.item = item;
  return next();
}
module.exports = loadItem;
