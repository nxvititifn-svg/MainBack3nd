const mongoose = require('mongoose');

const tripSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    region: {
      type: String,
      required: true,
      trim: true,
    },
    hours: {
      type: Number,
      required: true,
      min: 1,
      max: 16,
    },
    audience: {
      type: String,
      default: 'დამოუკიდებელი მოგზაური',
      trim: true,
    },
    interests: {
      type: String,
      required: true,
      trim: true,
    },
    language: {
      type: String,
      enum: ['ka', 'en'],
      default: 'ka',
    },
    itinerary: {
      type: String,
      required: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Trip', tripSchema);
