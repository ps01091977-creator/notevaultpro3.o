import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FileText, Download, AlertCircle, ArrowLeft } from 'lucide-react';

const PdfViewer = () => {
  const [searchParams] = useSearchParams();
  const url = searchParams.get('url');
  const title = searchParams.get('title') || 'Document Viewer';
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  let cleanUrl = url || '';
  if (cleanUrl && (cleanUrl.includes('localhost') || cleanUrl.includes('127.0.0.1'))) {
    if (window.location.hostname === '127.0.0.1' && cleanUrl.includes('localhost')) {
      cleanUrl = cleanUrl.replace('localhost', '127.0.0.1');
    } else if (window.location.hostname === 'localhost' && cleanUrl.includes('127.0.0.1')) {
      cleanUrl = cleanUrl.replace('127.0.0.1', 'localhost');
    }
  }

  const isLocalhost = cleanUrl && (cleanUrl.includes('localhost') || cleanUrl.includes('127.0.0.1'));
  const googleDocsViewerUrl = cleanUrl ? (isLocalhost ? cleanUrl : `https://docs.google.com/viewer?url=${encodeURIComponent(cleanUrl)}&embedded=true`) : '';

  useEffect(() => {
    if (!url) {
      setError(true);
      setLoading(false);
    }
  }, [url]);

  if (!url) {
    return (
      <div className="min-h-screen bg-dark-bg text-dark-text flex flex-col items-center justify-center p-4">
        <AlertCircle className="w-12 h-12 text-primary mb-3" />
        <h1 className="text-xl font-bold mb-1">No Document Specified</h1>
        <p className="text-sm text-dark-muted mb-5">The document URL is missing or invalid.</p>
        <button onClick={() => window.close()} className="btn-primary text-sm inline-flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Close Tab
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-dark-bg text-dark-text">
      {/* Header */}
      <div className="flex items-center justify-between px-4 sm:px-6 h-16 border-b border-dark-border bg-dark-card shadow-sm z-10">
        <div className="flex items-center gap-2.5 min-w-0">
          <FileText className="w-5 h-5 text-primary shrink-0" />
          <h1 className="text-base font-semibold truncate" title={title}>
            {title}
          </h1>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button onClick={() => window.close()} className="btn-secondary text-sm py-2 px-3.5 hidden sm:inline-flex items-center gap-1.5">
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <a
            href={cleanUrl}
            download
            target="_blank"
            rel="noreferrer"
            className="btn-primary text-sm py-2 px-3.5 inline-flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Download</span>
          </a>
        </div>
      </div>

      {/* Viewer */}
      <div className="flex-1 relative bg-dark-bg w-full h-full">
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-dark-bg z-10">
            <div className="w-10 h-10 border-4 border-dark-border border-t-primary rounded-full animate-spin mb-3"></div>
            <p className="text-sm text-dark-text font-medium">Loading Document...</p>
            <p className="text-xs text-dark-muted mt-1">This may take a few seconds depending on file size</p>
          </div>
        )}

        {error ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-dark-bg z-10 p-4 text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mb-3" />
            <h2 className="text-lg font-bold text-dark-text mb-1">Failed to Load Document</h2>
            <p className="text-sm text-dark-muted mb-5 max-w-md">
              We couldn't load the document viewer. The file might be too large, restricted, or unavailable.
            </p>
            <div className="flex gap-3">
              <a href={cleanUrl} target="_blank" rel="noreferrer" className="btn-primary text-sm">
                Open Directly
              </a>
              <button onClick={() => window.location.reload()} className="btn-secondary text-sm">
                Try Again
              </button>
            </div>
          </div>
        ) : (
          <iframe
            src={googleDocsViewerUrl}
            title={title}
            className="w-full h-full border-none"
            onLoad={() => setLoading(false)}
            onError={() => { setError(true); setLoading(false); }}
            allowFullScreen
          />
        )}
      </div>
    </div>
  );
};

export default PdfViewer;
