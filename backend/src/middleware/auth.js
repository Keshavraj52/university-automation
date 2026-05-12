const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * MCP server-to-server auth: if X-MCP-API-Key matches MCP_API_KEY, set req.user from MCP_SERVICE_USER_ID.
 * Use this on MCP routes so Claude Desktop's MCP server can call the backend without a user JWT.
 */
const mcpOrAuth = async (req, res, next) => {
  const key = req.header('X-MCP-API-Key');
  if (key && process.env.MCP_API_KEY && key === process.env.MCP_API_KEY) {
    const userId = process.env.MCP_SERVICE_USER_ID;
    if (!userId) return res.status(500).json({ message: 'MCP_SERVICE_USER_ID not configured' });
    try {
      const user = await User.findById(userId);
      if (!user || !user.isActive) return res.status(401).json({ message: 'MCP service user not found or inactive' });
      req.user = user;
      return next();
    } catch (e) {
      return res.status(500).json({ message: 'MCP auth error' });
    }
  }
  return auth(req, res, next);
};

const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ message: 'No token provided' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    const user = await User.findById(decoded.id);
    if (!user || !user.isActive) return res.status(401).json({ message: 'Invalid token' });

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Authentication failed' });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    next();
  };
};

module.exports = { auth, authorize, mcpOrAuth };