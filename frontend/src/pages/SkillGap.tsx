/**
 * Skill Gap Analysis Page
 * Industry requirements, what you have (from profile/projects), what you're missing, and roadmap (roadmaps.sh style).
 */

import React, { useState } from 'react';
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
  Grid,
} from '@mui/material';
import {
  TrendingUp,
  School,
  CheckCircle,
  Cancel,
  ExpandMore,
  Timeline,
  Work,
  Code,
  MenuBook,
} from '@mui/icons-material';
import { useAuth } from '../hooks/useAuth';
import { mcpAPI } from '../services/api';
import PageHeader from '../components/PageHeader';

const TARGET_ROLES = [
  'Software Engineer',
  'Data Scientist',
  'Product Manager',
  'ML Engineer',
  'Full Stack Developer',
  'Backend Developer',
  'Frontend Developer',
  'DevOps Engineer',
];

interface RoadmapPhase {
  name: string;
  description?: string;
  items: string[];
}

interface WhatYouHave {
  skills: string[];
  fromProjects: string[];
  fromExperience: string[];
}

interface SkillGapResponse {
  targetRole: string;
  industryRequirements?: string[];
  whatYouHave?: WhatYouHave;
  whatYouAreMissing?: string[];
  skillsToImprove?: string[];
  strongSkills?: string[];
  roadmap?: { phases: RoadmapPhase[] };
  estimatedTime?: string;
  priorityOrder?: string[];
  missingSkills?: string[];
  learningPath?: string[];
}

