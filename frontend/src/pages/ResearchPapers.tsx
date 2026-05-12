/**
 * Research Papers Search Page
 * Allows faculty to search research papers from Google Scholar
 */

import React, { useState } from 'react';
import {
  Box, Typography, Card, CardContent, TextField, Button, Paper,
  Chip, Link, Alert, CircularProgress
} from '@mui/material';
import { Search, Article, TrendingUp } from '@mui/icons-material';
import { mcpAPI } from '../services/api';

const ResearchPapers: React.FC = () => {
  const [query, setQuery] = useState('');
  const [yearStart, setYearStart] = useState(2020);
  const [yearEnd, setYearEnd] = useState(2024);
  const [citationsMin, setCitationsMin] = useState(0);
  const [loading, setLoading] = useState(false);
  const [papers, setPapers] = useState<any[]>([]);
  const [error, setError] = useState('');

  const handleSearch = async () => {
    if (!query.trim()) {
      setError('Please enter a search query');
      return;
    }

    setLoading(true);
    setError('');
    setPapers([]);

    try {
      const response = await mcpAPI.searchResearchPapers(
        query,
        { start: yearStart, end: yearEnd },
        citationsMin
      );
      setPapers(response.data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to search research papers');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Research Papers Search
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Search and discover research papers from Google Scholar with AI summarization
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 2, alignItems: { md: 'center' } }}>
            <Box sx={{ flex: { xs: '1 1 100%', md: '0 0 33.333%' } }}>
              <TextField
                fullWidth
                label="Search Query"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g., federated learning in healthcare"
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              />
            </Box>
            <Box sx={{ flex: { xs: '1 1 100%', md: '0 0 16.666%' } }}>
              <TextField
                fullWidth
                label="Year From"
                type="number"
                value={yearStart}
                onChange={(e) => setYearStart(parseInt(e.target.value))}
              />
            </Box>
            <Box sx={{ flex: { xs: '1 1 100%', md: '0 0 16.666%' } }}>
              <TextField
                fullWidth
                label="Year To"
                type="number"
                value={yearEnd}
                onChange={(e) => setYearEnd(parseInt(e.target.value))}
              />
            </Box>
            <Box sx={{ flex: { xs: '1 1 100%', md: '0 0 16.666%' } }}>
              <TextField
                fullWidth
                label="Min Citations"
                type="number"
                value={citationsMin}
                onChange={(e) => setCitationsMin(parseInt(e.target.value))}
              />
            </Box>
            <Box sx={{ flex: { xs: '1 1 100%', md: '0 0 16.666%' } }}>
              <Button
                variant="contained"
                fullWidth
                startIcon={loading ? <CircularProgress size={20} /> : <Search />}
                onClick={handleSearch}
                disabled={loading}
                size="large"
              >
                Search
              </Button>
            </Box>
          </Box>
        </CardContent>
      </Card>

      {papers.length > 0 && (
        <Box>
          <Typography variant="h6" gutterBottom>
            Found {papers.length} papers
          </Typography>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {papers.map((paper, idx) => (
              <Box key={idx}>
                <Paper sx={{ p: 3 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', mb: 1 }}>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="h6" gutterBottom>
                        {paper.title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        {paper.authors?.join(', ')} • {paper.publicationYear} • {paper.venue}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 1, ml: 2 }}>
                      <Chip
                        icon={<TrendingUp />}
                        label={`${paper.citations || 0} citations`}
                        size="small"
                        color="primary"
                      />
                    </Box>
                  </Box>

                  {paper.abstract && (
                    <Typography variant="body2" sx={{ mb: 2 }}>
                      {paper.abstract}
                    </Typography>
                  )}

                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1 }}>
                    {paper.keywords?.slice(0, 5).map((keyword: string, kidx: number) => (
                      <Chip key={kidx} label={keyword} size="small" variant="outlined" />
                    ))}
                  </Box>

                  <Box sx={{ display: 'flex', gap: 2 }}>
                    {paper.url && (
                      <Link href={paper.url} target="_blank" rel="noopener">
                        <Button size="small" startIcon={<Article />}>
                          View Paper
                        </Button>
                      </Link>
                    )}
                    {paper.pdfUrl && (
                      <Link href={paper.pdfUrl} target="_blank" rel="noopener">
                        <Button size="small" variant="outlined">
                          Download PDF
                        </Button>
                      </Link>
                    )}
                  </Box>
                </Paper>
              </Box>
            ))}
          </Box>
        </Box>
      )}

      {!loading && papers.length === 0 && query && (
        <Alert severity="info">
          No papers found. Try adjusting your search criteria.
        </Alert>
      )}
    </Box>
  );
};

export default ResearchPapers;
