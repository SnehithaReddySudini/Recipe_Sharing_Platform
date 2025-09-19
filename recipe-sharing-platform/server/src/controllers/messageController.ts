import { Request, Response } from 'express';
import { dbUtils } from '../database/init';
import { AuthRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

// @desc    Send a message to another user
// @route   POST /api/messages
// @access  Private
export const sendMessage = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { recipientId, content } = req.body;

  if (!recipientId || !content) {
    return res.status(400).json({
      success: false,
      error: 'Recipient ID and content are required'
    });
  }

  if (recipientId === req.user!.id) {
    return res.status(400).json({
      success: false,
      error: 'Cannot send message to yourself'
    });
  }

  // Check if recipient exists
  const recipient = await dbUtils.get(
    'SELECT id FROM users WHERE id = ?',
    [recipientId]
  );

  if (!recipient) {
    return res.status(404).json({
      success: false,
      error: 'Recipient not found'
    });
  }

  // Insert message
  const result = await dbUtils.run(`
    INSERT INTO messages (sender_id, recipient_id, content)
    VALUES (?, ?, ?)
  `, [req.user!.id, recipientId, content.trim()]);

  // Get the created message with user info
  const message = await dbUtils.get(`
    SELECT 
      m.*,
      u.username as sender_username,
      u.profile_image as sender_profile_image
    FROM messages m
    LEFT JOIN users u ON m.sender_id = u.id
    WHERE m.id = ?
  `, [result.lastID]);

  return res.status(201).json({
    success: true,
    data: { message }
  });
});

// @desc    Get user's conversations
// @route   GET /api/messages/conversations
// @access  Private
export const getConversations = asyncHandler(async (req: AuthRequest, res: Response) => {
  const conversations = await dbUtils.all(`
    SELECT DISTINCT
      CASE 
        WHEN m.sender_id = ? THEN m.recipient_id
        ELSE m.sender_id
      END as other_user_id,
      u.username as other_username,
      u.profile_image as other_profile_image,
      m.content as last_message,
      m.created_at as last_message_time,
      COUNT(CASE WHEN m.recipient_id = ? AND m.is_read = 0 THEN 1 END) as unread_count
    FROM messages m
    LEFT JOIN users u ON (
      CASE 
        WHEN m.sender_id = ? THEN m.recipient_id
        ELSE m.sender_id
      END = u.id
    )
    WHERE m.sender_id = ? OR m.recipient_id = ?
    GROUP BY other_user_id, u.username, u.profile_image, m.content, m.created_at
    ORDER BY last_message_time DESC
  `, [req.user!.id, req.user!.id, req.user!.id, req.user!.id, req.user!.id]);

  return res.json({
    success: true,
    data: { conversations }
  });
});

// @desc    Get messages with a specific user
// @route   GET /api/messages/:userId
// @access  Private
export const getMessages = asyncHandler(async (req: AuthRequest, res: Response) => {
  const otherUserId = req.params.userId;
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 50;
  const offset = (page - 1) * limit;

  // Check if conversation exists
  const conversation = await dbUtils.get(`
    SELECT 1 FROM messages 
    WHERE (sender_id = ? AND recipient_id = ?) OR (sender_id = ? AND recipient_id = ?)
    LIMIT 1
  `, [req.user!.id, otherUserId, otherUserId, req.user!.id]);

  if (!conversation) {
    return res.status(404).json({
      success: false,
      error: 'Conversation not found'
    });
  }

  // Get messages
  const messages = await dbUtils.all(`
    SELECT 
      m.*,
      u.username as sender_username,
      u.profile_image as sender_profile_image
    FROM messages m
    LEFT JOIN users u ON m.sender_id = u.id
    WHERE (m.sender_id = ? AND m.recipient_id = ?) OR (m.sender_id = ? AND m.recipient_id = ?)
    ORDER BY m.created_at DESC
    LIMIT ? OFFSET ?
  `, [req.user!.id, otherUserId, otherUserId, req.user!.id, limit, offset]);

  // Mark messages as read
  await dbUtils.run(`
    UPDATE messages 
    SET is_read = 1 
    WHERE sender_id = ? AND recipient_id = ? AND is_read = 0
  `, [otherUserId, req.user!.id]);

  // Get total count
  const totalResult = await dbUtils.get(`
    SELECT COUNT(*) as total
    FROM messages
    WHERE (sender_id = ? AND recipient_id = ?) OR (sender_id = ? AND recipient_id = ?)
  `, [req.user!.id, otherUserId, otherUserId, req.user!.id]);

  const total = totalResult.total;
  const totalPages = Math.ceil(total / limit);

  return res.json({
    success: true,
    data: {
      messages: messages.reverse(), // Show oldest first
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    }
  });
});

// @desc    Mark all messages as read
// @route   PUT /api/messages/read
// @access  Private
export const markMessagesAsRead = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { senderId } = req.body;

  if (senderId) {
    // Mark messages from specific sender as read
    await dbUtils.run(`
      UPDATE messages 
      SET is_read = 1 
      WHERE sender_id = ? AND recipient_id = ? AND is_read = 0
    `, [senderId, req.user!.id]);
  } else {
    // Mark all messages as read
    await dbUtils.run(`
      UPDATE messages 
      SET is_read = 1 
      WHERE recipient_id = ? AND is_read = 0
    `, [req.user!.id]);
  }

  return res.json({
    success: true,
    message: 'Messages marked as read'
  });
});
