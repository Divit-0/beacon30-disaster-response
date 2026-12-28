const mongoose = require('mongoose');

const sosRequestSchema = new mongoose.Schema(
  {
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
        validate: {
          validator: (coords) =>
            Array.isArray(coords) &&
            coords.length === 2 &&
            coords.every((n) => typeof n === 'number' && Number.isFinite(n)) &&
            coords[0] >= -180 &&
            coords[0] <= 180 &&
            coords[1] >= -90 &&
            coords[1] <= 90,
          message: 'location.coordinates must be valid [longitude, latitude]',
        },
      },
    },
    category: {
      type: String,
      enum: ['FLOOD', 'FIRE', 'MEDICAL', 'TRAPPED', 'SUPPLIES'],
      required: true,
    },
    peopleCount: {
      type: Number,
      default: 1,
      min: 1,
    },
    hasMedicalNeed: {
      type: Boolean,
      default: false,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    triageScore: {
      type: Number,
      min: 0,
      max: 100,
      required: true,
    },
    status: {
      type: String,
      enum: ['OPEN', 'CLAIMED', 'RESOLVED'],
      default: 'OPEN',
    },
    claimedBy: {
      type: String,
      default: '',
      trim: true,
    },
    trustedContacts: {
      type: [
        {
          name: {
            type: String,
            trim: true,
            default: '',
          },
          email: {
            type: String,
            trim: true,
            lowercase: true,
            required: true,
          },
          phone: {
            type: String,
            trim: true,
            default: '',
          },
        },
      ],
      default: [],
      _id: false,
    },
  },
  {
    timestamps: true,
  }
);

sosRequestSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('SosRequest', sosRequestSchema);
