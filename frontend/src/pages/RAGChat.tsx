import React, { useState } from 'react';
import {
  Box,
  Typography,
  TextField,
  Button,
  Paper,
  List,
  ListItem,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  ToggleButtonGroup,
  ToggleButton,
  useTheme,
  alpha,
} from '@mui/material';
import { Chat, Description, MenuBook, Note, Public } from '@mui/icons-material';
import { useAuth } from '../hooks/useAuth';
import { ragAPI } from '../services/api';

type SourceType = 'general' | 'resume' | 'syllabus' | 'notes';

interface Message {
  question: string;
  answer: string;
  sources: { text: string; document: string }[];
  sourceUsed?: string;
}

const SOURCE_OPTIONS: { value: SourceType; label: string; icon: React.ReactNode }[] = [
  { value: 'general', label: 'General (documents + web)', icon: <Public /> },
  { value: 'resume', label: 'My resume', icon: <Description /> },
  { value: 'syllabus', label: 'Syllabus', icon: <MenuBook /> },
  { value: 'notes', label: 'My notes', icon: <Note /> },
];

const RAGChat: React.FC = () => {
  const theme = useTheme();
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [source, setSource] = useState<SourceType>('general');
  const [filters, setFilters] = useState({ semester: '', subject: '', type: '' });

  const handleAsk = async () => {
    if (!question.trim()) return;

    setLoading(true);
    try {
      const response = await ragAPI.ask(question, filters, source);
      const newMessage: Message = {
        question,
        answer: response.data.answer,
        sources: response.data.sources || [],
        sourceUsed: response.data.sourceUsed,
      };
      setMessages((prev) => [...prev, newMessage]);
      setQuestion('');
    } catch (error) {
      console.error('Error asking question:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Chat /> RAG Knowledge Assistant
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Ask questions. Choose a source: general documents, your resume, syllabus, or your notes.
      </Typography>

      <Paper sx={{ p: 2, mb: 2, bgcolor: alpha(theme.palette.primary.main, 0.04), border: `1px solid ${alpha(theme.palette.primary.main, 0.2)}` }}>
        <Typography variant="subtitle2" gutterBottom>Answer from</Typography>
        <ToggleButtonGroup
          value={source}
          exclusive
          onChange={(_, v) => v != null && setSource(v)}
          size="small"
          sx={{ flexWrap: 'wrap', gap: 0.5 }}
        >
          {SOURCE_OPTIONS.map((opt) => (
            <ToggleButton key={opt.value} value={opt.value} aria-label={opt.label}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                {opt.icon}
                {opt.label}
              </Box>
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        {source === 'resume' && (
          <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 1 }}>
            Upload a resume in Profile to ask questions about it.
          </Typography>
        )}
        {source === 'notes' && (
          <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 1 }}>
            Upload notes in Documents (type: Note). You can ask from any of your notes or shared notes.
          </Typography>
        )}
      </Paper>

      {source === 'general' && (
        <Box sx={{ mb: 2, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <TextField
            label="Semester"
            type="number"
            size="small"
            value={filters.semester}
            onChange={(e) => setFilters({ ...filters, semester: e.target.value })}
            sx={{ width: 100 }}
          />
          <TextField
            label="Subject"
            size="small"
            value={filters.subject}
            onChange={(e) => setFilters({ ...filters, subject: e.target.value })}
            sx={{ width: 140 }}
          />
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Type</InputLabel>
            <Select
              value={filters.type}
              label="Type"
              onChange={(e) => setFilters({ ...filters, type: e.target.value })}
            >
              <MenuItem value="">All</MenuItem>
              <MenuItem value="note">Note</MenuItem>
              <MenuItem value="question_paper">Question Paper</MenuItem>
              <MenuItem value="solution">Solution</MenuItem>
              <MenuItem value="policy">Policy</MenuItem>
            </Select>
          </FormControl>
        </Box>
      )}

      <Box sx={{ height: 400, overflowY: 'auto', mb: 2 }}>
        <List>
          {messages.map((msg, index) => (
            <ListItem key={index} sx={{ flexDirection: 'column', alignItems: 'flex-start' }}>
              <Paper sx={{ p: 2, mb: 1, width: '100%' }}>
                <Typography variant="subtitle1" color="primary">
                  Q: {msg.question}
                </Typography>
                {msg.sourceUsed && msg.sourceUsed !== 'general' && (
                  <Chip size="small" label={msg.sourceUsed} sx={{ mt: 0.5 }} variant="outlined" />
                )}
              </Paper>
              <Paper sx={{ p: 2, mb: 1, width: '100%', bgcolor: 'grey.100' }}>
                <Typography variant="body1" component="div" sx={{ whiteSpace: 'pre-wrap' }}>
                  {msg.answer}
                </Typography>
              </Paper>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {(msg.sources || []).map((src, i) => (
                  <Chip key={i} label={src.document || src.text} size="small" variant="outlined" />
                ))}
              </Box>
            </ListItem>
          ))}
        </List>
      </Box>

      <Box sx={{ display: 'flex', gap: 1 }}>
        <TextField
          fullWidth
          label="Ask a question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleAsk()}
          disabled={loading}
          multiline
          maxRows={3}
        />
        <Button
          variant="contained"
          onClick={handleAsk}
          disabled={loading || !question.trim()}
          sx={{ alignSelf: 'flex-end' }}
        >
          {loading ? 'Thinking...' : 'Ask'}
        </Button>
      </Box>
    </Box>
  );
};

export default RAGChat;
