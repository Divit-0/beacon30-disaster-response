const mongoose = require('mongoose');
const SosRequest = require('../models/SosRequest');
const { calculateTriageScore } = require('../services/triageService');
const { sendTrustedContactAlerts } = require('../services/notificationService');

function sanitizeTrustedContacts(rawContacts) {
  if (!Array.isArray(rawContacts)) return [];
  return rawContacts
    .filter((c) => c && typeof c.email === 'string' && c.email.trim().length > 0)
    .slice(0, 2)
    .map((c) => ({
      name: typeof c.name === 'string' ? c.name.trim() : '',
      email: c.email.trim(),
      phone: typeof c.phone === 'string' ? c.phone.trim() : '',
    }));
}

async function createSos(req, res, next) {
  try {
    const {
      location,
      category,
      peopleCount = 1,
      hasMedicalNeed = false,
      notes = '',
      trustedContacts,
    } = req.body;

    if (!location || !Array.isArray(location.coordinates)) {
      return res.status(400).json({
        error: 'location with GeoJSON coordinates [lng, lat] is required',
      });
    }

    const triageScore = calculateTriageScore({
      category,
      peopleCount,
      hasMedicalNeed,
    });

    const sanitizedContacts = sanitizeTrustedContacts(trustedContacts);

    const sos = await SosRequest.create({
      location: {
        type: 'Point',
        coordinates: location.coordinates,
      },
      category,
      peopleCount,
      hasMedicalNeed,
      notes,
      triageScore,
      trustedContacts: sanitizedContacts,
    });

    const io = req.app.get('io');
    if (io) {
      io.emit('new-sos', sos);
    }

    if (sanitizedContacts.length > 0) {
      sendTrustedContactAlerts(sos).catch((err) => {
        console.error('[sosController] Trusted contact alert error:', err.message);
      });
    }

    return res.status(201).json(sos);
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: err.message });
    }
    return next(err);
  }
}

async function getActiveSos(req, res, next) {
  try {
    const requests = await SosRequest.find({
      status: { $in: ['OPEN', 'CLAIMED'] },
    }).lean();

    const prioritized = requests.map((doc) => {
      if (doc.status === 'OPEN') {
        return {
          ...doc,
          triageScore: calculateTriageScore({
            category: doc.category,
            peopleCount: doc.peopleCount,
            hasMedicalNeed: doc.hasMedicalNeed,
            createdAt: doc.createdAt,
          }),
        };
      }
      return doc;
    });

    prioritized.sort((a, b) => {
      if (b.triageScore !== a.triageScore) {
        return b.triageScore - a.triageScore;
      }
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });

    return res.json(prioritized);
  } catch (err) {
    return next(err);
  }
}

async function claimSos(req, res, next) {
  try {
    const { id } = req.params;
    const { claimedBy } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid SOS request ID' });
    }

    if (!claimedBy || typeof claimedBy !== 'string' || !claimedBy.trim()) {
      return res.status(400).json({ error: 'claimedBy is required' });
    }

    const sos = await SosRequest.findByIdAndUpdate(
      id,
      { status: 'CLAIMED', claimedBy: claimedBy.trim() },
      { returnDocument: 'after', runValidators: true }
    );

    if (!sos) {
      return res.status(404).json({ error: 'SOS request not found' });
    }

    const io = req.app.get('io');
    if (io) {
      io.emit('sos-updated', sos);
    }

    return res.json(sos);
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: err.message });
    }
    return next(err);
  }
}

async function resolveSos(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid SOS request ID' });
    }

    const sos = await SosRequest.findByIdAndUpdate(
      id,
      { status: 'RESOLVED' },
      { returnDocument: 'after', runValidators: true }
    );

    if (!sos) {
      return res.status(404).json({ error: 'SOS request not found' });
    }

    const io = req.app.get('io');
    if (io) {
      io.emit('sos-updated', sos);
    }

    return res.json(sos);
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: err.message });
    }
    return next(err);
  }
}

module.exports = {
  createSos,
  getActiveSos,
  claimSos,
  resolveSos,
};
