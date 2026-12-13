import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    if (!isAdmin) {
      setPendingCount(0);
      return;
    }

    let cancelled = false;
    const fetchCount = async () => {
      try {
        const { data } = await api.get<{ count: number }>('/requests/pending-count');
        if (!cancelled) {
          setPendingCount(typeof data?.count === 'number' ? data.count : 0);
        }
      } catch {
        // ignore transient badge fetch failure
      }
    };

    fetchCount();
    const onUpdated = () => {
      void fetchCount();
    };
    window.addEventListener('requests-updated', onUpdated);
    return () => {
      cancelled = true;
      window.removeEventListener('requests-updated', onUpdated);
    };
  }, [isAdmin]);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <nav className="app-nav" aria-label="Navigation principale">
      <div className="app-nav-inner">
        <span className="app-nav-brand">
          <span className="app-nav-brand-mark" aria-hidden="true" />
          {t('navbar.brand')}
        </span>

        <div className="app-nav-links">
          <NavLink to="/deprotat" end>
            {t('navbar.departs')}
          </NavLink>
          <NavLink to="/agents" end>
            {t('navbar.agents')}
          </NavLink>
          {isAdmin && (
            <NavLink to="/admin" end>
              {t('navbar.admin')}
              {pendingCount > 0 && (
                <span className="app-nav-badge">{pendingCount}</span>
              )}
            </NavLink>
          )}
        </div>

        <div className="app-nav-side">
          {user?.username && (
            <NavLink to="/profile" className="app-nav-user">
              {user.username}
            </NavLink>
          )}
          <button type="button" className="app-nav-logout" onClick={handleLogout}>
            {t('navbar.logout')}
          </button>
        </div>
      </div>
    </nav>
  );
}
