import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const location = useLocation();
  const { user, logout } = useAuth();

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        AI Chat
      </Link>
      
      <ul className="navbar-nav">
        <li>
          <Link 
            to="/" 
            className={`nav-link ${isActive('/') ? 'active' : ''}`}
          >
            الدردشة
          </Link>
        </li>
        
        <li>
          <Link 
            to="/upload" 
            className={`nav-link ${isActive('/upload') ? 'active' : ''}`}
          >
            رفع الملفات
          </Link>
        </li>

        {user?.isAdmin && (
          <li>
            <Link 
              to="/admin" 
              className={`nav-link ${isActive('/admin') ? 'active' : ''}`}
            >
              لوحة التحكم
            </Link>
          </li>
        )}

        {user ? (
          <>
            <li>
              <span className="nav-link">
                مرحباً، {user.name}
              </span>
            </li>
            <li>
              <button 
                onClick={logout}
                className="nav-link"
                style={{ background: 'none', border: 'none', cursor: 'pointer' }}
              >
                تسجيل الخروج
              </button>
            </li>
          </>
        ) : (
          <li>
            <Link 
              to="/login" 
              className={`nav-link ${isActive('/login') ? 'active' : ''}`}
            >
              تسجيل الدخول
            </Link>
          </li>
        )}
      </ul>
    </nav>
  );
};

export default Navbar;
