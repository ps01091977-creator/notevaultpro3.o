import React from 'react';
import { BookOpen, Video, FileText, BarChart3, Layers, Clock, ShieldCheck, CheckCircle2, Monitor, Zap, Star, Users, Globe, Award } from 'lucide-react';
import { useSettingsStore } from '../store/settingsStore';

const IconMap = {
  BookOpen, Video, FileText, BarChart3, Layers, Clock, Monitor, Zap, Star, Users, Globe, Award
};

const FeaturesServices = () => {
  const { settings } = useSettingsStore();

  const features = settings?.features?.length > 0 ? settings.features : [
    { title: 'Structured Notes Library', desc: 'Access course, year, semester and subject-wise notes instantly without digging through cluttered folders.', icon: 'BookOpen' },
    { title: 'Video Lecture Bank', desc: 'Topic-level lecture organization with clean study paths and a distraction-free viewing experience.', icon: 'Video' },
    { title: 'PYQs & Quantum Packs', desc: 'Previous year papers and quick-revision bundles in one place to master exam patterns.', icon: 'FileText' },
    { title: 'Study Insights & Tracking', desc: 'Track your learning activity, measure progress, and stay consistent every week.', icon: 'BarChart3' },
    { title: 'Hierarchical Navigation', desc: 'Move smoothly from your degree program down to specific semesters, subjects, and units.', icon: 'Layers' },
    { title: 'Always Available', desc: '24/7 access to all materials from desktop, tablet, or mobile devices.', icon: 'Clock' }
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-12 pb-10">

      {/* Header */}
      <div className="text-center space-y-4 pt-6 max-w-2xl mx-auto">
        <span className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary font-semibold text-xs tracking-wide uppercase">
          What We Offer
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold text-dark-text tracking-tight">
          Features & Services
        </h1>
        <p className="text-base sm:text-lg text-dark-muted leading-relaxed">
          Practical tools and organized academic resources built to make exam preparation straightforward.
        </p>
      </div>

      {/* Features Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {features.map((item, index) => {
          const Icon = IconMap[item.icon] || BookOpen;
          return (
            <div
              key={index}
              className="bg-dark-card border border-dark-border rounded-xl p-6 shadow-sm hover:border-primary/40 transition-colors"
            >
              <div className="w-11 h-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-4">
                <Icon size={22} />
              </div>
              <h3 className="text-lg font-semibold text-dark-text mb-2">{item.title}</h3>
              <p className="text-sm text-dark-muted leading-relaxed">{item.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Summary Banner */}
      <div className="bg-dark-card border border-dark-border rounded-2xl p-8 sm:p-10 shadow-sm">
        <div className="flex flex-col md:flex-row gap-8 items-start md:items-center justify-between">
          <div className="space-y-3 max-w-xl">
            <div className="flex items-center gap-2 text-primary">
              <ShieldCheck size={22} />
              <span className="text-xs font-semibold uppercase tracking-wide">Built for Scale</span>
            </div>
            <h2 className="text-2xl font-bold text-dark-text">
              Academic Platform Extensions
            </h2>
            <p className="text-sm text-dark-muted leading-relaxed">
              Need branch-specific filters, role-based access, or dedicated analytics? NoteVault Pro is structured to support growing departments and student communities.
            </p>
          </div>
          <ul className="space-y-2.5 shrink-0">
            {['Custom Dashboards', 'Role-based Access', 'Analytics Overview', 'Organized Folder Hierarchy'].map((feature, i) => (
              <li key={i} className="flex items-center gap-2.5 text-sm text-dark-text font-medium">
                <CheckCircle2 size={18} className="text-primary" /> {feature}
              </li>
            ))}
          </ul>
        </div>
      </div>

    </div>
  );
};

export default FeaturesServices;
