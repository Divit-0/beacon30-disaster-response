const path = require('path');
const { createRequire } = require('module');

const backendDir = path.resolve(__dirname, '../../backend');
const backendRequire = createRequire(path.join(backendDir, 'package.json'));

const dotenv = backendRequire('dotenv');
const mongoose = backendRequire('mongoose');
const Shelter = require(path.join(backendDir, 'models/Shelter'));

dotenv.config({ path: path.join(backendDir, '.env') });

const shelters = [
  {
    name: 'KGCAS Campus Hall',
    address: 'KGiSL Campus, Saravanampatti, Coimbatore, TN 641035',
    location: {
      type: 'Point',
      coordinates: [76.9936, 11.0837],
    },
    totalCapacity: 400,
    currentOccupancy: 145,
    supplies: {
      water: true,
      food: true,
      medical: true,
    },
    isAccessible: true,
    status: 'OPEN',
  },
  {
    name: 'Saravanampatti Community Center',
    address: 'Sathy Road, Saravanampatti, Coimbatore, TN 641035',
    location: {
      type: 'Point',
      coordinates: [76.9967, 11.0762],
    },
    totalCapacity: 250,
    currentOccupancy: 210,
    supplies: {
      water: true,
      food: true,
      medical: false,
    },
    isAccessible: true,
    status: 'OPEN',
  },
  {
    name: 'Prozone Relief Hub',
    address: 'Sathy Road, Sivanandapuram, Coimbatore, TN 641035',
    location: {
      type: 'Point',
      coordinates: [76.9958, 11.0558],
    },
    totalCapacity: 600,
    currentOccupancy: 600,
    supplies: {
      water: true,
      food: true,
      medical: true,
    },
    isAccessible: true,
    status: 'FULL',
  },
  {
    name: 'Kalapatti Government School Shelter',
    address: 'Kalapatti Main Road, Kalapatti, Coimbatore, TN 641048',
    location: {
      type: 'Point',
      coordinates: [77.0375, 11.0694],
    },
    totalCapacity: 300,
    currentOccupancy: 95,
    supplies: {
      water: true,
      food: false,
      medical: true,
    },
    isAccessible: false,
    status: 'OPEN',
  },
  {
    name: 'Keeranatham Civic Relief Center',
    address: 'Keeranatham Village Road, Coimbatore, TN 641035',
    location: {
      type: 'Point',
      coordinates: [76.9999, 11.1045],
    },
    totalCapacity: 180,
    currentOccupancy: 0,
    supplies: {
      water: false,
      food: false,
      medical: false,
    },
    isAccessible: true,
    status: 'CLOSED',
  },
];

async function seedShelters() {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    console.error('Missing MONGO_URI in backend/.env');
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB for seeding');

    await Shelter.deleteMany({});
    const inserted = await Shelter.insertMany(shelters);

    console.log(`Seeded ${inserted.length} shelters successfully.`);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

seedShelters();
