import { useState, useEffect, useRef, useCallback } from 'react';
import { api } from './api.js';
import { ThemeProvider } from './theme/ThemeContext.jsx';
import Navbar from './components/Navbar.jsx';
import AuthScreen from './components/AuthScreen.jsx';
import BrandLogo from './components/BrandLogo.jsx';
import Modal from './components/Modal.jsx';
import ToastContainer from './components/Toast.jsx';
import { SkeletonCards } from './components/Skeleton.jsx';

import OrdersView from './views/OrdersView.jsx';
import TrackingView from './views/TrackingView.jsx';
import ChatView from './views/ChatView.jsx';
import ProfileView from './views/ProfileView.jsx';
import OverviewView from './views/OverviewView.jsx';
import StockView from './views/StockView.jsx';
import AdminOrdersView from './views/AdminOrdersView.jsx';
import AdminClientsView from './views/AdminClientsView.jsx';
import AdminDriversView from './views/AdminDriversView.jsx';
import DriverDeliveriesView from './views/DriverDeliveriesView.jsx';

const INITIAL_STATE = {
  user: null,
  role: 'cliente',
  view: '',
  orders: [],
  stock: [],
  chats: {},
  chatsA: {},
  clients: [],
  companies: [],
  drivers: [],
  cur: { cliente: null, admin: null, entregador: null },
  from: null,
  sort: { k: 'nome', d: 1 },
  q: '',
  track: null,
  alerts: true
};

const emptyState = () => ({
  ...INITIAL_STATE,
  cur: { ...INITIAL_STATE.cur },
  sort: { ...INITIAL_STATE.sort }
});

const NAV = {
  cliente: [
    ['pedidos', 'Meus pedidos'],
    ['chat', 'Mensagens'],
    ['perfil', 'Perfil']
  ],
  entregador: [
    ['entregas', 'Entregas'],
    ['chatE', 'Mensagens'],
    ['perfil', 'Perfil']
  ],
  admin: [
    ['visao', 'Visão geral'],
    ['estoque', 'Estoque'],
    ['pedidosA', 'Pedidos'],
    ['clientes', 'Clientes'],
    ['entregadores', 'Entregadores'],
    ['chatA', 'Atendimento']
  ]
};

