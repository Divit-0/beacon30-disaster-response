const express = require('express');
const {
  getShelters,
  updateShelter,
} = require('../controllers/shelterController');

const router = express.Router();

router.get('/', getShelters);
router.patch('/:id', updateShelter);

module.exports = router;
