import React from 'react';
import { Link } from 'react-router-dom';
import { Home, Search } from 'lucide-react';

const NotFound = () => {
  return (
    <div className="min-h-screen bg-dark-bg flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-dark-card border border-dark-border rounded-2xl p-8 sm:p-10 text-center shadow-sm space-y-5">
        <div className="text-6xl font-bold text-primary">404</div>
        <div>
          <h1 className="text-2xl font-bold text-dark-text">Page Not Found</h1>
          <p className="text-sm text-dark-muted mt-2 leading-relaxed">
            The page you are looking for doesn't exist or has been moved. Try searching for your board, course, or notes instead.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link to="/" className="btn-primary text-sm inline-flex items-center justify-center gap-2">
            <Home size={16} /> Go Home
          </Link>
          <Link to="/search" className="btn-secondary text-sm inline-flex items-center justify-center gap-2">
            <Search size={16} /> Search Platform
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