function MainApp() {
  const [S, setS] = useState(emptyState);
  const [toasts, setToasts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalConfig, setModalConfig] = useState(null);
  const [booting, setBooting] = useState(() => api.hasToken());

  const addToast = (msg, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, msg, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  };

  const dismissToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const applyServerState = useCallback((serverState) => {
    if (!serverState) return;
    setS((prev) => ({
      ...prev,
      user: serverState.user,
      role: serverState.role,
      orders: serverState.orders,
      stock: serverState.stock,
      chats: serverState.chats,
      chatsA: serverState.chatsA,
      clients: serverState.clients,
      companies: serverState.companies,
      drivers: serverState.drivers,
      alerts: serverState.alerts
    }));
  }, []);

  const resetSession = useCallback(() => {
    api.clearToken();
    setS(emptyState());
    setLoading(false);
    setModalConfig(null);
  }, []);

  const handleAuth = useCallback(({ token, state }) => {
    api.setToken(token);
    setS({ ...emptyState(), ...state });
  }, []);

  const handleLogout = async (notify = true) => {
    try {
      await api.logout();
    } catch {
      // a sessão local será encerrada de qualquer forma
    }
    resetSession();
    if (notify) addToast('Sessão encerrada com sucesso.', 'info');
  };

  useEffect(() => {
    if (!api.hasToken()) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const { state } = await api.getSession();
        if (!cancelled) setS({ ...emptyState(), ...state });
      } catch {
        if (!cancelled) resetSession();
      } finally {
        if (!cancelled) setBooting(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [resetSession]);

  useEffect(() => {
    const onUnauthorized = () => resetSession();
    window.addEventListener('gestao-rotas:unauthorized', onUnauthorized);
    return () => window.removeEventListener('gestao-rotas:unauthorized', onUnauthorized);
  }, [resetSession]);

  const currentUserId = S.user?.id;

  useEffect(() => {
    if (!currentUserId) return undefined;
    let cancelled = false;
    let busy = false;
    const timer = setInterval(async () => {
      if (busy) return;
      busy = true;
      try {
        const { state } = await api.getData();
        if (!cancelled) applyServerState(state);
      } catch (err) {
        if (err.status === 401 && !cancelled) resetSession();
      } finally {
        busy = false;
      }
    }, 5000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [currentUserId, S.role, applyServerState, resetSession]);

  const changeView = (newView) => {
    setLoading(true);
    setTimeout(() => {
      setS((prev) => ({
        ...prev,
        view: newView,
        cur: { ...prev.cur, [prev.role]: null },
        from: null
      }));
      setLoading(false);
    }, 180);
  };

  const runAction = async (action, successMessage) => {
    setLoading(true);
    try {
      const data = await action();
      applyServerState(data.state);
      if (successMessage) addToast(successMessage, 'success');
    } catch (err) {
      addToast(err.message || 'Não foi possível concluir a ação.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const changeAlerts = async (value, message) => {
    setS((prev) => ({ ...prev, alerts: value }));
    try {
      const data = await api.updateAlerts(value);
      applyServerState(data.state);
      if (message) addToast(message, 'info');
    } catch (err) {
      setS((prev) => ({ ...prev, alerts: !value }));
      addToast(err.message || 'Não foi possível atualizar os alertas.', 'error');
    }
  };

  if (booting) {
    return (
      <div id="app">
        <main className="auth-wrapper">
          <section className="auth-card" style={{ textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
              <BrandLogo size="lg" />
            </div>
            <div
              style={{
                width: 32,
                height: 32,
                margin: '20px auto 12px',
                border: '3px solid rgba(16, 185, 129, 0.2)',
                borderTopColor: 'var(--pri)',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite'
              }}
            />
            <p style={{ color: 'var(--text-muted)' }}>Inicializando sistema…</p>
          </section>
        </main>
      </div>
    );
  }

  if (!S.user) {
    return <AuthScreen onAuth={handleAuth} addToast={addToast} />;
  }

  const trackingParent = { cliente: 'pedidos', admin: 'pedidosA', entregador: 'entregas' }[S.role];

  return (
    <div id="app">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <Navbar
        user={S.user}
        role={S.role}
        view={S.view}
        navItems={NAV[S.role] || []}
        onNavigate={changeView}
        onLogout={() => handleLogout()}
        trackingParent={trackingParent}
      />

      <main id="main">
        <div id="view" aria-busy={loading ? 'true' : undefined}>
          {loading ? (
            <SkeletonCards count={3} />
          ) : (
            <RenderView
              S={S}
              setS={setS}
              addToast={addToast}
              changeView={changeView}
              setModalConfig={setModalConfig}
              setLoading={setLoading}
              applyServerState={applyServerState}
              runAction={runAction}
              changeAlerts={changeAlerts}
            />
          )}
        </div>
      </main>

      {modalConfig && (
        <Modal config={modalConfig} onClose={() => setModalConfig(null)} />
      )}
    </div>
  );
}

function RenderView({
  S,
  setS,
  addToast,
  changeView,
  setModalConfig,
  setLoading,
  applyServerState,
  runAction,
  changeAlerts
}) {
  switch (S.view) {
    case 'pedidos':
      return <OrdersView S={S} setS={setS} />;

    case 'entregas':
      return <DriverDeliveriesView S={S} setS={setS} runAction={runAction} />;

    case 'rastreio':
      return <TrackingView S={S} setS={setS} changeView={changeView} />;

    case 'chat':
    case 'chatA':
    case 'chatE':
      return (
        <ChatView
          S={S}
          setS={setS}
          addToast={addToast}
          applyServerState={applyServerState}
          isAdmin={S.view === 'chatA'}
          isDriver={S.view === 'chatE'}
          ph={
            S.view === 'chatA'
              ? 'Responder chamado do cliente ou motorista...'
              : S.view === 'chatE'
                ? 'Escreva para a distribuidora ou cliente...'
                : 'Escreva para a equipe da distribuidora...'
          }
        />
      );

    case 'perfil':
      return (
        <ProfileView
          S={S}
          setS={setS}
          addToast={addToast}
          changeAlerts={changeAlerts}
        />
      );

    case 'visao':
      return (
        <OverviewView
          S={S}
          changeView={changeView}
          changeAlerts={changeAlerts}
        />
      );

    case 'estoque':
      return (
        <StockView
          S={S}
          setS={setS}
          setModalConfig={setModalConfig}
          runAction={runAction}
        />
      );

    case 'pedidosA':
      return (
        <AdminOrdersView
          S={S}
          setS={setS}
          addToast={addToast}
          applyServerState={applyServerState}
          setModalConfig={setModalConfig}
          runAction={runAction}
        />
      );

    case 'clientes':
      return (
        <AdminClientsView
          S={S}
          setS={setS}
          addToast={addToast}
          applyServerState={applyServerState}
        />
      );

    case 'entregadores':
      return (
        <AdminDriversView
          S={S}
          setS={setS}
          addToast={addToast}
          applyServerState={applyServerState}
        />
      );

    default:
      return null;
  }
}

export default function App() {
  return (
    <ThemeProvider>
      <MainApp />
    </ThemeProvider>
  );
}
