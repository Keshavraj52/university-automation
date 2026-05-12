import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import Fade from '@mui/material/Fade';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import { AuthProvider } from './contexts/AuthContext';
import { useAuth } from './hooks/useAuth';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Documents from './pages/Documents';
import Placements from './pages/Placements';
import Announcements from './pages/Announcements';
import Messages from './pages/Messages';
import RAGChat from './pages/RAGChat';
import Users from './pages/Users';
import Syllabus from './pages/Syllabus';
import QuestionPaperGenerator from './pages/QuestionPaperGenerator';
import AnswerSheetEvaluator from './pages/AnswerSheetEvaluator';
import ResearchPapers from './pages/ResearchPapers';
import ApplicationTracking from './pages/ApplicationTracking';
import InterviewPrep from './pages/InterviewPrep';
import CompanyFitAnalysis from './pages/CompanyFitAnalysis';
import PlacementAnalytics from './pages/PlacementAnalytics';
import AdminAnalytics from './pages/AdminAnalytics';
import SkillGap from './pages/SkillGap';
import GrantTracker from './pages/GrantTracker';
import ChatInterface from './pages/ChatInterface';
import StudentProfile from './pages/StudentProfile';
import BulkUpload from './pages/BulkUpload';
import Layout from './components/Layout';

const theme = createTheme({
  palette: {
    primary: {
      main: '#1e3a5f',
      light: '#2d4a6f',
      dark: '#0f2744',
      contrastText: '#fff',
    },
    secondary: {
      main: '#c9a227',
      light: '#d4b84a',
      dark: '#a6851f',
      contrastText: '#1e3a5f',
    },
    background: {
      default: '#f0f4f8',
      paper: '#ffffff',
    },
    text: {
      primary: '#1a2332',
      secondary: '#5a6c7d',
    },
  },
  typography: {
    fontFamily: '"Plus Jakarta Sans", "Inter", "Roboto", sans-serif',
    h4: {
      fontWeight: 700,
      letterSpacing: '-0.02em',
      color: '#1a2332',
    },
    h5: {
      fontWeight: 600,
      letterSpacing: '-0.01em',
    },
    h6: {
      fontWeight: 600,
      letterSpacing: '-0.01em',
    },
    body1: {
      color: '#374151',
    },
    body2: {
      color: '#5a6c7d',
    },
  },
  shape: {
    borderRadius: 12,
  },
  transitions: {
    duration: { shortest: 200, shorter: 250, short: 300, standard: 350, complex: 450 },
    easing: { easeInOut: 'cubic-bezier(0.65, 0, 0.35, 1)' },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          borderRadius: 10,
          padding: '10px 20px',
          transition: 'all 0.25s cubic-bezier(0.65, 0, 0.35, 1)',
        },
        contained: {
          boxShadow: '0 2px 12px rgba(30, 58, 95, 0.25)',
          '&:hover': {
            boxShadow: '0 6px 20px rgba(30, 58, 95, 0.35)',
            transform: 'translateY(-1px)',
          },
        },
        containedSecondary: {
          boxShadow: '0 2px 12px rgba(201, 162, 39, 0.3)',
          '&:hover': {
            boxShadow: '0 6px 20px rgba(201, 162, 39, 0.4)',
            transform: 'translateY(-1px)',
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 14,
          boxShadow: '0 2px 16px rgba(26, 35, 50, 0.06)',
          transition: 'box-shadow 0.3s ease, transform 0.3s ease',
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 10,
            transition: 'border-color 0.2s, box-shadow 0.2s',
            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor: '#1e3a5f',
            },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderWidth: 2,
            },
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          boxShadow: '0 4px 24px rgba(26, 35, 50, 0.06)',
          transition: 'all 0.35s cubic-bezier(0.65, 0, 0.35, 1)',
          overflow: 'hidden',
          '&:hover': {
            transform: 'translateY(-4px)',
            boxShadow: '0 12px 40px rgba(26, 35, 50, 0.12)',
          },
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          margin: '2px 8px',
          transition: 'all 0.2s ease',
        },
      },
    },
  },
});

const PrivateRoute: React.FC<{ children: React.ReactNode; roles?: string[] }> = ({ children, roles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'background.default',
        }}
      >
        <Fade in>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
            <CircularProgress size={48} thickness={4} sx={{ color: 'primary.main' }} />
            <Box component="span" sx={{ typography: 'body2', color: 'text.secondary' }}>
              Loading…
            </Box>
          </Box>
        </Fade>
      </Box>
    );
  }

  if (!user) return <Navigate to="/login" />;

  if (roles && !roles.includes(user.role)) {
    if (user.role === 'teacher' && roles.includes('faculty')) {
      return <>{children}</>;
    }
    return <Navigate to="/dashboard" />;
  }

  return <>{children}</>;
};

const AnimatedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  return (
    <Fade in key={location.pathname} timeout={280} appear>
      <Box>{children}</Box>
    </Fade>
  );
};

