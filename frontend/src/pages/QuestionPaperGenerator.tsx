/**
 * Question Paper Generator Page
 * Allows faculty to generate question papers using AI from textbooks and previous papers
 */

import React, { useState } from 'react';
import {
  Box, Typography, Card, CardContent, Button, TextField, Alert, CircularProgress,
  Chip, Stack, Paper
} from '@mui/material';
import { Upload, AutoAwesome, Download } from '@mui/icons-material';
import { mcpAPI } from '../services/api';

const QuestionPaperGenerator: React.FC = () => {
  const [subject, setSubject] = useState('');
  const [totalMarks, setTotalMarks] = useState(100);
  const [duration, setDuration] = useState(180);
  const [difficulty, setDifficulty] = useState({ easy: 30, medium: 50, hard: 20 });
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [generatedPaper, setGeneratedPaper] = useState<any>(null);
  const [error, setError] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
    }
  };

  const handleGenerate = async () => {
    if (!subject || files.length === 0) {
      setError('Please provide subject and upload files');
      return;
    }

    setLoading(true);
    setError('');
    setGeneratedPaper(null);

    try {
      const formData = new FormData();
      formData.append('subject', subject);
      formData.append('totalMarks', totalMarks.toString());
      formData.append('duration', duration.toString());
      formData.append('difficulty', JSON.stringify(difficulty));
      files.forEach(file => {
        formData.append('files', file);
      });

      const response = await mcpAPI.generateQuestionPaper(formData);
      setGeneratedPaper(response.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to generate question paper');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Question Paper Generator
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Generate AI-powered question papers from textbooks and previous year papers
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 3 }}>
        <Box sx={{ flex: { xs: '1 1 100%', md: '0 0 50%' } }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Paper Details
              </Typography>

              <TextField
                fullWidth
                label="Subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                sx={{ mb: 2 }}
                required
              />

              <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
                <Box sx={{ flex: 1 }}>
                  <TextField
                    fullWidth
                    label="Total Marks"
                    type="number"
                    value={totalMarks}
                    onChange={(e) => setTotalMarks(parseInt(e.target.value))}
                    required
                  />
                </Box>
                <Box sx={{ flex: 1 }}>
                  <TextField
                    fullWidth
                    label="Duration (minutes)"
                    type="number"
                    value={duration}
                    onChange={(e) => setDuration(parseInt(e.target.value))}
                    required
                  />
                </Box>
              </Box>

              <Typography variant="subtitle2" gutterBottom>
                Difficulty Distribution (%)
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
                <Box sx={{ flex: 1 }}>
                  <TextField
                    fullWidth
                    label="Easy"
                    type="number"
                    value={difficulty.easy}
                    onChange={(e) => setDifficulty({ ...difficulty, easy: parseInt(e.target.value) })}
                    inputProps={{ min: 0, max: 100 }}
                  />
                </Box>
                <Box sx={{ flex: 1 }}>
                  <TextField
                    fullWidth
                    label="Medium"
                    type="number"
                    value={difficulty.medium}
                    onChange={(e) => setDifficulty({ ...difficulty, medium: parseInt(e.target.value) })}
                    inputProps={{ min: 0, max: 100 }}
                  />
                </Box>
                <Box sx={{ flex: 1 }}>
                  <TextField
                    fullWidth
                    label="Hard"
                    type="number"
                    value={difficulty.hard}
                    onChange={(e) => setDifficulty({ ...difficulty, hard: parseInt(e.target.value) })}
                    inputProps={{ min: 0, max: 100 }}
                  />
                </Box>
              </Box>

              <Box sx={{ mb: 2 }}>
                <input
                  accept="application/pdf"
                  style={{ display: 'none' }}
                  id="file-upload"
                  multiple
                  type="file"
                  onChange={handleFileChange}
                />
                <label htmlFor="file-upload">
                  <Button
                    variant="outlined"
                    component="span"
                    startIcon={<Upload />}
                    fullWidth
                    sx={{ mb: 1 }}
                  >
                    Upload Textbooks/Papers (PDF)
                  </Button>
                </label>
                {files.length > 0 && (
                  <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                    {files.map((file, idx) => (
                      <Chip
                        key={idx}
                        label={file.name}
                        onDelete={() => setFiles(files.filter((_, i) => i !== idx))}
                        size="small"
                      />
                    ))}
                  </Stack>
                )}
              </Box>

              <Button
                variant="contained"
                fullWidth
                startIcon={loading ? <CircularProgress size={20} /> : <AutoAwesome />}
                onClick={handleGenerate}
                disabled={loading || !subject || files.length === 0}
                size="large"
              >
                {loading ? 'Generating...' : 'Generate Question Paper'}
              </Button>
            </CardContent>
          </Card>
        </Box>

        <Box sx={{ flex: { xs: '1 1 100%', md: '0 0 50%' } }}>
          {generatedPaper && (
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6">
                    Generated Question Paper
                  </Typography>
                  <Button
                    startIcon={<Download />}
                    variant="outlined"
                    size="small"
                    onClick={async () => {
                      if (!generatedPaper?._id) return;
                      try {
                        const res = await mcpAPI.exportQuestionPaper(generatedPaper._id);
                        const blob = new Blob([res.data], { type: 'text/html' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `${(generatedPaper.title || 'question-paper').replace(/[^a-z0-9.-]/gi, '_')}.html`;
                        a.click();
                        URL.revokeObjectURL(url);
                      } catch (e) {
                        console.error(e);
                      }
                    }}
                  >
                    Download (HTML / Print to PDF)
                  </Button>
                </Box>

                <Paper sx={{ p: 2, mb: 2, bgcolor: 'grey.50' }}>
                  <Typography variant="subtitle2" gutterBottom>
                    {generatedPaper.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Marks: {generatedPaper.totalMarks} | Duration: {generatedPaper.duration} minutes
                  </Typography>
                </Paper>

                {generatedPaper.questions && generatedPaper.questions.length > 0 && (
                  <Box>
                    <Typography variant="subtitle1" gutterBottom>
                      Questions ({generatedPaper.questions.length})
                    </Typography>
                    {generatedPaper.questions.slice(0, 5).map((q: any, idx: number) => (
                      <Paper key={idx} sx={{ p: 2, mb: 1, bgcolor: 'grey.50' }}>
                        <Typography variant="body2" fontWeight="bold">
                          Q{q.questionNumber}. ({q.marks} marks) - {q.difficulty}
                        </Typography>
                        <Typography variant="body2" sx={{ mt: 0.5 }}>
                          {q.questionText?.substring(0, 150)}...
                        </Typography>
                      </Paper>
                    ))}
                    {generatedPaper.questions.length > 5 && (
                      <Typography variant="body2" color="text.secondary">
                        ... and {generatedPaper.questions.length - 5} more questions
                      </Typography>
                    )}
                  </Box>
                )}
              </CardContent>
            </Card>
          )}
        </Box>
      </Box>
    </Box>
  );
};

export default QuestionPaperGenerator;
