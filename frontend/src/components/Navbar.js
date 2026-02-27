import React, { useContext, useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import './Navbar.css';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const searchRef = useRef(null);

  // Press '/' to focus the search bar (when not already in an input)
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate('/courses?search=' + encodeURIComponent(searchQuery.trim()));
      setSearchQuery('');
      setMenuOpen(false);
    }
  };

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  const roleLink = user?.role === 'admin'
    ? { to: '/admin', label: 'Әкімші панелі' }
    : user?.role === 'teacher'
    ? { to: '/teacher', label: 'Менің панелім' }
    : user?.role === 'student'
    ? { to: '/student', label: 'Менің оқуым' }
    : null;

  return (
    <nav className="navbar">
      <div className="nav-container">
        <Link to="/" className="nav-logo">
          <span className="logo-icon">&#127891;</span>
          <span className="logo-text">LearnHub</span>
        </Link>

        <form className="nav-search" onSubmit={handleSearch}>
          <span className="nav-search-icon">🔍</span>
          <input
            ref={searchRef}
            type="text"
            placeholder="Курстарды іздеу..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="nav-search-input"
          />
          {!searchQuery && <kbd className="nav-search-kbd">/</kbd>}
        </form>

        <div className={"nav-menu" + (menuOpen ? " nav-menu-open" : "")}>
          <Link to="/" className={"nav-link" + (location.pathname === '/' ? " nav-link-active" : "")} onClick={() => setMenuOpen(false)}>Басты бет</Link>
          <Link to="/courses" className={"nav-link" + (isActive('/courses') ? " nav-link-active" : "")} onClick={() => setMenuOpen(false)}>Курстар</Link>

          {user ? (
            <>
              {roleLink && (
                <Link to={roleLink.to} className={"nav-link" + (isActive(roleLink.to) ? " nav-link-active" : "")} onClick={() => setMenuOpen(false)}>
                  {roleLink.label}
                </Link>
              )}
              <Link to="/profile" className="nav-user-btn" onClick={() => setMenuOpen(false)}>
                <div className="nav-avatar">
                  {user.avatar ? (
                    <img src={user.avatar} alt={user.full_name} />
                  ) : (
                    <span>{user.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}</span>
                  )}
                </div>
                <div className="nav-user-details">
                  <span className="nav-username">{user.full_name}</span>
                  <span className={"nav-role nav-role-" + user.role}>{user.role}</span>
                </div>
              </Link>
              <button onClick={() => { logout(); setMenuOpen(false); }} className="btn-logout">
                Шығу
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-link" onClick={() => setMenuOpen(false)}>Кіру</Link>
              <Link to="/register" className="btn-register" onClick={() => setMenuOpen(false)}>Тегін тіркелу</Link>
            </>
          )}
        </div>

        <button
          className={"hamburger" + (menuOpen ? " hamburger-active" : "")}
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
