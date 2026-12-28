import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BookOpen, Plus, Trash2, ArrowLeft } from 'lucide-react';
import api from '../api/axios';
import { useAuthStore } from '../store/authStore';

const SubjectsList = () => {
  const { courseId, semester } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const [newSubjectName, setNewSubjectName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    fetchSubjects();
  }, [courseId, semester]);

  const fetchSubjects = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/subjects?semester=${semester}&course=${encodeURIComponent(courseId)}`);
      setSubjects(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;

    setIsCreating(true);
    try {
      const res = await api.post('/subjects', {
        name: newSubjectName,
        course: courseId,
        semester: parseInt(semester, 10),
        color: '#2563eb',
        emoji: '📚'
      });
      setSubjects([...subjects, res.data]);
      setNewSubjectName('');
    } catch (error) {
      console.error(error);
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteSubject = async (e, id) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this subject?')) {
      try {
        await api.delete(`/subjects/${id}`);
        setSubjects(subjects.filter(s => s._id !== id));
      } catch (error) {
        console.error(error);
      }
    }
  };

  return (
    <div className="max-w-6xl mx-auto h-full flex flex-col space-y-6">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(`/course/${courseId}/semesters`)}
          className="p-2 bg-dark-card border border-dark-border hover:bg-dark-cardHover text-dark-text transition-colors rounded-lg"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-dark-text">Subjects</h1>
          <p className="text-sm text-dark-muted">{courseId} - Semester {semester}</p>
        </div>
      </div>

      <div className="bg-dark-card border border-dark-border rounded-xl p-6 shadow-sm flex-1 flex flex-col">
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {subjects.map(subject => (
                <div
                  key={subject._id}
                  onClick={() => navigate(`/subjects/${subject._id}`)}
                  className="bg-dark-bg border border-dark-border rounded-xl p-4 flex items-center cursor-pointer hover:border-primary/50 transition-colors group"
                >
                  <div className="w-11 h-11 rounded-lg bg-primary/10 flex items-center justify-center text-xl mr-3.5 shrink-0">
                    {subject.emoji || '📚'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-base text-dark-text group-hover:text-primary transition-colors truncate">{subject.name}</h3>
                    <p className="text-xs text-dark-muted flex items-center gap-1 mt-0.5">
                      <BookOpen size={12} /> Access Materials
                    </p>
                  </div>
                  {user?.role === 'admin' && (
                    <button
                      onClick={(e) => handleDeleteSubject(e, subject._id)}
                      className="p-2 text-dark-muted hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))}

              {subjects.length === 0 && (
                <div className="col-span-full py-16 text-center text-sm text-dark-muted">
                  No subjects added for this semester yet.
                </div>
              )}
            </div>
          )}
        </div>

        {user?.role === 'admin' && (
          <div className="pt-5 mt-6 border-t border-dark-border">
            <form onSubmit={handleCreateSubject} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                placeholder="Add new subject name..."
                className="input-field flex-1"
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                required
              />
              <button
                type="submit"
                disabled={isCreating}
                className="btn-primary text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Plus size={16} />
                {isCreating ? 'Adding...' : 'Add Subject'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default SubjectsList;
