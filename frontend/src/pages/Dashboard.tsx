import React, { useEffect, useState, useMemo } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Button,
  Skeleton,
  alpha,
  useTheme,
} from '@mui/material';
import {
  Announcement,
  Work,
  Description,
  AddCircleOutline,
  BarChart,
  OpenInNew,
  Event,
  MenuBook,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { announcementsAPI, placementsAPI, documentsAPI, mcpAPI } from '../services/api';
import type { Announcement as AnnouncementType, Placement, Document } from '../types';
import PageHeader from '../components/PageHeader';
import { Quiz } from '@mui/icons-material';

const isCreatorRole = (role: string) =>
  ['placement_officer', 'admin', 'teacher', 'faculty'].includes(role);

interface QuestionPaperItem {
  _id: string;
  title: string;
  subject: string;
  totalMarks: number;
  duration: number;
  generatedAt: string;
}

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const theme = useTheme();
  const [announcements, setAnnouncements] = useState<AnnouncementType[]>([]);
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [questionPapers, setQuestionPapers] = useState<QuestionPaperItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [teacherNotes, setTeacherNotes] = useState<Document[]>([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const isStudent = user?.role === 'student';
        const [annRes, placeRes, docRes] = await Promise.all([
          announcementsAPI.getAll(),
          placementsAPI.getAll(),
          isStudent ? documentsAPI.getAll({ uploadedBy: 'teachers' }) : documentsAPI.getAll(),
        ]);
        setAnnouncements(annRes.data.slice(0, 10));
        setPlacements(placeRes.data.filter((p: Placement) => p.status === 'active'));
        setDocuments(docRes.data.slice(0, 5));
        if (isStudent) setTeacherNotes((docRes.data || []).slice(0, 8));

        if (['teacher', 'faculty', 'admin'].includes(user?.role || '')) {
          try {
            const qpRes = await mcpAPI.getQuestionPapers();
            setQuestionPapers(Array.isArray(qpRes.data) ? qpRes.data : []);
          } catch {
            setQuestionPapers([]);
          }
        }
      } catch (error) {
        console.error('Error loading dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [user?.role]);

  const creator = isCreatorRole(user?.role || '');
  const isFaculty = ['teacher', 'faculty'].includes(user?.role || '');
  const isStudent = user?.role === 'student';

  // Upcoming events from placements (deadlines, tests, interviews) – student only
  const upcomingEvents = useMemo(() => {
    if (!isStudent || !placements.length) return [];
    const now = new Date();
    const events: { id: string; type: string; title: string; date: Date; placementId: string; companyName: string }[] = [];
    placements.forEach((p) => {
      if (p.applicationDeadline) {
        const d = new Date(p.applicationDeadline);
        if (d >= now) events.push({ id: `${p._id}-deadline`, type: 'Application deadline', title: `Apply: ${p.companyName} – ${p.role}`, date: d, placementId: p._id, companyName: p.companyName });
      }
      if (p.testDate) {
        const d = new Date(p.testDate);
        if (d >= now) events.push({ id: `${p._id}-test`, type: 'Aptitude test', title: `${p.companyName} – Test`, date: d, placementId: p._id, companyName: p.companyName });
      }
      if (p.interviewDate) {
        const d = new Date(p.interviewDate);
        if (d >= now) events.push({ id: `${p._id}-interview`, type: 'Interview', title: `${p.companyName} – Interview`, date: d, placementId: p._id, companyName: p.companyName });
      }
      (p.interviewRounds || []).forEach((r: { name?: string; type?: string; scheduledDate?: string }, i: number) => {
        if (r.scheduledDate) {
          const d = new Date(r.scheduledDate);
          if (d >= now) events.push({ id: `${p._id}-round-${i}`, type: r.name || r.type || 'Round', title: `${p.companyName} – ${r.name || r.type || 'Round'}`, date: d, placementId: p._id, companyName: p.companyName });
        }
      });
    });
    events.sort((a, b) => a.date.getTime() - b.date.getTime());
    return events.slice(0, 10);
  }, [isStudent, placements]);

  return (
    <Box>
      <PageHeader
        title={`Welcome, ${user?.profile?.name || 'User'}`}
        subtitle={creator ? 'Manage content and view recent activity' : isStudent ? 'Announcements, upcoming events, and notes from faculty' : 'Your recent announcements, placements, and materials'}
      />
      {creator ? (
        <Box className="stagger-children" sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Card
            sx={{
              borderLeft: `4px solid ${theme.palette.primary.main}`,
              bgcolor: alpha(theme.palette.primary.main, 0.02),
            }}
          >
            <CardContent sx={{ py: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, mb: 2 }}>
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    borderRadius: 2,
                    bgcolor: alpha(theme.palette.primary.main, 0.1),
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'primary.main',
                  }}
                >
                  <AddCircleOutline sx={{ fontSize: 28 }} />
                </Box>
                <Box>
                  <Typography variant="h6" fontWeight={600} gutterBottom>
                    Quick actions
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    As {user?.role === 'placement_officer' ? 'Placement Officer' : user?.role}, you create announcements, placement drives, and documents for students.
                  </Typography>
                </Box>
              </Box>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Button variant="contained" startIcon={<Announcement />} onClick={() => navigate('/announcements')}>
                  Create announcement
                </Button>
                <Button variant="contained" startIcon={<Work />} onClick={() => navigate('/placements')}>
                  Manage placement drive
                </Button>
                <Button variant="contained" startIcon={<Description />} onClick={() => navigate('/documents')}>
                  Upload document
                </Button>
                <Button variant="outlined" startIcon={<BarChart />} onClick={() => navigate('/placement-analytics')}>
                  Placement analytics
                </Button>
              </Box>
            </CardContent>
          </Card>
          {isFaculty && questionPapers.length > 0 && (
            <Card sx={{ borderLeft: `4px solid ${theme.palette.secondary.main}`, bgcolor: alpha(theme.palette.secondary.main, 0.04) }}>
              <CardContent sx={{ py: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                  <Box sx={{ width: 40, height: 40, borderRadius: 1.5, bgcolor: alpha(theme.palette.secondary.main, 0.12), display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'secondary.main' }}>
                    <Quiz fontSize="small" />
                  </Box>
                  <Typography variant="h6" fontWeight={600}>Recent question papers</Typography>
                </Box>
                {questionPapers.slice(0, 5).map((qp) => (
                  <Box key={qp._id} sx={{ mb: 1.5, pb: 1.5, borderBottom: '1px solid', borderColor: 'divider', '&:last-of-type': { borderBottom: 0, mb: 0, pb: 0 } }}>
                    <Typography variant="subtitle2" fontWeight={600}>{qp.title}</Typography>
                    <Typography variant="caption" color="text.secondary">{qp.subject} · {qp.totalMarks} marks</Typography>
                  </Box>
                ))}
                <Button size="small" endIcon={<OpenInNew />} onClick={() => navigate('/question-paper')} sx={{ mt: 1 }}>
                  Create / view all
                </Button>
              </CardContent>
            </Card>
          )}
          <Card>
            <CardContent sx={{ py: 3 }}>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                Recent items
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {announcements.length} announcements, {placements.length} active drives, {documents.length} documents visible to students.
              </Typography>
            </CardContent>
          </Card>
        </Box>
      ) : isStudent ? (
        <Box className="stagger-children" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 3 }}>
          <Typography variant="body2" color="text.secondary" sx={{ gridColumn: '1 / -1', mb: -1 }}>
            Recent announcements from teachers and placement, upcoming events, and notes by faculty.
          </Typography>

          <Card sx={{ borderLeft: `4px solid ${theme.palette.primary.main}`, bgcolor: alpha(theme.palette.primary.main, 0.03) }}>
            <CardContent sx={{ py: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Box sx={{ width: 44, height: 44, borderRadius: 1.5, bgcolor: alpha(theme.palette.primary.main, 0.12), display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'primary.main' }}>
                  <Announcement fontSize="medium" />
                </Box>
                <Box>
                  <Typography variant="h6" fontWeight={600}>Recent announcements</Typography>
                  <Typography variant="body2" color="text.secondary">By teachers and placement</Typography>
                </Box>
              </Box>
              {loading ? (
                [...Array(4)].map((_, i) => <Skeleton key={i} height={52} sx={{ mb: 1 }} />)
              ) : (
                announcements.slice(0, 6).map((ann) => (
                  <Box key={ann._id} sx={{ mb: 1.5, pb: 1.5, borderBottom: '1px solid', borderColor: 'divider', '&:last-of-type': { borderBottom: 0, mb: 0, pb: 0 } }}>
                    <Typography variant="subtitle2" fontWeight={600}>{ann.title}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {new Date(ann.startDate).toLocaleDateString()}
                      {(ann as { createdBy?: { profile?: { name?: string } } }).createdBy?.profile?.name && ` · ${(ann as { createdBy?: { profile?: { name?: string } } }).createdBy.profile.name}`}
                    </Typography>
                  </Box>
                ))
              )}
              {!loading && announcements.length === 0 && (
                <Typography variant="body2" color="text.secondary">No announcements yet.</Typography>
              )}
              {!loading && announcements.length > 0 && (
                <Button size="small" endIcon={<OpenInNew />} onClick={() => navigate('/announcements')} sx={{ mt: 1.5 }}>
                  View all announcements
                </Button>
              )}
            </CardContent>
          </Card>

          <Card sx={{ borderLeft: `4px solid ${theme.palette.secondary.main}`, bgcolor: alpha(theme.palette.secondary.main, 0.04) }}>
            <CardContent sx={{ py: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Box sx={{ width: 44, height: 44, borderRadius: 1.5, bgcolor: alpha(theme.palette.secondary.main, 0.12), display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'secondary.main' }}>
                  <Event fontSize="medium" />
                </Box>
                <Box>
                  <Typography variant="h6" fontWeight={600}>Upcoming events</Typography>
                  <Typography variant="body2" color="text.secondary">Interviews, tests, deadlines</Typography>
                </Box>
              </Box>
              {loading ? (
                [...Array(3)].map((_, i) => <Skeleton key={i} height={52} sx={{ mb: 1 }} />)
              ) : upcomingEvents.length === 0 ? (
                <Typography variant="body2" color="text.secondary">No upcoming events. Check Placements for new drives.</Typography>
              ) : (
                upcomingEvents.map((ev) => (
                  <Box key={ev.id} sx={{ mb: 1.5, pb: 1.5, borderBottom: '1px solid', borderColor: 'divider', '&:last-of-type': { borderBottom: 0, mb: 0, pb: 0 } }}>
                    <Typography variant="subtitle2" fontWeight={600}>{ev.title}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {ev.type} · {ev.date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                    </Typography>
                  </Box>
                ))
              )}
              {(placements.length > 0 || upcomingEvents.length > 0) && (
                <Button size="small" endIcon={<OpenInNew />} onClick={() => navigate('/placements')} sx={{ mt: 1.5 }}>
                  Placements & applications
                </Button>
              )}
            </CardContent>
          </Card>

          <Card sx={{ borderLeft: `4px solid ${theme.palette.info.main}`, bgcolor: alpha(theme.palette.info.main, 0.04) }}>
            <CardContent sx={{ py: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Box sx={{ width: 44, height: 44, borderRadius: 1.5, bgcolor: alpha(theme.palette.info.main, 0.12), display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'info.main' }}>
                  <MenuBook fontSize="medium" />
                </Box>
                <Box>
                  <Typography variant="h6" fontWeight={600}>Recent notes & posts by teachers</Typography>
                  <Typography variant="body2" color="text.secondary">Study materials and updates from faculty</Typography>
                </Box>
              </Box>
              {loading ? (
                [...Array(3)].map((_, i) => <Skeleton key={i} height={52} sx={{ mb: 1 }} />)
              ) : teacherNotes.length === 0 ? (
                <Typography variant="body2" color="text.secondary">No notes or posts from teachers yet.</Typography>
              ) : (
                teacherNotes.map((doc) => (
                  <Box key={doc._id} sx={{ mb: 1.5, pb: 1.5, borderBottom: '1px solid', borderColor: 'divider', '&:last-of-type': { borderBottom: 0, mb: 0, pb: 0 } }}>
                    <Typography variant="subtitle2" fontWeight={600}>{doc.title}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {doc.uploader?.profile?.name ?? 'Faculty'} · {doc.metadata?.type ?? 'document'}
                    </Typography>
                  </Box>
                ))
              )}
              {!loading && teacherNotes.length > 0 && (
                <Button size="small" endIcon={<OpenInNew />} onClick={() => navigate('/documents')} sx={{ mt: 1.5 }}>
                  View all documents
                </Button>
              )}
            </CardContent>
          </Card>
        </Box>
      ) : (
        <Box className="stagger-children" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 3 }}>
          <Card>
            <CardContent sx={{ py: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Box sx={{ width: 40, height: 40, borderRadius: 1.5, bgcolor: alpha(theme.palette.primary.main, 0.1), display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'primary.main' }}>
                  <Announcement fontSize="small" />
                </Box>
                <Typography variant="h6" fontWeight={600}>Recent announcements</Typography>
              </Box>
              {loading ? [...Array(3)].map((_, i) => <Skeleton key={i} height={48} sx={{ mb: 1 }} />) : announcements.slice(0, 5).map((ann) => (
                <Box key={ann._id} sx={{ mb: 1.5, pb: 1.5, borderBottom: '1px solid', borderColor: 'divider', '&:last-of-type': { borderBottom: 0, mb: 0, pb: 0 } }}>
                  <Typography variant="subtitle2" fontWeight={600}>{ann.title}</Typography>
                  <Typography variant="caption" color="text.secondary">{new Date(ann.startDate).toLocaleDateString()}</Typography>
                </Box>
              ))}
              {!loading && announcements.length === 0 && <Typography variant="body2" color="text.secondary">No announcements yet.</Typography>}
            </CardContent>
          </Card>
          <Card>
            <CardContent sx={{ py: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Box sx={{ width: 40, height: 40, borderRadius: 1.5, bgcolor: alpha(theme.palette.secondary.main, 0.12), display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'secondary.main' }}>
                  <Work fontSize="small" />
                </Box>
                <Typography variant="h6" fontWeight={600}>Active placements</Typography>
              </Box>
              {loading ? [...Array(3)].map((_, i) => <Skeleton key={i} height={48} sx={{ mb: 1 }} />) : placements.slice(0, 5).map((place) => (
                <Box key={place._id} sx={{ mb: 1.5, pb: 1.5, borderBottom: '1px solid', borderColor: 'divider', '&:last-of-type': { borderBottom: 0, mb: 0, pb: 0 } }}>
                  <Typography variant="subtitle2" fontWeight={600}>{place.companyName} – {place.role}</Typography>
                  <Typography variant="caption" color="text.secondary">Deadline: {place.applicationDeadline ? new Date(place.applicationDeadline).toLocaleDateString() : 'N/A'}</Typography>
                </Box>
              ))}
              {!loading && placements.length === 0 && <Typography variant="body2" color="text.secondary">No active placements.</Typography>}
              {!loading && placements.length > 0 && <Button size="small" endIcon={<OpenInNew />} onClick={() => navigate('/placements')} sx={{ mt: 1 }}>View all</Button>}
            </CardContent>
          </Card>
          <Card>
            <CardContent sx={{ py: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Box sx={{ width: 40, height: 40, borderRadius: 1.5, bgcolor: alpha(theme.palette.primary.main, 0.1), display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'primary.main' }}>
                  <Description fontSize="small" />
                </Box>
                <Typography variant="h6" fontWeight={600}>Recent documents</Typography>
              </Box>
              {loading ? [...Array(3)].map((_, i) => <Skeleton key={i} height={48} sx={{ mb: 1 }} />) : documents.map((doc) => (
                <Box key={doc._id} sx={{ mb: 1.5, pb: 1.5, borderBottom: '1px solid', borderColor: 'divider', '&:last-of-type': { borderBottom: 0, mb: 0, pb: 0 } }}>
                  <Typography variant="subtitle2" fontWeight={600}>{doc.title}</Typography>
                  <Typography variant="caption" color="text.secondary">{doc.metadata?.subject} – {doc.metadata?.type}</Typography>
                </Box>
              ))}
              {!loading && documents.length === 0 && <Typography variant="body2" color="text.secondary">No documents yet.</Typography>}
              {!loading && documents.length > 0 && <Button size="small" endIcon={<OpenInNew />} onClick={() => navigate('/documents')} sx={{ mt: 1 }}>View all</Button>}
            </CardContent>
          </Card>
        </Box>
      )}
    </Box>
  );
};

export default Dashboard;
