/**
 * Company Fit Analysis Page
 * Companies in a dropdown; on select, show detailed analysis + what to prepare (from interview data).
 */

import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Paper,
  LinearProgress,
  Alert,
  CircularProgress,
  Chip,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  List,
  ListItem,
  ListItemText,
} from '@mui/material';
import { CheckCircle, Cancel, Description, School, Lightbulb, MenuBook } from '@mui/icons-material';
import { placementsAPI, type PlacementWithMatch, type CompanyFitAnalysisResponse, type InterviewExperienceType } from '../services/api';
import PageHeader from '../components/PageHeader';

const CompanyFitAnalysis: React.FC = () => {
  const [placements, setPlacements] = useState<PlacementWithMatch[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [fitAnalysis, setFitAnalysis] = useState<CompanyFitAnalysisResponse | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const selectedPlacement = placements.find((p) => p._id === selectedId);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await placementsAPI.getMatchScores();
        setPlacements(response.data || []);
        setSelectedId((prev) => (prev && response.data?.some((p: PlacementWithMatch) => p._id === prev) ? prev : ''));
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Failed to load match scores');
        setPlacements([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (!selectedId || !selectedPlacement) {
      setFitAnalysis(null);
      return;
    }
    let cancelled = false;
    setAnalyzing(true);
    setFitAnalysis(null);
    placementsAPI
      .getFitAnalysis(selectedId)
      .then((res) => {
        if (!cancelled && res.data) setFitAnalysis(res.data);
      })
      .catch(() => {
        if (!cancelled) setFitAnalysis(null);
      })
      .finally(() => {
        if (!cancelled) setAnalyzing(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId, selectedPlacement?._id]);

  const getMatchColor = (score: number) => {
    if (score >= 70) return 'success';
    if (score >= 40) return 'warning';
    return 'error';
  };

  const experiences = fitAnalysis?.interviewExperiences ?? [];
  const tipsSet = new Set<string>();
  const roundTypesSet = new Set<string>();
  const resourcesSet = new Set<string>();
  experiences.forEach((exp: InterviewExperienceType) => {
    if (exp.tipsAndLearnings?.trim()) tipsSet.add(exp.tipsAndLearnings.trim());
    if (exp.roundsDetail) {
      exp.roundsDetail.split('||').forEach((part: string) => {
        const m = part.match(/Round \d+ \(([^)]+)\)/);
        if (m) roundTypesSet.add(m[1].trim());
      });
    }
    exp.preparationResources?.forEach((r) => r?.trim() && resourcesSet.add(r.trim()));
  });
  const tipsList = Array.from(tipsSet).slice(0, 15);
  const roundTypesList = Array.from(roundTypesSet).slice(0, 12);
  const resourcesList = Array.from(resourcesSet).slice(0, 15);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 320 }}>
        <CircularProgress />
        <Typography sx={{ mt: 2 }}>Loading companies and match scores…</Typography>
      </Box>
    );
  }

  return (
    <Box>
      <PageHeader
        title="Company Fit Analysis"
        subtitle="Select a company to see your match, job details, and what to prepare based on real interview experiences."
      />

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <FormControl fullWidth sx={{ mb: 3 }} size="medium">
        <InputLabel id="company-fit-select-label">Select company</InputLabel>
        <Select
          labelId="company-fit-select-label"
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          label="Select company"
          displayEmpty
        >
          <MenuItem value="">
            <em>Choose a company…</em>
          </MenuItem>
          {placements.map((p) => (
            <MenuItem key={p._id} value={p._id}>
              {p.companyName} – {p.role} ({p.matchPercent ?? 0}% match)
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      {placements.length === 0 && !error && (
        <Alert severity="info">No placement drives found. Complete your profile for better match scores.</Alert>
      )}

      {selectedPlacement && (
        <Card>
          <CardContent>
            {/* Header: company + match */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2, mb: 2 }}>
              <Box>
                <Typography variant="h6">{selectedPlacement.companyName}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {selectedPlacement.role} · {selectedPlacement.package} · {selectedPlacement.location || '—'}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="h5" fontWeight="bold" color={`${getMatchColor(fitAnalysis?.matchPercent ?? selectedPlacement.matchPercent ?? 0)}.main`}>
                  {fitAnalysis?.matchPercent ?? selectedPlacement.matchPercent ?? 0}% match
                </Typography>
                {(fitAnalysis?.matchPercent ?? selectedPlacement.matchPercent ?? 0) >= 50 ? (
                  <CheckCircle color="success" />
                ) : (
                  <Cancel color="error" />
                )}
              </Box>
            </Box>

            <LinearProgress
              variant="determinate"
              value={fitAnalysis?.matchPercent ?? selectedPlacement.matchPercent ?? 0}
              sx={{ height: 10, borderRadius: 1, mb: 3 }}
              color={getMatchColor(fitAnalysis?.matchPercent ?? selectedPlacement.matchPercent ?? 0) as 'success' | 'warning' | 'error'}
            />

            {analyzing && (
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 4 }}>
                <CircularProgress size={40} />
                <Typography variant="body1" sx={{ mt: 2 }}>Analyzing…</Typography>
                <Typography variant="body2" color="text.secondary">Preparing skills, resources & resume suggestions</Typography>
              </Box>
            )}

            {!analyzing && fitAnalysis && (
              <>
                {/* Skills: You have / You need */}
                <Grid container spacing={2} sx={{ mb: 3 }}>
                  {fitAnalysis.skillsYouHave.length > 0 && (
                    <Grid item xs={12} sm={6}>
                      <Typography variant="subtitle2" color="success.main" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <CheckCircle fontSize="small" /> You have
                      </Typography>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {fitAnalysis.skillsYouHave.map((s, i) => (
                          <Chip key={i} label={s} size="small" color="success" variant="outlined" />
                        ))}
                      </Box>
                    </Grid>
                  )}
                  {fitAnalysis.skillsYouNeed.length > 0 && (
                    <Grid item xs={12} sm={6}>
                      <Typography variant="subtitle2" color="warning.main" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <Cancel fontSize="small" /> You need
                      </Typography>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {fitAnalysis.skillsYouNeed.map((s, i) => (
                          <Chip key={i} label={s} size="small" color="warning" variant="outlined" />
                        ))}
                      </Box>
                    </Grid>
                  )}
                </Grid>

                {/* Job description */}
                {selectedPlacement.jobDescription && (
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="subtitle1" fontWeight="bold" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <Description /> Job description
                    </Typography>
                    <Paper variant="outlined" sx={{ p: 2, bgcolor: 'grey.50', whiteSpace: 'pre-wrap' }}>
                      <Typography variant="body2">{selectedPlacement.jobDescription}</Typography>
                    </Paper>
                  </Box>
                )}

                {/* Resume edit suggestions */}
                {fitAnalysis.resumeSuggestions.length > 0 && (
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Lightbulb /> Resume edit suggestions
                    </Typography>
                    <List dense disablePadding>
                      {fitAnalysis.resumeSuggestions.map((s, i) => (
                        <ListItem key={i} sx={{ py: 0.25, display: 'list-item', listStyleType: '"– "' }}>
                          <ListItemText primary={s} primaryTypographyProps={{ variant: 'body2' }} />
                        </ListItem>
                      ))}
                    </List>
                  </Box>
                )}

                {/* Previous year interview experiences */}
                <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <School /> Previous year interview experiences
                </Typography>
                {experiences.length === 0 && (
                  <Alert severity="info">No interview experiences in our database for this company yet.</Alert>
                )}
                {experiences.length > 0 && (
                  <Grid container spacing={2} sx={{ mb: 3 }}>
                    {roundTypesList.length > 0 && (
                      <Grid item xs={12} md={4}>
                        <Typography variant="subtitle2" color="primary" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <MenuBook fontSize="small" /> Common round types
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                          {roundTypesList.map((r, i) => (
                            <Chip key={i} label={r} size="small" variant="outlined" />
                          ))}
                        </Box>
                      </Grid>
                    )}
                    {tipsList.length > 0 && (
                      <Grid item xs={12} md={4}>
                        <Typography variant="subtitle2" color="primary" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <Lightbulb fontSize="small" /> Tips from candidates
                        </Typography>
                        <List dense disablePadding>
                          {tipsList.slice(0, 8).map((tip, i) => (
                            <ListItem key={i} sx={{ py: 0.25, display: 'list-item', listStyleType: '"– "' }}>
                              <ListItemText primary={tip} primaryTypographyProps={{ variant: 'body2' }} />
                            </ListItem>
                          ))}
                        </List>
                      </Grid>
                    )}
                    {resourcesList.length > 0 && (
                      <Grid item xs={12} md={4}>
                        <Typography variant="subtitle2" color="primary" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <MenuBook fontSize="small" /> From experiences
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                          {resourcesList.map((r, i) => (
                            <Chip key={i} label={r} size="small" variant="outlined" />
                          ))}
                        </Box>
                      </Grid>
                    )}
                  </Grid>
                )}

                {/* Resources to prepare (YouTube, books, other) */}
                <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <MenuBook /> Resources to prepare
                </Typography>
                <Grid container spacing={2}>
                  {fitAnalysis.resources.youtubeChannels.length > 0 && (
                    <Grid item xs={12} md={4}>
                      <Typography variant="subtitle2" color="primary" gutterBottom>YouTube channels</Typography>
                      <List dense disablePadding>
                        {fitAnalysis.resources.youtubeChannels.map((ch, i) => (
                          <ListItem key={i} sx={{ py: 0.5, flexDirection: 'column', alignItems: 'flex-start' }}>
                            <Typography variant="body2" fontWeight="medium">{ch.name}</Typography>
                            {ch.description && <Typography variant="caption" color="text.secondary">{ch.description}</Typography>}
                          </ListItem>
                        ))}
                      </List>
                    </Grid>
                  )}
                  {fitAnalysis.resources.books.length > 0 && (
                    <Grid item xs={12} md={4}>
                      <Typography variant="subtitle2" color="primary" gutterBottom>Books</Typography>
                      <List dense disablePadding>
                        {fitAnalysis.resources.books.map((b, i) => (
                          <ListItem key={i} sx={{ py: 0.5, flexDirection: 'column', alignItems: 'flex-start' }}>
                            <Typography variant="body2" fontWeight="medium">{b.title}{b.author ? ` – ${b.author}` : ''}</Typography>
                            {b.why && <Typography variant="caption" color="text.secondary">{b.why}</Typography>}
                          </ListItem>
                        ))}
                      </List>
                    </Grid>
                  )}
                  {fitAnalysis.resources.other.length > 0 && (
                    <Grid item xs={12} md={4}>
                      <Typography variant="subtitle2" color="primary" gutterBottom>Other resources</Typography>
                      <List dense disablePadding>
                        {fitAnalysis.resources.other.map((r, i) => (
                          <ListItem key={i} sx={{ py: 0.5, flexDirection: 'column', alignItems: 'flex-start' }}>
                            <Typography variant="body2" fontWeight="medium">{r.name}{r.type ? ` (${r.type})` : ''}</Typography>
                            {r.why && <Typography variant="caption" color="text.secondary">{r.why}</Typography>}
                          </ListItem>
                        ))}
                      </List>
                    </Grid>
                  )}
                </Grid>
                {fitAnalysis.resources.youtubeChannels.length === 0 && fitAnalysis.resources.books.length === 0 && fitAnalysis.resources.other.length === 0 && (
                  <Typography variant="body2" color="text.secondary">No additional resources suggested for this role.</Typography>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}

      {!selectedId && placements.length > 0 && (
        <Alert severity="info">Select a company from the dropdown to see detailed analysis and what to prepare.</Alert>
      )}
    </Box>
  );
};

export default CompanyFitAnalysis;
