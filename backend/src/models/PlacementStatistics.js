const mongoose = require('mongoose');

const placementStatisticsSchema = new mongoose.Schema({
  year: { type: Number, required: true },
  collegeName: { type: String, required: true },
  totalStudents: { type: Number, default: 0 },
  studentsPlaced: { type: Number, default: 0 },
  placementPercentage: { type: Number, default: 0 },
  averageCtcLpa: { type: Number, default: 0 },
  medianCtcLpa: { type: Number, default: 0 },
  highestCtcLpa: { type: Number, default: 0 },
  lowestCtcLpa: { type: Number, default: 0 },
  topRecruiters: [String],
  mostOfferedRoles: [String],
  branchCsePlacement: { type: Number, default: 0 },
  branchEcePlacement: { type: Number, default: 0 },
  branchEePlacement: { type: Number, default: 0 },
  branchMechPlacement: { type: Number, default: 0 },
}, { timestamps: true });

placementStatisticsSchema.index({ year: 1, collegeName: 1 });

module.exports = mongoose.model('PlacementStatistics', placementStatisticsSchema);
