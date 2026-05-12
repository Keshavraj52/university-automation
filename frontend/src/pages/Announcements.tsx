import React, { useEffect, useState } from 'react';
import {
  Box, Card, CardContent, Typography, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, FormControl, InputLabel, Select, MenuItem, Chip, Stack, useTheme, alpha
} from '@mui/material';
import { Announcement as AnnouncementIcon, Add } from '@mui/icons-material';
import PageHeader from '../components/PageHeader';
import { useAuth } from '../hooks/useAuth';
import { announcementsAPI } from '../services/api';
import type { Announcement } from '../types';

const TARGET_OPTIONS = [
  { value: 'all', label: 'Everyone' },
  { value: 'students', label: 'Students' },
  { value: 'teachers', label: 'Teachers' },
  { value: 'admins', label: 'Admins' },
];

const Announcements: React.FC = () => {
  const { user } = useAuth();
  const theme = useTheme();
  const [list, setList] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [createData, setCreateData] = useState({ title: '', body: '', targetGroups: [] as string[] });
  const [createError, setCreateError] = useState('');

  const canCreate = ['teacher', 'faculty', 'admin', 'placement_officer'].includes(user?.role || '');

  const load = async () => {
    try {
      const res = await announcementsAPI.getAll();
      setList(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error(e);
      setList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async () => {
    setCreateError('');
    if (!createData.title.trim() || !createData.body.trim()) {
      setCreateError('Title and body are required.');
      return;
    }
    try {
      await announcementsAPI.create({
        title: createData.title.trim(),
        body: createData.body.trim(),
        targetGroups: createData.targetGroups.length ? createData.targetGroups : undefined,
      });
      setCreateOpen(false);
      setCreateData({ title: '', body: '', targetGroups: [] });
      load();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to create announcement.';
      setCreateError(msg);
    }
  };

  return (
    <Box>
      <PageHeader
        title="Announcements"
        subtitle={canCreate ? 'Create and view announcements' : 'View announcements'}
        action={canCreate && (
          <Button type="button" variant="contained" startIcon={<Add />} onClick={() => setCreateOpen(true)}>
            New announcement
          </Button>
        )}
      />

      {loading ? (
        <Typography color="text.secondary">Loading…</Typography>
      ) : list.length === 0 ? (
        <Card sx={{ maxWidth: 560 }}>
          <CardContent sx={{ py: 4, display: 'flex', alignItems: 'flex-start', gap: 2 }}>
            <Box sx={{ width: 48, height: 48, borderRadius: 2, bgcolor: alpha(theme.palette.primary.main, 0.1), display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'primary.main' }}>
              <AnnouncementIcon fontSize="medium" />
            </Box>
            <Box>
              <Typography variant="h6" fontWeight={600} gutterBottom>No announcements yet</Typography>
              <Typography variant="body2" color="text.secondary">
                {canCreate ? 'Create one using the button above.' : 'Check back later.'}
              </Typography>
            </Box>
          </CardContent>
        </Card>
      ) : (
        <Stack spacing={2}>
          {list.map((a) => (
            <Card key={a._id}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 1 }}>
                  <Typography variant="h6" fontWeight={600}>{a.title}</Typography>
                  {(a.targetGroups?.length ?? 0) > 0 && (
                    <Stack direction="row" spacing={0.5} flexWrap="wrap">
                      {a.targetGroups.map((g) => (
                        <Chip key={g} size="small" label={TARGET_OPTIONS.find(o => o.value === g)?.label ?? g} />
                      ))}
                    </Stack>
                  )}
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  {(a.createdBy as any)?.profile?.name ?? '—'} · {a.startDate ? new Date(a.startDate).toLocaleDateString() : '—'}
                </Typography>
                <Typography variant="body1" sx={{ mt: 1.5, whiteSpace: 'pre-wrap' }}>{a.body}</Typography>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}

      <Dialog open={createOpen} onClose={() => { setCreateOpen(false); setCreateError(''); }} maxWidth="sm" fullWidth>
        <DialogTitle>New announcement</DialogTitle>
        <DialogContent>
          {createError && (
            <Typography color="error" variant="body2" sx={{ mb: 2 }}>{createError}</Typography>
          )}
          <TextField
            fullWidth
            label="Title"
            value={createData.title}
            onChange={(e) => setCreateData({ ...createData, title: e.target.value })}
            sx={{ mt: 1, mb: 2 }}
          />
          <TextField
            fullWidth
            label="Body"
            multiline
            rows={4}
            value={createData.body}
            onChange={(e) => setCreateData({ ...createData, body: e.target.value })}
            sx={{ mb: 2 }}
          />
          <FormControl fullWidth size="small">
            <InputLabel>Target audience (optional)</InputLabel>
            <Select
              multiple
              value={createData.targetGroups}
              label="Target audience (optional)"
              onChange={(e) => setCreateData({ ...createData, targetGroups: e.target.value as string[] })}
              renderValue={(sel) => (sel as string[]).map(v => TARGET_OPTIONS.find(o => o.value === v)?.label ?? v).join(', ')}
            >
              {TARGET_OPTIONS.map((o) => (
                <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
            Leave empty: placement/admin → students + teachers; teacher → students only.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button type="button" onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button type="button" onClick={handleCreate} variant="contained">Create</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Announcements;
