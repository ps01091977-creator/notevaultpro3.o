import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Grid3X3, List, Download, Eye, Plus, FileText, FolderOpen, Trash2, Lock, ShoppingCart } from 'lucide-react';
import api, { getBackendUrl } from '../api/axios';
import { useAuthStore } from '../store/authStore';
import PurchaseModal from '../components/PurchaseModal';

const sectionByMaterial = {
  Syllabus: 'syllabus',
  PYQs: 'pyqs',
  Notes: 'notes',
  Quantum: 'quantum',
  'Video Lectures': 'video-lectures'
};

const CourseResults = () => {
  const { user } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();
  const params = useMemo(() => new URLSearchParams(location.search), [location.search]);

  const material = params.get('material') || 'Notes';
  const subjectId = params.get('subjectId') || '';
  const subjectName = params.get('subjectName') || 'Subject';
  const section = sectionByMaterial[material] || 'notes';

  const [view, setView] = useState('grid');
  const [items, setItems] = useState([]);
  const [folders, setFolders] = useState([]);
  const [activeFolder, setActiveFolder] = useState(null);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [purchaseNote, setPurchaseNote] = useState(null);

  const [loadingFolders, setLoadingFolders] = useState(true);
  const [loadingContent, setLoadingContent] = useState(false);

  const [newFolderName, setNewFolderName] = useState('');
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadType, setUploadType] = useState('text');
  const [uploadForm, setUploadForm] = useState({ title: '', content: '', url: '', description: '', price: 0, previewText: '' });
  const [uploadFile, setUploadFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  const getVideoSource = (video) => video?.youtubeUrl || video?.fileUrl || video?.videoUrl || '';
  const isYoutubeUrl = (url = '') => url.includes('youtube.com') || url.includes('youtu.be');
  const getYoutubeId = (url = '') => {
    if (!isYoutubeUrl(url)) return '';
    try {
      if (url.includes('v=')) return url.split('v=')[1].split('&')[0];
      if (url.includes('youtu.be/')) return url.split('youtu.be/')[1].split('?')[0];
    } catch (e) {}
    return '';
  };

  const getThumbnail = (video) => {
    const src = getVideoSource(video);
    if (isYoutubeUrl(src)) {
      const id = getYoutubeId(src);
      if (id) return `https://img.youtube.com/vi/${id}/maxresdefault.jpg`;
    }
    return 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=800&q=80';
  };
  const getPlayableVideoUrl = (url) => {
    if (!url) return '';
    if (/^https?:\/\//i.test(url)) return url;
    return `${getBackendUrl()}${url.startsWith('/') ? url : `/${url}`}`;
  };

  useEffect(() => {
    const fetchFolders = async () => {
      if (!subjectId) {
        setLoadingFolders(false);
        return;
      }
      try {
        setLoadingFolders(true);
        const { data } = await api.get(`/folders?subject=${subjectId}`);
        setFolders(data);

        const urlFolderId = params.get('folderId');
        if (urlFolderId) {
          const folder = data.find((f) => f._id === urlFolderId);
          if (folder) setActiveFolder(folder);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoadingFolders(false);
      }
    };
    fetchFolders();
  }, [subjectId, params]);

  useEffect(() => {
    const fetchData = async () => {
      if (!subjectId || !activeFolder) {
        setItems([]);
        return;
      }
      try {
        setLoadingContent(true);
        if (material === 'Video Lectures') {
          const { data } = await api.get(`/videos?subject=${subjectId}&section=${section}&folder=${activeFolder._id}`);
          setItems(data);
          const urlVideoId = params.get('videoId');
          if (urlVideoId) {
            const vid = data.find((v) => v._id === urlVideoId);
            if (vid) setSelectedVideo(vid);
          } else {
            setSelectedVideo(null);
          }
        } else {
          const { data } = await api.get(`/notes?subject=${subjectId}&section=${section}&folder=${activeFolder._id}`);
          setItems(data);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoadingContent(false);
      }
    };
    fetchData();
  }, [material, section, subjectId, activeFolder]);

  const handleCreateFolder = async (e) => {
    e.preventDefault();
    if (!newFolderName.trim() || !subjectId) return;
    try {
      setIsCreatingFolder(true);
      const res = await api.post('/folders', { name: newFolderName, subject: subjectId });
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

  const handleDeleteItem = async (e, item) => {
    e.stopPropagation();
    const isVideo = material === 'Video Lectures';
    const itemType = isVideo ? 'video lecture' : 'document';
    if (window.confirm(`Are you sure you want to delete this ${itemType}?`)) {
      try {
        const endpoint = isVideo ? `/videos/${item._id}` : `/notes/${item._id}`;
        await api.delete(endpoint);
        setItems(items.filter((i) => i._id !== item._id));
        if (isVideo && selectedVideo?._id === item._id) {
          setSelectedVideo(null);
        }
      } catch (error) {
        console.error(error);
        alert(`Failed to delete ${itemType}`);
      }
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!subjectId || !activeFolder) return;
    try {
      setIsUploading(true);
      if (material === 'Video Lectures') {
        let payload = { title: uploadForm.title, description: uploadForm.description, subject: subjectId, folder: activeFolder._id, section, duration: 0 };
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
        setItems((prev) => [data, ...prev]);
        setSelectedVideo(data);
      } else {
        let fileUrl = '';
        if (uploadType === 'pdf') {
          if (uploadFile.size > 500 * 1024 * 1024) {
            alert('File size too large! Maximum allowed size is 500MB.');
            setIsUploading(false);
            return;
          }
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
          subject: subjectId,
          folder: activeFolder._id,
          section,
          color: '#2563eb'
        };
        const { data } = await api.post('/notes', payload);
        setItems((prev) => [data, ...prev]);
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

  return (
    <div className="max-w-7xl mx-auto h-full flex flex-col gap-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (activeFolder) setActiveFolder(null);
              else navigate(-1);
            }}
            className="p-2 rounded-lg bg-dark-card border border-dark-border text-dark-text hover:bg-dark-cardHover transition-colors"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-dark-text">{subjectName}</h1>
            <p className="text-dark-muted text-xs sm:text-sm">
              {params.get('course')} • {params.get('year')} • {material}
              {activeFolder && ` • ${activeFolder.name}`}
            </p>
          </div>
        </div>

        {activeFolder && (
          <div className="flex items-center gap-2 ml-auto">
            <div className="flex bg-dark-card border border-dark-border rounded-lg p-0.5">
              <button onClick={() => setView('grid')} className={`p-1.5 rounded-md transition-colors ${view === 'grid' ? 'bg-primary text-white' : 'text-dark-muted hover:text-dark-text'}`}><Grid3X3 size={17} /></button>
              <button onClick={() => setView('list')} className={`p-1.5 rounded-md transition-colors ${view === 'list' ? 'bg-primary text-white' : 'text-dark-muted hover:text-dark-text'}`}><List size={17} /></button>
            </div>
            {user?.role === 'admin' && (
              <button onClick={() => setIsUploadOpen(true)} className="btn-primary text-sm py-2 px-4 inline-flex items-center gap-1.5">
                <Plus size={16} />
                <span>{material === 'Video Lectures' ? 'Upload Video' : 'Upload Content'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {!activeFolder ? (
        <div className="flex-1 flex flex-col">
          {loadingFolders ? (
            <div className="flex items-center justify-center py-20 text-sm text-dark-muted">Loading folders...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pb-6">
              {folders.map((folder) => (
                <div
                  key={folder._id}
                  onClick={() => setActiveFolder(folder)}
                  className="bg-dark-card border border-dark-border rounded-xl p-5 flex items-center cursor-pointer hover:border-primary/50 shadow-sm transition-colors group"
                >
                  <div className="w-11 h-11 rounded-lg bg-primary/10 flex items-center justify-center text-primary mr-4 shrink-0">
                    <FolderOpen size={22} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-base text-dark-text group-hover:text-primary transition-colors truncate">{folder.name}</h3>
                    <p className="text-xs text-dark-muted mt-0.5">Open to view {material}</p>
                  </div>
                  {user?.role === 'admin' && (
                    <button
                      onClick={(e) => handleDeleteFolder(e, folder._id)}
                      className="p-2 text-dark-muted hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors ml-2"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))}
              {folders.length === 0 && (
                <div className="col-span-full py-16 text-center bg-dark-card border border-dark-border border-dashed rounded-xl">
                  <FolderOpen size={40} className="text-dark-muted mx-auto mb-3 opacity-50" />
                  <h3 className="text-lg font-semibold text-dark-text mb-1">No Folders Found</h3>
                  <p className="text-sm text-dark-muted">No folders have been created for this subject yet.</p>
                </div>
              )}
            </div>
          )}

          {user?.role === 'admin' && (
            <div className="pt-5 mt-auto border-t border-dark-border">
              <form onSubmit={handleCreateFolder} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  placeholder="New folder name (e.g. Unit 1 / Chapter 1)..."
                  className="input-field flex-1 max-w-sm"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  required
                />
                <button type="submit" disabled={isCreatingFolder} className="btn-primary text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap">
                  <Plus size={16} />
                  {isCreatingFolder ? 'Creating...' : 'Create Folder'}
                </button>
              </form>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1">
          {material === 'Video Lectures' && selectedVideo && (
            <div className="bg-dark-card p-6 border border-dark-border rounded-xl shadow-sm flex flex-col lg:flex-row gap-8 mb-6">
              <div className="flex-1 flex flex-col justify-center">
                <h2 className="text-2xl font-bold text-dark-text mb-2">{selectedVideo.title}</h2>
                <p className="text-sm text-dark-muted leading-relaxed mb-5">
                  {selectedVideo.description || 'Watch this lecture carefully and mark it completed when you finish.'}
                </p>
                <button
                  onClick={async () => {
                    try {
                      const maxProgress = selectedVideo.duration || 100;
                      await api.put(`/videos/${selectedVideo._id}/progress`, { watchProgress: maxProgress });
                      setItems(items.map((i) => (i._id === selectedVideo._id ? { ...i, watchProgress: maxProgress } : i)));
                      alert('Marked as completed!');
                    } catch (error) {
                      console.error(error);
                    }
                  }}
                  className="btn-primary text-sm w-fit"
                >
                  Mark as Completed
                </button>
              </div>
              <div className="lg:w-[55%]">
                <div className="rounded-xl overflow-hidden bg-black aspect-video border border-dark-border">
                  {(() => {
                    const src = getVideoSource(selectedVideo);
                    if (isYoutubeUrl(src)) {
                      return (
                        <iframe
                          className="w-full h-full"
                          src={`https://www.youtube.com/embed/${getYoutubeId(src)}?autoplay=1`}
                          title={selectedVideo.title}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        ></iframe>
                      );
                    }
                    return <video className="w-full h-full" controls playsInline src={getPlayableVideoUrl(src)} autoPlay></video>;
                  })()}
                </div>
              </div>
            </div>
          )}

          {loadingContent ? (
            <div className="flex items-center justify-center py-20 text-sm text-dark-muted">Loading content...</div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center bg-dark-card border border-dark-border border-dashed rounded-xl">
              <FolderOpen size={40} className="text-dark-muted mb-3 opacity-50" />
              <h3 className="text-lg font-semibold text-dark-text mb-1">No {material} Found</h3>
              <p className="text-sm text-dark-muted">No content uploaded for this section in {activeFolder.name} yet.</p>
            </div>
          ) : (
            <div className={view === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5' : 'space-y-4'}>
              {items.map((item) => {
                if (material === 'Video Lectures') {
                  const isPlaying = selectedVideo?._id === item._id;
                  return (
                    <div
                      key={item._id}
                      className={`bg-dark-card overflow-hidden border rounded-xl shadow-sm transition-colors relative ${
                        isPlaying ? 'border-primary' : 'border-dark-border hover:border-primary/40'
                      } ${view === 'list' ? 'flex flex-col sm:flex-row' : 'flex flex-col'}`}
                    >
                      {user?.role === 'admin' && (
                        <button
                          onClick={(e) => handleDeleteItem(e, item)}
                          className="absolute top-2.5 right-2.5 p-1.5 text-white bg-slate-900/70 hover:bg-red-600 rounded-md transition-colors z-20"
                          title="Delete Video"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                      <div className={`relative bg-slate-900 overflow-hidden shrink-0 ${view === 'list' ? 'w-full sm:w-64 aspect-video' : 'aspect-video w-full'}`}>
                        <img src={getThumbnail(item)} alt={item.title} className="w-full h-full object-cover" />
                        {isPlaying && (
                          <div className="absolute inset-0 bg-slate-900/50 flex items-center justify-center">
                            <span className="bg-primary text-white px-3 py-1 rounded-full font-medium text-xs">Now Playing</span>
                          </div>
                        )}
                      </div>
                      <div className="p-4 flex flex-col flex-1">
                        <h3 className="text-base font-semibold text-dark-text line-clamp-1 mb-1">{item.title}</h3>
                        <p className="text-xs text-dark-muted line-clamp-2 flex-1 mb-4">
                          {item.description || 'Structured lecture for exam preparation.'}
                        </p>
                        <div className="flex items-center justify-between pt-3 border-t border-dark-border mt-auto">
                          <span className="text-xs text-dark-muted font-medium">English</span>
                          <button
                            onClick={async () => {
                              setSelectedVideo(item);
                              document.getElementById('main-scroll')?.scrollTo({ top: 0, behavior: 'smooth' });
                              if (!item.watchProgress || item.watchProgress === 0) {
                                try {
                                  await api.put(`/videos/${item._id}/progress`, { watchProgress: 10 });
                                  setItems(items.map((i) => (i._id === item._id ? { ...i, watchProgress: 10 } : i)));
                                } catch (e) {}
                              }
                            }}
                            className={`px-3.5 py-1.5 rounded-lg font-medium text-xs transition-colors ${isPlaying ? 'bg-primary/10 text-primary' : 'bg-primary text-white hover:bg-primary-hover'}`}
                          >
                            {isPlaying ? 'Playing' : 'Play Lecture'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                }

                // Notes / PYQs / Quantum / Syllabus card with Free / Paid lock
                const price = Number(item.price || 0);
                const isLocked = Boolean(item.isLocked);
                return (
                  <div key={item._id} className="bg-dark-card p-5 border border-dark-border rounded-xl shadow-sm flex flex-col justify-between gap-4 relative">
                    {user?.role === 'admin' && (
                      <button
                        onClick={(e) => handleDeleteItem(e, item)}
                        className="absolute top-3.5 right-3.5 p-1.5 text-dark-muted hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-md transition-colors"
                        title="Delete Content"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}

                    <div>
                      <div className="flex items-center gap-2 mb-2.5 pr-8">
                        {price > 0 ? (
                          <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30 text-xs font-semibold">
                            ₹{price}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30 text-xs font-semibold">
                            Free
                          </span>
                        )}
                        {item.isPurchased && price > 0 && (
                          <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary text-xs font-semibold">
                            Unlocked
                          </span>
                        )}
                      </div>

                      <h3 className="font-semibold text-base mb-2 text-dark-text pr-6">{item.title}</h3>
                      {isLocked ? (
                        <p className="text-xs text-dark-muted line-clamp-3 leading-relaxed">
                          {item.content || 'Purchase to unlock this PDF and receive a copy directly on your email.'}
                        </p>
                      ) : item.type !== 'pdf' ? (
                        <p className="text-sm text-dark-muted line-clamp-4">{item.content || 'No text content available.'}</p>
                      ) : (
                        <p className="text-xs text-dark-muted">PDF document ready to view or download.</p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-dark-border flex flex-wrap gap-2">
                      {isLocked ? (
                        <button
                          onClick={() => setPurchaseNote(item)}
                          className="btn-primary w-full text-xs py-2.5 inline-flex items-center justify-center gap-1.5"
                        >
                          <Lock size={13} />
                          <ShoppingCart size={13} />
                          Buy Now • ₹{price}
                        </button>
                      ) : item.type === 'pdf' ? (
                        <>
                          <a
                            href={`/view-pdf?url=${encodeURIComponent(item.fileUrl.startsWith('http') ? item.fileUrl : `${getBackendUrl()}${item.fileUrl}`)}&title=${encodeURIComponent(item.title)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="btn-secondary text-xs py-2 px-3.5 inline-flex items-center gap-1.5"
                          >
                            <Eye size={14} /> Open
                          </a>
                          <a
                            href={item.fileUrl.startsWith('http') ? item.fileUrl : `${getBackendUrl()}${item.fileUrl}`}
                            download
                            className="btn-primary text-xs py-2 px-3.5 inline-flex items-center gap-1.5"
                          >
                            <Download size={14} /> Download
                          </a>
                        </>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Upload Modal */}
      {isUploadOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px] z-[130] flex items-center justify-center px-4">
          <div className="bg-dark-card w-full max-w-lg p-6 border border-dark-border rounded-xl shadow-xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-dark-text mb-4">
              {material === 'Video Lectures' ? `Upload Video to ${activeFolder?.name}` : `Upload ${material} to ${activeFolder?.name}`}
            </h3>
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-sm text-dark-text mb-1 font-medium">Title</label>
                <input className="input-field" value={uploadForm.title} onChange={(e) => setUploadForm((p) => ({ ...p, title: e.target.value }))} placeholder="Enter title..." required />
              </div>

              {material === 'Video Lectures' ? (
                <>
                  <div>
                    <label className="block text-sm text-dark-text mb-1 font-medium">Description</label>
                    <textarea className="input-field resize-none h-20" value={uploadForm.description} onChange={(e) => setUploadForm((p) => ({ ...p, description: e.target.value }))} placeholder="Brief description of this lecture..." />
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
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm text-dark-text mb-1 font-medium">Price (₹ INR, 0 = Free)</label>
                      <input
                        type="number"
                        min="0"
                        className="input-field"
                        value={uploadForm.price}
                        onChange={(e) => setUploadForm((p) => ({ ...p, price: e.target.value }))}
                        placeholder="0 for free"
                      />
                    </div>
                    <div className="flex items-end">
                      <span className="text-xs text-dark-muted pb-2.5">
                        {Number(uploadForm.price) > 0 ? 'Buyers pay & get notes on email' : 'Free for all students'}
                      </span>
                    </div>
                  </div>

                  {Number(uploadForm.price) > 0 && (
                    <div>
                      <label className="block text-sm text-dark-text mb-1 font-medium">Short Preview Description (shown before buying)</label>
                      <input
                        className="input-field"
                        value={uploadForm.previewText}
                        onChange={(e) => setUploadForm((p) => ({ ...p, previewText: e.target.value }))}
                        placeholder="e.g. Complete 45-page handwritten notes with solved examples"
                      />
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
                <button type="submit" disabled={isUploading} className="btn-primary text-sm inline-flex items-center gap-2">
                  <FileText size={15} />
                  {isUploading ? 'Uploading...' : 'Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {purchaseNote && (
        <PurchaseModal
          note={purchaseNote}
          onClose={() => setPurchaseNote(null)}
          onSuccess={(unlockedNote) => {
            setItems((prev) => prev.map((it) => (it._id === unlockedNote._id ? { ...it, ...unlockedNote } : it)));
          }}
        />
      )}
    </div>
  );
};

export default CourseResults;
