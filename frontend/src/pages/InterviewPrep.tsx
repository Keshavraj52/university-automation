/**
 * Interview Preparation Page
 * Select a company to see real interview experiences from our data (rounds, tips, outcome).
 * Optional: Get AI preparation guide via MCP.
 */

import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Alert,
  Paper,
  Chip,
  List,
  ListItem,
  ListItemText,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material';
import { School, Lightbulb, Description, ExpandMore, RecordVoiceOver } from '@mui/icons-material';
import { useAuth } from '../hooks/useAuth';
import { mcpAPI, placementsAPI, interviewExperiencesAPI } from '../services/api';
import type { Placement } from '../types';
import PageHeader from '../components/PageHeader';

interface InterviewExperience {
  _id: string;
  companyName: string;
  role?: string;
  location?: string;
  experienceLevel?: string;
  interviewDate?: string;
  outcome?: string;
  numRounds?: number;
  roundsDetail?: string;
  preparationMonths?: number;
  leetcodeSolved?: number;
  preparationResources?: string[];
  difficulty?: string;
  rating?: number;
  tipsAndLearnings?: string;
  source?: string;
}

const InterviewPrep: React.FC = () => {
  const { user } = useAuth();
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCompany, setSelectedCompany] = useState('');
  const [experiences, setExperiences] = useState<InterviewExperience[]>([]);
  const [experiencesLoading, setExperiencesLoading] = useState(false);
  const [prepGuide, setPrepGuide] = useState<any>(null);
  const [prepLoading, setPrepLoading] = useState(false);

  useEffect(() => {
    const loadPlacements = async () => {
      setLoading(true);
      try {
        const response = await placementsAPI.getAll();
        setPlacements(response.data || []);
      } catch (error) {
        console.error('Error loading placements:', error);
      } finally {
        setLoading(false);
      }
    };
    loadPlacements();
  }, []);

  useEffect(() => {
    if (!selectedCompany) {
      setExperiences([]);
      return;
    }
    const placement = placements.find((p) => p._id === selectedCompany);
    if (!placement?.companyName) return;

    let cancelled = false;
    setExperiencesLoading(true);
    setExperiences([]);
    interviewExperiencesAPI
      .getByCompany(placement.companyName)
      .then((res) => {
        if (!cancelled) setExperiences(res.data || []);
      })
      .catch(() => {
        if (!cancelled) setExperiences([]);
      })
      .finally(() => {
        if (!cancelled) setExperiencesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedCompany, placements]);

  const handleGetPrep = async () => {
    if (!selectedCompany) return;
    const placement = placements.find((p) => p._id === selectedCompany);
    if (!placement) return;

    setPrepLoading(true);
    setPrepGuide(null);
    try {
      const companyId = (placement as any)?.company || placement._id;
      const response = await mcpAPI.scheduleInterviewPrep(user?._id || '', companyId);
      setPrepGuide(response.data);
    } catch (error: any) {
      console.error('Error getting prep guide:', error);
    } finally {
      setPrepLoading(false);
    }
  };

  const selectedPlacement = placements.find((p) => p._id === selectedCompany);
  const filteredPlacements = placements.filter((p) => p.status === 'active' || p.status === 'upcoming');

  if (loading) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 320 }}>
        <CircularProgress />
        <Typography sx={{ mt: 2 }}>Loading companies…</Typography>
      </Box>
    );
  }

  return (
    <Box>
      <PageHeader
        title="Interview Preparation"
        subtitle="Select a company to see real interview experiences from our database (rounds, tips, outcome). You can also get an AI preparation guide."
      />

      <FormControl fullWidth sx={{ mb: 3 }} size="medium">
        <InputLabel id="interview-prep-select-label">Select company</InputLabel>
        <Select
          labelId="interview-prep-select-label"
          value={selectedCompany}
          onChange={(e) => setSelectedCompany(e.target.value)}
          label="Select company"
          displayEmpty
        >
          <MenuItem value="">
            <em>Choose a company…</em>
          </MenuItem>
          {filteredPlacements.map((p) => (
            <MenuItem key={p._id} value={p._id}>
              {p.companyName} – {p.role}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      {filteredPlacements.length === 0 && (
        <Alert severity="info">No active or upcoming placement drives found.</Alert>
      )}

      {selectedPlacement && (
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2, mb: 2 }}>
              <Box>
                <Typography variant="h6">{selectedPlacement.companyName}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {selectedPlacement.role} · {selectedPlacement.package ?? '—'} · {selectedPlacement.location ?? '—'}
                </Typography>
              </Box>
              <Button
                variant="contained"
                startIcon={prepLoading ? <CircularProgress size={20} color="inherit" /> : <School />}
                onClick={handleGetPrep}
                disabled={prepLoading}
              >
                {prepLoading ? 'Generating…' : 'Get AI prep guide'}
              </Button>
            </Box>

            <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
              <RecordVoiceOver /> Interview experiences
            </Typography>
            {experiencesLoading && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 3 }}>
                <CircularProgress size={24} />
                <Typography variant="body2">Loading experiences…</Typography>
              </Box>
            )}
            {!experiencesLoading && experiences.length === 0 && (
              <Alert severity="info" sx={{ mb: 3 }}>No interview experiences found for this company in our database.</Alert>
            )}
            {!experiencesLoading && experiences.length > 0 && (
              <Box sx={{ mb: 3 }}>
                {experiences.slice(0, 10).map((exp) => (
                  <Accordion key={exp._id} defaultExpanded={false} sx={{ '&:not(:last-child)': { mb: 1 } }}>
                    <AccordionSummary expandIcon={<ExpandMore />}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        <Typography fontWeight="medium">{exp.role || 'Interview'}</Typography>
                        {exp.outcome && (
                          <Chip size="small" label={exp.outcome} color={exp.outcome.includes('Offer') ? 'success' : 'default'} />
                        )}
                        {exp.difficulty && <Chip size="small" variant="outlined" label={exp.difficulty} />}
                        {exp.numRounds != null && (
                          <Typography variant="caption" color="text.secondary">
                            {exp.numRounds} rounds
                          </Typography>
                        )}
                      </Box>
                    </AccordionSummary>
                    <AccordionDetails>
                      {exp.roundsDetail && (
                        <Box sx={{ mb: 2 }}>
                          <Typography variant="subtitle2" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <RecordVoiceOver fontSize="small" /> Rounds
                          </Typography>
                          <Paper variant="outlined" sx={{ p: 2, bgcolor: 'grey.50', whiteSpace: 'pre-wrap' }}>
                            <Typography variant="body2">
                              {exp.roundsDetail.split('||').map((part, i) => (
                                <span key={i}>
                                  {part.trim()}
                                  {i < exp.roundsDetail!.split('||').length - 1 ? '\n\n' : ''}
                                </span>
                              ))}
                            </Typography>
                          </Paper>
                        </Box>
                      )}
                      {exp.tipsAndLearnings && (
                        <Box sx={{ mb: 1 }}>
                          <Typography variant="subtitle2" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Lightbulb fontSize="small" /> Tips & learnings
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {exp.tipsAndLearnings}
                          </Typography>
                        </Box>
                      )}
                      {(exp.preparationResources?.length ?? 0) > 0 && (
                        <Typography variant="caption" display="block" color="text.secondary">
                          Resources: {exp.preparationResources?.join(', ')}
                        </Typography>
                      )}
                    </AccordionDetails>
                  </Accordion>
                ))}
              </Box>
            )}

            {prepGuide && (
              <>
                <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <School /> AI preparation guide
                </Typography>
                {prepGuide.preparationGuide?.commonQuestions && (
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <Description /> Common questions
                    </Typography>
                    <List dense>
                      {prepGuide.preparationGuide.commonQuestions.slice(0, 5).map((q: string, idx: number) => (
                        <ListItem key={idx}>
                          <ListItemText primary={q} />
                        </ListItem>
                      ))}
                    </List>
                  </Box>
                )}
                {prepGuide.preparationGuide?.practiceProblems && (
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <School /> Practice problems
                    </Typography>
                    <List dense>
                      {prepGuide.preparationGuide.practiceProblems.slice(0, 5).map((p: string, idx: number) => (
                        <ListItem key={idx}>
                          <ListItemText primary={p} />
                        </ListItem>
                      ))}
                    </List>
                  </Box>
                )}
                {prepGuide.preparationGuide?.topicsToReview && (
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" gutterBottom>
                      Topics to review
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                      {prepGuide.preparationGuide.topicsToReview?.map((t: string, idx: number) => (
                        <Chip key={idx} label={t} size="small" />
                      ))}
                    </Box>
                  </Box>
                )}
                {prepGuide.preparationGuide?.lastMinuteTips && (
                  <Paper variant="outlined" sx={{ p: 2, bgcolor: 'primary.light', color: 'primary.contrastText' }}>
                    <Typography variant="subtitle2" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Lightbulb /> Last minute tips
                    </Typography>
                    <List dense sx={{ color: 'inherit' }}>
                      {prepGuide.preparationGuide.lastMinuteTips?.map((tip: string, idx: number) => (
                        <ListItem key={idx} sx={{ py: 0.5 }}>
                          <ListItemText primary={tip} primaryTypographyProps={{ sx: { color: 'inherit' } }} />
                        </ListItem>
                      ))}
                    </List>
                  </Paper>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}

      {!selectedCompany && filteredPlacements.length > 0 && (
        <Alert severity="info">Select a company from the dropdown to see interview experiences and get an AI prep guide.</Alert>
      )}
    </Box>
  );
};

export default InterviewPrep;
