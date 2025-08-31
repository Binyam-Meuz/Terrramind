// seeds/groups.js
/**
 * Seed exactly 10 psychology-related support groups.
 * Safe to run multiple times (upserts by slug).
 */
require('dotenv').config();
const mongoose = require('mongoose');
const path = require('path');

// Load the Group model
const Group = require(path.join(__dirname, '..', 'src', 'models', 'Group'));

// Tiny slug helper (mirrors the one in the model)
function makeSlug(text) {
  return String(text)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

// Our 10 fixed groups (psychology-focused)
const GROUPS = [
  { name: 'Anxiety Support', description: 'Share coping tools and get peer support for anxiety.' },
  { name: 'Depression Support', description: 'A kind, non-judgmental space for low mood and depression.' },
  { name: 'Stress & Burnout', description: 'Practical ways to manage stress, overwhelm, and burnout.' },
  { name: 'Trauma & Healing', description: 'Gentle space for trauma recovery and grounding skills.' },
  { name: 'Self-Esteem & Confidence', description: 'Build self-worth, boundaries, and self-compassion.' },
  { name: 'Relationships & Attachment', description: 'Talk communication, conflict, and attachment styles.' },
  { name: 'Mindfulness & Meditation', description: 'Learn breathing, present-moment focus, and calm.' },
  { name: 'Anger Regulation', description: 'Healthy strategies to understand and regulate anger.' },
  { name: 'Sleep & Insomnia', description: 'Sleep hygiene tips, routines, and CBT-I style ideas.' },
  { name: 'General Mental Wellness', description: 'Check-ins, small wins, and everyday mental health.' }
];

async function seed() {
  // 1) Connect to MongoDB
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✅ MongoDB connected');

  // 2) Ensure each group exists (idempotent upserts by slug)
  const ops = GROUPS.map(g => {
    const slug = makeSlug(g.name);
    return {
      updateOne: {
        filter: { slug },
        update: {
          $setOnInsert: {
            name: g.name,
            slug,
            description: g.description,
            isDefault: true,
            createdBy: 'system',
            createdAt: new Date()
          }
        },
        upsert: true
      }
    };
  });

  const result = await Group.bulkWrite(ops, { ordered: false });
  console.log('✅ Seeding complete');
  console.log('   Upserts:', result.result?.upserted || result.upsertedCount || 0);

  // 3) Verify count is exactly 10
  const count = await Group.countDocuments({});
  console.log(`📦 Group documents in DB: ${count}`);

  // 4) List the slugs for visibility
  const all = await Group.find({}).select('name slug -_id').lean();
  console.table(all);

  await mongoose.connection.close();
  console.log('🔌 MongoDB connection closed');
}

seed().catch(err => {
  console.error('❌ Seeding error:', err);
  process.exit(1);
});