const SkillGap: React.FC = () => {
  const { user } = useAuth();
  const [targetRole, setTargetRole] = useState('');
  const [data, setData] = useState<SkillGapResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runAnalysis = async () => {
    if (!targetRole) return;
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const res = await mcpAPI.getSkillRecommendations(user?._id, targetRole);
      setData(res.data as SkillGapResponse);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Analysis failed');
    } finally {
      setLoading(false);
    }
  };

  const industryReqs = data?.industryRequirements ?? [];
  const whatYouHave = data?.whatYouHave ?? { skills: [], fromProjects: [], fromExperience: [] };
  const missing = data?.whatYouAreMissing ?? data?.missingSkills ?? [];
  const toImprove = data?.skillsToImprove ?? [];
  const strong = data?.strongSkills ?? [];
  const phases = data?.roadmap?.phases ?? [];
  const hasWhatYouHave =
    whatYouHave.skills.length > 0 ||
    whatYouHave.fromProjects.length > 0 ||
    whatYouHave.fromExperience.length > 0;

  return (
    <Box>
      <PageHeader
        title="Skill Gap Analysis"
        subtitle="Identify industry requirements, what you've done (from profile & projects), what you're missing, and get a step-by-step roadmap for your target role."
      />

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <FormControl fullWidth sx={{ mb: 2 }} size="medium">
        <InputLabel id="skill-gap-select-label">Select role</InputLabel>
        <Select
          labelId="skill-gap-select-label"
          value={targetRole}
          onChange={(e) => setTargetRole(e.target.value)}
          label="Select role"
          displayEmpty
        >
          <MenuItem value="">
            <em>Choose a role…</em>
          </MenuItem>
          {TARGET_ROLES.map((r) => (
            <MenuItem key={r} value={r}>{r}</MenuItem>
          ))}
        </Select>
      </FormControl>
      <Button
        variant="contained"
        fullWidth
        sx={{ mb: 3 }}
        size="medium"
        startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <TrendingUp />}
        onClick={runAnalysis}
        disabled={loading || !targetRole}
      >
        {loading ? 'Analyzing…' : 'Get Skill Gap Analysis'}
      </Button>

      {!targetRole && (
        <Alert severity="info">Select a role from the dropdown to run your skill gap analysis.</Alert>
      )}

      {targetRole && !data && !loading && (
        <Paper sx={{ p: 4, textAlign: 'center', bgcolor: 'grey.50' }}>
          <Typography variant="body1" color="text.secondary">
            Click <strong>Get Skill Gap Analysis</strong> to see industry requirements, what you have
            (from your profile & projects), what you're missing, and a full learning roadmap.
          </Typography>
        </Paper>
      )}

      {data && (
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 3 }}>{data.targetRole} – Skill gap analysis</Typography>

            {/* Industry requirements */}
            <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
              <MenuBook /> Industry requirements
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              What the industry typically expects for this role
            </Typography>
            {industryReqs.length > 0 ? (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mb: 3 }}>
                {industryReqs.map((s, i) => (
                  <Chip key={i} label={s} size="small" variant="outlined" color="primary" />
                ))}
              </Box>
            ) : (
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>No data</Typography>
            )}

            {/* What you have */}
            <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
              <CheckCircle /> What you have (from profile & resume)
            </Typography>
            {hasWhatYouHave ? (
              <Grid container spacing={2} sx={{ mb: 3 }}>
                {whatYouHave.skills.length > 0 && (
                  <Grid item xs={12} sm={4}>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>Skills</Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {whatYouHave.skills.map((s, i) => (
                        <Chip key={i} label={s} size="small" color="success" variant="outlined" />
                      ))}
                    </Box>
                  </Grid>
                )}
                {whatYouHave.fromProjects.length > 0 && (
                  <Grid item xs={12} sm={4}>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Code fontSize="small" /> From projects
                    </Typography>
                    <List dense disablePadding>
                      {whatYouHave.fromProjects.slice(0, 6).map((p, i) => (
                        <ListItem key={i} sx={{ py: 0.25, display: 'list-item', listStyleType: '"– "' }}>
                          <ListItemText primary={p} primaryTypographyProps={{ variant: 'body2' }} />
                        </ListItem>
                      ))}
                    </List>
                  </Grid>
                )}
                {whatYouHave.fromExperience.length > 0 && (
                  <Grid item xs={12} sm={4}>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Work fontSize="small" /> From experience
                    </Typography>
                    <List dense disablePadding>
                      {whatYouHave.fromExperience.slice(0, 6).map((e, i) => (
                        <ListItem key={i} sx={{ py: 0.25, display: 'list-item', listStyleType: '"– "' }}>
                          <ListItemText primary={e} primaryTypographyProps={{ variant: 'body2' }} />
                        </ListItem>
                      ))}
                    </List>
                  </Grid>
                )}
              </Grid>
            ) : (
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Complete your profile (skills, projects, internships) for a better analysis.
              </Typography>
            )}

            {/* Gaps & strengths */}
            <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
              <Cancel /> Gaps & strengths
            </Typography>
            <Grid container spacing={2} sx={{ mb: 3 }}>
              {missing.length > 0 && (
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle2" color="error.main" gutterBottom>What you're missing</Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {missing.map((s, i) => (
                      <Chip key={i} label={s} size="small" color="error" variant="outlined" />
                    ))}
                  </Box>
                </Grid>
              )}
              {strong.length > 0 && (
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle2" color="success.main" gutterBottom>Strong skills</Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {strong.map((s, i) => (
                      <Chip key={i} label={s} size="small" color="success" variant="outlined" />
                    ))}
                  </Box>
                </Grid>
              )}
              {toImprove.length > 0 && (
                <Grid item xs={12}>
                  <Typography variant="subtitle2" color="warning.main" gutterBottom>Skills to improve</Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {toImprove.map((s, i) => (
                      <Chip key={i} label={s} size="small" color="warning" variant="outlined" />
                    ))}
                  </Box>
                </Grid>
              )}
            </Grid>
            {data.estimatedTime && (
              <Alert severity="info" sx={{ mb: 3 }}>Estimated time to bridge gaps: {data.estimatedTime}</Alert>
            )}

            {/* Roadmap */}
            <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
              <Timeline /> Learning roadmap
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Step-by-step path for {data.targetRole} (like roadmaps.sh)
            </Typography>
            {phases.length > 0 ? (
              <Box sx={{ mb: 3 }}>
                {phases.map((phase, idx) => (
                  <Accordion key={idx} defaultExpanded={idx === 0} disableGutters elevation={0} sx={{ border: '1px solid', borderColor: 'divider', '&:not(:last-child)': { mb: 1 } }}>
                    <AccordionSummary expandIcon={<ExpandMore />}>
                      <Typography fontWeight="medium">
                        {idx + 1}. {phase.name}
                      </Typography>
                      {phase.description && (
                        <Typography variant="body2" color="text.secondary" sx={{ ml: 1 }}>
                          — {phase.description}
                        </Typography>
                      )}
                    </AccordionSummary>
                    <AccordionDetails>
                      <List dense disablePadding>
                        {(phase.items || []).map((item, i) => (
                          <ListItem key={i} sx={{ py: 0.25 }}>
                            <ListItemText primary={item} primaryTypographyProps={{ variant: 'body2' }} />
                          </ListItem>
                        ))}
                      </List>
                    </AccordionDetails>
                  </Accordion>
                ))}
              </Box>
            ) : (
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>No roadmap phases returned.</Typography>
            )}

            {/* Priority order */}
            {(data.priorityOrder?.length ?? 0) > 0 && (
              <>
                <Typography variant="subtitle1" fontWeight="bold" gutterBottom>Priority order (what to learn first)</Typography>
                <List dense>
                  {data.priorityOrder!.map((item, i) => (
                    <ListItem key={i}>
                      <ListItemText primary={`${i + 1}. ${item}`} primaryTypographyProps={{ variant: 'body2' }} />
                    </ListItem>
                  ))}
                </List>
              </>
            )}
          </CardContent>
        </Card>
      )}
    </Box>
  );
};

export default SkillGap;
