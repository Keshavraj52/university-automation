import React, { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  alpha,
  useTheme,
  Divider,
} from '@mui/material';
import { Description, UploadFile, Download, Badge, School, Folder } from '@mui/icons-material';
import { useAuth } from '../hooks/useAuth';
import { documentsAPI } from '../services/api';
import type { Document } from '../types';
import PageHeader from '../components/PageHeader';

const API_BASE = 'http://localhost:5000';

const PERSONAL_SUBTYPES = [
  { value: 'aadhar', label: 'Aadhar' },
  { value: 'pan', label: 'PAN' },
  { value: 'caste_certificate', label: 'Caste certificate' },
  { value: 'other', label: 'Other' },
];

const ACADEMIC_SUBTYPES = [
  { value: 'marksheet_sem1', label: 'Marksheet Sem 1' },
  { value: 'marksheet_sem2', label: 'Marksheet Sem 2' },
  { value: 'marksheet_sem3', label: 'Marksheet Sem 3' },
  { value: 'marksheet_sem4', label: 'Marksheet Sem 4' },
  { value: 'marksheet_sem5', label: 'Marksheet Sem 5' },
  { value: 'marksheet_sem6', label: 'Marksheet Sem 6' },
  { value: 'marksheet_sem7', label: 'Marksheet Sem 7' },
  { value: 'marksheet_sem8', label: 'Marksheet Sem 8' },
  { value: 'note', label: 'Notes' },
  { value: 'assignment', label: 'Assignment' },
  { value: 'other', label: 'Other' },
];

