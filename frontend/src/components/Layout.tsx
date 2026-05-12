import React from 'react';
import {
  Box,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  alpha,
  useTheme,
  Badge,
  Menu as MenuList,
  MenuItem,
} from '@mui/material';
import {
  Menu,
  Logout,
  Dashboard,
  Description,
  Work,
  Announcement,
  Message,
  Chat,
  People,
  Book,
  Quiz,
  Assessment,
  Science,
  TrendingUp,
  School,
  Insights,
  CompareArrows,
  Schedule,
  RequestQuote,
  School as SchoolIcon,
  CloudUpload,
  Notifications,
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { notificationsAPI, type NotificationType } from '../services/api';

const drawerWidth = 260;

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [notifications, setNotifications] = React.useState<NotificationType[]>([]);
  const [notifAnchor, setNotifAnchor] = React.useState<null | HTMLElement>(null);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();

  React.useEffect(() => {
    if (!user) return;
    notificationsAPI.getAll().then((r) => setNotifications(r.data || [])).catch(() => {});
  }, [user]);
  const unreadCount = notifications.filter((n) => !n.read).length;
  const handleNotifClick = (id: string) => {
    notificationsAPI.markRead(id).then(() => {
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)));
    });
  };
  const handleCloseNotif = () => setNotifAnchor(null);

  const handleDrawerToggle = () => setMobileOpen(!mobileOpen);

  const menuItems = [
    { text: 'Dashboard', icon: <Dashboard />, path: '/dashboard', roles: ['student', 'teacher', 'faculty', 'placement_officer', 'admin'] },
    { text: 'My profile', icon: <People />, path: '/profile', roles: ['student'] },
    { text: 'Documents', icon: <Description />, path: '/documents', roles: ['student', 'teacher', 'faculty', 'placement_officer', 'admin'] },
    { text: 'Syllabus', icon: <Book />, path: '/syllabus', roles: ['student', 'teacher', 'faculty', 'admin'] },
    { text: 'Placements', icon: <Work />, path: '/placements', roles: ['student', 'teacher', 'faculty', 'placement_officer', 'admin'] },
    { text: 'Application Tracking', icon: <Schedule />, path: '/applications', roles: ['student'] },
    { text: 'Company Fit Analysis', icon: <CompareArrows />, path: '/fit-analysis', roles: ['student'] },
    { text: 'Interview Prep', icon: <School />, path: '/interview-prep', roles: ['student'] },
    { text: 'Skill Gap Analysis', icon: <TrendingUp />, path: '/skill-gap', roles: ['student'] },
    { text: 'RAG Q&A', icon: <Chat />, path: '/rag', roles: ['student'] },
    { text: 'Question Paper Generator', icon: <Quiz />, path: '/question-paper', roles: ['teacher', 'faculty', 'admin'] },
    { text: 'Answer Sheet Evaluator', icon: <Assessment />, path: '/answer-evaluator', roles: ['admin'] },
    { text: 'Research Papers', icon: <Science />, path: '/research-papers', roles: ['teacher', 'faculty', 'admin'] },
    { text: 'Placement Analytics', icon: <Insights />, path: '/placement-analytics', roles: ['placement_officer', 'admin'] },
    { text: 'Bulk upload students', icon: <CloudUpload />, path: '/bulk-upload', roles: ['placement_officer', 'admin'] },
    { text: 'Announcements', icon: <Announcement />, path: '/announcements', roles: ['student', 'teacher', 'faculty', 'placement_officer', 'admin'] },
    { text: 'Messages', icon: <Message />, path: '/messages', roles: ['teacher', 'faculty', 'placement_officer', 'admin'] },
    { text: 'Users', icon: <People />, path: '/users', roles: ['admin'] },
    { text: 'Admin Analytics', icon: <Insights />, path: '/admin-analytics', roles: ['admin'] },
    { text: 'Grant Tracker', icon: <RequestQuote />, path: '/grant-tracker', roles: ['teacher', 'faculty', 'admin'] },
    { text: 'AI Chat', icon: <Chat />, path: '/chat', roles: ['student', 'teacher', 'faculty', 'placement_officer', 'admin'] },
  ];

  const filteredMenuItems = menuItems.filter((item) => user && item.roles.includes(user.role));

  const drawer = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Toolbar
        sx={{
          minHeight: { xs: 56, sm: 64 },
          borderBottom: `1px solid ${alpha(theme.palette.primary.main, 0.08)}`,
        }}
      />
      <Box sx={{ px: 1.5, py: 1 }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            px: 2,
            py: 1.5,
            borderRadius: 2,
            bgcolor: alpha(theme.palette.primary.main, 0.06),
            border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
          }}
        >
          <SchoolIcon sx={{ color: 'primary.main', fontSize: 28 }} />
          <Box>
            <Typography variant="subtitle1" fontWeight={700} color="primary.main" sx={{ lineHeight: 1.2 }}>
              University Portal
            </Typography>
            <Typography variant="caption" color="text.secondary">
              AI-powered platform
            </Typography>
          </Box>
        </Box>
      </Box>
      <List sx={{ flex: 1, px: 1, py: 0 }}>
        {filteredMenuItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <ListItem key={item.text} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                onClick={() => {
                  navigate(item.path);
                  setMobileOpen(false);
                }}
                selected={isActive}
                sx={{
                  borderRadius: 2,
                  py: 1.25,
                  px: 2,
                  '&.Mui-selected': {
                    bgcolor: alpha(theme.palette.primary.main, 0.12),
                    color: 'primary.main',
                    borderLeft: `3px solid ${theme.palette.primary.main}`,
                    '& .MuiListItemIcon-root': { color: 'primary.main' },
                    '&:hover': {
                      bgcolor: alpha(theme.palette.primary.main, 0.16),
                    },
                  },
                  '&:hover': {
                    bgcolor: alpha(theme.palette.primary.main, 0.06),
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 40, color: isActive ? 'primary.main' : 'text.secondary' }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.text}
                  primaryTypographyProps={{
                    fontWeight: isActive ? 600 : 500,
                    fontSize: '0.9375rem',
                  }}
                />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          zIndex: theme.zIndex.drawer + 1,
          bgcolor: 'primary.main',
          backgroundImage: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
          borderBottom: `1px solid ${alpha('#fff', 0.08)}`,
        }}
      >
        <Toolbar sx={{ minHeight: { xs: 56, sm: 64 } }}>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { sm: 'none' } }}
          >
            <Menu />
          </IconButton>
          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1, fontWeight: 700, letterSpacing: '-0.02em' }}>
            University Portal
          </Typography>
          <IconButton
            color="inherit"
            onClick={(e) => setNotifAnchor(e.currentTarget)}
            sx={{ '&:hover': { bgcolor: alpha('#fff', 0.1) } }}
            aria-label="Notifications"
          >
            <Badge badgeContent={unreadCount} color="secondary">
              <Notifications />
            </Badge>
          </IconButton>
          <MenuList anchorEl={notifAnchor} open={Boolean(notifAnchor)} onClose={handleCloseNotif} sx={{ mt: 1.5 }}>
            {notifications.length === 0 ? (
              <MenuItem disabled>No notifications</MenuItem>
            ) : (
              notifications.slice(0, 10).map((n) => (
                <MenuItem
                  key={n._id}
                  onClick={() => { handleNotifClick(n._id); handleCloseNotif(); }}
                  sx={{ whiteSpace: 'normal', maxWidth: 320 }}
                >
                  <Box>
                    <Typography variant="body2" fontWeight={n.read ? 400 : 600}>{n.title}</Typography>
                    <Typography variant="caption" color="text.secondary">{n.body}</Typography>
                  </Box>
                </MenuItem>
              ))
            )}
          </MenuList>
          <Typography variant="body2" sx={{ mr: 2, opacity: 0.9 }}>
            {user?.profile.name}
          </Typography>
          <Typography variant="caption" sx={{ mr: 1.5, opacity: 0.75 }}>
            {user?.role?.replace('_', ' ')}
          </Typography>
          <IconButton color="inherit" onClick={logout} sx={{ '&:hover': { bgcolor: alpha('#fff', 0.1) } }}>
            <Logout />
          </IconButton>
        </Toolbar>
      </AppBar>
      <Box component="nav" sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', sm: 'none' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
              borderRight: `1px solid ${alpha(theme.palette.primary.main, 0.08)}`,
              bgcolor: 'background.paper',
            },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', sm: 'block' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
              borderRight: `1px solid ${alpha(theme.palette.primary.main, 0.08)}`,
              bgcolor: 'background.paper',
              transition: theme.transitions.create('width', { duration: theme.transitions.duration.standard }),
            },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          minHeight: '100vh',
        }}
      >
        <Toolbar sx={{ minHeight: { xs: 56, sm: 64 } }} />
        {children}
      </Box>
    </Box>
  );
};

export default Layout;
