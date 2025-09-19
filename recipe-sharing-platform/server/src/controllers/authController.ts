import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { validationResult } from 'express-validator';
import { dbUtils } from '../database/init';
import { AuthRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

// Generate JWT Token
const generateToken = (id: number): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not defined');
  }
  return jwt.sign({ id }, secret, { expiresIn: '30d' });
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
export const register = asyncHandler(async (req: Request, res: Response) => {
  const { username, email, password, firstName, lastName } = req.body;

  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array()
    });
  }

  // Check if user already exists
  const existingUser = await dbUtils.get(
    'SELECT id FROM users WHERE email = ? OR username = ?',
    [email, username]
  );

  if (existingUser) {
    return res.status(400).json({
      success: false,
      error: 'User with this email or username already exists'
    });
  }

  // Hash password
  const salt = await bcrypt.genSalt(12);
  const hashedPassword = await bcrypt.hash(password, salt);

  // Create user
  const result = await dbUtils.run(
    `INSERT INTO users (username, email, password_hash, first_name, last_name) 
     VALUES (?, ?, ?, ?, ?)`,
    [username, email, hashedPassword, firstName || null, lastName || null]
  );

  // Get created user (without password)
  const user = await dbUtils.get(
    'SELECT id, username, email, first_name, last_name, bio, profile_image, created_at FROM users WHERE id = ?',
    [result.lastID]
  );

  // Generate token
  const token = generateToken(user.id);

  return res.status(201).json({
    success: true,
    data: {
      user,
      token
    }
  });
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  // Validate email & password
  if (!email || !password) {
    return res.status(400).json({
      success: false,
      error: 'Please provide an email and password'
    });
  }

  // Check for user
  const user = await dbUtils.get(
    'SELECT * FROM users WHERE email = ?',
    [email]
  );

  if (!user) {
    return res.status(401).json({
      success: false,
      error: 'Invalid credentials'
    });
  }

  // Check if password matches
  const isMatch = await bcrypt.compare(password, user.password_hash);

  if (!isMatch) {
    return res.status(401).json({
      success: false,
      error: 'Invalid credentials'
    });
  }

  // Remove password from response
  delete user.password_hash;

  // Generate token
  const token = generateToken(user.id);

  return res.json({
    success: true,
    data: {
      user,
      token
    }
  });
});

// @desc    Get current logged in user
// @route   GET /api/auth/profile
// @access  Private
export const getProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = await dbUtils.get(
    `SELECT id, username, email, first_name, last_name, bio, profile_image, created_at 
     FROM users WHERE id = ?`,
    [req.user!.id]
  );

  if (!user) {
    return res.status(404).json({
      success: false,
      error: 'User not found'
    });
  }

  // Get user stats
  const stats = await dbUtils.get(
    `SELECT 
       COUNT(DISTINCT r.id) as recipe_count,
       COUNT(DISTINCT sr.recipe_id) as saved_recipes_count,
       AVG(rr.rating) as average_rating
     FROM users u
     LEFT JOIN recipes r ON u.id = r.author_id
     LEFT JOIN saved_recipes sr ON u.id = sr.user_id
     LEFT JOIN recipe_ratings rr ON r.id = rr.recipe_id
     WHERE u.id = ?`,
    [req.user!.id]
  );

  return res.json({
    success: true,
    data: {
      user,
      stats
    }
  });
});

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
export const updateProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { username, email, firstName, lastName, bio } = req.body;
  
  // Check if username or email is already taken by another user
  if (username || email) {
    const existingUser = await dbUtils.get(
      'SELECT id FROM users WHERE (email = ? OR username = ?) AND id != ?',
      [email || req.user!.email, username || req.user!.username, req.user!.id]
    );

    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'Username or email already taken'
      });
    }
  }

  // Handle profile image upload
  let profileImage = null;
  if (req.file) {
    profileImage = `/uploads/${req.file.filename}`;
  }

  // Build update query dynamically
  const updates = [];
  const values = [];

  if (username !== undefined) {
    updates.push('username = ?');
    values.push(username);
  }
  if (email !== undefined) {
    updates.push('email = ?');
    values.push(email);
  }
  if (firstName !== undefined) {
    updates.push('first_name = ?');
    values.push(firstName);
  }
  if (lastName !== undefined) {
    updates.push('last_name = ?');
    values.push(lastName);
  }
  if (bio !== undefined) {
    updates.push('bio = ?');
    values.push(bio);
  }
  if (profileImage) {
    updates.push('profile_image = ?');
    values.push(profileImage);
  }

  if (updates.length === 0) {
    return res.status(400).json({
      success: false,
      error: 'No fields to update'
    });
  }

  updates.push('updated_at = CURRENT_TIMESTAMP');
  values.push(req.user!.id);

  const sql = `UPDATE users SET ${updates.join(', ')} WHERE id = ?`;
  
  await dbUtils.run(sql, values);

  // Get updated user
  const user = await dbUtils.get(
    `SELECT id, username, email, first_name, last_name, bio, profile_image, created_at, updated_at 
     FROM users WHERE id = ?`,
    [req.user!.id]
  );

  return res.json({
    success: true,
    data: { user }
  });
});