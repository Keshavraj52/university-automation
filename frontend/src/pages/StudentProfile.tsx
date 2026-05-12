/**
 * Student Profile – professional layout with sidebar and sections (Basic Details, Contact, Education, etc.)
 */
import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Alert,
  Divider,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  alpha,
  useTheme,
} from '@mui/material';
import {
  Save,
  Person,
  ContactPhone,
  School,
  AttachFile,
  People,
  Work,
  Code,
  Star,
  Description,
  Upload,
  GetApp,
  Edit,
} from '@mui/icons-material';
import { useAuth } from '../hooks/useAuth';
import { usersAPI } from '../services/api';
import PageHeader from '../components/PageHeader';

const API_BASE = 'http://localhost:5000';

const SECTIONS = [
  { id: 'basic', label: 'Basic Details', icon: <Person /> },
  { id: 'contact', label: 'Contact Details', icon: <ContactPhone /> },
  { id: 'education', label: 'Education', icon: <School /> },
  { id: 'attachments', label: 'Attachments', icon: <AttachFile /> },
  { id: 'family', label: 'Family Details', icon: <People /> },
  { id: 'experience', label: 'Professional Experience', icon: <Work /> },
  { id: 'internship', label: 'Internship', icon: <Work /> },
  { id: 'projects', label: 'Projects', icon: <Code /> },
  { id: 'certifications', label: 'Certifications', icon: <Star /> },
  { id: 'other', label: 'Other Details', icon: <Description /> },
];

const COURSES = [
  'B.E. - Computer Engineering',
  'B.E. - Information Technology',
  'B.E. - Artificial Intelligence & Data Science',
  'B.E. - Mechanical Engineering',
  'B.E. - Civil Engineering',
  'B.E. - Electrical Engineering',
  'B.E. - Electronics & Telecommunication',
  'B.Tech - Computer Science',
  'M.Tech - Computer Science',
];

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const GENDERS = ['Male', 'Female', 'Other'];
const MARITAL_STATUSES = ['Single', 'Married', 'Other'];
const DISABILITY_OPTIONS = ['No', 'Yes'];

