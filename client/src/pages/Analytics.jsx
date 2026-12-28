import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Flame, Star } from 'lucide-react';
import api from '../api/axios';

const Analytics = () => {
  const [data, setData] = useState({
    notesActivity: [],
    timePerSubject: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const [overviewRes, weeklyRes] = await Promise.all([
          api.get('/analytics/overview'),
          api.get('/analytics/weekly')
        ]);
        setData({
          timePerSubject: overviewRes.data.timePerSubject,
          notesActivity: weeklyRes.data.notesActivity
        });
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-dark-card border border-dark-border p-3 rounded-lg shadow-md">
          <p className="text-dark-text text-sm font-medium mb-0.5">{label}</p>
          <p className="text-primary text-sm font-bold">{`${payload[0].value} items`}</p>
        </div>
      );
    }
    return null;
  };

  const PieTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-dark-card border border-dark-border p-3 rounded-lg shadow-md">
          <p className="text-dark-text text-sm font-medium">{payload[0].name}</p>
          <p className="text-accent text-sm font-bold mt-0.5">{`${payload[0].value} min`}</p>
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-dark-text">Study Analytics</h1>
        <p className="text-sm text-dark-muted mt-0.5">Track your progress and study habits</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Activity */}
        <div className="bg-dark-card border border-dark-border rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-dark-text mb-6">Notes Created This Week</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.notesActivity} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" strokeOpacity={0.5} vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis stroke="#64748b" tickLine={false} axisLine={false} fontSize={12} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(37, 99, 235, 0.06)' }} />
                <Bar dataKey="notes" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Study Time by Subject */}
        <div className="bg-dark-card border border-dark-border rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-dark-text mb-6">Study Time by Subject (Minutes)</h2>
          <div className="h-72 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.timePerSubject}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={110}
                  paddingAngle={4}
                  dataKey="value"
                  stroke="none"
                >
                  {data.timePerSubject.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color || '#0f766e'} />
                  ))}
                </Pie>
                <Tooltip content={<PieTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-4 mt-2">
            {data.timePerSubject.map((item, i) => (
              <div key={i} className="flex items-center gap-2 text-xs text-dark-muted font-medium">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color || '#0f766e' }}></div>
                {item.name}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Study Streaks */}
      <div className="bg-dark-card border border-dark-border rounded-xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-dark-text mb-4">Study Streaks</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-dark-bg border border-dark-border rounded-xl p-5 flex items-center gap-4">
            <div className="w-11 h-11 rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400 flex items-center justify-center">
              <Flame size={22} />
            </div>
            <div>
              <p className="text-xs text-dark-muted font-medium">Current Streak</p>
              <h3 className="text-xl font-bold text-dark-text">5 Days</h3>
            </div>
          </div>
          <div className="bg-dark-bg border border-dark-border rounded-xl p-5 flex items-center gap-4">
            <div className="w-11 h-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Star size={22} />
            </div>
            <div>
              <p className="text-xs text-dark-muted font-medium">Longest Streak</p>
              <h3 className="text-xl font-bold text-dark-text">14 Days</h3>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
