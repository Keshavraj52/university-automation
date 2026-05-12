import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  TextField,
  Button,
  Paper,
  Typography,
  Avatar,
  IconButton,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Chip,
  CircularProgress,
  Fade,
  Grow,
} from '@mui/material';
import {
  Send,
  Menu,
  Description,
  Work,
  Announcement,
  Message,
  People,
  Chat,
  Dashboard,
  Logout,
  Book,
  ExpandMore,
  ExpandLess,
  Upload,
  ContentPaste,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { chatAPI, notificationsAPI, ingestedListsAPI } from '../services/api';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  actions?: Array<{
    type: string;
    label: string;
    data: Record<string, unknown>;
  }>;
}

const canUseActions = (role: string) =>
  ['placement_officer', 'admin', 'teacher', 'faculty'].includes(role);

const getWelcomeMessage = (name: string, role: string) => {
  if (canUseActions(role)) {
    const placement = `• "Show me the list of students" (from a company email you pasted/uploaded)
• "Send congrats email to each" (sends to everyone in that list)
• "Send selection emails to students selected in Google"`;
    const teacher = `• "Prepare a medium level question paper for Data Structures, 100 marks"
• "Okay approved, email it to the examination department"`;
    return `Hello ${name}! I'm your AI assistant. Say what you need in plain English.

Placement: ${placement}

Teacher: ${teacher}

I'll run the action and tell you the result. What would you like to do?`;
  }
  return `Hello ${name}! I'm your AI assistant for the University Portal. I can help you with:

• 📚 Document queries and syllabus information
• 💼 Placement opportunities and applications
• 📢 Announcements and updates
• 💬 Messaging
• 📊 Dashboard insights

What would you like to do today?`;
};

