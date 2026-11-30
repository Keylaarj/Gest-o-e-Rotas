import { useState } from 'react';
import { LogOut, Menu, X, User } from 'lucide-react';
import ThemeToggle from './ThemeToggle.jsx';
import BrandLogo from './BrandLogo.jsx';

const ROLE_LABELS = {
  cliente: 'Cliente',
  admin: 'Distribuidora / Admin',
  entregador: 'Entregador'
};

export default function Navbar({
  user,
  role,
  view,
  navItems,
  onNavigate,
  onLogout,
  trackingParent
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (key) => {
    onNavigate(key);
    setMobileOpen(false);
  };

  return (
    <header className="top">
      {/* Brand */}
      <BrandLogo size="md" />

      {/* Desktop Navigation Links */}
      <nav className="nav-links" aria-label="Navegação Principal">
        {navItems.map(([k, l]) => {
          const isActive = view === k || (view === 'rastreio' && k === trackingParent);
          return (
            <button
              key={k}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => handleNavClick(k)}
            >
              {l}
            </button>
          );
        })}
      </nav>

      {/* Actions (User Info + Theme Toggle + Logout) */}
      <div className="nav-actions">
        {user && (
          <div className="user-chip" title={`${user.nome || user.em} (${ROLE_LABELS[role] || role})`}>
            <span className="user-avatar">
              {(user.nome || user.em || 'U').charAt(0).toUpperCase()}
            </span>
            <strong>{user.nome ? user.nome.split(' ')[0] : 'Usuário'}</strong>
          </div>
        )}

        <ThemeToggle />

        <button
          type="button"
          className="btn sm"
          onClick={onLogout}
          title="Encerrar sessão"
          aria-label="Sair da conta"
        >
          <LogOut size={16} />
          <span>Sair</span>
        </button>

        {/* Mobile Hamburger Button */}
        <button
          type="button"
          className="mobile-nav-toggle"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile Drawer Dropdown */}
      {mobileOpen && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            background: 'var(--bg-card)',
            borderBottom: '1px solid var(--border)',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            boxShadow: 'var(--shadow-lg)',
            zIndex: 99
          }}
        >
          {navItems.map(([k, l]) => {
            const isActive = view === k || (view === 'rastreio' && k === trackingParent);
            return (
              <button
                key={k}
                type="button"
                className={`btn ${isActive ? 'pri' : 'ghost'}`}
                style={{ justifyContent: 'flex-start', width: '100%', padding: '12px 16px' }}
                onClick={() => handleNavClick(k)}
              >
                {l}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
}
