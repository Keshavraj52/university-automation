/**
 * Admin Analytics Page
 * Institutional analytics, compliance reports, department performance, resource allocation
 */

import React, { useState } from 'react';
import {
  Box, Typography, Card, CardContent, Button, Paper, Alert,
  CircularProgress, FormControl, InputLabel, Select, MenuItem, TextField,
  Tabs, Tab, Chip, Table, TableBody, TableCell, TableHead, TableRow
} from '@mui/material';
import { Insights, Assessment, Business, AccountBalance } from '@mui/icons-material';
import { mcpAPI } from '../services/api';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel({ children, value, index }: TabPanelProps) {
  return (
    <div role="tabpanel" hidden={value !== index}>
      {value === index && <Box sx={{ py: 2 }}>{children}</Box>}
    </div>
  );
}

const AdminAnalytics: React.FC = () => {
  const [tab, setTab] = useState(0);
  const [loading, setLoading] = useState(false);
  const [institutionalData, setInstitutionalData] = useState<any>(null);
  const [complianceData, setComplianceData] = useState<any>(null);
  const [deptPerformance, setDeptPerformance] = useState<any>(null);
  const [resourceData, setResourceData] = useState<any>(null);

  const [complianceBody, setComplianceBody] = useState('NAAC');
  const [selectedDept, setSelectedDept] = useState('Computer Science');
  const [timePeriod, setTimePeriod] = useState({
    start: new Date(new Date().setFullYear(new Date().getFullYear() - 1)).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0],
  });

  const loadInstitutionalAnalytics = async () => {
    setLoading(true);
    try {
      const res = await mcpAPI.getInstitutionalAnalytics(
        ['students', 'placements', 'performance'],
        { start: timePeriod.start, end: timePeriod.end }
      );
      setInstitutionalData(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadComplianceReports = async () => {
    setLoading(true);
    try {
      const res = await mcpAPI.generateComplianceReports(complianceBody);
      setComplianceData(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadDepartmentPerformance = async () => {
    setLoading(true);
    try {
      const res = await mcpAPI.analyzeDepartmentPerformance(selectedDept);
      setDeptPerformance(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadResourceAllocation = async () => {
    setLoading(true);
    try {
      const res = await mcpAPI.resourceAllocationOptimization(undefined, timePeriod);
      setResourceData(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Admin Analytics
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
        Institutional analytics, compliance, department performance, and resource allocation
      </Typography>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tab icon={<Insights />} iconPosition="start" label="Institutional" />
        <Tab icon={<Assessment />} iconPosition="start" label="Compliance" />
        <Tab icon={<Business />} iconPosition="start" label="Department" />
        <Tab icon={<AccountBalance />} iconPosition="start" label="Resource Allocation" />
      </Tabs>

      {/* Institutional Analytics */}
      <TabPanel value={tab} index={0}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 2 }}>
          <TextField
            label="Start Date"
            type="date"
            value={timePeriod.start}
            onChange={(e) => setTimePeriod({ ...timePeriod, start: e.target.value })}
            InputLabelProps={{ shrink: true }}
            size="small"
          />
          <TextField
            label="End Date"
            type="date"
            value={timePeriod.end}
            onChange={(e) => setTimePeriod({ ...timePeriod, end: e.target.value })}
            InputLabelProps={{ shrink: true }}
            size="small"
          />
          <Button
            variant="contained"
            startIcon={loading ? <CircularProgress size={20} /> : <Insights />}
            onClick={loadInstitutionalAnalytics}
            disabled={loading}
          >
            Load Analytics
          </Button>
        </Box>
        {institutionalData && (
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Institutional Overview</Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                <Paper sx={{ p: 2, minWidth: 140, textAlign: 'center', bgcolor: 'primary.light', color: 'primary.contrastText' }}>
                  <Typography variant="h4">{institutionalData.totalStudents ?? 0}</Typography>
                  <Typography variant="body2">Students</Typography>
                </Paper>
                <Paper sx={{ p: 2, minWidth: 140, textAlign: 'center', bgcolor: 'grey.100' }}>
                  <Typography variant="h4">{institutionalData.totalFaculty ?? 0}</Typography>
                  <Typography variant="body2">Faculty</Typography>
                </Paper>
                <Paper sx={{ p: 2, minWidth: 140, textAlign: 'center', bgcolor: 'success.light', color: 'success.contrastText' }}>
                  <Typography variant="h4">{institutionalData.totalPlacements ?? 0}</Typography>
                  <Typography variant="body2">Placements</Typography>
                </Paper>
                <Paper sx={{ p: 2, minWidth: 140, textAlign: 'center', bgcolor: 'grey.100' }}>
                  <Typography variant="h4">{institutionalData.placementRate?.toFixed(1) ?? 0}%</Typography>
                  <Typography variant="body2">Placement Rate</Typography>
                </Paper>
                <Paper sx={{ p: 2, minWidth: 140, textAlign: 'center', bgcolor: 'grey.100' }}>
                  <Typography variant="h4">{institutionalData.averageCGPA?.toFixed(2) ?? '-'}</Typography>
                  <Typography variant="body2">Avg CGPA</Typography>
                </Paper>
              </Box>
              {institutionalData.departmentStats && Object.keys(institutionalData.departmentStats).length > 0 && (
                <Box sx={{ mt: 3 }}>
                  <Typography variant="subtitle1" gutterBottom>By Department</Typography>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Department</TableCell>
                        <TableCell align="right">Students</TableCell>
                        <TableCell align="right">Placements</TableCell>
                        <TableCell align="right">Rate %</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {Object.entries(institutionalData.departmentStats).map(([dept, stats]: [string, any]) => (
                        <TableRow key={dept}>
                          <TableCell>{dept}</TableCell>
                          <TableCell align="right">{stats.students}</TableCell>
                          <TableCell align="right">{stats.placements}</TableCell>
                          <TableCell align="right">{stats.placementRate?.toFixed(1)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Box>
              )}
            </CardContent>
          </Card>
        )}
      </TabPanel>

      {/* Compliance Reports */}
      <TabPanel value={tab} index={1}>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', mb: 2 }}>
          <FormControl size="small" sx={{ minWidth: 180 }}>
            <InputLabel>Accreditation Body</InputLabel>
            <Select value={complianceBody} onChange={(e) => setComplianceBody(e.target.value)} label="Accreditation Body">
              <MenuItem value="NAAC">NAAC</MenuItem>
              <MenuItem value="NBA">NBA</MenuItem>
              <MenuItem value="AICTE">AICTE</MenuItem>
            </Select>
          </FormControl>
          <Button
            variant="contained"
            startIcon={loading ? <CircularProgress size={20} /> : <Assessment />}
            onClick={loadComplianceReports}
            disabled={loading}
          >
            Generate Report
          </Button>
        </Box>
        {complianceData && (
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Compliance Report — {complianceData.accreditationBody}</Typography>
              <Typography variant="body2" color="text.secondary">Generated: {new Date(complianceData.generatedAt).toLocaleString()}</Typography>
              {complianceData.institutionalData && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle2">Institutional Data</Typography>
                  <Typography variant="body2">Students: {complianceData.institutionalData.totalStudents}, Faculty: {complianceData.institutionalData.totalFaculty}</Typography>
                  <Typography variant="body2">Departments: {complianceData.institutionalData.departments?.join(', ')}</Typography>
                </Box>
              )}
              {complianceData.placementData && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle2">Placement Data</Typography>
                  <Typography variant="body2">Total Placements: {complianceData.placementData.totalPlacements}</Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        )}
      </TabPanel>

      {/* Department Performance */}
      <TabPanel value={tab} index={2}>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', mb: 2 }}>
          <FormControl size="small" sx={{ minWidth: 200 }}>
            <InputLabel>Department</InputLabel>
            <Select value={selectedDept} onChange={(e) => setSelectedDept(e.target.value)} label="Department">
              <MenuItem value="Computer Science">Computer Science</MenuItem>
              <MenuItem value="Information Technology">Information Technology</MenuItem>
              <MenuItem value="Electronics">Electronics</MenuItem>
              <MenuItem value="Mechanical">Mechanical</MenuItem>
            </Select>
          </FormControl>
          <Button
            variant="contained"
            startIcon={loading ? <CircularProgress size={20} /> : <Business />}
            onClick={loadDepartmentPerformance}
            disabled={loading}
          >
            Analyze
          </Button>
        </Box>
        {deptPerformance && (
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>{deptPerformance.department} — Performance</Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                <Paper sx={{ p: 2, minWidth: 120, textAlign: 'center', bgcolor: 'grey.100' }}>
                  <Typography variant="h5">{deptPerformance.totalStudents}</Typography>
                  <Typography variant="caption">Students</Typography>
                </Paper>
                <Paper sx={{ p: 2, minWidth: 120, textAlign: 'center', bgcolor: 'grey.100' }}>
                  <Typography variant="h5">{deptPerformance.placements}</Typography>
                  <Typography variant="caption">Placements</Typography>
                </Paper>
                <Paper sx={{ p: 2, minWidth: 120, textAlign: 'center', bgcolor: 'grey.100' }}>
                  <Typography variant="h5">{deptPerformance.averageCGPA?.toFixed(2)}</Typography>
                  <Typography variant="caption">Avg CGPA</Typography>
                </Paper>
              </Box>
              {deptPerformance.topCompanies && Object.keys(deptPerformance.topCompanies).length > 0 && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>Top Companies</Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    {Object.entries(deptPerformance.topCompanies).map(([company, count]: [string, unknown]) => (
                      <Chip key={company} label={`${company}: ${count}`} size="small" />
                    ))}
                  </Box>
                </Box>
              )}
            </CardContent>
          </Card>
        )}
      </TabPanel>

      {/* Resource Allocation */}
      <TabPanel value={tab} index={3}>
        <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
          <Button
            variant="contained"
            startIcon={loading ? <CircularProgress size={20} /> : <AccountBalance />}
            onClick={loadResourceAllocation}
            disabled={loading}
          >
            Get Recommendations
          </Button>
        </Box>
        {resourceData && (
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Resource Allocation Recommendations</Typography>
              {resourceData.summary && (
                <Alert severity="info" sx={{ mb: 2 }}>
                  Total Students: {resourceData.summary.totalStudents} | Placements: {resourceData.summary.totalPlacements} |
                  Overall Placement Rate: {resourceData.summary.overallPlacementRate}%
                </Alert>
              )}
              {resourceData.recommendations && resourceData.recommendations.length > 0 && (
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Department</TableCell>
                      <TableCell align="right">Students</TableCell>
                      <TableCell align="right">Placements</TableCell>
                      <TableCell align="right">Rate %</TableCell>
                      <TableCell align="right">Avg CGPA</TableCell>
                      <TableCell>Priority</TableCell>
                      <TableCell>Suggested Focus</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {resourceData.recommendations.map((rec: any, idx: number) => (
                      <TableRow key={idx}>
                        <TableCell>{rec.department}</TableCell>
                        <TableCell align="right">{rec.studentCount}</TableCell>
                        <TableCell align="right">{rec.placementCount}</TableCell>
                        <TableCell align="right">{rec.placementRate}</TableCell>
                        <TableCell align="right">{rec.averageCGPA}</TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            label={rec.priority}
                            color={rec.priority === 'high' ? 'error' : rec.priority === 'medium' ? 'warning' : 'success'}
                          />
                        </TableCell>
                        <TableCell>{rec.suggestedFocus}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
              {resourceData.note && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>{resourceData.note}</Typography>
              )}
            </CardContent>
          </Card>
        )}
      </TabPanel>
    </Box>
  );
};

export default AdminAnalytics;
