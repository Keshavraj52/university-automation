/**
 * Application Tracking Page
 * Shows status of applications (7–10+ companies) with clear labels:
 * Applied, Shortlisted for aptitude, Aptitude on [date], Waiting for apti results,
 * Interview shortlisted, Technical/HR round, Offer extended, Accepted, Rejected.
 */

import React, { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Alert,
  CircularProgress,
  Grid,
} from '@mui/material';
import { ExpandMore, CheckCircle, Cancel, HourglassEmpty, Event, Block } from '@mui/icons-material';
import { useAuth } from '../hooks/useAuth';
import { mcpAPI } from '../services/api';
import PageHeader from '../components/PageHeader';

interface Round {
  roundType?: string;
  scheduledDate?: string;
  actualDate?: string;
  status?: string;
  feedback?: string;
}

interface Application {
  _id: string;
  status: string;
  placement?: { companyName?: string; role?: string; package?: string };
  company?: { name?: string };
  rounds?: Round[];
  offerDetails?: { package?: string; joiningDate?: string; location?: string; role?: string };
  fitScore?: number;
  appliedAt?: string;
}

function getDisplayStatus(app: Application): { label: string; date?: string; color: 'default' | 'primary' | 'success' | 'warning' | 'error' } {
  const status = app.status || 'applied';
  const rounds = app.rounds || [];

  const aptRound = rounds.find((r) => (r.roundType || '').toLowerCase().includes('aptitude') || (r.roundType || '').toLowerCase().includes('apti'));
  const techRound = rounds.find((r) => (r.roundType || '').toLowerCase().includes('technical'));
  const hrRound = rounds.find((r) => (r.roundType || '').toLowerCase().includes('hr'));
  const lastRound = rounds[rounds.length - 1];
  const lastCompleted = lastRound?.status === 'completed' || lastRound?.status === 'passed' || lastRound?.status === 'failed';

  const fmtDate = (d: string | undefined) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : undefined);

  switch (status) {
    case 'rejected':
    case 'withdrawn':
      return { label: 'Rejected', color: 'error' };
    case 'accepted':
    case 'selected':
      return { label: 'Accepted', color: 'success' };
    case 'offer_extended':
      return { label: 'Offer extended', color: 'success' };
    case 'hr_round':
      if (hrRound?.scheduledDate) return { label: 'HR round', date: fmtDate(hrRound.scheduledDate), color: 'primary' };
      return { label: 'HR round', color: 'primary' };
    case 'technical_round':
      if (techRound?.scheduledDate) return { label: 'Technical round', date: fmtDate(techRound.scheduledDate), color: 'primary' };
      return { label: 'Interview shortlisted', color: 'primary' };
    case 'aptitude_test':
      if (aptRound?.status === 'scheduled' && aptRound?.scheduledDate)
        return { label: 'Aptitude on', date: fmtDate(aptRound.scheduledDate), color: 'primary' };
      if (aptRound?.status === 'completed' || aptRound?.status === 'passed' || aptRound?.status === 'failed')
        return { label: 'Waiting for aptitude results', color: 'warning' };
      return { label: 'Shortlisted for aptitude', color: 'primary' };
    case 'shortlisted':
      return { label: 'Shortlisted for aptitude', color: 'primary' };
    case 'applied':
    default:
      return { label: 'Applied', color: 'default' };
  }
}

