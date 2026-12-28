const mongoose = require('mongoose');
const Shelter = require('../models/Shelter');

async function getShelters(req, res, next) {
  try {
    const { lat, lng } = req.query;

    let query = {};
    if (lat !== undefined || lng !== undefined) {
      const parsedLat = Number(lat);
      const parsedLng = Number(lng);

      if (
        !Number.isFinite(parsedLat) ||
        !Number.isFinite(parsedLng) ||
        parsedLat < -90 ||
        parsedLat > 90 ||
        parsedLng < -180 ||
        parsedLng > 180
      ) {
        return res.status(400).json({
          error: 'Both lat and lng query parameters must be valid coordinates',
        });
      }

      query = {
        location: {
          $near: {
            $geometry: {
              type: 'Point',
              coordinates: [parsedLng, parsedLat],
            },
          },
        },
      };
    }

    const shelters = await Shelter.find(query);
    return res.json(shelters);
  } catch (err) {
    return next(err);
  }
}

async function updateShelter(req, res, next) {
  try {
    const { id } = req.params;
    const { currentOccupancy, status, supplies } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid shelter ID' });
    }

    const updates = {};

    if (currentOccupancy !== undefined) {
      updates.currentOccupancy = currentOccupancy;
    }

    if (status !== undefined) {
      updates.status = status;
    }

    if (supplies && typeof supplies === 'object') {
      if (typeof supplies.water === 'boolean') {
        updates['supplies.water'] = supplies.water;
      }
      if (typeof supplies.food === 'boolean') {
        updates['supplies.food'] = supplies.food;
      }
      if (typeof supplies.medical === 'boolean') {
        updates['supplies.medical'] = supplies.medical;
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        error: 'Provide at least one field to update: currentOccupancy, status, or supplies',
      });
    }

    const shelter = await Shelter.findByIdAndUpdate(
      id,
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    );

    if (!shelter) {
      return res.status(404).json({ error: 'Shelter not found' });
    }

    const io = req.app.get('io');
    if (io) {
      io.emit('shelter-updated', shelter);
    }

    return res.json(shelter);
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: err.message });
    }
    return next(err);
  }
}

module.exports = {
  getShelters,
  updateShelter,
};
