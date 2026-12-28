import React, { useEffect, useState } from 'react';
import { ShoppingBag, Download, Eye, Mail, CheckCircle2, IndianRupee, Receipt, Users, Bookmark, Lock, ShoppingCart } from 'lucide-react';
import { Link } from 'react-router-dom';
import api, { getBackendUrl } from '../api/axios';
import { useAuthStore } from '../store/authStore';
import PurchaseModal from '../components/PurchaseModal';

const MyPurchases = () => {
  const { user } = useAuthStore();
  const [tab, setTab] = useState('my'); // 'my' | 'saved' | 'admin'
  const [orders, setOrders] = useState([]);
  const [savedNotes, setSavedNotes] = useState([]);
  const [adminData, setAdminData] = useState({ orders: [], totalRevenue: 0, totalOrders: 0 });
  const [loading, setLoading] = useState(true);
  const [resendingId, setResendingId] = useState(null);
  const [purchaseNote, setPurchaseNote] = useState(null);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        if (tab === 'admin' && user?.role === 'admin') {
          const { data } = await api.get('/payments/admin/orders');
          setAdminData(data);
        } else if (tab === 'saved') {
          const { data } = await api.get('/bookmarks');
          setSavedNotes(data);
        } else {
          const { data } = await api.get('/payments/my-orders');
          setOrders(data);
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [tab, user]);

  const handleResendEmail = async (orderId) => {
    try {
      setResendingId(orderId);
      const { data } = await api.post(`/payments/resend-email/${orderId}`);
      showToast(data.message || 'Email sent!');
    } catch (error) {
      showToast(error.response?.data?.message || 'Failed to resend email.');
    } finally {
      setResendingId(null);
    }
  };

  const handleRemoveBookmark = async (noteId) => {
    try {
      await api.post(`/bookmarks/${noteId}`);
      setSavedNotes((prev) => prev.filter((n) => n._id !== noteId));
      showToast('Removed from saved notes.');
    } catch (err) {
      showToast('Failed to remove bookmark.');
    }
  };

  const getFileUrl = (fileUrl = '') => {
    if (!fileUrl) return '';
    return fileUrl.startsWith('http') ? fileUrl : `${getBackendUrl()}${fileUrl}`;
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-dark-text flex items-center gap-2.5">
            <ShoppingBag className="text-primary" size={26} />
            My Library
          </h1>
          <p className="text-sm text-dark-muted mt-0.5">
            Access your purchased notes, saved bookmarks, and email delivery anytime.
          </p>
        </div>

        <div className="flex p-1 bg-dark-card border border-dark-border rounded-lg w-fit">
          <button
            onClick={() => setTab('my')}
            className={`px-3.5 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === 'my' ? 'bg-primary text-white' : 'text-dark-muted hover:text-dark-text'}`}
          >
            Purchases
          </button>
          <button
            onClick={() => setTab('saved')}
            className={`px-3.5 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === 'saved' ? 'bg-primary text-white' : 'text-dark-muted hover:text-dark-text'}`}
          >
            Saved
          </button>
          {user?.role === 'admin' && (
            <button
              onClick={() => setTab('admin')}
              className={`px-3.5 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === 'admin' ? 'bg-primary text-white' : 'text-dark-muted hover:text-dark-text'}`}
            >
              All Sales
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-300 rounded-lg px-4 py-3 text-sm font-medium flex items-center gap-2">
          <CheckCircle2 size={16} />
          {toast}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full"></div>
        </div>
      ) : tab === 'saved' ? (
        savedNotes.length === 0 ? (
          <div className="bg-dark-card border border-dark-border border-dashed rounded-xl p-12 text-center space-y-3">
            <Bookmark size={36} className="mx-auto text-dark-muted opacity-50" />
            <h3 className="text-lg font-semibold text-dark-text">No saved notes yet</h3>
            <p className="text-sm text-dark-muted max-w-sm mx-auto">
              Bookmark notes while searching or browsing so you can quickly return to them before exams.
            </p>
            <div className="pt-2">
              <Link to="/search" className="btn-primary text-sm inline-block">Search Notes</Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedNotes.map((note) => {
              const price = Number(note.price || 0);
              const isLocked = Boolean(note.isLocked);
              const fullUrl = note.fileUrl ? getFileUrl(note.fileUrl) : '';
              return (
                <div key={note._id} className="bg-dark-card border border-dark-border rounded-xl p-5 shadow-sm flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-base text-dark-text">{note.title}</h3>
                      <span className={`px-2 py-0.5 rounded-md text-xs font-semibold shrink-0 ${price > 0 ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'}`}>
                        {price > 0 ? `₹${price}` : 'Free'}
                      </span>
                    </div>
                    <p className="text-xs text-dark-muted">{note.subject ? `${note.subject.course} • ${note.subject.name}` : 'Study Material'}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-3 border-t border-dark-border">
                    {isLocked ? (
                      <button onClick={() => setPurchaseNote(note)} className="btn-primary text-xs py-2 px-3 inline-flex items-center gap-1.5">
                        <Lock size={13} /> <ShoppingCart size={13} /> Buy • ₹{price}
                      </button>
                    ) : note.type === 'pdf' && fullUrl ? (
                      <>
                        <a href={`/view-pdf?url=${encodeURIComponent(fullUrl)}&title=${encodeURIComponent(note.title)}`} target="_blank" rel="noreferrer" className="btn-secondary text-xs py-2 px-3 inline-flex items-center gap-1.5">
                          <Eye size={14} /> Open PDF
                        </a>
                        <a href={fullUrl} download className="btn-primary text-xs py-2 px-3 inline-flex items-center gap-1.5">
                          <Download size={14} /> Download
                        </a>
                      </>
                    ) : null}
                    <button onClick={() => handleRemoveBookmark(note._id)} className="btn-secondary text-xs py-2 px-3 ml-auto">
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : tab === 'admin' && user?.role === 'admin' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-dark-card border border-dark-border rounded-xl p-5 shadow-sm flex items-center gap-4">
              <div className="w-11 h-11 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400 flex items-center justify-center">
                <IndianRupee size={22} />
              </div>
              <div>
                <p className="text-xs text-dark-muted font-medium">Total Revenue</p>
                <h3 className="text-2xl font-bold text-dark-text">₹{adminData.totalRevenue}</h3>
              </div>
            </div>
            <div className="bg-dark-card border border-dark-border rounded-xl p-5 shadow-sm flex items-center gap-4">
              <div className="w-11 h-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <Users size={22} />
              </div>
              <div>
                <p className="text-xs text-dark-muted font-medium">Total Paid Orders</p>
                <h3 className="text-2xl font-bold text-dark-text">{adminData.totalOrders}</h3>
              </div>
            </div>
          </div>

          <div className="bg-dark-card border border-dark-border rounded-xl shadow-sm overflow-hidden">
            {adminData.orders.length === 0 ? (
              <div className="p-12 text-center text-sm text-dark-muted">No sales yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-dark-bg border-b border-dark-border">
                      <th className="p-4 text-xs font-semibold uppercase text-dark-muted">Buyer</th>
                      <th className="p-4 text-xs font-semibold uppercase text-dark-muted">Note</th>
                      <th className="p-4 text-xs font-semibold uppercase text-dark-muted">Amount</th>
                      <th className="p-4 text-xs font-semibold uppercase text-dark-muted">Email</th>
                      <th className="p-4 text-xs font-semibold uppercase text-dark-muted">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminData.orders.map((order) => (
                      <tr key={order._id} className="border-b border-dark-border text-sm">
                        <td className="p-4">
                          <div className="font-medium text-dark-text">{order.buyerName || order.user?.name || 'Student'}</div>
                          <div className="text-xs text-dark-muted">{order.buyerEmail}</div>
                        </td>
                        <td className="p-4 text-dark-text font-medium">{order.note?.title || 'Deleted Note'}</td>
                        <td className="p-4 font-semibold text-primary">₹{order.amount}</td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${order.emailSent ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400' : 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'}`}>
                            {order.emailSent ? 'Sent' : 'Pending'}
                          </span>
                        </td>
                        <td className="p-4 text-xs text-dark-muted whitespace-nowrap">
                          {new Date(order.paidAt || order.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-dark-card border border-dark-border border-dashed rounded-xl p-12 text-center space-y-3">
          <Receipt size={36} className="mx-auto text-dark-muted opacity-50" />
          <h3 className="text-lg font-semibold text-dark-text">No purchases yet</h3>
          <p className="text-sm text-dark-muted max-w-sm mx-auto">
            Browse our school and college courses to find study notes. Any notes you buy will appear here and in your email.
          </p>
          <div className="pt-2">
            <Link to="/courses" className="btn-primary text-sm inline-block">Explore Courses</Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {orders.map((order) => {
            const note = order.note;
            const fullUrl = note?.fileUrl ? getFileUrl(note.fileUrl) : '';
            return (
              <div key={order._id} className="bg-dark-card border border-dark-border rounded-xl p-5 shadow-sm flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-semibold text-base text-dark-text">{note?.title || 'Note Unavailable'}</h3>
                    <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 text-xs font-semibold shrink-0">
                      ₹{order.amount} Paid
                    </span>
                  </div>
                  <p className="text-xs text-dark-muted">{note?.subject ? `${note.subject.course} • ${note.subject.name}` : 'Study Material'}</p>
                  <p className="text-xs text-dark-muted">
                    Sent to: <span className="text-dark-text font-medium">{order.buyerEmail}</span> • {new Date(order.paidAt || order.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 pt-3 border-t border-dark-border">
                  {note?.type === 'pdf' && fullUrl && (
                    <>
                      <a href={`/view-pdf?url=${encodeURIComponent(fullUrl)}&title=${encodeURIComponent(note.title)}`} target="_blank" rel="noreferrer" className="btn-secondary text-xs py-2 px-3 inline-flex items-center gap-1.5">
                        <Eye size={14} /> Open PDF
                      </a>
                      <a href={fullUrl} download className="btn-primary text-xs py-2 px-3 inline-flex items-center gap-1.5">
                        <Download size={14} /> Download
                      </a>
                    </>
                  )}
                  <button onClick={() => handleResendEmail(order._id)} disabled={resendingId === order._id} className="btn-secondary text-xs py-2 px-3 inline-flex items-center gap-1.5 ml-auto">
                    <Mail size={14} />
                    {resendingId === order._id ? 'Sending...' : 'Resend Email'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {purchaseNote && (
        <PurchaseModal
          note={purchaseNote}
          onClose={() => setPurchaseNote(null)}
          onSuccess={(unlocked) => {
            setSavedNotes((prev) => prev.map((it) => (it._id === unlocked._id ? { ...it, ...unlocked } : it)));
          }}
        />
      )}
    </div>
  );
};

export default MyPurchases;
