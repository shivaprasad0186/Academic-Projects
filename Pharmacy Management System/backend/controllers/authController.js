const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

// Helper to log actions
const logAction = async (userId, action, description) => {
  try {
    await db.query(
      'INSERT INTO audit_logs (user_id, action, description) VALUES ($1, $2, $3)',
      [userId, action, description]
    );
  } catch (error) {
    console.error('Failed to log audit action:', error);
  }
};

// Login User
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'supersecretkey',
      { expiresIn: '24h' }
    );

    await logAction(user.id, 'USER_LOGIN', `User ${user.email} logged in successfully.`);

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    next(error);
  }
};

// Forgot Password (Mock reset for demo purposes)
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User with this email does not exist' });
    }

    const user = result.rows[0];
    await logAction(user.id, 'PASSWORD_RESET_REQUEST', `Password reset requested for ${user.email}.`);

    res.json({ message: 'Password reset link sent to registered email (Mocked)' });
  } catch (error) {
    next(error);
  }
};

// Get current profile
const getMe = async (req, res, next) => {
  try {
    const result = await db.query('SELECT id, name, email, role, created_at FROM users WHERE id = $1', [req.user.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

// Manage Users (Admin Only)
const getUsers = async (req, res, next) => {
  try {
    const result = await db.query('SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
};

const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: 'All fields (name, email, password, role) are required' });
    }

    // Check unique email
    const checkEmail = await db.query('SELECT id FROM users WHERE email = $1', [email]);
    if (checkEmail.rows.length > 0) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await db.query(
      'INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role, created_at',
      [name, email, passwordHash, role]
    );

    const newUser = result.rows[0];
    await logAction(req.user.id, 'USER_CREATION', `Created new user ${newUser.email} with role ${newUser.role}`);

    res.status(201).json(newUser);
  } catch (error) {
    next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, email, role, password } = req.body;

    let queryStr = 'UPDATE users SET name = $1, email = $2, role = $3';
    let params = [name, email, role, id];

    if (password) {
      const passwordHash = await bcrypt.hash(password, 10);
      queryStr += ', password = $5';
      params.push(passwordHash);
    }

    queryStr += ' WHERE id = $4 RETURNING id, name, email, role, created_at';

    const result = await db.query(queryStr, params);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const updatedUser = result.rows[0];
    await logAction(req.user.id, 'USER_UPDATE', `Updated user ${updatedUser.email} profile.`);

    res.json(updatedUser);
  } catch (error) {
    next(error);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (id === req.user.id) {
      return res.status(400).json({ message: 'You cannot delete your own account' });
    }

    const checkUser = await db.query('SELECT email FROM users WHERE id = $1', [id]);
    if (checkUser.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    await db.query('DELETE FROM users WHERE id = $1', [id]);
    await logAction(req.user.id, 'USER_DELETION', `Deleted user ${checkUser.rows[0].email}`);

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  login,
  forgotPassword,
  getMe,
  getUsers,
  createUser,
  updateUser,
  deleteUser
};
