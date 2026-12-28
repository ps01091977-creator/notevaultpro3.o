const User = require('../models/User');
const Course = require('../models/Course');
const Subject = require('../models/Subject');
const Note = require('../models/Note');
const Video = require('../models/Video');
const Order = require('../models/Order');
const ContactMessage = require('../models/ContactMessage');

// @desc    Get admin overview metrics
// @route   GET /api/admin/overview
// @access  Private/Admin
const getAdminOverview = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalAdmins,
      totalCourses,
      schoolBoards,
      collegeCourses,
      competitiveExams,
      totalSubjects,
      totalNotes,
      paidNotes,
      totalVideos,
      paidOrders,
      unreadEnquiries
    ] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ role: 'admin' }),
      Course.countDocuments({}),
      Course.countDocuments({ category: 'school' }),
      Course.countDocuments({ category: 'college' }),
      Course.countDocuments({ category: 'competitive' }),
      Subject.countDocuments({}),
      Note.countDocuments({}),
      Note.countDocuments({ price: { $gt: 0 } }),
      Video.countDocuments({}),
      Order.find({ status: 'paid' }).select('amount').lean(),
      ContactMessage.countDocuments({ status: 'unread' })
    ]);

    const totalRevenue = paidOrders.reduce((sum, o) => sum + (Number(o.amount) || 0), 0);

    res.json({
      totalUsers,
      totalAdmins,
      totalCourses,
      schoolBoards,
      collegeCourses,
      competitiveExams,
      totalSubjects,
      totalNotes,
      paidNotes,
      freeNotes: totalNotes - paidNotes,
      totalVideos,
      totalOrders: paidOrders.length,
      totalRevenue,
      unreadEnquiries
    });
  } catch (error) {
    next(error);
  }
};

// @desc    List all users (excluding sensitive fields)
// @route   GET /api/admin/users
// @access  Private/Admin
const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find({})
      .select('name email role isVerified avatar createdAt')
      .sort({ createdAt: -1 })
      .lean();
    res.json(users);
  } catch (error) {
    next(error);
  }
};

// @desc    Update user role or verification status
// @route   PUT /api/admin/users/:id
// @access  Private/Admin
const updateUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    const { role, isVerified } = req.body;

    if (role !== undefined) {
      if (!['user', 'admin'].includes(role)) {
        res.status(400);
        throw new Error('Invalid role');
      }
      if (String(user._id) === String(req.user._id) && role !== 'admin') {
        res.status(400);
        throw new Error('You cannot remove admin role from your own account');
      }
      user.role = role;
    }

    if (isVerified !== undefined) {
      user.isVerified = Boolean(isVerified);
    }

    await user.save();

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
      createdAt: user.createdAt
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a user
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }
    if (String(user._id) === String(req.user._id)) {
      res.status(400);
      throw new Error('You cannot delete your own admin account');
    }
    await user.deleteOne();
    res.json({ message: 'User removed' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAdminOverview, getAllUsers, updateUser, deleteUser };
