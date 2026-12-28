const crypto = require('crypto');
const Razorpay = require('razorpay');
const Note = require('../models/Note');
const Order = require('../models/Order');
const Notification = require('../models/Notification');
const sendEmail = require('../utils/sendEmail');

const getRazorpayClient = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return null;
  }
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
};

const buildAbsoluteUrl = (fileUrl, req) => {
  if (!fileUrl) return '';
  if (/^https?:\/\//i.test(fileUrl)) return fileUrl;
  const baseUrl = process.env.BACKEND_URL || `${req.protocol}://${req.get('host')}`;
  return `${baseUrl}${fileUrl.startsWith('/') ? fileUrl : `/${fileUrl}`}`;
};

const sendNoteDeliveryEmail = async ({ order, note, req }) => {
  const absoluteFileUrl = buildAbsoluteUrl(note.fileUrl, req);
  const isPdf = note.type === 'pdf' && absoluteFileUrl;
  const paidDate = new Date(order.paidAt || Date.now()).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });

  const escapeHtml = (str = '') =>
    String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const contentBlock = isPdf
    ? `
      <div style="margin: 24px 0; text-align: center;">
        <a href="${escapeHtml(absoluteFileUrl)}"
           style="display: inline-block; background-color: #2563eb; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 600; font-size: 15px;">
          Download PDF Notes
        </a>
      </div>
      <p style="font-size: 12px; color: #64748b; word-break: break-all;">
        Direct link: <a href="${escapeHtml(absoluteFileUrl)}" style="color: #2563eb;">${escapeHtml(absoluteFileUrl)}</a>
      </p>
    `
    : `
      <div style="margin: 20px 0; padding: 16px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; white-space: pre-wrap; font-size: 14px; color: #0f172a; line-height: 1.6;">
        ${escapeHtml(note.content || 'Content available inside your NoteVault Pro account.')}
      </div>
    `;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background-color: #2563eb; padding: 20px 24px; color: #ffffff;">
        <h2 style="margin: 0; font-size: 20px;">NoteVault Pro — Order Confirmed</h2>
        <p style="margin: 6px 0 0; font-size: 13px; opacity: 0.9;">Thank you for your purchase!</p>
      </div>
      <div style="padding: 24px; color: #0f172a;">
        <p style="margin-top: 0; font-size: 15px;">Hi ${escapeHtml(order.buyerName || 'Student')},</p>
        <p style="font-size: 14px; color: #475569; line-height: 1.6;">
          Your payment has been verified. Here are your purchased notes for <strong>${escapeHtml(note.title)}</strong>:
        </p>

        ${contentBlock}

        <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 13px; color: #475569;">
          <p style="margin: 4px 0;"><strong>Receipt / Payment ID:</strong> ${escapeHtml(order.razorpayPaymentId)}</p>
          <p style="margin: 4px 0;"><strong>Order ID:</strong> ${escapeHtml(order.razorpayOrderId)}</p>
          <p style="margin: 4px 0;"><strong>Amount Paid:</strong> ₹${order.amount}</p>
          <p style="margin: 4px 0;"><strong>Date:</strong> ${paidDate}</p>
        </div>

        <p style="margin-top: 24px; font-size: 12px; color: #64748b;">
          You can also access this anytime under <strong>My Purchases</strong> inside NoteVault Pro.
        </p>
      </div>
    </div>
  `;

  const message = isPdf
    ? `Hi ${order.buyerName || 'Student'},\n\nThank you for purchasing "${note.title}" (₹${order.amount}).\nDownload your PDF here: ${absoluteFileUrl}\n\nPayment ID: ${order.razorpayPaymentId}`
    : `Hi ${order.buyerName || 'Student'},\n\nThank you for purchasing "${note.title}" (₹${order.amount}).\n\n${note.content || ''}\n\nPayment ID: ${order.razorpayPaymentId}`;

  await sendEmail({
    email: order.buyerEmail,
    subject: `Your NoteVault Pro Notes: ${note.title}`,
    message,
    html
  });
};

// @desc    Get public Razorpay config status
// @route   GET /api/payments/config
// @access  Public
const getPaymentConfig = (req, res) => {
  const configured = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
  res.json({
    configured,
    keyId: configured ? process.env.RAZORPAY_KEY_ID : null,
    currency: 'INR'
  });
};

// @desc    Create a Razorpay order for purchasing a note
// @route   POST /api/payments/create-order
// @access  Private
const createOrder = async (req, res, next) => {
  try {
    const razorpay = getRazorpayClient();
    if (!razorpay) {
      res.status(503);
      throw new Error('Payment gateway is not configured. Please add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server/.env.');
    }

    const { noteId, email } = req.body;
    const deliveryEmail = (email || req.user.email || '').trim().toLowerCase();

    if (!noteId) {
      res.status(400);
      throw new Error('noteId is required');
    }
    if (!deliveryEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(deliveryEmail)) {
      res.status(400);
      throw new Error('A valid delivery email address is required');
    }

    const note = await Note.findById(noteId);
    if (!note) {
      res.status(404);
      throw new Error('Note not found');
    }

    const price = Number(note.price || 0);
    if (price <= 0) {
      res.status(400);
      throw new Error('This note is free and does not require payment');
    }

    const existingPaid = await Order.findOne({
      user: req.user._id,
      note: note._id,
      status: 'paid'
    });
    if (existingPaid) {
      res.status(400);
      throw new Error('You have already purchased this note. Check My Purchases.');
    }

    const amountInPaise = Math.round(price * 100);
    const rzpOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: `nv_${String(note._id).slice(-6)}_${Date.now().toString().slice(-6)}`,
      notes: {
        noteId: String(note._id),
        userId: String(req.user._id),
        buyerEmail: deliveryEmail
      }
    });

    await Order.create({
      user: req.user._id,
      note: note._id,
      buyerName: req.user.name || '',
      buyerEmail: deliveryEmail,
      amount: price,
      currency: 'INR',
      razorpayOrderId: rzpOrder.id,
      status: 'created'
    });

    res.status(201).json({
      orderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      noteTitle: note.title,
      buyerName: req.user.name || '',
      buyerEmail: deliveryEmail
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify Razorpay payment signature & email notes
// @route   POST /api/payments/verify
// @access  Private
const verifyPayment = async (req, res, next) => {
  try {
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      res.status(503);
      throw new Error('Payment gateway secret is not configured on the server.');
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      res.status(400);
      throw new Error('Incomplete payment verification data');
    }

    const order = await Order.findOne({ razorpayOrderId: razorpay_order_id, user: req.user._id }).populate('note');
    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const sigBuffer = Buffer.from(razorpay_signature, 'utf8');
    const expBuffer = Buffer.from(expectedSignature, 'utf8');
    const isValid = sigBuffer.length === expBuffer.length && crypto.timingSafeEqual(sigBuffer, expBuffer);

    if (!isValid) {
      order.status = 'failed';
      await order.save();
      res.status(400);
      throw new Error('Invalid payment signature. Verification failed.');
    }

    if (order.status !== 'paid') {
      order.status = 'paid';
      order.razorpayPaymentId = razorpay_payment_id;
      order.razorpaySignature = razorpay_signature;
      order.paidAt = new Date();
      await order.save();
    }

    // Deliver notes to buyer's email
    let emailError = null;
    try {
      await sendNoteDeliveryEmail({ order, note: order.note, req });
      order.emailSent = true;
      order.emailSentAt = new Date();
      await order.save();
    } catch (err) {
      console.error('Email delivery failed after payment:', err.message);
      emailError = err.message;
    }

    await Notification.create({
      isGlobal: false,
      recipient: req.user._id,
      title: 'Purchase Confirmed',
      message: order.emailSent
        ? `Payment received for "${order.note.title}". Notes sent to ${order.buyerEmail}.`
        : `Payment received for "${order.note.title}". Open My Purchases to access or resend email.`,
      type: 'purchase',
      link: '/purchases'
    });

    res.json({
      success: true,
      orderId: order._id,
      emailSent: order.emailSent,
      emailError,
      buyerEmail: order.buyerEmail,
      note: {
        ...order.note.toObject(),
        isPurchased: true,
        isLocked: false
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Resend purchased note email
// @route   POST /api/payments/resend-email/:orderId
// @access  Private
const resendNoteEmail = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.orderId).populate('note');
    if (!order || order.status !== 'paid') {
      res.status(404);
      throw new Error('Paid order not found');
    }
    if (String(order.user) !== String(req.user._id) && req.user.role !== 'admin') {
      res.status(403);
      throw new Error('Not authorized to resend this order');
    }
    if (!order.note) {
      res.status(404);
      throw new Error('Associated note no longer exists');
    }

    await sendNoteDeliveryEmail({ order, note: order.note, req });
    order.emailSent = true;
    order.emailSentAt = new Date();
    await order.save();

    res.json({ success: true, message: `Notes resent to ${order.buyerEmail}` });
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged-in user's paid orders
// @route   GET /api/payments/my-orders
// @access  Private
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id, status: 'paid' })
      .populate({
        path: 'note',
        populate: { path: 'subject', select: 'name course department semester' }
      })
      .sort({ paidAt: -1, createdAt: -1 });
    res.json(orders);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all paid orders (Admin)
// @route   GET /api/payments/admin/orders
// @access  Private/Admin
const getAllOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ status: 'paid' })
      .populate('user', 'name email')
      .populate('note', 'title price type section')
      .sort({ paidAt: -1, createdAt: -1 });
    const totalRevenue = orders.reduce((sum, o) => sum + (Number(o.amount) || 0), 0);
    res.json({ orders, totalRevenue, totalOrders: orders.length });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPaymentConfig,
  createOrder,
  verifyPayment,
  resendNoteEmail,
  getMyOrders,
  getAllOrders
};