const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" />} />
      <Route path="/login" element={<Login />} />
      <Route path="/dashboard" element={
        <PrivateRoute>
          <Layout>
            <AnimatedRoute><Dashboard /></AnimatedRoute>
          </Layout>
        </PrivateRoute>
      } />
      <Route path="/documents" element={
        <PrivateRoute>
          <Layout>
            <AnimatedRoute><Documents /></AnimatedRoute>
          </Layout>
        </PrivateRoute>
      } />
      <Route path="/placements" element={
        <PrivateRoute>
          <Layout>
            <AnimatedRoute><Placements /></AnimatedRoute>
          </Layout>
        </PrivateRoute>
      } />
      <Route path="/announcements" element={
        <PrivateRoute roles={['student', 'teacher', 'faculty', 'placement_officer', 'admin']}>
          <Layout>
            <AnimatedRoute><Announcements /></AnimatedRoute>
          </Layout>
        </PrivateRoute>
      } />
      <Route path="/messages" element={
        <PrivateRoute roles={['teacher', 'faculty', 'placement_officer', 'admin']}>
          <Layout>
            <AnimatedRoute><Messages /></AnimatedRoute>
          </Layout>
        </PrivateRoute>
      } />
      <Route path="/rag" element={
        <PrivateRoute roles={['student']}>
          <Layout>
            <AnimatedRoute><RAGChat /></AnimatedRoute>
          </Layout>
        </PrivateRoute>
      } />
      <Route path="/users" element={
        <PrivateRoute roles={['admin']}>
          <Layout>
            <AnimatedRoute><Users /></AnimatedRoute>
          </Layout>
        </PrivateRoute>
      } />
      <Route path="/syllabus" element={
        <PrivateRoute>
          <Layout>
            <AnimatedRoute><Syllabus /></AnimatedRoute>
          </Layout>
        </PrivateRoute>
      } />
      
      {/* Faculty Pages */}
      <Route path="/question-paper" element={
        <PrivateRoute roles={['teacher', 'faculty', 'admin']}>
          <Layout>
            <AnimatedRoute><QuestionPaperGenerator /></AnimatedRoute>
          </Layout>
        </PrivateRoute>
      } />
      <Route path="/answer-evaluator" element={
        <PrivateRoute roles={['teacher', 'faculty', 'admin']}>
          <Layout>
            <AnimatedRoute><AnswerSheetEvaluator /></AnimatedRoute>
          </Layout>
        </PrivateRoute>
      } />
      <Route path="/research-papers" element={
        <PrivateRoute roles={['teacher', 'faculty', 'admin']}>
          <Layout>
            <AnimatedRoute><ResearchPapers /></AnimatedRoute>
          </Layout>
        </PrivateRoute>
      } />
      
      {/* Student Pages */}
      <Route path="/applications" element={
        <PrivateRoute roles={['student']}>
          <Layout>
            <AnimatedRoute><ApplicationTracking /></AnimatedRoute>
          </Layout>
        </PrivateRoute>
      } />
      <Route path="/interview-prep" element={
        <PrivateRoute roles={['student']}>
          <Layout>
            <AnimatedRoute><InterviewPrep /></AnimatedRoute>
          </Layout>
        </PrivateRoute>
      } />
      <Route path="/fit-analysis" element={
        <PrivateRoute roles={['student']}>
          <Layout>
            <AnimatedRoute><CompanyFitAnalysis /></AnimatedRoute>
          </Layout>
        </PrivateRoute>
      } />
      
      {/* Placement Officer & Admin Pages */}
      <Route path="/placement-analytics" element={
        <PrivateRoute roles={['placement_officer', 'admin']}>
          <Layout>
            <AnimatedRoute><PlacementAnalytics /></AnimatedRoute>
          </Layout>
        </PrivateRoute>
      } />

      {/* Admin-only */}
      <Route path="/admin-analytics" element={
        <PrivateRoute roles={['admin']}>
          <Layout>
            <AnimatedRoute><AdminAnalytics /></AnimatedRoute>
          </Layout>
        </PrivateRoute>
      } />

      {/* Student - Profile completion (POD) */}
      <Route path="/profile" element={
        <PrivateRoute>
          <Layout>
            <AnimatedRoute><StudentProfile /></AnimatedRoute>
          </Layout>
        </PrivateRoute>
      } />
      {/* Placement officer / Admin - Bulk upload students (POD) */}
      <Route path="/bulk-upload" element={
        <PrivateRoute roles={['placement_officer', 'admin']}>
          <Layout>
            <AnimatedRoute><BulkUpload /></AnimatedRoute>
          </Layout>
        </PrivateRoute>
      } />
      {/* Student - Skill Gap (learning path + recommendations) */}
      <Route path="/skill-gap" element={
        <PrivateRoute roles={['student']}>
          <Layout>
            <AnimatedRoute><SkillGap /></AnimatedRoute>
          </Layout>
        </PrivateRoute>
      } />

      {/* Faculty - Grant Tracker */}
      <Route path="/grant-tracker" element={
        <PrivateRoute roles={['teacher', 'faculty', 'admin']}>
          <Layout>
            <AnimatedRoute><GrantTracker /></AnimatedRoute>
          </Layout>
        </PrivateRoute>
      } />

      {/* AI Chat (placement officers / faculty / admin: natural-language actions) */}
      <Route path="/chat" element={
        <PrivateRoute>
          <Layout>
            <AnimatedRoute><ChatInterface /></AnimatedRoute>
          </Layout>
        </PrivateRoute>
      } />
    </Routes>
  );
};

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <Router>
          <AppRoutes />
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