function DocCard({
  doc,
  theme,
}: {
  doc: Document;
  theme: ReturnType<typeof useTheme>;
}) {
  const subTypeLabel = doc.metadata?.subType?.replace(/_/g, ' ') || doc.metadata?.type || '—';
  return (
    <Card>
      <CardContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, mb: 1.5 }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 1.5,
              bgcolor: alpha(theme.palette.primary.main, 0.1),
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'primary.main',
            }}
          >
            <Description fontSize="medium" />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="h6" fontWeight={600}>
              {doc.title}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {subTypeLabel}
              {doc.metadata?.subject ? ` · ${doc.metadata.subject}` : ''}
            </Typography>
          </Box>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          {doc.uploader?.profile?.name ? `Uploaded by ${doc.uploader.profile.name}` : '—'}
        </Typography>
        <Button
          size="small"
          variant="outlined"
          startIcon={<Download />}
          href={`${API_BASE}${doc.filePath}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Download
        </Button>
      </CardContent>
    </Card>
  );
}

const Documents: React.FC = () => {
  const { user } = useAuth();
  const theme = useTheme();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [filters, setFilters] = useState({ subject: '', type: '', semester: '', category: '' });
  const [uploadDialog, setUploadDialog] = useState(false);
  const [uploadData, setUploadData] = useState({
    title: '',
    description: '',
    file: null as File | null,
    type: 'note' as string,
    visibility: 'public',
    category: '' as 'personal' | 'academic' | '',
    subType: '',
  });

  const isStudent = user?.role === 'student';

  useEffect(() => {
    const load = async () => {
      try {
        const params: Record<string, string> = {};
        if (filters.subject) params.subject = filters.subject;
        if (filters.type) params.type = filters.type;
        if (filters.semester) params.semester = filters.semester;
        if (filters.category) params.category = filters.category;
        const response = await documentsAPI.getAll(params);
        setDocuments(response.data);
      } catch (error) {
        console.error('Error loading documents:', error);
      }
    };
    load();
  }, [filters]);

  const handleUpload = async () => {
    if (!uploadData.file) return;
    const formData = new FormData();
    formData.append('file', uploadData.file);
    formData.append('title', uploadData.title);
    formData.append('description', uploadData.description);
    formData.append('department', user?.profile?.branch || '');
    formData.append('semester', (user?.profile as { year?: number })?.year?.toString() || '');
    if (uploadData.category) {
      formData.append('category', uploadData.category);
      formData.append('subType', uploadData.subType || uploadData.type);
      formData.append('type', uploadData.subType || uploadData.type);
    } else {
      formData.append('type', uploadData.type);
      formData.append('visibility', uploadData.visibility);
    }

    try {
      await documentsAPI.upload(formData);
      setUploadDialog(false);
      setUploadData({ title: '', description: '', file: null, type: 'note', visibility: 'public', category: '', subType: '' });
      const params: Record<string, string> = {};
      if (filters.category) params.category = filters.category;
      const response = await documentsAPI.getAll(params);
      setDocuments(response.data);
    } catch (error) {
      console.error('Error uploading document:', error);
    }
  };

  const canUpload = ['teacher', 'faculty', 'admin', 'placement_officer', 'student'].includes(user?.role || '');

  // Group by category for students
  const personalDocs = documents.filter((d) => d.metadata?.category === 'personal');
  const academicDocs = documents.filter((d) => d.metadata?.category === 'academic');
  const notesAndShared = documents.filter(
    (d) => !d.metadata?.category || (d.metadata.category !== 'personal' && d.metadata.category !== 'academic')
  );

  return (
    <Box>
      <PageHeader
        title={isStudent ? 'My documents' : canUpload ? 'Manage documents' : 'Study materials'}
        subtitle={
          isStudent
            ? 'Personal documents, academic marksheets, notes and shared materials'
            : canUpload
              ? 'Upload and manage materials for students'
              : 'Browse and download materials'
        }
        action={
          canUpload && (
            <Button variant="contained" startIcon={<UploadFile />} onClick={() => setUploadDialog(true)}>
              Upload document
            </Button>
          )
        }
      />

      {!isStudent && (
        <Box sx={{ mb: 3, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <TextField
            label="Subject"
            size="small"
            value={filters.subject}
            onChange={(e) => setFilters({ ...filters, subject: e.target.value })}
            sx={{ minWidth: 160 }}
          />
          <FormControl size="small" sx={{ minWidth: 160 }}>
            <InputLabel>Type</InputLabel>
            <Select
              value={filters.type}
              label="Type"
              onChange={(e) => setFilters({ ...filters, type: e.target.value })}
            >
              <MenuItem value="">All</MenuItem>
              <MenuItem value="note">Note</MenuItem>
              <MenuItem value="question_paper">Question Paper</MenuItem>
              <MenuItem value="ut_paper">UT Paper</MenuItem>
              <MenuItem value="book">Book</MenuItem>
              <MenuItem value="solution">Solution</MenuItem>
              <MenuItem value="policy">Policy</MenuItem>
              <MenuItem value="guideline">Guideline</MenuItem>
              <MenuItem value="assignment">Assignment</MenuItem>
            </Select>
          </FormControl>
          <TextField
            label="Semester"
            type="number"
            size="small"
            value={filters.semester}
            onChange={(e) => setFilters({ ...filters, semester: e.target.value })}
            sx={{ minWidth: 120 }}
          />
        </Box>
      )}

      {isStudent ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <Box>
            <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <Badge color="primary" />
              Personal documents
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Aadhar, PAN, caste certificate, etc. (only you can see these)
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 2 }}>
              {personalDocs.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No personal documents. Upload from the button above and choose &quot;Personal documents&quot;.
                </Typography>
              ) : (
                personalDocs.map((doc) => <DocCard key={doc._id} doc={doc} theme={theme} />)
              )}
            </Box>
          </Box>

          <Divider />

          <Box>
            <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <School color="primary" />
              Academic documents
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              All sem marksheets, notes, assignments (only you can see your uploads)
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 2 }}>
              {academicDocs.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No academic documents yet. Upload marksheets or notes and choose &quot;Academic documents&quot;.
                </Typography>
              ) : (
                academicDocs.map((doc) => <DocCard key={doc._id} doc={doc} theme={theme} />)
              )}
            </Box>
          </Box>

          <Divider />

          <Box>
            <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <Folder color="secondary" />
              Notes & shared materials
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Your notes (for RAG Q&A) and materials shared by faculty
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 2 }}>
              {notesAndShared.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No notes or shared materials. Upload notes for RAG Q&A or browse when faculty uploads.
                </Typography>
              ) : (
                notesAndShared.map((doc) => <DocCard key={doc._id} doc={doc} theme={theme} />)
              )}
            </Box>
          </Box>
        </Box>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 3 }}>
          {documents.map((doc) => (
            <DocCard key={doc._id} doc={doc} theme={theme} />
          ))}
        </Box>
      )}

      <Dialog open={uploadDialog} onClose={() => setUploadDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Upload Document</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Title"
            value={uploadData.title}
            onChange={(e) => setUploadData({ ...uploadData, title: e.target.value })}
            sx={{ mb: 2, mt: 1 }}
          />
          <TextField
            fullWidth
            label="Description"
            multiline
            rows={2}
            value={uploadData.description}
            onChange={(e) => setUploadData({ ...uploadData, description: e.target.value })}
            sx={{ mb: 2 }}
          />

          {isStudent ? (
            <>
              <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                <InputLabel>Section</InputLabel>
                <Select
                  value={uploadData.category}
                  label="Section"
                  onChange={(e) =>
                    setUploadData({
                      ...uploadData,
                      category: e.target.value as 'personal' | 'academic' | '',
                      subType: '',
                    })
                  }
                >
                  <MenuItem value="">Notes (for RAG Q&A)</MenuItem>
                  <MenuItem value="personal">Personal documents</MenuItem>
                  <MenuItem value="academic">Academic documents</MenuItem>
                </Select>
              </FormControl>
              {uploadData.category === 'personal' && (
                <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                  <InputLabel>Document type</InputLabel>
                  <Select
                    value={uploadData.subType}
                    label="Document type"
                    onChange={(e) => setUploadData({ ...uploadData, subType: e.target.value })}
                  >
                    {PERSONAL_SUBTYPES.map((o) => (
                      <MenuItem key={o.value} value={o.value}>
                        {o.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
              {uploadData.category === 'academic' && (
                <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                  <InputLabel>Document type</InputLabel>
                  <Select
                    value={uploadData.subType}
                    label="Document type"
                    onChange={(e) => setUploadData({ ...uploadData, subType: e.target.value })}
                  >
                    {ACADEMIC_SUBTYPES.map((o) => (
                      <MenuItem key={o.value} value={o.value}>
                        {o.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
              {uploadData.category === '' && (
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  This note will be used in RAG Q&A when you select &quot;My notes&quot;.
                </Typography>
              )}
            </>
          ) : (
            <>
              <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                <InputLabel>Type</InputLabel>
                <Select
                  value={uploadData.type}
                  label="Type"
                  onChange={(e) => setUploadData({ ...uploadData, type: e.target.value })}
                >
                  <MenuItem value="note">Note</MenuItem>
                  <MenuItem value="question_paper">Question Paper</MenuItem>
                  <MenuItem value="ut_paper">UT Paper</MenuItem>
                  <MenuItem value="book">Book</MenuItem>
                  <MenuItem value="solution">Solution</MenuItem>
                  <MenuItem value="policy">Policy</MenuItem>
                  <MenuItem value="guideline">Guideline</MenuItem>
                  <MenuItem value="assignment">Assignment</MenuItem>
                </Select>
              </FormControl>
              <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                <InputLabel>Visibility</InputLabel>
                <Select
                  value={uploadData.visibility}
                  label="Visibility"
                  onChange={(e) => setUploadData({ ...uploadData, visibility: e.target.value })}
                >
                  <MenuItem value="public">Public</MenuItem>
                  <MenuItem value="students">Students</MenuItem>
                  <MenuItem value="teachers">Teachers</MenuItem>
                  <MenuItem value="admins">Admins</MenuItem>
                </Select>
              </FormControl>
            </>
          )}
          <input
            type="file"
            accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png"
            onChange={(e) => setUploadData({ ...uploadData, file: e.target.files?.[0] || null })}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUploadDialog(false)}>Cancel</Button>
          <Button onClick={handleUpload} variant="contained" disabled={!uploadData.file}>
            Upload
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Documents;
