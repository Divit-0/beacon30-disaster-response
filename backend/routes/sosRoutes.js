const express = require('express');
const {
  createSos,
  getActiveSos,
  claimSos,
  resolveSos,
} = require('../controllers/sosController');

const router = express.Router();

router.post('/', createSos);
router.get('/', getActiveSos);
router.patch('/:id/claim', claimSos);
router.patch('/:id/resolve', resolveSos);

module.exports = router;
