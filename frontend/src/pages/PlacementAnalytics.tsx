/**
 * Placement Analytics Page
 * Comprehensive analytics dashboard for placement officers and admins
 */

import React, { useState } from 'react';
import {
  Box, Typography, Card, CardContent, Button, Paper, Alert,
  CircularProgress, FormControl, InputLabel, Select, MenuItem, TextField, Chip
} from '@mui/material';
import { Insights, Download } from '@mui/icons-material';
import { mcpAPI } from '../services/api';

const PlacementAnalytics: React.FC = () => {
  const [department, setDepartment] = useState('');
  const [timePeriod, setTimePeriod] = useState({
    start: new Date(new Date().setMonth(new Date().getMonth() - 6)).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0],
  });
  const [loading, setLoading] = useState(false);
  const [pipelineData, setPipelineData] = useState<any>(null);
  const [reportData, setReportData] = useState<any>(null);

  const handleLoadPipeline = async () => {
    setLoading(true);
    try {
      const response = await mcpAPI.trackPlacementPipeline({});
      setPipelineData(response.data);
    } catch (error) {
      console.error('Error loading pipeline:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateReport = async () => {
    setLoading(true);
    try {
      const response = await mcpAPI.generatePlacementReports(
        department || undefined,
        timePeriod
      );
      setReportData(response.data);
    } catch (error) {
      console.error('Error generating report:', error);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    handleLoadPipeline();
  }, []);

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Placement Analytics
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Comprehensive analytics and reporting for placement management
      </Typography>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {/* Pipeline Statistics */}
        {pipelineData && (
          <Box>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Placement Pipeline Overview
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                  <Box sx={{ flex: { xs: '1 1 100%', md: '0 0 25%' } }}>
                    <Paper sx={{ p: 2, textAlign: 'center', bgcolor: 'primary.light', color: 'primary.contrastText' }}>
                      <Typography variant="h4">{pipelineData.stats?.total || 0}</Typography>
                      <Typography variant="body2">Total Applications</Typography>
                    </Paper>
                  </Box>
                  {pipelineData.stats?.byStatus && Object.entries(pipelineData.stats.byStatus).map(([status, count]: [string, any]) => (
                    <Box sx={{ flex: { xs: '1 1 100%', md: '0 0 22.5%' } }} key={status}>
                      <Paper sx={{ p: 2, textAlign: 'center', bgcolor: 'grey.100' }}>
                        <Typography variant="h4">{count}</Typography>
                        <Typography variant="body2" color="text.secondary">
                          {status.replace('_', ' ').toUpperCase()}
                        </Typography>
                      </Paper>
                    </Box>
                  ))}
                </Box>

                {pipelineData.applications && pipelineData.applications.length > 0 && (
                  <Box sx={{ mt: 3 }}>
                    <Typography variant="subtitle1" gutterBottom>
                      Recent Applications ({pipelineData.applications.length})
                    </Typography>
                    <Box sx={{ maxHeight: '400px', overflowY: 'auto' }}>
                      {pipelineData.applications.slice(0, 20).map((app: any, idx: number) => (
                        <Paper key={idx} sx={{ p: 2, mb: 1 }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Box>
                              <Typography variant="body1" fontWeight="bold">
                                {(app.student as any)?.profile?.name || 'Unknown'}
                              </Typography>
                              <Typography variant="body2" color="text.secondary">
                                {(app.placement as any)?.companyName || (app.company as any)?.name || 'Unknown'} - {(app.placement as any)?.role || 'N/A'}
                              </Typography>
                            </Box>
                            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                              {app.fitScore && (
                                <Typography variant="body2" color="text.secondary">
                                  Fit: {app.fitScore}%
                                </Typography>
                              )}
                              <Chip
                                label={app.status.replace('_', ' ').toUpperCase()}
                                size="small"
                                color={app.status === 'accepted' ? 'success' : app.status === 'rejected' ? 'error' : 'default'}
                              />
                            </Box>
                          </Box>
                        </Paper>
                      ))}
                    </Box>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Box>
        )}

        {/* Report Generation */}
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 3 }}>
          <Box sx={{ flex: { xs: '1 1 100%', md: '0 0 50%' } }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Generate Placement Report
              </Typography>

              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Department (Optional)</InputLabel>
                <Select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  label="Department (Optional)"
                >
                  <MenuItem value="">All Departments</MenuItem>
                  <MenuItem value="Computer Science">Computer Science</MenuItem>
                  <MenuItem value="Information Technology">Information Technology</MenuItem>
                  <MenuItem value="Electronics">Electronics</MenuItem>
                  <MenuItem value="Mechanical">Mechanical</MenuItem>
                </Select>
              </FormControl>

              <TextField
                fullWidth
                label="Start Date"
                type="date"
                value={timePeriod.start}
                onChange={(e) => setTimePeriod({ ...timePeriod, start: e.target.value })}
                InputLabelProps={{ shrink: true }}
                sx={{ mb: 2 }}
              />

              <TextField
                fullWidth
                label="End Date"
                type="date"
                value={timePeriod.end}
                onChange={(e) => setTimePeriod({ ...timePeriod, end: e.target.value })}
                InputLabelProps={{ shrink: true }}
                sx={{ mb: 2 }}
              />

              <Button
                variant="contained"
                fullWidth
                startIcon={loading ? <CircularProgress size={20} /> : <Insights />}
                onClick={handleGenerateReport}
                disabled={loading}
              >
                {loading ? 'Generating...' : 'Generate Report'}
              </Button>
            </CardContent>
          </Card>
          </Box>

        {/* Report Results */}
        {reportData && (
          <Box sx={{ flex: { xs: '1 1 100%', md: '0 0 50%' } }}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6">
                    Placement Report
                  </Typography>
                  <Button startIcon={<Download />} size="small" variant="outlined">
                    Export
                  </Button>
                </Box>

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <Box>
                    <Paper sx={{ p: 2, bgcolor: 'primary.light', color: 'primary.contrastText' }}>
                      <Typography variant="h5">{reportData.totalPlacements}</Typography>
                      <Typography variant="body2">Total Placements</Typography>
                    </Paper>
                  </Box>

                  {reportData.byCompany && (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                      {Object.entries(reportData.byCompany).map(([company, count]: [string, any]) => (
                        <Box sx={{ flex: { xs: '1 1 100%', md: '0 0 48%' } }} key={company}>
                      <Paper sx={{ p: 1.5, bgcolor: 'grey.100' }}>
                        <Typography variant="h6">{count}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {company}
                        </Typography>
                      </Paper>
                        </Box>
                      ))}
                    </Box>
                  )}

                  {reportData.averagePackage && (
                    <Box>
                      <Alert severity="info">
                        Average Package: ₹{(reportData.averagePackage / 100000).toFixed(1)} LPA
                      </Alert>
                    </Box>
                  )}

                  {reportData.topPerformers && reportData.topPerformers.length > 0 && (
                    <Box>
                      <Typography variant="subtitle2" gutterBottom>
                        Top Performers
                      </Typography>
                      {reportData.topPerformers.slice(0, 5).map((performer: any, idx: number) => (
                        <Paper key={idx} sx={{ p: 1, mb: 1 }}>
                          <Typography variant="body2">
                            {performer.name} - {performer.company} ({performer.package})
                          </Typography>
                        </Paper>
                      ))}
                    </Box>
                  )}
                </Box>
              </CardContent>
            </Card>
          </Box>
        )}
        </Box>
      </Box>
    </Box>
  );
};

export default PlacementAnalytics;
