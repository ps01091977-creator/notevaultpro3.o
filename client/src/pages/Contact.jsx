import React, { useState } from 'react';
import { Mail, Phone, MapPin, Send, MessageSquare, CheckCircle2 } from 'lucide-react';
import api from '../api/axios';

const Contact = () => {
  const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' });
  const [isSent, setIsSent] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSending(true);
    setError('');
    try {
      await api.post('/contact', formData);
      setIsSent(true);
      setFormData({ name: '', email: '', subject: '', message: '' });
      setTimeout(() => setIsSent(false), 6000);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to send message. Please try again later.');
      setTimeout(() => setError(''), 6000);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-10 pb-10">

      {/* Header */}
      <div className="text-center space-y-3 pt-6 max-w-2xl mx-auto">
        <span className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary font-semibold text-xs tracking-wide uppercase">
          Get in Touch
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold text-dark-text tracking-tight">
          Contact Us
        </h1>
        <p className="text-base sm:text-lg text-dark-muted leading-relaxed">
          Have a question, need support, or want to collaborate? Drop us a message and we will respond shortly.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Contact Details */}
        <div className="bg-dark-card border border-dark-border rounded-xl p-6 sm:p-8 shadow-sm space-y-8">
          <div>
            <h3 className="text-xl font-bold text-dark-text mb-2">Contact Details</h3>
            <p className="text-sm text-dark-muted leading-relaxed">
              Reach out through any of these channels. We usually reply within 24 hours.
            </p>
          </div>

          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                <Mail size={20} />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-dark-muted font-medium mb-0.5">Email</p>
                <a href="mailto:ps01091977@gmail.com" className="text-sm font-semibold text-dark-text hover:text-primary transition-colors break-all">
                  ps01091977@gmail.com
                </a>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center text-accent shrink-0">
                <Phone size={20} />
              </div>
              <div>
                <p className="text-xs text-dark-muted font-medium mb-0.5">Phone</p>
                <a href="tel:9557401677" className="text-sm font-semibold text-dark-text hover:text-primary transition-colors">
                  +91 9557401677
                </a>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                <MapPin size={20} />
              </div>
              <div>
                <p className="text-xs text-dark-muted font-medium mb-0.5">Location</p>
                <p className="text-sm font-semibold text-dark-text">Noida Sec-62</p>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-2 bg-dark-card border border-dark-border rounded-xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-2.5 mb-6">
            <MessageSquare className="text-primary" size={22} />
            <h2 className="text-xl font-bold text-dark-text">Send a Message</h2>
          </div>

          {isSent ? (
            <div className="bg-emerald-50 border border-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-500/30 rounded-xl p-8 text-center space-y-3">
              <CheckCircle2 size={36} className="text-emerald-600 dark:text-emerald-400 mx-auto" />
              <h3 className="text-xl font-bold text-emerald-700 dark:text-emerald-400">Message Sent!</h3>
              <p className="text-sm text-dark-text">Thank you for reaching out. We will get back to you shortly.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 dark:bg-red-500/10 dark:border-red-500/30 dark:text-red-400 rounded-lg p-3.5 text-sm font-medium">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-dark-text mb-1.5">Your Name</label>
                  <input
                    type="text"
                    required
                    disabled={isSending}
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="input-field disabled:opacity-60"
                    placeholder="John Doe"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-dark-text mb-1.5">Email Address</label>
                  <input
                    type="email"
                    required
                    disabled={isSending}
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="input-field disabled:opacity-60"
                    placeholder="john@example.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-dark-text mb-1.5">Subject</label>
                <input
                  type="text"
                  required
                  disabled={isSending}
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  className="input-field disabled:opacity-60"
                  placeholder="How can we help you?"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-dark-text mb-1.5">Message</label>
                <textarea
                  required
                  rows="5"
                  disabled={isSending}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="input-field resize-none disabled:opacity-60"
                  placeholder="Write your message here..."
                ></textarea>
              </div>

              <button
                type="submit"
                disabled={isSending}
                className="btn-primary w-full py-3 inline-flex items-center justify-center gap-2"
              >
                {isSending ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Sending Message...
                  </>
                ) : (
                  <>
                    Send Message <Send size={16} />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Contact;
