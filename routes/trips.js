const express = require('express');
const Trip = require('../models/Trip');
const auth = require('../middleware/auth');

const router = express.Router();

// All trip routes require login (JWT)
router.use(auth);

// GET /api/trips — List all trips belonging to the logged-in user
router.get('/', async (req, res) => {
  try {
    const trips = await Trip.find({ userId: req.user.userId }).sort({ createdAt: -1 });
    res.json(trips);
  } catch (err) {
    console.error('Get trips error:', err);
    res.status(500).json({ error: 'მარშრუტების ჩატვირთვა ვერ მოხერხდა' });
  }
});

// GET /api/trips/:id — Get one trip by ID
router.get('/:id', async (req, res) => {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, userId: req.user.userId });
    if (!trip) {
      return res.status(404).json({ error: 'მარშრუტი ვერ მოიძებნა' });
    }
    res.json(trip);
  } catch (err) {
    res.status(400).json({ error: 'არასწორი მარშრუტის ID' });
  }
});

// POST /api/trips — Create (save) a new trip
router.post('/', async (req, res) => {
  try {
    const { title, region, hours, audience, interests, language, itinerary, notes } = req.body;

    if (!title || !region || !hours || !interests || !itinerary) {
      return res.status(400).json({ error: 'შეავსეთ ყველა სავალდებულო ველი' });
    }

    const trip = await Trip.create({
      userId: req.user.userId,
      title: title.trim(),
      region: region.trim(),
      hours: Number(hours),
      audience: audience || 'დამოუკიდებელი მოგზაური',
      interests: interests.trim(),
      language: language === 'en' ? 'en' : 'ka',
      itinerary,
      notes: notes || '',
    });

    res.status(201).json(trip);
  } catch (err) {
    console.error('Create trip error:', err);
    res.status(400).json({ error: 'მარშრუტის შენახვა ვერ მოხერხდა' });
  }
});

// PUT /api/trips/:id — Update trip title, notes, or itinerary
router.put('/:id', async (req, res) => {
  try {
    const { title, notes, itinerary, region, hours, interests } = req.body;

    if (title !== undefined && !title.trim()) {
      return res.status(400).json({ error: 'სათაური არ შეიძლება იყოს ცარიელი' });
    }

    const updates = {};
    if (title !== undefined) updates.title = title.trim();
    if (notes !== undefined) updates.notes = notes.trim();
    if (itinerary !== undefined) updates.itinerary = itinerary;
    if (region !== undefined) updates.region = region.trim();
    if (hours !== undefined) updates.hours = Number(hours);
    if (interests !== undefined) updates.interests = interests.trim();

    const trip = await Trip.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      updates,
      { new: true, runValidators: true }
    );

    if (!trip) {
      return res.status(404).json({ error: 'მარშრუტი ვერ მოიძებნა' });
    }

    res.json(trip);
  } catch (err) {
    console.error('Update trip error:', err);
    res.status(400).json({ error: 'მარშრუტის განახლება ვერ მოხერხდა' });
  }
});

// DELETE /api/trips/:id — Delete a trip
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Trip.findOneAndDelete({ _id: req.params.id, userId: req.user.userId });
    if (!deleted) {
      return res.status(404).json({ error: 'მარშრუტი ვერ მოიძებნა' });
    }
    res.json({ message: 'მარშრუტი წაიშალა', id: deleted._id });
  } catch (err) {
    res.status(400).json({ error: 'მარშრუტის წაშლა ვერ მოხერხდა' });
  }
});

module.exports = router;
