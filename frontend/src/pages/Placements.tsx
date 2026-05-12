import React, { useEffect, useState } from 'react';
import { Box, Typography, Card, CardContent, Button, Chip, Dialog, DialogTitle, DialogContent, DialogActions, TextField, alpha, useTheme, Alert, Select, MenuItem, FormControl, InputLabel } from '@mui/material';
import { Work, Add, CalendarToday, LocationOn, AttachMoney, Upload, Download } from '@mui/icons-material';
import { useAuth } from '../hooks/useAuth';
import { placementsAPI } from '../services/api';
import type { Placement } from '../types';
import PageHeader from '../components/PageHeader';

const Placements: React.FC = () => {
  const { user } = useAuth();
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [selectedPlacement, setSelectedPlacement] = useState<Placement | null>(null);
  const [createDialog, setCreateDialog] = useState(false);
  const [newPlacement, setNewPlacement] = useState({
    companyName: '',
    role: '',
    package: '',
    location: '',
    eligibilityCriteria: { cgpa: 0, backlogs: 0, attendanceMin: 80, branches: [] as string[], skillsRequired: [] as string[] },
    applicationDeadline: '',
    interviewRounds: [] as Array<{ name: string; type: string; scheduledDate: string }>,
  });

  const [applyError, setApplyError] = useState<{ message: string; reasons?: string[] } | null>(null);
  const [applyDialog, setApplyDialog] = useState<Placement | null>(null);
  const [applyResumeFile, setApplyResumeFile] = useState<File | null>(null);
  const [applying, setApplying] = useState(false);
  const isStudent = user?.role === 'student';

  useEffect(() => {
    const load = async () => {
      try {
        // Load all drives so students see every drive; Eligible/Apply state shown per card
        const response = await placementsAPI.getAll();
        setPlacements(response.data || []);
      } catch (error) {
        console.error('Error loading placements:', error);
      }
    };
    load();
  }, []);

  const handleApplyClick = (placement: Placement) => {
    setApplyError(null);
    setApplyResumeFile(null);
    setApplyDialog(placement);
  };

  const handleApplySubmit = async () => {
    if (!applyDialog) return;
    setApplyError(null);
    setApplying(true);
    try {
      await placementsAPI.apply(applyDialog._id, applyResumeFile || undefined);
      setApplyDialog(null);
      setApplyResumeFile(null);
      const response = await placementsAPI.getAll();
      setPlacements(response.data || []);
    } catch (err: unknown) {
      const ax = err as { response?: { data?: { message?: string; reasons?: string[] } } };
      setApplyError({
        message: ax.response?.data?.message || 'Apply failed',
        reasons: ax.response?.data?.reasons,
      });
    } finally {
      setApplying(false);
    }
  };

  const handleExportForCompany = async (companyName: string) => {
    try {
      const res = await placementsAPI.exportForCompany(companyName);
      const blob = new Blob([res.data], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `applied-students-${companyName.replace(/\s+/g, '-')}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Export failed', e);
    }
  };

  const handleCreate = async () => {
    try {
      await placementsAPI.create(newPlacement);
      setCreateDialog(false);
      setNewPlacement({
        companyName: '',
        role: '',
        package: '',
        location: '',
        eligibilityCriteria: { cgpa: 0, backlogs: 0, attendanceMin: 80, branches: [], skillsRequired: [] },
        applicationDeadline: '',
        interviewRounds: [],
      });
      // Reload placements
      const response = await placementsAPI.getAll();
      setPlacements(response.data);
    } catch (error) {
      console.error('Error creating placement:', error);
    }
  };

  const isEligible = (placement: Placement) => {
    if (!user?.profile) return false;
    const c = placement.eligibilityCriteria || {};
    const attMin = c.attendanceMin ?? 80;
    return (!c.cgpa || (user.profile.cgpa ?? 0) >= c.cgpa) &&
           (c.backlogs == null || (user.profile.backlogs ?? 0) <= c.backlogs) &&
           (!c.branches?.length || c.branches.includes(user.profile.branch || '')) &&
           (c.attendanceMin == null || (user.profile.attendance ?? 0) >= attMin);
  };

  const hasApplied = (placement: Placement) => {
    return placement.applications?.some((app: { student: { _id?: string } | string }) =>
      (typeof app.student === 'object' && app.student?._id === user?._id) || (typeof app.student === 'string' && app.student === user?._id)
    ) ?? false;
  };

  const isCreator = user?.role === 'placement_officer' || user?.role === 'admin';
  const theme = useTheme();

  return (
    <Box>
      <PageHeader
        title={isCreator ? 'Manage placement drives' : 'Placement drives'}
        subtitle={isCreator ? 'Create and manage company drives' : 'Browse and apply to open positions'}
        action={isCreator && (
          <Button variant="contained" startIcon={<Add />} onClick={() => setCreateDialog(true)}>
            Create new drive
          </Button>
        )}
      />

      {applyError && (
        <Alert severity="error" onClose={() => setApplyError(null)} sx={{ mb: 2 }}>
          {applyError.message}
          {applyError.reasons?.length ? (
            <ul style={{ margin: '8px 0 0 0', paddingLeft: 20 }}>
              {applyError.reasons.map((r, i) => <li key={i}>{r}</li>)}
            </ul>
          ) : null}
        </Alert>
      )}

      <Box className="stagger-children" sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 3 }}>
        {placements.map((placement) => (
          <Card key={placement._id} sx={{ display: 'flex', flexDirection: 'column' }}>
            <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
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
                  <Work fontSize="medium" />
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="h6" fontWeight={700}>{placement.companyName}</Typography>
                  <Typography variant="subtitle1" color="text.secondary">{placement.role}</Typography>
                </Box>
              </Box>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, mb: 2 }}>
                <Typography variant="body2" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <AttachMoney fontSize="inherit" sx={{ fontSize: 14 }} /> {placement.package}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <LocationOn fontSize="inherit" sx={{ fontSize: 14 }} /> {placement.location || 'Not specified'}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <CalendarToday fontSize="inherit" sx={{ fontSize: 14 }} /> {placement.applicationDeadline ? new Date(placement.applicationDeadline).toLocaleDateString() : 'N/A'}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                {user?.role === 'student' && (
                  <Chip
                    label={isEligible(placement) ? 'Eligible' : 'Not eligible'}
                    color={isEligible(placement) ? 'success' : 'error'}
                    size="small"
                    sx={{ fontWeight: 600 }}
                  />
                )}
                <Chip
                  label={placement.status}
                  color={placement.status === 'active' ? 'primary' : 'default'}
                  size="small"
                  sx={{ fontWeight: 500 }}
                />
              </Box>
              <Box sx={{ mt: 'auto', display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                {user?.role === 'student' && (
                  <Button
                    variant="contained"
                    onClick={() => handleApplyClick(placement)}
                    disabled={!isEligible(placement) || hasApplied(placement)}
                    size="small"
                  >
                    {hasApplied(placement) ? 'Applied' : 'Apply'}
                  </Button>
                )}
                <Button variant="outlined" size="small" onClick={() => setSelectedPlacement(placement)}>
                  View details
                </Button>
              </Box>
            </CardContent>
          </Card>
        ))}
      </Box>

      {/* Create Dialog */}
      <Dialog open={createDialog} onClose={() => setCreateDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>Create Placement Drive</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Company Name"
            value={newPlacement.companyName}
            onChange={(e) => setNewPlacement({ ...newPlacement, companyName: e.target.value })}
            sx={{ mb: 2, mt: 1 }}
          />
          <TextField
            fullWidth
            label="Role"
            value={newPlacement.role}
            onChange={(e) => setNewPlacement({ ...newPlacement, role: e.target.value })}
            sx={{ mb: 2 }}
          />
          <TextField
            fullWidth
            label="Package"
            value={newPlacement.package}
            onChange={(e) => setNewPlacement({ ...newPlacement, package: e.target.value })}
            sx={{ mb: 2 }}
          />
          <TextField
            fullWidth
            label="Location"
            value={newPlacement.location}
            onChange={(e) => setNewPlacement({ ...newPlacement, location: e.target.value })}
            sx={{ mb: 2 }}
          />
          <TextField
            fullWidth
            label="CGPA Requirement"
            type="number"
            value={newPlacement.eligibilityCriteria.cgpa}
            onChange={(e) => setNewPlacement({
              ...newPlacement,
              eligibilityCriteria: { ...newPlacement.eligibilityCriteria, cgpa: parseFloat(e.target.value) }
            })}
            sx={{ mb: 2 }}
          />
          <TextField
            fullWidth
            label="Max Backlogs"
            type="number"
            value={newPlacement.eligibilityCriteria.backlogs}
            onChange={(e) => setNewPlacement({
              ...newPlacement,
              eligibilityCriteria: { ...newPlacement.eligibilityCriteria, backlogs: parseInt(e.target.value) || 0 }
            })}
            sx={{ mb: 2 }}
          />
          <TextField
            fullWidth
            label="Min Attendance %"
            type="number"
            inputProps={{ min: 0, max: 100 }}
            value={newPlacement.eligibilityCriteria.attendanceMin ?? 80}
            onChange={(e) => setNewPlacement({
              ...newPlacement,
              eligibilityCriteria: { ...newPlacement.eligibilityCriteria, attendanceMin: parseInt(e.target.value, 10) || 80 }
            })}
            sx={{ mb: 2 }}
          />
          <TextField
            fullWidth
            label="Branches allowed (comma-separated)"
            placeholder="CSE, IT, ECE"
            value={(newPlacement.eligibilityCriteria.branches || []).join(', ')}
            onChange={(e) => setNewPlacement({
              ...newPlacement,
              eligibilityCriteria: {
                ...newPlacement.eligibilityCriteria,
                branches: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
              }
            })}
            sx={{ mb: 2 }}
          />
          <TextField
            fullWidth
            label="Skills required (comma-separated)"
            placeholder="JavaScript, Python, DSA"
            value={(newPlacement.eligibilityCriteria.skillsRequired || []).join(', ')}
            onChange={(e) => setNewPlacement({
              ...newPlacement,
              eligibilityCriteria: {
                ...newPlacement.eligibilityCriteria,
                skillsRequired: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
              }
            })}
            sx={{ mb: 2 }}
          />
          <TextField
            fullWidth
            label="Application Deadline"
            type="date"
            value={newPlacement.applicationDeadline}
            onChange={(e) => setNewPlacement({ ...newPlacement, applicationDeadline: e.target.value })}
            InputLabelProps={{ shrink: true }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialog(false)}>Cancel</Button>
          <Button onClick={handleCreate} variant="contained">Create</Button>
        </DialogActions>
      </Dialog>

      {/* Apply dialog (student): optional resume upload */}
      <Dialog open={!!applyDialog} onClose={() => setApplyDialog(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Apply to {applyDialog?.companyName}</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Upload a resume (optional). If you skip, your profile resume will be used.
          </Typography>
          <Button variant="outlined" component="label" fullWidth startIcon={<Upload />} sx={{ mb: 1 }}>
            {applyResumeFile ? applyResumeFile.name : 'Choose resume (PDF)'}
            <input type="file" accept=".pdf,.doc,.docx" hidden onChange={(e) => setApplyResumeFile(e.target.files?.[0] || null)} />
          </Button>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setApplyDialog(null)}>Cancel</Button>
          <Button variant="contained" onClick={handleApplySubmit} disabled={applying}>
            {applying ? 'Applying…' : 'Submit application'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Details Dialog – PO: update status (round) + offer details + Export for company */}
      <Dialog open={!!selectedPlacement} onClose={() => setSelectedPlacement(null)} maxWidth="md" fullWidth>
        <DialogTitle>{selectedPlacement?.companyName} – {selectedPlacement?.role}</DialogTitle>
        <DialogContent>
          {isCreator && selectedPlacement && (
            <Button
              variant="outlined"
              startIcon={<Download />}
              onClick={() => handleExportForCompany(selectedPlacement.companyName)}
              sx={{ mb: 2 }}
            >
              Export for company (CSV)
            </Button>
          )}
          <Typography variant="h6" gutterBottom>Applications (round-by-round)</Typography>
          {selectedPlacement?.applications?.map((app: { _id: string; student: { _id?: string; profile?: { name: string } }; status: string }) => {
            const studentId = typeof app.student === 'object' ? app.student?._id : app.student;
            const studentName = typeof app.student === 'object' ? app.student?.profile?.name : '—';
            return (
              <Box key={app._id || studentId} sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2, flexWrap: 'wrap' }}>
                <Typography sx={{ minWidth: 140 }}>{studentName}</Typography>
                {isCreator ? (
                  <>
                    <FormControl size="small" sx={{ minWidth: 160 }}>
                      <InputLabel>Status</InputLabel>
                      <Select
                        label="Status"
                        value={app.status}
                        onChange={async (e) => {
                          const status = e.target.value as string;
                          try {
                            await placementsAPI.updateApplication(selectedPlacement!._id, app._id, { status });
                            const res = await placementsAPI.getById(selectedPlacement!._id);
                            setSelectedPlacement(res.data);
                            const listRes = await placementsAPI.getAll();
                            setPlacements(listRes.data || []);
                          } catch (err) {
                            console.error(err);
                          }
                        }}
                      >
                        <MenuItem value="applied">Applied</MenuItem>
                        <MenuItem value="shortlisted">Shortlisted</MenuItem>
                        <MenuItem value="aptitude_test">Aptitude</MenuItem>
                        <MenuItem value="technical_round">Technical</MenuItem>
                        <MenuItem value="hr_round">HR</MenuItem>
                        <MenuItem value="offer_extended">Offer extended</MenuItem>
                        <MenuItem value="accepted">Accepted (Placed)</MenuItem>
                        <MenuItem value="rejected">Rejected</MenuItem>
                        <MenuItem value="selected">Selected</MenuItem>
                      </Select>
                    </FormControl>
                  </>
                ) : (
                  <Chip label={app.status} size="small" />
                )}
              </Box>
            );
          })}
          {selectedPlacement?.applications?.length === 0 && (
            <Typography color="text.secondary">No applications yet.</Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelectedPlacement(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};


export default Placements;