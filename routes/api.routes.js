const express = require('express');
const loadItem = require('../middlewares/load-item');
const eventsController = require('../controllers/events.controller');
const calculatorController = require('../controllers/calculator.controller');
const router = express.Router();
router.get('/events', eventsController.apiList);
router.get('/events/:id', loadItem, eventsController.apiShow);
router.get('/calculate', calculatorController.apiCalculate);
module.exports = router;
