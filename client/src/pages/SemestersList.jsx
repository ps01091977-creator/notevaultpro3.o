import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Layers, ArrowLeft } from 'lucide-react';
import api from '../api/axios';

const SemestersList = () => {
  const { courseId } = useParams();
  const navigate = useNavigate();

  const [totalSemesters, setTotalSemesters] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCourse = async () => {
      try {
        const { data } = await api.get('/courses');
        const course = data.find(c => c.name === courseId);
        setTotalSemesters(course ? course.maxSemesters : 8);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchCourse();
  }, [courseId]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/courses')}
          className="p-2 bg-dark-card border border-dark-border hover:bg-dark-cardHover text-dark-text transition-colors rounded-lg"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-dark-text">{courseId} Semesters</h1>
          <p className="text-sm text-dark-muted">Select your semester</p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full"></div>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: totalSemesters }, (_, i) => i + 1).map((sem) => (
            <button
              key={sem}
              onClick={() => navigate(`/course/${courseId}/semesters/${sem}/subjects`)}
              className="bg-dark-card border border-dark-border hover:border-primary/50 rounded-xl p-6 flex flex-col items-center justify-center shadow-sm transition-colors h-40"
            >
              <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-3">
                <Layers size={24} />
              </div>
              <h2 className="text-lg font-semibold text-dark-text">Semester {sem}</h2>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default SemestersList;
