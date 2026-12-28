import React, { useState, useEffect } from 'react';
import { X, Lock, Mail, CheckCircle2, AlertCircle, ShieldCheck, IndianRupee } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuthStore } from '../store/authStore';
import { loadRazorpayScript } from '../utils/razorpay';

const PurchaseModal = ({ note, onClose, onSuccess }) => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [email, setEmail] = useState(user?.email || '');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [gatewayConfigured, setGatewayConfigured] = useState(true);
  const [completed, setCompleted] = useState(null);

  useEffect(() => {
    let mounted = true;
    api.get('/payments/config')
      .then(({ data }) => {
        if (mounted) setGatewayConfigured(Boolean(data.configured));
      })
      .catch(() => {
        if (mounted) setGatewayConfigured(false);
      });
    return () => { mounted = false; };
  }, []);

  if (!note) return null;

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!user) {
      onClose();
      navigate('/login');
      return;
    }

    setError('');
    setProcessing(true);

    try {
      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded) {
        throw new Error('Could not load Razorpay checkout. Please check your internet connection.');
      }

      const { data: orderData } = await api.post('/payments/create-order', {
        noteId: note._id,
        email: email.trim()
      });

      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'NoteVault Pro',
        description: orderData.noteTitle,
        order_id: orderData.orderId,
        prefill: {
          name: orderData.buyerName,
          email: orderData.buyerEmail
        },
        theme: {
          color: '#2563eb'
        },
        handler: async (response) => {
          try {
            const { data: verifyData } = await api.post('/payments/verify', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            });
            setCompleted(verifyData);
            if (onSuccess && verifyData.note) {
              onSuccess(verifyData.note);
            }
          } catch (verifyErr) {
            setError(verifyErr.response?.data?.message || 'Payment verification failed. Contact support with your payment ID.');
          } finally {
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setProcessing(false);
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        setError(resp?.error?.description || 'Payment failed. Please try again.');
        setProcessing(false);
      });
      rzp.open();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to start checkout.');
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px] z-[150] flex items-center justify-center px-4">
      <div className="bg-dark-card border border-dark-border rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-dark-border bg-dark-bg">
          <div className="flex items-center gap-2">
            <Lock size={18} className="text-primary" />
            <h3 className="text-base font-bold text-dark-text">
              {completed ? 'Purchase Successful' : 'Unlock & Email Notes'}
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Close checkout"
            className="p-1 text-dark-muted hover:text-dark-text rounded-md"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {completed ? (
            <div className="text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400 flex items-center justify-center">
                <CheckCircle2 size={30} />
              </div>
              <div>
                <h4 className="text-lg font-bold text-dark-text">Payment Verified!</h4>
                <p className="text-sm text-dark-muted mt-1 leading-relaxed">
                  {completed.emailSent ? (
                    <>Your notes for <strong>{note.title}</strong> have been sent to <strong>{completed.buyerEmail}</strong>.</>
                  ) : (
                    <>Your notes are unlocked! Email delivery had a temporary issue ({completed.emailError || 'check SMTP settings'}), you can resend anytime from My Purchases.</>
                  )}
                </p>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    onClose();
                    navigate('/purchases');
                  }}
                  className="btn-secondary flex-1 text-sm"
                >
                  My Purchases
                </button>
                <button onClick={onClose} className="btn-primary flex-1 text-sm">
                  View Note Now
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Item summary */}
              <div className="bg-dark-bg border border-dark-border rounded-xl p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs uppercase font-semibold text-dark-muted tracking-wide">
                      {note.type === 'pdf' ? 'PDF Notes' : 'Text Notes'}
                    </p>
                    <h4 className="font-semibold text-base text-dark-text leading-snug mt-0.5">
                      {note.title}
                    </h4>
                  </div>
                  <div className="flex items-center text-xl font-bold text-primary shrink-0">
                    <IndianRupee size={18} />
                    {note.price}
                  </div>
                </div>
                <p className="text-xs text-dark-muted">
                  Instant access in your account + delivered straight to your email inbox.
                </p>
              </div>

              {!gatewayConfigured && (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 dark:bg-amber-500/10 dark:border-amber-500/30 dark:text-amber-300 rounded-lg p-3.5 text-xs flex items-start gap-2.5">
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Payment gateway keys not configured yet.</p>
                    <p className="mt-0.5">Add <code>RAZORPAY_KEY_ID</code> and <code>RAZORPAY_KEY_SECRET</code> in <code>server/.env</code> to enable live/test payments.</p>
                  </div>
                </div>
              )}

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-400 rounded-lg p-3 text-xs font-medium">
                  {error}
                </div>
              )}

              {!user ? (
                <div className="text-center space-y-3">
                  <p className="text-sm text-dark-muted">
                    Please sign in so we can save this note in your account and send it to your email.
                  </p>
                  <button
                    onClick={() => {
                      onClose();
                      navigate('/login');
                    }}
                    className="btn-primary w-full text-sm"
                  >
                    Sign In to Purchase
                  </button>
                </div>
              ) : (
                <form onSubmit={handleCheckout} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-dark-text mb-1.5">
                      Email Address (notes will be sent here)
                    </label>
                    <div className="relative">
                      <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-muted" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="input-field pl-9"
                        placeholder="you@example.com"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={processing || !gatewayConfigured}
                    className="btn-primary w-full py-3 inline-flex items-center justify-center gap-2 text-sm"
                  >
                    {processing ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Processing...
                      </>
                    ) : (
                      <>
                        Pay ₹{note.price} with Razorpay
                      </>
                    )}
                  </button>

                  <p className="text-[11px] text-dark-muted flex items-center justify-center gap-1.5">
                    <ShieldCheck size={14} className="text-emerald-600" />
                    Secure checkout via UPI, Cards, NetBanking & Wallets
                  </p>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default PurchaseModal;
