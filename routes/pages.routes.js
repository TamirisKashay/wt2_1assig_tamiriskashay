const express = require('express');
const router = express.Router();
router.get('/', (req, res) => res.render('home', { title: 'Event Ticketing — Home', variant: 5, domain: 'Event Ticketing' }));
router.get('/about', (req, res) => res.render('about', { title: 'About', studentName: 'Tamiris Kashay', studentId: '255870', variant: 5, domain: 'Event Ticketing' }));
module.exports = router;
