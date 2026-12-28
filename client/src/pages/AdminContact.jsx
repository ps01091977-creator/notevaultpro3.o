import React, { useEffect, useState } from 'react';
import { Mail, CheckCircle2, Trash2, Search, Inbox, AlertCircle } from 'lucide-react';
import api from '../api/axios';

const AdminContact = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchMessages();
  }, []);

  const fetchMessages = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/contact');
      setMessages(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await api.put(`/contact/${id}/read`);
      setMessages(messages.map(msg => msg._id === id ? { ...msg, status: 'read' } : msg));
    } catch (error) {
      console.error(error);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this message?')) {
      try {
        await api.delete(`/contact/${id}`);
        setMessages(messages.filter(msg => msg._id !== id));
      } catch (error) {
        console.error(error);
      }
    }
  };

  const filteredMessages = messages.filter(msg =>
    msg.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    msg.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    msg.subject.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto flex flex-col h-full space-y-6 pb-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-dark-text flex items-center gap-2">
            <Inbox className="text-primary" size={22} /> Enquiries
          </h1>
          <p className="text-dark-muted text-sm mt-0.5">Manage inquiries and support requests from users.</p>
        </div>

        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-muted" size={16} />
          <input
            type="text"
            placeholder="Search messages..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-9 py-2"
          />
        </div>
      </div>

      <div className="flex-1 bg-dark-card border border-dark-border rounded-xl shadow-sm overflow-hidden flex flex-col">
        {loading ? (
          <div className="flex-1 flex items-center justify-center p-12">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary border-t-transparent"></div>
          </div>
        ) : filteredMessages.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
            <div className="w-12 h-12 rounded-full bg-dark-bg border border-dark-border flex items-center justify-center text-dark-muted mb-3">
              <Mail size={24} />
            </div>
            <h3 className="text-lg font-semibold text-dark-text mb-1">No messages found</h3>
            <p className="text-sm text-dark-muted">When users contact you, their messages will appear here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-dark-bg border-b border-dark-border">
                  <th className="p-4 text-xs font-semibold uppercase tracking-wider text-dark-muted">Status</th>
                  <th className="p-4 text-xs font-semibold uppercase tracking-wider text-dark-muted">User</th>
                  <th className="p-4 text-xs font-semibold uppercase tracking-wider text-dark-muted">Subject & Message</th>
                  <th className="p-4 text-xs font-semibold uppercase tracking-wider text-dark-muted">Date</th>
                  <th className="p-4 text-xs font-semibold uppercase tracking-wider text-dark-muted text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredMessages.map((msg) => (
                  <tr
                    key={msg._id}
                    className={`border-b border-dark-border transition-colors ${msg.status === 'unread' ? 'bg-primary/5' : 'hover:bg-dark-bg/60'}`}
                  >
                    <td className="p-4 align-top">
                      {msg.status === 'unread' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                          <AlertCircle size={13} /> New
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-dark-bg text-dark-muted text-xs font-medium border border-dark-border">
                          Read
                        </span>
                      )}
                    </td>
                    <td className="p-4 align-top">
                      <div className="font-semibold text-sm text-dark-text">{msg.name}</div>
                      <a href={`mailto:${msg.email}`} className="text-xs text-primary hover:underline">{msg.email}</a>
                    </td>
                    <td className="p-4 align-top max-w-md">
                      <div className="font-semibold text-sm text-dark-text mb-0.5">{msg.subject}</div>
                      <p className="text-xs text-dark-muted whitespace-pre-wrap leading-relaxed">{msg.message}</p>
                    </td>
                    <td className="p-4 align-top whitespace-nowrap text-xs text-dark-muted">
                      {new Date(msg.createdAt).toLocaleDateString()} <br />
                      <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </td>
                    <td className="p-4 align-top text-right whitespace-nowrap space-x-1.5">
                      {msg.status === 'unread' && (
                        <button
                          onClick={() => handleMarkAsRead(msg._id)}
                          className="p-2 bg-dark-card border border-dark-border rounded-lg text-primary hover:bg-primary/10 transition-colors"
                          title="Mark as Read"
                        >
                          <CheckCircle2 size={15} />
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(msg._id)}
                        className="p-2 bg-dark-card border border-dark-border rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                        title="Delete"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminContact;
