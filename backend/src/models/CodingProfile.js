const mongoose = require('mongoose');

const codingProfileSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  leetcode: {
    username: String,
    easySolved: Number,
    mediumSolved: Number,
    hardSolved: Number,
    totalSolved: Number,
    contestRating: Number,
    profileUrl: String,
  },
  codechef: {
    username: String,
    rating: Number,
    stars: String,
    profileUrl: String,
  },
  codeforces: {
    username: String,
    rating: Number,
    maxRating: Number,
    profileUrl: String,
  },
  github: {
    username: String,
    repos: Number,
    stars: Number,
    followers: Number,
    contributions: Number,
    profileUrl: String,
  },
  hackerrank: {
    badges: [String],
  },
  lastUpdated: { type: Date, default: Date.now },
}, { timestamps: true });

codingProfileSchema.index({ student: 1 }, { unique: true });

module.exports = mongoose.model('CodingProfile', codingProfileSchema);
