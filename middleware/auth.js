import jwt from 'jsonwebtoken';

const auth = (req, res, next) => {
  // Get token from header
  let token = req.header('x-auth-token');

  // Check for Bearer token in Authorization header if x-auth-token is missing
  if (!token && req.header('Authorization')) {
    const authHeader = req.header('Authorization');
    if (authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7);
    }
  }

  // Check if not token
  if (!token) {
    return res.status(401).json({ msg: 'No token, authorization denied' });
  }

  // Verify token
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    if (!decoded.user) {
      return res.status(401).json({ msg: 'Token format invalid. Please log in again.' });
    }

    req.user = decoded.user;
    next();
  } catch (err) {
    res.status(401).json({ msg: 'Token is not valid' });
  }
};

export default auth;