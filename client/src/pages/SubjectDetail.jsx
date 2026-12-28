import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, BookText, Video, Play, FileText, FolderOpen, Plus, Trash2, X, Lock, ShoppingCart } from 'lucide-react';
import api, { getBackendUrl } from '../api/axios';
import { useAuthStore } from '../store/authStore';
import PurchaseModal from '../components/PurchaseModal';

const SubjectDetail = () => {
  const sectionOptions = [
    { value: 'notes', label: 'Notes' },
    { value: 'pyqs', label: 'PYQs' },
    { value: 'quantum', label: 'Quantum' },
    { value: 'syllabus', label: 'Syllabus' }
  ];
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [folders, setFolders] = useState([]);
  const [activeFolder, setActiveFolder] = useState(null);

  const [activeTab, setActiveTab] = useState('notes');
  const [activeSection, setActiveSection] = useState('notes');
  const [notes, setNotes] = useState([]);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  const [newFolderName, setNewFolderName] = useState('');
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadType, setUploadType] = useState('text');
  const [uploadForm, setUploadForm] = useState({ title: '', content: '', url: '', description: '', price: 0, previewText: '' });
  const [uploadFile, setUploadFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  const [selectedVideo, setSelectedVideo] = useState(null);
  const [selectedNote, setSelectedNote] = useState(null);
  const [purchaseNote, setPurchaseNote] = useState(null);

  const getVideoUrl = (video) => video?.youtubeUrl || video?.fileUrl || video?.videoUrl || '';
  const getPlayableVideoSrc = (url) => {
    if (!url) return '';
    if (/^https?:\/\//i.test(url)) return url;
    return `${getBackendUrl()}${url.startsWith('/') ? url : `/${url}`}`;
  };

  useEffect(() => {
    const fetchFolders = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/folders?subject=${id}`);
        setFolders(res.data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchFolders();
  }, [id]);

  useEffect(() => {
    const fetchContent = async () => {
      if (!activeFolder) return;
      setLoading(true);
      try {
        const [notesRes, videosRes] = await Promise.all([
          api.get(`/notes?subject=${id}&folder=${activeFolder._id}`),
          api.get(`/videos?subject=${id}&folder=${activeFolder._id}`)
        ]);
        setNotes(notesRes.data);
        setVideos(videosRes.data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchContent();
  }, [activeFolder, id]);

  const handleCreateFolder = async (e) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    try {
      setIsCreatingFolder(true);
      const res = await api.post('/folders', { name: newFolderName, subject: id });
      setFolders([res.data, ...folders]);
      setNewFolderName('');
    } catch (error) {
      console.error(error);
    } finally {
      setIsCreatingFolder(false);
    }
  };

  const handleDeleteFolder = async (e, folderId) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this folder? All content inside will be orphaned.')) {
      try {
        await api.delete(`/folders/${folderId}`);
        setFolders(folders.filter((f) => f._id !== folderId));
      } catch (error) {
        console.error(error);
      }
    }
  };

  const handleDeleteNote = async (e, noteId) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this note?')) {
      try {
        await api.delete(`/notes/${noteId}`);
        setNotes(notes.filter((n) => n._id !== noteId));
      } catch (error) {
        console.error(error);
        alert('Failed to delete note');
      }
    }
  };

  const handleDeleteVideo = async (e, videoId) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this video?')) {
      try {
        await api.delete(`/videos/${videoId}`);
        setVideos(videos.filter((v) => v._id !== videoId));
      } catch (error) {
        console.error(error);
        alert('Failed to delete video');
      }
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!activeFolder) return;
    try {
      setIsUploading(true);
      if (activeTab === 'videos') {
        let payload = { title: uploadForm.title, description: uploadForm.description, subject: id, folder: activeFolder._id, section: activeSection, duration: 0 };
        if (uploadType === 'file') {
          const formData = new FormData();
          formData.append('file', uploadFile);
          const uploadRes = await api.post('/videos/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
          payload = { ...payload, type: 'upload', fileUrl: uploadRes.data.fileUrl };
        } else {
          const url = uploadForm.url.trim();
          const isYoutube = url.includes('youtube.com') || url.includes('youtu.be');
          payload = isYoutube ? { ...payload, type: 'url', youtubeUrl: url } : { ...payload, type: 'upload', fileUrl: url };
        }
        const { data } = await api.post('/videos', payload);
        setVideos((prev) => [data, ...prev]);
      } else {
        let fileUrl = '';
        if (uploadType === 'pdf') {
          const formData = new FormData();
          formData.append('file', uploadFile);
          const uploadRes = await api.post('/notes/upload-pdf', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
          fileUrl = uploadRes.data.fileUrl;
        }
        const payload = {
          title: uploadForm.title,
          content: uploadType === 'text' ? uploadForm.content : '',
          previewText: uploadForm.previewText || '',
          price: Math.max(0, Number(uploadForm.price) || 0),
          type: uploadType,
          fileUrl,
          subject: id,
          folder: activeFolder._id,
          section: activeSection,
          color: '#2563eb'
        };
        const { data } = await api.post('/notes', payload);
        setNotes((prev) => [data, ...prev]);
      }
      setIsUploadOpen(false);
      setUploadForm({ title: '', content: '', url: '', description: '', price: 0, previewText: '' });
      setUploadFile(null);
    } catch (error) {
      console.error(error);
      alert(`Upload failed: ${error.response?.data?.message || error.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  const sectionMatches = (item) => (item?.section || 'notes') === activeSection;
  const filteredNotes = notes.filter(sectionMatches);
  const filteredVideos = videos.filter(sectionMatches);

  return (
    <div className="max-w-7xl mx-auto h-full flex flex-col space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (activeFolder) setActiveFolder(null);
              else navigate(-1);
            }}
            className="p-2 bg-dark-card border border-dark-border hover:bg-dark-cardHover text-dark-text transition-colors rounded-lg"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-dark-text">{activeFolder ? activeFolder.name : 'Subject Folders'}</h1>
            <p className="text-sm text-dark-muted">
              {activeFolder ? 'Browse materials in this folder' : 'Select a folder to view contents'}
            </p>
          </div>
        </div>

        {activeFolder && user?.role === 'admin' && (
          <button onClick={() => setIsUploadOpen(true)} className="btn-primary text-sm inline-flex items-center gap-1.5">
            <Plus size={16} /> Upload Content
          </button>
        )}
      </div>

      {!activeFolder ? (
        <div className="flex-1 flex flex-col">
          {loading ? (
            <div className="flex-1 flex items-center justify-center py-20">
              <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pb-6">
              {folders.map((folder) => (
                <div
                  key={folder._id}
                  onClick={() => setActiveFolder(folder)}
                  className="bg-dark-card border border-dark-border rounded-xl p-5 flex items-center cursor-pointer hover:border-primary/50 shadow-sm transition-colors group"
                >
                  <div className="w-11 h-11 rounded-lg bg-primary/10 flex items-center justify-center text-primary mr-3.5 shrink-0">
                    <FolderOpen size={22} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-base text-dark-text group-hover:text-primary transition-colors truncate">{folder.name}</h3>
                    <p className="text-xs text-dark-muted">Open folder</p>
                  </div>
                  {user?.role === 'admin' && (
                    <button onClick={(e) => handleDeleteFolder(e, folder._id)} className="p-2 text-dark-muted hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors">
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))}
              {folders.length === 0 && (
                <div className="col-span-full py-16 text-center text-sm text-dark-muted bg-dark-card border border-dark-border border-dashed rounded-xl">
                  No folders created for this subject yet.
                </div>
              )}
            </div>
          )}

          {user?.role === 'admin' && (
            <div className="pt-5 mt-auto border-t border-dark-border">
              <form onSubmit={handleCreateFolder} className="flex flex-col sm:flex-row gap-3">
                <input type="text" placeholder="New folder name (e.g. Unit 1)..." className="input-field flex-1 max-w-sm" value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)} required />
                <button type="submit" disabled={isCreatingFolder} className="btn-primary text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap">
                  <Plus size={16} />
                  {isCreatingFolder ? 'Creating...' : 'Create Folder'}
                </button>
              </form>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 flex flex-col space-y-5">
          <div className="flex p-1 bg-dark-card border border-dark-border w-fit rounded-lg shadow-sm">
            <button onClick={() => setActiveTab('notes')} className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'notes' ? 'bg-primary text-white' : 'text-dark-muted hover:text-dark-text'}`}>
              <BookText size={16} /> Notes & PDFs <span className="ml-1 bg-black/10 px-1.5 py-0.5 rounded text-xs">{filteredNotes.length}</span>
            </button>
            <button onClick={() => setActiveTab('videos')} className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'videos' ? 'bg-primary text-white' : 'text-dark-muted hover:text-dark-text'}`}>
              <Video size={16} /> Video Lectures <span className="ml-1 bg-black/10 px-1.5 py-0.5 rounded text-xs">{filteredVideos.length}</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {sectionOptions.map((section) => (
              <button
                key={section.value}
                onClick={() => setActiveSection(section.value)}
                className={`px-3.5 py-1.5 rounded-lg border text-sm font-medium transition-colors ${activeSection === section.value ? 'bg-primary/10 border-primary text-primary' : 'bg-dark-card border-dark-border text-dark-muted hover:text-dark-text'}`}
              >
                {section.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="flex-1 flex items-center justify-center py-20">
              <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full"></div>
            </div>
          ) : activeTab === 'notes' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredNotes.map((note) => {
                const price = Number(note.price || 0);
                const isLocked = Boolean(note.isLocked);
                return (
                  <div
                    key={note._id}
                    className="bg-dark-card border border-dark-border hover:border-primary/50 rounded-xl p-5 shadow-sm flex flex-col cursor-pointer relative transition-colors"
                    onClick={() => {
                      if (isLocked) setPurchaseNote(note);
                      else if (note.type === 'pdf') {
                        const fullUrl = note.fileUrl.startsWith('http') ? note.fileUrl : `${getBackendUrl()}${note.fileUrl}`;
                        window.open(`/view-pdf?url=${encodeURIComponent(fullUrl)}&title=${encodeURIComponent(note.title)}`, '_blank');
                      } else setSelectedNote(note);
                    }}
                  >
                    {user?.role === 'admin' && (
                      <button onClick={(e) => handleDeleteNote(e, note._id)} className="absolute top-3.5 right-3.5 p-1.5 text-dark-muted hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-md transition-colors">
                        <Trash2 size={15} />
                      </button>
                    )}
                    <div className="flex items-center gap-2.5 mb-2.5 pr-8">
                      <div className="p-2 rounded-lg bg-dark-bg border border-dark-border">
                        {isLocked ? <Lock className="text-amber-500" size={16} /> : note.type === 'pdf' ? <FileText className="text-red-500" size={18} /> : <BookText className="text-primary" size={18} />}
                      </div>
                      <h3 className="font-semibold text-base text-dark-text line-clamp-1">{note.title}</h3>
                    </div>
                    <p className="text-dark-muted text-sm line-clamp-2 flex-1 mb-4">
                      {note.content ? note.content.replace(/<[^>]*>?/gm, '') : 'PDF document'}
                    </p>
                    <div className="flex items-center justify-between pt-3 border-t border-dark-border">
                      <span className={`text-xs px-2 py-0.5 rounded-md font-semibold ${price > 0 ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'}`}>
                        {price > 0 ? `₹${price}` : 'Free'}
                      </span>
                      {isLocked ? (
                        <button onClick={(e) => { e.stopPropagation(); setPurchaseNote(note); }} className="btn-primary text-xs py-1.5 px-3 inline-flex items-center gap-1">
                          <ShoppingCart size={12} /> Buy Now
                        </button>
                      ) : (
                        <span className="text-xs text-dark-muted">{new Date(note.updatedAt).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                );
              })}
              {filteredNotes.length === 0 && (
                <div className="col-span-full py-12 text-center text-sm text-dark-muted bg-dark-card border border-dashed border-dark-border rounded-xl">
                  <FileText size={32} className="mx-auto mb-2 opacity-40" />
                  No {activeSection.toUpperCase()} notes available in this folder.
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredVideos.map((video) => (
                <div key={video._id} className="bg-dark-card border border-dark-border hover:border-primary/50 rounded-xl overflow-hidden shadow-sm cursor-pointer relative transition-colors group" onClick={() => setSelectedVideo(video)}>
                  {user?.role === 'admin' && (
                    <button onClick={(e) => handleDeleteVideo(e, video._id)} className="absolute top-2.5 right-2.5 p-1.5 text-white bg-slate-900/70 hover:bg-red-600 rounded-md transition-colors z-20"><Trash2 size={14} /></button>
                  )}
                  <div className="relative aspect-video bg-slate-900">
                    <img src={video.thumbnail || 'https://images.unsplash.com/photo-1610484826967-09c5720778c7?w=800&q=80'} alt={video.title} className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-11 h-11 rounded-full bg-primary/90 flex items-center justify-center text-white shadow"><Play size={18} className="ml-0.5" fill="currentColor" /></div>
                    </div>
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-sm text-dark-text line-clamp-2 group-hover:text-primary transition-colors">{video.title}</h3>
                  </div>
                </div>
              ))}
              {filteredVideos.length === 0 && (
                <div className="col-span-full py-12 text-center text-sm text-dark-muted bg-dark-card border border-dashed border-dark-border rounded-xl">
                  <Video size={32} className="mx-auto mb-2 opacity-40" />
                  No {activeSection.toUpperCase()} videos available in this folder.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Upload Modal */}
      {isUploadOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px] z-[130] flex items-center justify-center px-4">
          <div className="bg-dark-card border border-dark-border rounded-xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-dark-text">Upload to {activeFolder?.name}</h3>
              <button onClick={() => setIsUploadOpen(false)} className="p-1 text-dark-muted hover:text-dark-text"><X size={18} /></button>
            </div>
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-sm text-dark-text mb-1 font-medium">Title</label>
                <input className="input-field" value={uploadForm.title} onChange={(e) => setUploadForm((p) => ({ ...p, title: e.target.value }))} placeholder="Enter title..." required />
              </div>
              {activeTab === 'videos' ? (
                <>
                  <div>
                    <label className="block text-sm text-dark-text mb-1 font-medium">Description</label>
                    <textarea className="input-field resize-none h-20" value={uploadForm.description} onChange={(e) => setUploadForm((p) => ({ ...p, description: e.target.value }))} placeholder="Brief description..." />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <button type="button" onClick={() => setUploadType('url')} className={`py-2 rounded-lg border text-sm font-medium transition-colors ${uploadType === 'url' ? 'border-primary bg-primary/10 text-primary' : 'border-dark-border text-dark-muted hover:bg-dark-bg'}`}>Paste URL</button>
                    <button type="button" onClick={() => setUploadType('file')} className={`py-2 rounded-lg border text-sm font-medium transition-colors ${uploadType === 'file' ? 'border-primary bg-primary/10 text-primary' : 'border-dark-border text-dark-muted hover:bg-dark-bg'}`}>Upload File</button>
                  </div>
                  {uploadType === 'url' ? (
                    <input type="url" className="input-field" value={uploadForm.url} onChange={(e) => setUploadForm((p) => ({ ...p, url: e.target.value }))} placeholder="YouTube or direct video URL" required />
                  ) : (
                    <input type="file" accept="video/mp4,video/webm,video/ogg" className="input-field py-2" onChange={(e) => setUploadFile(e.target.files[0])} required />
                  )}
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-sm text-dark-text mb-1 font-medium">Price (₹ INR, 0 = Free)</label>
                    <input type="number" min="0" className="input-field" value={uploadForm.price} onChange={(e) => setUploadForm((p) => ({ ...p, price: e.target.value }))} />
                  </div>
                  {Number(uploadForm.price) > 0 && (
                    <div>
                      <label className="block text-sm text-dark-text mb-1 font-medium">Preview Description</label>
                      <input className="input-field" value={uploadForm.previewText} onChange={(e) => setUploadForm((p) => ({ ...p, previewText: e.target.value }))} placeholder="Short summary shown before buying" />
                    </div>
                  )}
                  <div className="flex gap-3">
                    <button type="button" onClick={() => setUploadType('text')} className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors ${uploadType === 'text' ? 'border-primary bg-primary/10 text-primary' : 'border-dark-border text-dark-muted hover:bg-dark-bg'}`}>Text Content</button>
                    <button type="button" onClick={() => setUploadType('pdf')} className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors ${uploadType === 'pdf' ? 'border-primary bg-primary/10 text-primary' : 'border-dark-border text-dark-muted hover:bg-dark-bg'}`}>PDF File</button>
                  </div>
                  {uploadType === 'text' ? (
                    <textarea className="input-field h-28 resize-none" value={uploadForm.content} onChange={(e) => setUploadForm((p) => ({ ...p, content: e.target.value }))} required />
                  ) : (
                    <input type="file" accept=".pdf" className="input-field py-2" onChange={(e) => setUploadFile(e.target.files[0])} required />
                  )}
                </>
              )}
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setIsUploadOpen(false)} className="btn-secondary text-sm">Cancel</button>
                <button type="submit" disabled={isUploading} className="btn-primary text-sm inline-flex items-center gap-2"><FileText size={15} /> {isUploading ? 'Uploading...' : 'Upload'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedNote && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] px-4">
          <div className="bg-dark-card border border-dark-border rounded-xl shadow-xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-dark-border flex justify-between items-center bg-dark-bg">
              <h2 className="text-lg font-bold text-dark-text flex items-center gap-2"><BookText className="text-primary" size={18} />{selectedNote.title}</h2>
              <button onClick={() => setSelectedNote(null)} className="p-1.5 rounded-lg hover:bg-dark-cardHover text-dark-muted hover:text-dark-text"><X size={18} /></button>
            </div>
            <div className="p-6 overflow-y-auto flex-1 whitespace-pre-wrap text-sm text-dark-text leading-relaxed">{selectedNote.content}</div>
          </div>
        </div>
      )}

      {selectedVideo && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-900/75 backdrop-blur-sm px-4">
          <div className="w-full max-w-4xl bg-dark-card border border-dark-border rounded-xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-dark-border">
              <h2 className="text-base font-semibold text-dark-text truncate pr-4">{selectedVideo.title}</h2>
              <button onClick={() => setSelectedVideo(null)} className="p-1.5 rounded-lg hover:bg-dark-cardHover text-dark-muted hover:text-dark-text"><X size={18} /></button>
            </div>
            <div className="aspect-video bg-black">
              {(() => {
                const videoUrl = getVideoUrl(selectedVideo);
                if (!videoUrl) return <div className="w-full h-full flex items-center justify-center text-white text-sm">Unable to load video.</div>;
                const isYoutube = videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be');
                const youtubeId = isYoutube ? (videoUrl.includes('v=') ? videoUrl.split('v=')[1].split('&')[0] : videoUrl.split('youtu.be/')[1].split('?')[0]) : null;
                return isYoutube ? (
                  <iframe className="w-full h-full" src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1`} title={selectedVideo.title} allowFullScreen></iframe>
                ) : (
                  <video className="w-full h-full" controls autoPlay src={getPlayableVideoSrc(videoUrl)}></video>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {purchaseNote && (
        <PurchaseModal
          note={purchaseNote}
          onClose={() => setPurchaseNote(null)}
          onSuccess={(unlockedNote) => {
            setNotes((prev) => prev.map((it) => (it._id === unlockedNote._id ? { ...it, ...unlockedNote } : it)));
          }}
        />
      )}
    </div>
  );
};

export default SubjectDetail;
