/**
 * Answer Sheet Evaluator Page
 * Allows faculty to upload answer sheets and get AI-powered automated evaluation
 */

import React, { useState } from 'react';
import {
  Box, Typography, Card, CardContent, Button, Alert, CircularProgress,
  TextField, Paper, LinearProgress, Chip, Stack
} from '@mui/material';
import { Upload, Assessment } from '@mui/icons-material';
import { mcpAPI } from '../services/api';

const AnswerSheetEvaluator: React.FC = () => {
  const [batchId, setBatchId] = useState('');
  const [questionPaperId, setQuestionPaperId] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [error, setError] = useState('');

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setImages(Array.from(e.target.files));
    }
  };

  const handleEvaluate = async () => {
    if (images.length === 0 || !questionPaperId) {
      setError('Please upload answer sheets and provide question paper ID');
      return;
    }

    setLoading(true);
    setError('');
    setResults([]);

    try {
      const formData = new FormData();
      formData.append('batchId', batchId || 'batch-' + Date.now());
      formData.append('questionPaperId', questionPaperId);
      images.forEach(image => {
        formData.append('images', image);
      });

      const response = await mcpAPI.evaluateAnswerSheets(formData);
      setResults(response.data.results || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to evaluate answer sheets');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Answer Sheet Evaluator
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Upload scanned answer sheets for AI-powered automated evaluation using OCR + NLP
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 3 }}>
        <Box sx={{ flex: { xs: '1 1 100%', md: '0 0 33.333%' } }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Upload Settings
              </Typography>

              <TextField
                fullWidth
                label="Question Paper ID"
                value={questionPaperId}
                onChange={(e) => setQuestionPaperId(e.target.value)}
                sx={{ mb: 2 }}
                required
                helperText="ID of the question paper used for evaluation"
              />

              <TextField
                fullWidth
                label="Batch ID (Optional)"
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                sx={{ mb: 2 }}
                helperText="Identifier for this batch of answer sheets"
              />

              <Box sx={{ mb: 2 }}>
                <input
                  accept="image/*"
                  style={{ display: 'none' }}
                  id="image-upload"
                  multiple
                  type="file"
                  onChange={handleImageChange}
                />
                <label htmlFor="image-upload">
                  <Button
                    variant="outlined"
                    component="span"
                    startIcon={<Upload />}
                    fullWidth
                    sx={{ mb: 1 }}
                  >
                    Upload Answer Sheets (Images)
                  </Button>
                </label>
                {images.length > 0 && (
                  <Box sx={{ mt: 1 }}>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      {images.length} file(s) selected
                    </Typography>
                    <Stack direction="row" spacing={1} flexWrap="wrap">
                      {images.slice(0, 5).map((image, idx) => (
                        <Chip
                          key={idx}
                          label={image.name}
                          onDelete={() => setImages(images.filter((_, i) => i !== idx))}
                          size="small"
                        />
                      ))}
                      {images.length > 5 && (
                        <Chip label={`+${images.length - 5} more`} size="small" />
                      )}
                    </Stack>
                  </Box>
                )}
              </Box>

              <Button
                variant="contained"
                fullWidth
                startIcon={loading ? <CircularProgress size={20} /> : <Assessment />}
                onClick={handleEvaluate}
                disabled={loading || images.length === 0 || !questionPaperId}
                size="large"
              >
                {loading ? 'Evaluating...' : 'Evaluate Answer Sheets'}
              </Button>

              {loading && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Processing {images.length} answer sheets...
                  </Typography>
                  <LinearProgress sx={{ mt: 1 }} />
                </Box>
              )}
            </CardContent>
          </Card>
        </Box>

        <Box sx={{ flex: { xs: '1 1 100%', md: '0 0 66.666%' } }}>
          {results.length > 0 && (
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Evaluation Results ({results.length})
                </Typography>

                <Box sx={{ maxHeight: '70vh', overflowY: 'auto' }}>
                  {results.map((result, idx) => (
                    <Paper key={idx} sx={{ p: 2, mb: 2, bgcolor: 'grey.50' }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                        <Typography variant="subtitle1" fontWeight="bold">
                          Answer Sheet {idx + 1}
                        </Typography>
                        {result.evaluation && (
                          <Chip
                            label={`${result.evaluation.percentage?.toFixed(1)}%`}
                            color={result.evaluation.percentage >= 70 ? 'success' : result.evaluation.percentage >= 50 ? 'warning' : 'error'}
                            size="small"
                          />
                        )}
                      </Box>

                      {result.evaluation && (
                        <Box>
                          <Typography variant="body2" color="text.secondary">
                            Marks: {result.evaluation.totalMarks} / {result.evaluation.maxMarks}
                          </Typography>
                          {result.evaluation.overallFeedback && (
                            <Typography variant="body2" sx={{ mt: 1 }}>
                              <strong>Feedback:</strong> {result.evaluation.overallFeedback}
                            </Typography>
                          )}
                          {result.evaluation.answers && result.evaluation.answers.length > 0 && (
                            <Box sx={{ mt: 1 }}>
                              <Typography variant="caption" color="text.secondary">
                                Sample Answer Evaluation:
                              </Typography>
                              {result.evaluation.answers.slice(0, 3).map((answer: any, aidx: number) => (
                                <Box key={aidx} sx={{ mt: 0.5, pl: 2, borderLeft: 2, borderColor: 'primary.main' }}>
                                  <Typography variant="caption" fontWeight="bold">
                                    Q{answer.questionNumber}: {answer.marksAwarded}/{answer.maxMarks} marks
                                  </Typography>
                                  {answer.feedback && (
                                    <Typography variant="caption" display="block" color="text.secondary">
                                      {answer.feedback.substring(0, 100)}...
                                    </Typography>
                                  )}
                                </Box>
                              ))}
                            </Box>
                          )}
                        </Box>
                      )}

                      {result.error && (
                        <Alert severity="error" sx={{ mt: 1 }}>
                          {result.error}
                        </Alert>
                      )}
                    </Paper>
                  ))}
                </Box>
              </CardContent>
            </Card>
          )}
        </Box>
      </Box>
    </Box>
  );
};

export default AnswerSheetEvaluator;
