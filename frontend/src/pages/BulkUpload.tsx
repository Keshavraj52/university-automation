/**
 * POD: Bulk upload student database (placement officer / admin)
 * CSV: email, name, enrollmentNumber, branch, cgpa, backlogs, attendance, tenthPercent, twelfthPercent
 */
import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Alert,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableRow,
  TableHead,
} from '@mui/material';
import { UploadFile, Download } from '@mui/icons-material';
import { useAuth } from '../hooks/useAuth';
import { usersAPI } from '../services/api';
import PageHeader from '../components/PageHeader';

const SAMPLE_CSV = `email,name,enrollment_number,branch,cgpa,backlogs,attendance,tenth_percent,twelfth_percent,year
student1@example.com,John Doe,ENR001,CSE,8.5,0,85,80,78,3
student2@example.com,Jane Smith,ENR002,IT,7.2,1,82,75,72,3`;

const BulkUpload: React.FC = () => {
  const { user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ message: string; created: number; updated: number; errors: Array<{ row: number; email?: string; message: string }> } | null>(null);

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await usersAPI.bulkStudents(file);
      setResult(res.data);
      setFile(null);
    } catch (err: unknown) {
      setResult({
        message: (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Upload failed',
        created: 0,
        updated: 0,
        errors: [],
      });
    } finally {
      setLoading(false);
    }
  };

  const downloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'students_sample.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const isPO = user?.role === 'placement_officer' || user?.role === 'admin';
  if (!isPO) {
    return (
      <Box>
        <PageHeader title="Bulk upload" />
        <Alert severity="info">Only placement officers and admins can bulk upload students.</Alert>
      </Box>
    );
  }

  return (
    <Box>
      <PageHeader
        title="Bulk upload students"
        subtitle="Upload CSV with student data (CGPA, attendance, backlogs, branch). Replaces scattered Excel sheets."
      />
      <Card>
        <CardContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            CSV columns: email, name, enrollment_number, branch, cgpa, backlogs, attendance, tenth_percent, twelfth_percent, year. New students get a default password (check backend env BULK_STUDENT_DEFAULT_PASSWORD).
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
            <Button variant="outlined" startIcon={<Download />} onClick={downloadSample}>
              Download sample CSV
            </Button>
            <label>
              <input
                type="file"
                accept=".csv"
                style={{ display: 'none' }}
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              <Button variant="contained" component="span" startIcon={<UploadFile />} disabled={loading}>
                {file ? file.name : 'Choose CSV'}
              </Button>
            </label>
            {file && (
              <Button variant="contained" onClick={handleUpload} disabled={loading}>
                Upload
              </Button>
            )}
          </Box>
          {loading && <LinearProgress sx={{ mt: 2 }} />}
          {result && (
            <Box sx={{ mt: 2 }}>
              <Alert severity={result.errors?.length ? 'warning' : 'success'} sx={{ mb: 1 }}>
                {result.message}
                {result.created > 0 && ` Created: ${result.created}.`}
                {result.updated > 0 && ` Updated: ${result.updated}.`}
              </Alert>
              {result.errors?.length > 0 && (
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Row</TableCell>
                      <TableCell>Email</TableCell>
                      <TableCell>Error</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {result.errors.slice(0, 20).map((err, i) => (
                      <TableRow key={i}>
                        <TableCell>{err.row}</TableCell>
                        <TableCell>{err.email}</TableCell>
                        <TableCell>{err.message}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
              {result.errors?.length > 20 && (
                <Typography variant="caption" color="text.secondary">… and {result.errors.length - 20} more errors</Typography>
              )}
            </Box>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};

export default BulkUpload;