const StudentProfile: React.FC = () => {
  const theme = useTheme();
  const { user } = useAuth();
  const [profile, setProfile] = useState<Record<string, unknown>>(user?.profile || {});
  const [activeSection, setActiveSection] = useState('basic');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resumeUploading, setResumeUploading] = useState(false);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [photoUploading, setPhotoUploading] = useState(false);

  useEffect(() => {
    if (user?.profile) setProfile(user.profile as Record<string, unknown>);
  }, [user]);

  const update = (path: string, value: unknown) => {
    setProfile((prev) => ({ ...prev, [path]: value }));
  };

  const handleSave = async () => {
    if (!user?._id) return;
    setError(null);
    try {
      const name = [profile.firstName, profile.middleName, profile.lastName].filter(Boolean).join(' ') || (profile.name as string);
      await usersAPI.update(user._id, { profile: { ...profile, name } });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: unknown) {
      setError((err as { message?: string })?.message || 'Failed to save');
    }
  };

  const resumeUrl = (profile.resumeUrl || (user?.profile as { resumeUrl?: string })?.resumeUrl) as string | undefined;
  const photoUrl = (profile.photoUrl || (user?.profile as { photoUrl?: string })?.photoUrl) as string | undefined;

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setResumeError(null);
    setResumeUploading(true);
    try {
      const res = await usersAPI.uploadResume(file);
      const data = res.data as { profile?: { resumeUrl?: string } };
      setProfile((prev) => ({ ...prev, resumeUrl: data.profile?.resumeUrl }));
    } catch (err: unknown) {
      setResumeError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Upload failed');
    } finally {
      setResumeUploading(false);
      e.target.value = '';
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoUploading(true);
    try {
      const res = await usersAPI.uploadPhoto(file);
      const data = res.data as { profile?: { photoUrl?: string } };
      setProfile((prev) => ({ ...prev, photoUrl: data.profile?.photoUrl }));
    } finally {
      setPhotoUploading(false);
      e.target.value = '';
    }
  };

  if (user?.role !== 'student') {
    return (
      <Box>
        <PageHeader title="Profile" subtitle="Complete your profile for placements" />
        <Alert severity="info">This page is for students. Your role: {user?.role}.</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 3, minHeight: '70vh' }}>
      <Card sx={{ width: { md: 260 }, flexShrink: 0, alignSelf: { md: 'flex-start' } }}>
        <List disablePadding>
          {SECTIONS.map((s) => (
            <ListItemButton
              key={s.id}
              selected={activeSection === s.id}
              onClick={() => setActiveSection(s.id)}
              sx={{
                borderLeft: activeSection === s.id ? 3 : 0,
                borderColor: 'primary.main',
                bgcolor: activeSection === s.id ? alpha(theme.palette.primary.main, 0.08) : 'transparent',
              }}
            >
              <ListItemIcon sx={{ minWidth: 40, color: activeSection === s.id ? 'primary.main' : 'text.secondary' }}>
                {s.icon}
              </ListItemIcon>
              <ListItemText primary={s.label} primaryTypographyProps={{ fontSize: '0.9rem' }} />
            </ListItemButton>
          ))}
        </List>
      </Card>

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <PageHeader
          title={SECTIONS.find((s) => s.id === activeSection)?.label || 'My profile'}
          subtitle="Keep your profile complete for placements and eligibility"
        />
        {saved && <Alert severity="success" sx={{ mb: 2 }}>Profile saved.</Alert>}
        {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

        {activeSection === 'basic' && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, justifyContent: 'flex-end' }}>
              <input accept=".pdf,.doc,.docx" type="file" id="resume-upload" style={{ display: 'none' }} onChange={handleResumeUpload} />
              <Button variant="outlined" size="small" startIcon={<Upload />} component="label" htmlFor="resume-upload" disabled={resumeUploading}>
                {resumeUploading ? 'Uploading…' : 'Upload Resume'}
              </Button>
              <Button variant="outlined" size="small" startIcon={<GetApp />} href={resumeUrl ? `${API_BASE}${resumeUrl}` : '#'} target="_blank" rel="noopener noreferrer" disabled={!resumeUrl}>
                All Resumes
              </Button>
            </Box>

            <Card variant="outlined" sx={{ overflow: 'hidden' }}>
              <CardContent sx={{ py: 3 }}>
                <Typography variant="subtitle1" fontWeight={600} gutterBottom>Photo &amp; Identification</Typography>
                <Divider sx={{ mb: 2 }} />
                <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 3 }}>
                  <Box sx={{ position: 'relative' }}>
                    <Box
                      sx={{
                        width: 120,
                        height: 120,
                        borderRadius: 2,
                        bgcolor: 'grey.200',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                      }}
                    >
                      {photoUrl ? (
                        <Box component="img" src={`${API_BASE}${photoUrl}`} alt="Profile" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <Person sx={{ fontSize: 48, color: 'grey.500' }} />
                      )}
                    </Box>
                    <input accept="image/*" type="file" id="photo-upload" style={{ display: 'none' }} onChange={handlePhotoUpload} />
                    <Box sx={{ display: 'flex', gap: 0.5, mt: 1 }}>
                      <Button size="small" component="label" htmlFor="photo-upload" disabled={photoUploading} startIcon={<Edit fontSize="small" />}>
                        Edit
                      </Button>
                    </Box>
                  </Box>
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' }, gap: 2, flex: 1, minWidth: 200 }}>
                    <TextField label="PRN No. *" value={(profile.prnNo ?? profile.enrollmentNumber ?? '') as string} onChange={(e) => update('prnNo', e.target.value)} fullWidth size="small" />
                    <TextField label="First Name *" value={(profile.firstName ?? (profile.name as string)?.split(' ')[0] ?? '') as string} onChange={(e) => update('firstName', e.target.value)} fullWidth size="small" />
                    <TextField label="Middle Name" value={(profile.middleName ?? '') as string} onChange={(e) => update('middleName', e.target.value)} fullWidth size="small" />
                    <TextField label="Last Name *" value={(profile.lastName ?? (profile.name as string)?.split(' ').slice(1).join(' ') ?? '') as string} onChange={(e) => update('lastName', e.target.value)} fullWidth size="small" sx={{ gridColumn: { sm: 'span 2' } }} />
                  </Box>
                </Box>
              </CardContent>
            </Card>

            <Card variant="outlined">
              <CardContent sx={{ py: 3 }}>
                <Typography variant="subtitle1" fontWeight={600} gutterBottom>Academic Information</Typography>
                <Divider sx={{ mb: 2 }} />
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Course</InputLabel>
                    <Select value={(profile.course ?? profile.branch ?? '') as string} label="Course" onChange={(e) => update('course', e.target.value)}>
                      <MenuItem value="">Select</MenuItem>
                      {COURSES.map((c) => (
                        <MenuItem key={c} value={c}>{c}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <FormControl fullWidth size="small">
                    <InputLabel>Primary Specialization</InputLabel>
                    <Select value={(profile.primarySpecialization ?? profile.branch ?? '') as string} label="Primary Specialization" onChange={(e) => update('primarySpecialization', e.target.value)}>
                      <MenuItem value="">Select</MenuItem>
                      {['Computer Engineering', 'Information Technology', 'Artificial Intelligence & Data Science', 'Mechanical', 'Civil', 'Electrical', 'Electronics & Telecommunication'].map((s) => (
                        <MenuItem key={s} value={s}>{s}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Box>
              </CardContent>
            </Card>

            <Card variant="outlined">
              <CardContent sx={{ py: 3 }}>
                <Typography variant="subtitle1" fontWeight={600} gutterBottom>Demographic &amp; Health Information</Typography>
                <Divider sx={{ mb: 2 }} />
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' }, gap: 2 }}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Gender *</InputLabel>
                    <Select value={(profile.gender ?? '') as string} label="Gender *" onChange={(e) => update('gender', e.target.value)}>
                      {GENDERS.map((g) => (
                        <MenuItem key={g} value={g}>{g}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <TextField label="Date of Birth *" type="date" value={profile.dateOfBirth ? (new Date(profile.dateOfBirth as string).toISOString().slice(0, 10)) : ''} onChange={(e) => update('dateOfBirth', e.target.value || undefined)} fullWidth size="small" InputLabelProps={{ shrink: true }} />
                  <FormControl fullWidth size="small">
                    <InputLabel>Blood Group</InputLabel>
                    <Select value={(profile.bloodGroup ?? '') as string} label="Blood Group" onChange={(e) => update('bloodGroup', e.target.value)}>
                      <MenuItem value="">Select</MenuItem>
                      {BLOOD_GROUPS.map((b) => (
                        <MenuItem key={b} value={b}>{b}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <FormControl fullWidth size="small">
                    <InputLabel>Marital Status</InputLabel>
                    <Select value={(profile.maritalStatus ?? '') as string} label="Marital Status" onChange={(e) => update('maritalStatus', e.target.value)}>
                      {MARITAL_STATUSES.map((m) => (
                        <MenuItem key={m} value={m}>{m}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <FormControl fullWidth size="small" sx={{ gridColumn: { sm: 'span 2' } }}>
                    <InputLabel>Disability</InputLabel>
                    <Select value={(profile.disability ?? 'No') as string} label="Disability" onChange={(e) => update('disability', e.target.value)}>
                      {DISABILITY_OPTIONS.map((d) => (
                        <MenuItem key={d} value={d}>{d}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <TextField label="Medical History" multiline rows={3} value={(profile.medicalHistory ?? '') as string} onChange={(e) => update('medicalHistory', e.target.value)} fullWidth size="small" inputProps={{ maxLength: 6000 }} helperText={`${String(profile.medicalHistory || '').length}/6000`} sx={{ gridColumn: '1 / -1' }} />
                </Box>
              </CardContent>
            </Card>

            <Card variant="outlined">
              <CardContent sx={{ py: 3 }}>
                <Typography variant="subtitle1" fontWeight={600} gutterBottom>Language &amp; Career Preference</Typography>
                <Divider sx={{ mb: 2 }} />
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                  <TextField label="Known Languages" value={(profile.knownLanguages ?? '') as string} onChange={(e) => update('knownLanguages', e.target.value)} fullWidth size="small" placeholder="e.g. English, Hindi, Marathi" />
                  <TextField label="Dream Company" value={(profile.dreamCompany ?? '') as string} onChange={(e) => update('dreamCompany', e.target.value)} fullWidth size="small" placeholder="Dream Company" />
                </Box>
              </CardContent>
            </Card>

            {resumeError && <Alert severity="error" onClose={() => setResumeError(null)}>{resumeError}</Alert>}
            <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button variant="contained" startIcon={<Save />} onClick={handleSave}>Save</Button>
            </Box>
          </Box>
        )}

        {activeSection === 'contact' && (
          <Card variant="outlined">
            <CardContent sx={{ py: 3 }}>
              <Typography variant="subtitle1" fontWeight={600} gutterBottom>Contact Details</Typography>
              <Divider sx={{ mb: 2 }} />
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, maxWidth: 480 }}>
                <TextField label="Phone" value={(profile.phone ?? '') as string} onChange={(e) => update('phone', e.target.value)} fullWidth size="small" />
                <TextField label="WhatsApp" value={(profile.whatsappNumber ?? '') as string} onChange={(e) => update('whatsappNumber', e.target.value)} fullWidth size="small" />
                <TextField label="Address" multiline rows={3} value={(profile.address ?? '') as string} onChange={(e) => update('address', e.target.value)} fullWidth size="small" />
              </Box>
              <Button variant="contained" startIcon={<Save />} onClick={handleSave} sx={{ mt: 2 }}>Save</Button>
            </CardContent>
          </Card>
        )}

        {activeSection === 'education' && (
          <Card variant="outlined">
            <CardContent sx={{ py: 3 }}>
              <Typography variant="subtitle1" fontWeight={600} gutterBottom>Education</Typography>
              <Divider sx={{ mb: 2 }} />
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                <TextField label="Enrollment number" value={(profile.enrollmentNumber ?? '') as string} onChange={(e) => update('enrollmentNumber', e.target.value)} fullWidth size="small" />
                <TextField label="Branch" value={(profile.branch ?? '') as string} onChange={(e) => update('branch', e.target.value)} fullWidth size="small" />
                <TextField label="Year" type="number" value={(profile.year ?? '') as string} onChange={(e) => update('year', e.target.value ? parseInt(e.target.value, 10) : undefined)} fullWidth size="small" inputProps={{ min: 1, max: 4 }} />
                <TextField label="Section" value={(profile.section ?? '') as string} onChange={(e) => update('section', e.target.value)} fullWidth size="small" />
                <TextField label="CGPA" type="number" inputProps={{ step: 0.01, min: 0, max: 10 }} value={(profile.cgpa ?? '') as string} onChange={(e) => update('cgpa', e.target.value ? parseFloat(e.target.value) : undefined)} fullWidth size="small" />
                <TextField label="10th %" type="number" value={(profile.tenthPercent ?? '') as string} onChange={(e) => update('tenthPercent', e.target.value ? parseFloat(e.target.value) : undefined)} fullWidth size="small" />
                <TextField label="12th %" type="number" value={(profile.twelfthPercent ?? '') as string} onChange={(e) => update('twelfthPercent', e.target.value ? parseFloat(e.target.value) : undefined)} fullWidth size="small" />
                <TextField label="Attendance %" type="number" inputProps={{ min: 0, max: 100 }} value={(profile.attendance ?? '') as string} onChange={(e) => update('attendance', e.target.value ? parseFloat(e.target.value) : undefined)} fullWidth size="small" />
                <TextField label="Active backlogs" type="number" value={(profile.backlogs ?? '') as string} onChange={(e) => update('backlogs', e.target.value ? parseInt(e.target.value, 10) : undefined)} fullWidth size="small" />
              </Box>
              <Button variant="contained" startIcon={<Save />} onClick={handleSave} sx={{ mt: 2 }}>Save</Button>
            </CardContent>
          </Card>
        )}

        {activeSection === 'attachments' && (
          <Card variant="outlined">
            <CardContent sx={{ py: 3 }}>
              <Typography variant="subtitle1" fontWeight={600} gutterBottom>Resume &amp; Attachments</Typography>
              <Divider sx={{ mb: 2 }} />
              {resumeUrl ? (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>Current resume</Typography>
                  <Button size="small" variant="outlined" startIcon={<GetApp />} href={`${API_BASE}${resumeUrl}`} target="_blank" rel="noopener noreferrer">Download resume</Button>
                </Box>
              ) : null}
              <input accept=".pdf,.doc,.docx" type="file" id="resume-upload-att" style={{ display: 'none' }} onChange={handleResumeUpload} />
              <Button variant="contained" component="label" htmlFor="resume-upload-att" startIcon={<Upload />} disabled={resumeUploading}>
                {resumeUploading ? 'Uploading…' : resumeUrl ? 'Replace resume' : 'Upload resume'}
              </Button>
              {resumeError && <Alert severity="error" sx={{ mt: 2 }} onClose={() => setResumeError(null)}>{resumeError}</Alert>}
            </CardContent>
          </Card>
        )}

        {activeSection === 'internship' && (
          <Card variant="outlined">
            <CardContent sx={{ py: 3 }}>
              <Typography variant="subtitle1" fontWeight={600} gutterBottom>Internship</Typography>
              <Divider sx={{ mb: 2 }} />
              <Typography variant="body2" color="text.secondary">Add internship details (company, role, duration). Stored in profile for placements.</Typography>
              <Button variant="contained" startIcon={<Save />} onClick={handleSave} sx={{ mt: 2 }}>Save</Button>
            </CardContent>
          </Card>
        )}

        {activeSection === 'projects' && (
          <Card variant="outlined">
            <CardContent sx={{ py: 3 }}>
              <Typography variant="subtitle1" fontWeight={600} gutterBottom>Projects</Typography>
              <Divider sx={{ mb: 2 }} />
              <TextField fullWidth multiline rows={4} placeholder="One per line: Title - Description" value={Array.isArray(profile.projects) ? (profile.projects as { title: string; description: string }[]).map((p) => `${p.title} - ${p.description || ''}`).join('\n') : ''} onChange={(e) => update('projects', e.target.value.split('\n').filter(Boolean).map((line) => { const i = line.indexOf(' - '); return { title: i >= 0 ? line.slice(0, i).trim() : line.trim(), description: i >= 0 ? line.slice(i + 3).trim() : '' }; }))} size="small" />
              <Button variant="contained" startIcon={<Save />} onClick={handleSave} sx={{ mt: 2 }}>Save</Button>
            </CardContent>
          </Card>
        )}

        {activeSection === 'certifications' && (
          <Card variant="outlined">
            <CardContent sx={{ py: 3 }}>
              <Typography variant="subtitle1" fontWeight={600} gutterBottom>Certifications</Typography>
              <Divider sx={{ mb: 2 }} />
              <TextField fullWidth multiline rows={4} placeholder="One per line: Name | Issuer" value={Array.isArray(profile.certifications) ? (profile.certifications as { name: string; issuer: string }[]).map((c) => `${c.name} | ${c.issuer || ''}`).join('\n') : ''} onChange={(e) => update('certifications', e.target.value.split('\n').filter(Boolean).map((line) => { const [name, issuer] = line.split('|').map((s) => s.trim()); return { name: name || '', issuer: issuer || '' }; }))} size="small" />
              <Button variant="contained" startIcon={<Save />} onClick={handleSave} sx={{ mt: 2 }}>Save</Button>
            </CardContent>
          </Card>
        )}

        {['family', 'experience', 'other'].includes(activeSection) && (
          <Card variant="outlined">
            <CardContent sx={{ py: 3 }}>
              <Typography variant="subtitle1" fontWeight={600} gutterBottom>{SECTIONS.find((s) => s.id === activeSection)?.label}</Typography>
              <Divider sx={{ mb: 2 }} />
              <Typography variant="body2" color="text.secondary">Section content can be extended here.</Typography>
              <Button variant="contained" startIcon={<Save />} onClick={handleSave} sx={{ mt: 2 }}>Save</Button>
            </CardContent>
          </Card>
        )}
      </Box>
    </Box>
  );
};

export default StudentProfile;
