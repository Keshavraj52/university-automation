import React, { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Tabs,
  Tab,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  List,
  ListItem,
  ListItemText,
  Chip,
  Alert,
  CircularProgress,
  useTheme,
  alpha,
} from '@mui/material';
import { Inbox, Send, Add } from '@mui/icons-material';
import PageHeader from '../components/PageHeader';
import { messagesAPI } from '../services/api';
import type { Message } from '../types';

interface TabPanelProps {
  children: React.ReactNode;
  value: number;
  index: number;
}

function TabPanel({ children, value, index }: TabPanelProps) {
  return (
    <div role="tabpanel" hidden={value !== index}>
      {value === index && <Box sx={{ py: 2 }}>{children}</Box>}
    </div>
  );
}

const TARGET_OPTIONS = [
  { value: 'all', label: 'Everyone' },
  { value: 'students', label: 'Students' },
  { value: 'teachers', label: 'Teachers' },
  { value: 'admins', label: 'Admins' },
];

const Messages: React.FC = () => {
  const theme = useTheme();
  const [tab, setTab] = useState(0);
  const [inbox, setInbox] = useState<Message[]>([]);
  const [sent, setSent] = useState<Message[]>([]);
  const [loadingInbox, setLoadingInbox] = useState(true);
  const [loadingSent, setLoadingSent] = useState(false);
  const [composeData, setComposeData] = useState({
    subject: '',
    body: '',
    targetGroups: [] as string[],
    targetFilters: { branch: '', year: '', section: '' },
    channels: ['in_app', 'email'] as string[],
  });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadInbox = async () => {
    setLoadingInbox(true);
    try {
      const res = await messagesAPI.getAll();
      setInbox(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error(e);
      setInbox([]);
    } finally {
      setLoadingInbox(false);
    }
  };

  const loadSent = async () => {
    setLoadingSent(true);
    try {
      const res = await messagesAPI.getSent();
      setSent(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error(e);
      setSent([]);
    } finally {
      setLoadingSent(false);
    }
  };

  useEffect(() => {
    loadInbox();
  }, []);

  useEffect(() => {
    if (tab === 1) loadSent();
  }, [tab]);

  const handleSend = async () => {
    if (!composeData.body.trim()) {
      setError('Message body is required.');
      return;
    }
    setError('');
    setSuccess('');
    setSending(true);
    try {
      await messagesAPI.send({
        subject: composeData.subject.trim() || undefined,
        body: composeData.body.trim(),
        targetGroups: composeData.targetGroups.length ? composeData.targetGroups : ['all'],
        targetFilters:
          composeData.targetFilters.branch || composeData.targetFilters.year || composeData.targetFilters.section
            ? {
                ...(composeData.targetFilters.branch && { branch: composeData.targetFilters.branch }),
                ...(composeData.targetFilters.year && { year: Number(composeData.targetFilters.year) }),
                ...(composeData.targetFilters.section && { section: composeData.targetFilters.section }),
              }
            : undefined,
        channels: composeData.channels,
      });
      setSuccess('Message sent.');
      setComposeData({ ...composeData, subject: '', body: '' });
      loadInbox();
      loadSent();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to send message.';
      setError(msg);
    } finally {
      setSending(false);
    }
  };

  return (
    <Box>
      <PageHeader
        title="Messages"
        subtitle="Send messages to students, teachers, or everyone; optionally deliver by email"
      />

      <Card>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: 1, borderColor: 'divider', px: 2 }}>
          <Tab label="Inbox" icon={<Inbox />} iconPosition="start" />
          <Tab label="Sent" icon={<Send />} iconPosition="start" />
          <Tab label="Compose" icon={<Add />} iconPosition="start" />
        </Tabs>
        <CardContent>
          <TabPanel value={tab} index={0}>
            {loadingInbox ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                <CircularProgress />
              </Box>
            ) : inbox.length === 0 ? (
              <Typography color="text.secondary">No messages in inbox.</Typography>
            ) : (
              <List>
                {inbox.map((m) => (
                  <ListItem
                    key={m._id}
                    alignItems="flex-start"
                    sx={{
                      border: `1px solid ${alpha(theme.palette.primary.main, 0.12)}`,
                      borderRadius: 2,
                      mb: 1,
                      bgcolor: alpha(theme.palette.primary.main, 0.02),
                    }}
                  >
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                          <Typography variant="subtitle1" fontWeight={600}>
                            {(m.sender as { profile?: { name?: string } })?.profile?.name ?? '—'}
                          </Typography>
                          {m.subject && (
                            <Chip size="small" label={m.subject} variant="outlined" />
                          )}
                          <Typography variant="caption" color="text.secondary">
                            {m.sentAt ? new Date(m.sentAt).toLocaleString() : ''}
                          </Typography>
                        </Box>
                      }
                      secondary={
                        <Typography variant="body2" sx={{ mt: 0.5, whiteSpace: 'pre-wrap' }}>
                          {typeof m.body === 'string' ? m.body : ''}
                        </Typography>
                      }
                    />
                  </ListItem>
                ))}
              </List>
            )}
          </TabPanel>

          <TabPanel value={tab} index={1}>
            {loadingSent ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                <CircularProgress />
              </Box>
            ) : sent.length === 0 ? (
              <Typography color="text.secondary">No sent messages.</Typography>
            ) : (
              <List>
                {sent.map((m) => (
                  <ListItem
                    key={m._id}
                    alignItems="flex-start"
                    sx={{
                      border: `1px solid ${alpha(theme.palette.primary.main, 0.12)}`,
                      borderRadius: 2,
                      mb: 1,
                      bgcolor: alpha(theme.palette.primary.main, 0.02),
                    }}
                  >
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                          <Typography variant="subtitle1" fontWeight={600}>
                            To: {(m.recipients as unknown[])?.[0] && typeof (m.recipients as unknown[])[0] === 'object'
                              ? ((m.recipients as { profile?: { name?: string } }[])[0]?.profile?.name ?? `${(m.recipients as unknown[]).length} recipient(s)`)
                              : `${(m.recipients as unknown[]).length} recipient(s)`}
                          </Typography>
                          {m.subject && (
                            <Chip size="small" label={m.subject} variant="outlined" />
                          )}
                          <Typography variant="caption" color="text.secondary">
                            {m.sentAt ? new Date(m.sentAt).toLocaleString() : ''}
                          </Typography>
                        </Box>
                      }
                      secondary={
                        <Typography variant="body2" sx={{ mt: 0.5, whiteSpace: 'pre-wrap' }}>
                          {typeof m.body === 'string' ? m.body : ''}
                        </Typography>
                      }
                    />
                  </ListItem>
                ))}
              </List>
            )}
          </TabPanel>

          <TabPanel value={tab} index={2}>
            {error && (
              <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
                {error}
              </Alert>
            )}
            {success && (
              <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
                {success}
              </Alert>
            )}
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, maxWidth: 560 }}>
              <TextField
                fullWidth
                label="Subject (optional)"
                value={composeData.subject}
                onChange={(e) => setComposeData({ ...composeData, subject: e.target.value })}
                size="small"
              />
              <TextField
                fullWidth
                label="Message *"
                multiline
                rows={5}
                value={composeData.body}
                onChange={(e) => setComposeData({ ...composeData, body: e.target.value })}
                size="small"
                required
              />
              <FormControl fullWidth size="small">
                <InputLabel>Send to</InputLabel>
                <Select
                  multiple
                  value={composeData.targetGroups}
                  label="Send to"
                  onChange={(e) => setComposeData({ ...composeData, targetGroups: e.target.value as string[] })}
                  renderValue={(sel) =>
                    (sel as string[]).length === 0
                      ? 'Everyone'
                      : (sel as string[]).map((v) => TARGET_OPTIONS.find((o) => o.value === v)?.label ?? v).join(', ')
                  }
                >
                  {TARGET_OPTIONS.map((o) => (
                    <MenuItem key={o.value} value={o.value}>
                      {o.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <TextField
                  size="small"
                  label="Branch (optional)"
                  value={composeData.targetFilters.branch}
                  onChange={(e) => setComposeData({ ...composeData, targetFilters: { ...composeData.targetFilters, branch: e.target.value } })}
                  sx={{ minWidth: 140 }}
                />
                <TextField
                  size="small"
                  label="Year (optional)"
                  type="number"
                  value={composeData.targetFilters.year}
                  onChange={(e) => setComposeData({ ...composeData, targetFilters: { ...composeData.targetFilters, year: e.target.value } })}
                  sx={{ minWidth: 100 }}
                />
                <TextField
                  size="small"
                  label="Section (optional)"
                  value={composeData.targetFilters.section}
                  onChange={(e) => setComposeData({ ...composeData, targetFilters: { ...composeData.targetFilters, section: e.target.value } })}
                  sx={{ minWidth: 120 }}
                />
              </Box>
              <FormControl fullWidth size="small">
                <InputLabel>Delivery channels</InputLabel>
                <Select
                  multiple
                  value={composeData.channels}
                  label="Delivery channels"
                  onChange={(e) => setComposeData({ ...composeData, channels: e.target.value as string[] })}
                  renderValue={(sel) => (sel as string[]).join(', ')}
                >
                  <MenuItem value="in_app">In-app</MenuItem>
                  <MenuItem value="email">Email</MenuItem>
                  <MenuItem value="sms">SMS</MenuItem>
                </Select>
              </FormControl>
              <Button
                type="button"
                variant="contained"
                onClick={handleSend}
                disabled={sending || !composeData.body.trim()}
                startIcon={sending ? <CircularProgress size={20} /> : <Send />}
              >
                {sending ? 'Sending…' : 'Send message'}
              </Button>
            </Box>
          </TabPanel>
        </CardContent>
      </Card>
    </Box>
  );
};

export default Messages;
