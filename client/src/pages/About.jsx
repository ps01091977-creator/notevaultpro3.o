import React from 'react';
import { BookOpen, Target, Users, Zap, Shield, Award } from 'lucide-react';
import { useSettingsStore } from '../store/settingsStore';

const About = () => {
  const { settings } = useSettingsStore();

  return (
    <div className="max-w-6xl mx-auto space-y-12 pb-10">

      {/* Header */}
      <div className="text-center space-y-4 pt-6 max-w-3xl mx-auto">
        <span className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary font-semibold text-xs tracking-wide uppercase">
          About {settings?.siteName || 'NoteVault Pro'}
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold text-dark-text tracking-tight">
          Making Academic Learning Simple & Organized
        </h1>
        <p className="text-base sm:text-lg text-dark-muted leading-relaxed">
          {settings?.aboutMission || 'We are on a mission to make quality study material easy to find. By eliminating clutter and organizing resources logically, we help students focus purely on learning.'}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { icon: Users, label: 'Active Learners', value: '10K+' },
          { icon: BookOpen, label: 'Study Resources', value: '500+' },
          { icon: Target, label: 'Success Rate', value: '98%' },
        ].map((stat, i) => (
          <div key={i} className="bg-dark-card border border-dark-border rounded-xl p-8 text-center shadow-sm">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary mx-auto mb-4">
              <stat.icon size={24} />
            </div>
            <h3 className="text-3xl font-bold text-dark-text mb-1">{stat.value}</h3>
            <p className="text-sm text-dark-muted font-medium">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Story Section */}
      <div className="bg-dark-card border border-dark-border rounded-2xl p-8 sm:p-12 flex flex-col md:flex-row items-center gap-10 shadow-sm">
        <div className="flex-1 space-y-4">
          <h2 className="text-2xl sm:text-3xl font-bold text-dark-text">Our Story</h2>
          <p className="text-dark-muted leading-relaxed whitespace-pre-line">
            {settings?.aboutStory || `NoteVault Pro started from a simple problem: finding the right study material before exams took longer than actually studying it.\nStudents had to scroll through countless group chats and unorganized drives.\n\nWe built this platform to bring order to that process. Every PDF, syllabus, previous year paper, and video lecture sits right where you expect it to be.`}
          </p>
        </div>
        <div className="flex-1 w-full">
          <img
            src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&q=80"
            alt="Students studying together"
            className="w-full h-auto rounded-xl border border-dark-border object-cover"
          />
        </div>
      </div>

      {/* Values */}
      <div className="space-y-8">
        <div className="text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-dark-text mb-2">Core Values</h2>
          <p className="text-dark-muted text-sm">The principles that guide everything we build.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: Zap, title: 'Speed & Simplicity', desc: 'No clutter or unnecessary steps. Find the material you need quickly.' },
            { icon: Shield, title: 'Quality Assured', desc: 'Every note and resource is reviewed to match university syllabi.' },
            { icon: Award, title: 'Student First', desc: 'Designed around clarity, readability, and real exam preparation.' }
          ].map((val, i) => (
            <div key={i} className="bg-dark-card border border-dark-border rounded-xl p-6 shadow-sm">
              <div className="w-11 h-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-4">
                <val.icon size={22} />
              </div>
              <h3 className="text-lg font-semibold text-dark-text mb-2">{val.title}</h3>
              <p className="text-sm text-dark-muted leading-relaxed">{val.desc}</p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};

export default About;
