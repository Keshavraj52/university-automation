import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  List,
  ListItem,
  ListItemText,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
} from '@mui/material';
import { ExpandMore, Book, Schedule, Add, Edit, Delete } from '@mui/icons-material';
import { syllabusAPI } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import type { Syllabus } from '../types';

const SyllabusPage: React.FC = () => {
  const { user } = useAuth();
  const [syllabi, setSyllabi] = useState<Syllabus[]>([]);
  const [filters, setFilters] = useState({
    stream: '',
    year: '',
    semester: '',
  });
  const [manageOpen, setManageOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ stream: '', year: 1, semester: 1, academicYear: '', totalCredits: 0, subjectsJson: '[]' });
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  const isAdmin = user?.role === 'admin';

  const loadSyllabi = async () => {
    try {
      const response = await syllabusAPI.getAll();
      setSyllabi(response.data);
    } catch (error) {
      console.error('Error loading syllabi:', error);
    }
  };

  useEffect(() => {
    loadSyllabi();
  }, []);

  const filteredSyllabi = useMemo(() => {
    let filtered = syllabi;

    if (filters.stream) {
      filtered = filtered.filter(s => s.stream === filters.stream);
    }
    if (filters.year) {
      filtered = filtered.filter(s => s.year === parseInt(filters.year));
    }
    if (filters.semester) {
      filtered = filtered.filter(s => s.semester === parseInt(filters.semester));
    }

    return filtered;
  }, [syllabi, filters]);

  const streams = [
    'Computer Engineering',
    'Information Technology',
    'Mechanical Engineering',
    'Civil Engineering',
    'Electrical Engineering',
    'Electronics & Telecommunication'
  ];

  const years = [1, 2, 3, 4];
  const semesters = [1, 2, 3, 4, 5, 6, 7, 8];

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormData({ stream: streams[0], year: 1, semester: 1, academicYear: new Date().getFullYear() + '-', totalCredits: 0, subjectsJson: '[]' });
    setSaveError('');
    setManageOpen(true);
  };

  const handleOpenEdit = (s: Syllabus) => {
    setEditingId(s._id);
    setFormData({
      stream: s.stream,
      year: s.year,
      semester: s.semester,
      academicYear: s.academicYear || '',
      totalCredits: s.totalCredits || 0,
      subjectsJson: JSON.stringify(s.subjects || [], null, 2),
    });
    setSaveError('');
    setManageOpen(true);
  };

  const handleSave = async () => {
    setSaveError('');
    setSaving(true);
    try {
      let subjects: Syllabus['subjects'];
      try {
        subjects = JSON.parse(formData.subjectsJson);
      } catch {
        setSaveError('Invalid subjects JSON');
        setSaving(false);
        return;
      }
      const payload = {
        stream: formData.stream,
        year: formData.year,
        semester: formData.semester,
        academicYear: formData.academicYear,
        totalCredits: formData.totalCredits,
        subjects,
      };
      if (editingId) {
        await syllabusAPI.update(editingId, payload);
      } else {
        await syllabusAPI.create(payload);
      }
      setManageOpen(false);
      loadSyllabi();
    } catch (e: unknown) {
      setSaveError((e as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this syllabus entry?')) return;
    try {
      await syllabusAPI.delete(id);
      loadSyllabi();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2, mb: 3 }}>
        <Typography variant="h4" gutterBottom>
          SPPU Syllabus
        </Typography>
        {isAdmin && (
          <Button variant="contained" startIcon={<Add />} onClick={handleOpenCreate}>
            Add syllabus
          </Button>
        )}
      </Box>

      {/* Filters */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Filter Syllabus
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <FormControl sx={{ minWidth: 200 }}>
              <InputLabel>Stream</InputLabel>
              <Select
                value={filters.stream}
                label="Stream"
                onChange={(e) => setFilters({ ...filters, stream: e.target.value })}
              >
                <MenuItem value="">All Streams</MenuItem>
                {streams.map((stream) => (
                  <MenuItem key={stream} value={stream}>
                    {stream}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl sx={{ minWidth: 120 }}>
              <InputLabel>Year</InputLabel>
              <Select
                value={filters.year}
                label="Year"
                onChange={(e) => setFilters({ ...filters, year: e.target.value })}
              >
                <MenuItem value="">All Years</MenuItem>
                {years.map((year) => (
                  <MenuItem key={year} value={year}>
                    Year {year}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl sx={{ minWidth: 120 }}>
              <InputLabel>Semester</InputLabel>
              <Select
                value={filters.semester}
                label="Semester"
                onChange={(e) => setFilters({ ...filters, semester: e.target.value })}
              >
                <MenuItem value="">All Semesters</MenuItem>
                {semesters.map((sem) => (
                  <MenuItem key={sem} value={sem}>
                    Semester {sem}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
        </CardContent>
      </Card>

      {/* Syllabus List */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {filteredSyllabi.map((syllabus) => (
          <Card key={syllabus._id}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
                <Typography variant="h6">
                  {syllabus.stream} - Year {syllabus.year}, Semester {syllabus.semester}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  {isAdmin && (
                    <>
                      <Button size="small" startIcon={<Edit />} onClick={() => handleOpenEdit(syllabus)}>Edit</Button>
                      <Button size="small" color="error" startIcon={<Delete />} onClick={() => handleDelete(syllabus._id)}>Delete</Button>
                    </>
                  )}
                  <Chip
                    icon={<Book />}
                    label={`${syllabus.totalCredits} Credits`}
                    color="primary"
                    variant="outlined"
                  />
                  <Chip
                    icon={<Schedule />}
                    label={syllabus.academicYear}
                    color="secondary"
                    variant="outlined"
                  />
                </Box>
              </Box>

              <Typography variant="body2" color="text.secondary" gutterBottom>
                Academic Year: {syllabus.academicYear}
              </Typography>

              {syllabus.subjects.map((subject) => (
                <Accordion key={subject.code} sx={{ mb: 1 }}>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, width: '100%' }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        {subject.code}: {subject.name}
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Chip
                          label={`${subject.credits} Credits`}
                          size="small"
                          color="primary"
                        />
                        <Chip
                          label={subject.type}
                          size="small"
                          color={
                            subject.type === 'Theory' ? 'success' :
                            subject.type === 'Practical' ? 'warning' :
                            subject.type === 'Project' ? 'error' : 'default'
                          }
                        />
                      </Box>
                    </Box>
                  </AccordionSummary>
                  <AccordionDetails>
                    {subject.syllabus && (
                      <Box>
                        <Typography variant="h6" gutterBottom>
                          Course Syllabus
                        </Typography>

                        {subject.syllabus.units && subject.syllabus.units.map((unit, unitIndex) => (
                          <Box key={unitIndex} sx={{ mb: 2 }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                              Unit {unitIndex + 1}: {unit.title} ({unit.hours} hours)
                            </Typography>
                            <List dense>
                              {unit.topics && unit.topics.map((topic, topicIndex) => (
                                <ListItem key={topicIndex} sx={{ py: 0.5 }}>
                                  <ListItemText primary={`• ${topic}`} />
                                </ListItem>
                              ))}
                            </List>
                          </Box>
                        ))}

                        {subject.syllabus.textbooks && subject.syllabus.textbooks.length > 0 && (
                          <Box sx={{ mt: 2 }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                              Textbooks:
                            </Typography>
                            <List dense>
                              {subject.syllabus.textbooks.map((book, bookIndex) => (
                                <ListItem key={bookIndex} sx={{ py: 0.5 }}>
                                  <ListItemText primary={book} />
                                </ListItem>
                              ))}
                            </List>
                          </Box>
                        )}

                        {subject.syllabus.referenceBooks && subject.syllabus.referenceBooks.length > 0 && (
                          <Box sx={{ mt: 2 }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                              Reference Books:
                            </Typography>
                            <List dense>
                              {subject.syllabus.referenceBooks.map((book, bookIndex) => (
                                <ListItem key={bookIndex} sx={{ py: 0.5 }}>
                                  <ListItemText primary={book} />
                                </ListItem>
                              ))}
                            </List>
                          </Box>
                        )}

                        {subject.syllabus.prerequisites && subject.syllabus.prerequisites.length > 0 && (
                          <Box sx={{ mt: 2 }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                              Prerequisites:
                            </Typography>
                            <List dense>
                              {subject.syllabus.prerequisites.map((prereq, prereqIndex) => (
                                <ListItem key={prereqIndex} sx={{ py: 0.5 }}>
                                  <ListItemText primary={prereq} />
                                </ListItem>
                              ))}
                            </List>
                          </Box>
                        )}
                      </Box>
                    )}
                  </AccordionDetails>
                </Accordion>
              ))}
            </CardContent>
          </Card>
        ))}
      </Box>

      {filteredSyllabi.length === 0 && (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <Typography variant="h6" color="text.secondary">
            No syllabus found matching the selected filters.
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Try adjusting your filter criteria.
          </Typography>
        </Box>
      )}

      <Dialog open={manageOpen} onClose={() => setManageOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingId ? 'Edit syllabus' : 'Add syllabus'}</DialogTitle>
        <DialogContent>
          {saveError && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setSaveError('')}>{saveError}</Alert>}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Stream</InputLabel>
              <Select value={formData.stream} label="Stream" onChange={(e) => setFormData({ ...formData, stream: e.target.value })}>
                {streams.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </Select>
            </FormControl>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField type="number" label="Year" size="small" value={formData.year} onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value, 10) || 1 })} inputProps={{ min: 1, max: 4 }} sx={{ width: 100 }} />
              <TextField type="number" label="Semester" size="small" value={formData.semester} onChange={(e) => setFormData({ ...formData, semester: parseInt(e.target.value, 10) || 1 })} inputProps={{ min: 1, max: 8 }} sx={{ width: 120 }} />
            </Box>
            <TextField label="Academic year" size="small" value={formData.academicYear} onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })} placeholder="e.g. 2024-25" fullWidth />
            <TextField type="number" label="Total credits" size="small" value={formData.totalCredits} onChange={(e) => setFormData({ ...formData, totalCredits: parseInt(e.target.value, 10) || 0 })} fullWidth />
            <TextField label="Subjects (JSON)" multiline rows={8} value={formData.subjectsJson} onChange={(e) => setFormData({ ...formData, subjectsJson: e.target.value })} fullWidth placeholder='[{"code":"CS101","name":"Data Structures","credits":4,"type":"Theory","syllabus":{"units":[]}}]' />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setManageOpen(false)}>Cancel</Button>
          <Button onClick={handleSave} variant="contained" disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default SyllabusPage;