/**
 * Grant Tracker Page
 * Faculty can track funding opportunities by research area
 */

import React, { useState } from 'react';
import {
  Box, Typography, Card, CardContent, Button, Paper, Alert,
  CircularProgress, TextField, List, ListItem, ListItemText, Chip, Link
} from '@mui/material';
import { Science, CalendarToday, AttachMoney } from '@mui/icons-material';
import { mcpAPI } from '../services/api';

const GrantTracker: React.FC = () => {
  const [researchArea, setResearchArea] = useState('Machine Learning');
  const [grants, setGrants] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const handleSearch = async () => {
    setLoading(true);
    setGrants([]);
    setSearched(true);
    try {
      const res = await mcpAPI.trackGrantOpportunities(researchArea);
      setGrants(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error(e);
      setGrants([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Grant Opportunity Tracker
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Find funding opportunities matching your research area
      </Typography>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
            <TextField
              label="Research Area"
              value={researchArea}
              onChange={(e) => setResearchArea(e.target.value)}
              placeholder="e.g. Machine Learning, Quantum Computing"
              size="small"
              sx={{ minWidth: 260 }}
            />
            <Button
              variant="contained"
              startIcon={loading ? <CircularProgress size={20} /> : <Science />}
              onClick={handleSearch}
              disabled={loading}
            >
              {loading ? 'Searching...' : 'Search Grants'}
            </Button>
          </Box>
        </CardContent>
      </Card>

      {searched && !loading && grants.length === 0 && (
        <Alert severity="info">
          No upcoming grants found for &quot;{researchArea}&quot;. Try another research area or add grants via seed data.
        </Alert>
      )}

      {grants.length > 0 && (
        <Typography variant="h6" gutterBottom>
          {grants.length} grant(s) found
        </Typography>
      )}

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {grants.map((grant: any, idx: number) => (
          <Card key={grant._id || idx}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                {grant.title}
              </Typography>
              {grant.fundingAgency && (
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  {grant.fundingAgency}
                </Typography>
              )}
              {grant.grantType && (
                <Chip size="small" label={grant.grantType} sx={{ mr: 1, mb: 1 }} />
              )}
              {grant.amount && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
                  <AttachMoney fontSize="small" color="action" />
                  <Typography variant="body2">
                    {grant.amount.min != null || grant.amount.max != null
                      ? `${grant.amount.min ?? '?'} - ${grant.amount.max ?? '?'} ${grant.amount.currency || 'USD'}`
                      : grant.amount.currency || '—'}
                  </Typography>
                </Box>
              )}
              {grant.deadline && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
                  <CalendarToday fontSize="small" color="action" />
                  <Typography variant="body2">
                    Deadline: {new Date(grant.deadline).toLocaleDateString()}
                  </Typography>
                </Box>
              )}
              {grant.description && (
                <Typography variant="body2" sx={{ mt: 1 }}>{grant.description}</Typography>
              )}
              {grant.applicationUrl && (
                <Link href={grant.applicationUrl} target="_blank" rel="noopener" sx={{ mt: 1, display: 'inline-block' }}>
                  Apply here
                </Link>
              )}
            </CardContent>
          </Card>
        ))}
      </Box>
    </Box>
  );
};

export default GrantTracker;