const ApplicationTracking: React.FC = () => {
  const { user } = useAuth();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadApplications = async () => {
      try {
        const response = await mcpAPI.trackApplicationStatus(user?._id);
        setApplications(response.data || []);
      } catch (error) {
        console.error('Error loading applications:', error);
      } finally {
        setLoading(false);
      }
    };

    if (user?._id) {
      loadApplications();
    }
  }, [user]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'accepted':
      case 'selected':
        return <CheckCircle color="success" />;
      case 'rejected':
      case 'withdrawn':
        return <Cancel color="error" />;
      case 'offer_extended':
        return <CheckCircle color="primary" />;
      default:
        return <HourglassEmpty color="action" />;
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
        <CircularProgress />
      </Box>
    );
  }

  const companyName = (app: Application) =>
    (app.placement as any)?.companyName || (app.company as any)?.name || 'Unknown Company';
  const role = (app: Application) => (app.placement as any)?.role || 'N/A';
  const pkg = (app: Application) => (app.placement as any)?.package;

  return (
    <Box>
      <PageHeader
        title="Application Tracking"
        subtitle="Status of your placement applications — applied, shortlisted, aptitude, interview, offer, or rejected"
      />

      {applications.length === 0 ? (
        <Alert severity="info">
          You haven't applied to any placements yet. Browse Placements to apply.
        </Alert>
      ) : (
        <Grid container spacing={2}>
          {applications.map((application) => {
            const display = getDisplayStatus(application);
            return (
              <Grid item xs={12} sm={6} md={4} key={application._id}>
                <Card variant="outlined" sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                      <Typography variant="subtitle1" fontWeight="bold" noWrap sx={{ pr: 1 }}>
                        {companyName(application)}
                      </Typography>
                      {getStatusIcon(application.status)}
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                      {role(application)}
                    </Typography>
                    {pkg(application) && (
                      <Typography variant="caption" color="text.secondary" display="block">
                        {pkg(application)}
                      </Typography>
                    )}

                    <Box sx={{ mt: 1.5, mb: 1 }}>
                      <Chip
                        size="small"
                        label={display.date ? `${display.label} ${display.date}` : display.label}
                        color={display.color}
                        variant={display.color === 'default' ? 'outlined' : 'filled'}
                        icon={display.date ? <Event sx={{ fontSize: 14 }} /> : display.color === 'error' ? <Block sx={{ fontSize: 14 }} /> : undefined}
                      />
                    </Box>

                    {application.fitScore != null && (
                      <Box sx={{ mb: 1 }}>
                        <LinearProgress
                          variant="determinate"
                          value={application.fitScore}
                          sx={{ height: 6, borderRadius: 1 }}
                          color={application.fitScore >= 80 ? 'success' : application.fitScore >= 60 ? 'warning' : 'error'}
                        />
                        <Typography variant="caption" color="text.secondary">
                          Fit: {application.fitScore}%
                        </Typography>
                      </Box>
                    )}

                    {(application.status === 'accepted' || application.status === 'offer_extended') && application.offerDetails && (
                      <Box sx={{ mt: 1, p: 1, bgcolor: 'success.light', borderRadius: 1 }}>
                        <Typography variant="caption" fontWeight="bold">Offer</Typography>
                        <Typography variant="caption" display="block">{(application.offerDetails as any).package || '—'}</Typography>
                        {(application.offerDetails as any).joiningDate && (
                          <Typography variant="caption" display="block">
                            Joining: {new Date((application.offerDetails as any).joiningDate).toLocaleDateString()}
                          </Typography>
                        )}
                      </Box>
                    )}

                    {application.rounds && application.rounds.length > 0 && (
                      <Accordion disableGutters elevation={0} sx={{ bgcolor: 'transparent', '&:before': { display: 'none' }, mt: 1 }}>
                        <AccordionSummary expandIcon={<ExpandMore />} sx={{ minHeight: 36, '& .MuiAccordionSummary-content': { my: 0.5 } }}>
                          <Typography variant="caption" color="text.secondary">
                            Rounds ({application.rounds.length})
                          </Typography>
                        </AccordionSummary>
                        <AccordionDetails sx={{ pt: 0 }}>
                          {application.rounds.map((round: Round, idx: number) => (
                            <Box key={idx} sx={{ py: 0.5, borderBottom: idx < application.rounds!.length - 1 ? 1 : 0, borderColor: 'divider' }}>
                              <Typography variant="caption" fontWeight="medium">
                                {round.roundType?.replace(/_/g, ' ') || `Round ${idx + 1}`}
                              </Typography>
                              {round.scheduledDate && (
                                <Typography variant="caption" color="text.secondary" display="block">
                                  {new Date(round.scheduledDate).toLocaleDateString()}
                                </Typography>
                              )}
                              {round.status && (
                                <Chip label={round.status} size="small" sx={{ mt: 0.5 }} color={round.status === 'passed' ? 'success' : round.status === 'failed' ? 'error' : 'default'} />
                              )}
                            </Box>
                          ))}
                        </AccordionDetails>
                      </Accordion>
                    )}

                    <Typography variant="caption" color="text.secondary" sx={{ mt: 'auto', pt: 1, display: 'block' }}>
                      Applied: {application.appliedAt ? new Date(application.appliedAt).toLocaleDateString() : '—'}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      {applications.length > 0 && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          {applications.length} application{applications.length !== 1 ? 's' : ''} tracked.
        </Typography>
      )}
    </Box>
  );
};

export default ApplicationTracking;
