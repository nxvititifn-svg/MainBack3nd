const jwt = require('jsonwebtoken');

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'გთხოვთ შეხვიდეთ სისტემაში (No token provided)' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload; // { userId, email, name }
    next();
  } catch (err) {
    return res.status(401).json({ error: 'სესია ვადაგასულია, გთხოვთ თავიდან შეხვიდეთ' });
  }
}

module.exports = authMiddleware;