const ChatInterface: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>(() => [
    {
      id: '1',
      role: 'assistant',
      content: getWelcomeMessage(user?.profile?.name || 'there', user?.role || 'student'),
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [ingestOpen, setIngestOpen] = useState(false);
  const [ingestPaste, setIngestPaste] = useState('');
  const [ingestCompany, setIngestCompany] = useState('');
  const [ingestLoading, setIngestLoading] = useState(false);
  const [ingestSuccess, setIngestSuccess] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const useAction = user && canUseActions(user.role);
      const history = messages
        .slice(-12)
        .map(m => ({ role: m.role as 'user' | 'assistant', content: m.content }));
      const response = useAction
        ? await chatAPI.action(input, history)
        : await chatAPI.send(input);
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.data.response,
        timestamp: new Date(),
        actions: response.data.actions,
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error: unknown) {
      console.error('Chat error:', error);
      const axiosError = error && typeof error === 'object' && 'response' in error ? (error as { response?: { data?: { response?: string; message?: string } } }) : null;
      const serverMessage = axiosError?.response?.data?.response || axiosError?.response?.data?.message;
      const content = typeof serverMessage === 'string' && serverMessage
        ? serverMessage
        : 'Sorry, I encountered an error. Please try again.';
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleIngestPaste = async () => {
    if (!ingestPaste.trim()) return;
    setIngestLoading(true);
    setIngestSuccess(null);
    try {
      await ingestedListsAPI.create(ingestPaste.trim(), ingestCompany.trim() || undefined);
      setIngestSuccess('List saved. You can now say in chat: "Show me the list of students."');
      setIngestPaste('');
      setIngestCompany('');
    } catch (e) {
      setIngestSuccess('Failed to parse list. Try again or upload a CSV.');
    } finally {
      setIngestLoading(false);
    }
  };

  const handleIngestUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIngestLoading(true);
    setIngestSuccess(null);
    try {
      await ingestedListsAPI.upload(file, ingestCompany.trim() || undefined);
      setIngestSuccess('List uploaded. Say in chat: "Show me the list of students."');
      setIngestCompany('');
    } catch (err) {
      setIngestSuccess('Upload failed. Check CSV format (columns: name, email, etc.).');
    } finally {
      setIngestLoading(false);
      e.target.value = '';
    }
  };

  const handleAction = (action: { type: string; path?: string; message?: string; [key: string]: unknown }) => {
    // Handle different action types
    switch (action.type) {
      case 'navigate':
        if (action.path) {
          navigate(action.path);
        }
        break;
      case 'send_message':
        // Handle sending message to specific user
        break;
      case 'apply_placement':
        // Handle placement application
        break;
      default:
        console.log('Unknown action:', action);
    }
  };

  const menuItems = [
    { text: 'Dashboard', icon: <Dashboard />, path: '/dashboard' },
    { text: 'Documents', icon: <Description />, path: '/documents' },
    { text: 'Syllabus', icon: <Book />, path: '/syllabus' },
    { text: 'Placements', icon: <Work />, path: '/placements' },
    { text: 'Announcements', icon: <Announcement />, path: '/announcements' },
    { text: 'Messages', icon: <Message />, path: '/messages' },
    ...(user?.role === 'admin' ? [{ text: 'Users', icon: <People />, path: '/users' }] : []),
  ];

  return (
    <Box sx={{ display: 'flex', height: '100vh', bgcolor: '#f5f5f5' }}>
      {/* Sidebar */}
      <Drawer
        variant="temporary"
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        sx={{
          '& .MuiDrawer-paper': {
            width: 280,
            bgcolor: '#1a1a1a',
            color: 'white',
          },
        }}
      >
        <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar sx={{ bgcolor: '#1976d2' }}>
            {user?.profile?.name?.charAt(0) || 'U'}
          </Avatar>
          <Box>
            <Typography variant="subtitle1" sx={{ color: 'white' }}>
              {user?.profile?.name}
            </Typography>
            <Chip
              label={user?.role}
              size="small"
              sx={{
                bgcolor: user?.role === 'admin' ? '#ff9800' : user?.role === 'teacher' ? '#4caf50' : '#2196f3',
                color: 'white',
              }}
            />
          </Box>
        </Box>
        <Divider sx={{ bgcolor: '#333' }} />
        <List>
          {menuItems.map((item) => (
            <ListItem key={item.text} disablePadding>
              <ListItemButton
                onClick={() => {
                  navigate(item.path);
                  setSidebarOpen(false);
                }}
                sx={{ '&:hover': { bgcolor: '#333' } }}
              >
                <ListItemIcon sx={{ color: 'white' }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText primary={item.text} />
              </ListItemButton>
            </ListItem>
          ))}
          <Divider sx={{ bgcolor: '#333', my: 1 }} />
          <ListItem disablePadding>
            <ListItemButton
              onClick={logout}
              sx={{ '&:hover': { bgcolor: '#333' } }}
            >
              <ListItemIcon sx={{ color: 'white' }}>
                <Logout />
              </ListItemIcon>
              <ListItemText primary="Logout" />
            </ListItemButton>
          </ListItem>
        </List>
      </Drawer>

      {/* Main Chat Area */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <Box
          sx={{
            p: 2,
            bgcolor: 'white',
            borderBottom: '1px solid #e0e0e0',
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          }}
        >
          <IconButton onClick={() => setSidebarOpen(true)}>
            <Menu />
          </IconButton>
          <Typography variant="h6" sx={{ flex: 1 }}>
            University AI Assistant
          </Typography>
          <Chip
            icon={<Chat />}
            label="Online"
            sx={{ bgcolor: '#4caf50', color: 'white' }}
          />
        </Box>

        {/* Placement: Ingest company list (paste or upload) */}
        {user && (user.role === 'placement_officer' || user.role === 'admin') && (
          <Paper sx={{ mx: 2, mt: 1, p: 1, bgcolor: 'grey.50' }} elevation={0}>
            <Button
              startIcon={ingestOpen ? <ExpandLess /> : <ExpandMore />}
              onClick={() => setIngestOpen(!ingestOpen)}
              size="small"
              sx={{ textTransform: 'none' }}
            >
              Received a company list? Paste email or upload CSV
            </Button>
            {ingestOpen && (
              <Box sx={{ px: 1, pb: 1, pt: 0 }}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Company name (optional)"
                  value={ingestCompany}
                  onChange={(e) => setIngestCompany(e.target.value)}
                  sx={{ mb: 1 }}
                />
                <TextField
                  fullWidth
                  multiline
                  minRows={3}
                  placeholder="Paste email body or list of names/emails here..."
                  value={ingestPaste}
                  onChange={(e) => setIngestPaste(e.target.value)}
                  size="small"
                  sx={{ mb: 1 }}
                />
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<ContentPaste />}
                    onClick={handleIngestPaste}
                    disabled={!ingestPaste.trim() || ingestLoading}
                  >
                    Parse & save list
                  </Button>
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<Upload />}
                    onClick={() => fileInputRef.current?.click()}
                    disabled={ingestLoading}
                  >
                    Upload CSV
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv"
                    style={{ display: 'none' }}
                    onChange={handleIngestUpload}
                  />
                </Box>
                {ingestSuccess && (
                  <Typography variant="body2" color="success.main" sx={{ mt: 1 }}>
                    {ingestSuccess}
                  </Typography>
                )}
              </Box>
            )}
          </Paper>
        )}

        {/* Messages */}
        <Box
          sx={{
            flex: 1,
            overflow: 'auto',
            p: 2,
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
        >
          {messages.map((message, index) => (
            <Grow in={true} key={message.id} timeout={500 + index * 100}>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: message.role === 'user' ? 'flex-end' : 'flex-start',
                  mb: 1,
                }}
              >
                <Paper
                  elevation={2}
                  sx={{
                    p: 2,
                    maxWidth: '70%',
                    bgcolor: message.role === 'user' ? '#1976d2' : 'white',
                    color: message.role === 'user' ? 'white' : 'inherit',
                    borderRadius: 3,
                    position: 'relative',
                  }}
                >
                  <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
                    {message.content}
                  </Typography>
                  {message.actions && message.actions.length > 0 && (
                    <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      {message.actions.map((action, actionIndex) => (
                        <Button
                          key={actionIndex}
                          variant="outlined"
                          size="small"
                          onClick={() => handleAction(action)}
                          sx={{
                            borderColor: message.role === 'user' ? 'white' : '#1976d2',
                            color: message.role === 'user' ? 'white' : '#1976d2',
                            '&:hover': {
                              bgcolor: message.role === 'user' ? 'rgba(255,255,255,0.1)' : '#f5f5f5',
                            },
                          }}
                        >
                          {action.label}
                        </Button>
                      ))}
                    </Box>
                  )}
                  <Typography
                    variant="caption"
                    sx={{
                      display: 'block',
                      mt: 1,
                      color: message.role === 'user' ? 'rgba(255,255,255,0.7)' : 'text.secondary',
                      textAlign: 'right',
                    }}
                  >
                    {message.timestamp.toLocaleTimeString()}
                  </Typography>
                </Paper>
              </Box>
            </Grow>
          ))}
          {loading && (
            <Fade in={loading}>
              <Box sx={{ display: 'flex', justifyContent: 'flex-start', mb: 1 }}>
                <Paper elevation={2} sx={{ p: 2, bgcolor: 'white', borderRadius: 3 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CircularProgress size={20} />
                    <Typography variant="body2" color="text.secondary">
                      Thinking...
                    </Typography>
                  </Box>
                </Paper>
              </Box>
            </Fade>
          )}
          <div ref={messagesEndRef} />
        </Box>

        {/* Input Area */}
        <Box
          sx={{
            p: 2,
            bgcolor: 'white',
            borderTop: '1px solid #e0e0e0',
            display: 'flex',
            gap: 1,
            alignItems: 'center',
          }}
        >
          <TextField
            fullWidth
            multiline
            maxRows={4}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask me anything about the university portal..."
            disabled={loading}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 3,
              },
            }}
          />
          <IconButton
            onClick={handleSend}
            disabled={!input.trim() || loading}
            sx={{
              bgcolor: '#1976d2',
              color: 'white',
              '&:hover': { bgcolor: '#1565c0' },
              '&:disabled': { bgcolor: '#e0e0e0' },
            }}
          >
            <Send />
          </IconButton>
        </Box>
      </Box>
    </Box>
  );
};

export default ChatInterface;