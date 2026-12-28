const express = require('express');
const { getAdminOverview, getAllUsers, updateUser, deleteUser } = require('../controllers/adminController');
const { protect, admin } = require('../middleware/auth');

const router = express.Router();

// All routes in /api/admin require authenticated admin
router.use(protect, admin);

router.get('/overview', getAdminOverview);
router.get('/users', getAllUsers);
router.route('/users/:id')
  .put(updateUser)
  .delete(deleteUser);

module.exports = router;
