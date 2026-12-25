const express = require('express');
const validate = require('../middlewares/validate');
const loadItem = require('../middlewares/load-item');
const eventsController = require('../controllers/events.controller');
const { ALLOWED_CATEGORIES } = require('../services/events.service');
const router = express.Router();
const eventSchema = {
  title: { type: 'string', required: true, min: 2, max: 200 },
  category: { type: 'enum', required: true, values: ALLOWED_CATEGORIES },
  startsAt: { type: 'date', required: true },
  city: { type: 'string', required: true, min: 2, max: 100 },
  venue: { type: 'string', required: true, min: 2, max: 200 },
  price: { type: 'number', required: true, min: 0, max: 10000000 },
  capacity: { type: 'integer', required: true, min: 1, max: 1000000 },
};
router.get('/', eventsController.indexPage);
router.get('/new', eventsController.newForm);
router.post('/', validate(eventSchema), eventsController.createPage);
router.get('/:id', loadItem, eventsController.showPage);
router.get('/:id/edit', loadItem, eventsController.editForm);
router.post('/:id', loadItem, validate(eventSchema), eventsController.updatePage);
router.post('/:id/delete', loadItem, eventsController.deletePage);
module.exports = router;
