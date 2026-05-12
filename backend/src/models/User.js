const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { 
    type: String, 
    enum: ['student', 'teacher', 'faculty', 'placement_officer', 'admin'], 
    required: true 
  },
  profile: {
    name: String,
    firstName: String,
    middleName: String,
    lastName: String,
    prnNo: String,
    photoUrl: String,
    phone: String,
    address: String,
    enrollmentNumber: String, // for students
    branch: String,
    department: String,
    year: Number,
    section: String,
    course: String,
    primarySpecialization: String,
    gender: String,
    dateOfBirth: Date,
    bloodGroup: String,
    maritalStatus: String,
    medicalHistory: String,
    disability: String,
    knownLanguages: String,
    dreamCompany: String,
    cgpa: Number,
    backlogs: Number,
    attendance: Number, // percentage, e.g. 85 (POD: ≥80% typically required)
    tenthPercent: Number,
    twelfthPercent: Number,
    semesterGrades: [{ semester: Number, gpa: Number, cgpa: Number }], // semester-wise grades
    resumeUrl: String, // path to uploaded resume
    internships: [{
      company: String,
      role: String,
      duration: String,
      description: String
    }],
    certifications: [{
      name: String,
      issuer: String,
      date: Date,
      url: String
    }],
    skills: [{
      name: String,
      proficiency: { type: String, enum: ['beginner', 'intermediate', 'advanced', 'expert'] },
      verified: Boolean
    }],
    projects: [{
      title: String,
      description: String,
      technologies: [String],
      githubUrl: String,
      liveUrl: String
    }],
    subjectsHandled: [String], // for teachers/faculty
    researchInterests: [String], // for faculty
    designation: String, // for teachers/admins/faculty
    whatsappNumber: String, // for communication
  },
  preferences: {
    notificationEmail: { type: Boolean, default: true },
    notificationWhatsApp: { type: Boolean, default: true },
    notificationSMS: { type: Boolean, default: false },
    preferredLocation: [String], // for placement preferences
    salaryExpectations: {
      min: Number,
      max: Number,
      currency: { type: String, default: 'INR' }
    }
  },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  lastLogin: Date,
});

// Hash password before saving
// userSchema.pre('save', function(next) {
//   if (!this.isModified('password')) return next();
//   bcrypt.hash(this.password, 10, (err, hash) => {
//     if (err) return next(err);
//     this.password = hash;
//     next();
//   });
// });

// Hash password before saving (async hook: no next callback in Mongoose 6+)
userSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Helper method to get full name
userSchema.virtual('fullName').get(function() {
  return this.profile?.name || this.email;
});

module.exports = mongoose.model('User', userSchema);