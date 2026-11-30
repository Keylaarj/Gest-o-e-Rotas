import { useState } from 'react';
import { Copy, Check, User, Mail, Shield, Bell, Package, ChevronRight, Truck } from 'lucide-react';

const ST = ['Em preparação', 'A caminho', 'Entregue'];
const SC = ['prep', 'way', 'ok'];

export default function ProfileView({ S, setS, addToast, changeAlerts }) {
  const [copiedField, setCopiedField] = useState(null);

  const copyToClipboard = (text, fieldName) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    addToast(`${fieldName} copiado para a área de transferência!`);
    setTimeout(() => setCopiedField(null), 2500);
  };

  const isDriver = S.role === 'entregador';

  if (isDriver) {
    const driver = S.drivers.find((d) => d.id === S.user.id);
    const entregas = S.orders.filter((o) => o.entregador === S.user.id);
    const emAndamento = entregas.filter((o) => o.st === 1).length;
    const concluidas = entregas.filter((o) => o.st === 2).length;

    return (
      <>
        <div className="page-header">
          <div className="page-header-content">
            <h1>Perfil do Entregador</h1>
            <p>Gerencie seus dados de acesso e métricas operacionais.</p>
          </div>
        </div>

        {/* Profile Hero Header */}
        <div className="profile-hero-card">
          <div className="profile-avatar-lg">
            {(S.user.nome || 'E').charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 style={{ fontSize: '1.4rem', marginBottom: 6 }}>{S.user.nome}</h2>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <span className="badge st-ok">
                <Truck size={12} />
                Entregador Parceiro
              </span>
              <button
                type="button"
                className="copyable-badge"
                onClick={() => copyToClipboard(S.user.id, 'Código de Acesso')}
                title="Clique para copiar código de acesso"
              >
                <Shield size={13} />
                <span>{S.user.id}</span>
                {copiedField === 'Código de Acesso' ? <Check size={13} color="var(--pri)" /> : <Copy size={13} />}
              </button>
              <button
                type="button"
                className="copyable-badge"
                onClick={() => copyToClipboard(S.user.em, 'E-mail')}
                title="Clique para copiar e-mail"
              >
                <Mail size={13} />
                <span>{S.user.em}</span>
                {copiedField === 'E-mail' ? <Check size={13} color="var(--pri)" /> : <Copy size={13} />}
              </button>
            </div>
          </div>
        </div>

        {/* Delivery Stats KPI */}
        <div className="grid c3" style={{ marginBottom: 24 }}>
          <div className="card metric">
            <div className="metric-header">
              <span className="metric-title">Total atribuído</span>
              <div className="metric-icon-box emerald">
                <Package size={20} />
              </div>
            </div>
            <div className="n">{entregas.length}</div>
            <div className="metric-desc">Pacotes designados à sua rota</div>
          </div>

          <div className="card metric">
            <div className="metric-header">
              <span className="metric-title">Em andamento</span>
              <div className="metric-icon-box blue">
                <Truck size={20} />
              </div>
            </div>
            <div className="n">{emAndamento}</div>
            <div className="metric-desc">Entregas em trânsito no momento</div>
          </div>

          <div className="card metric">
            <div className="metric-header">
              <span className="metric-title">Concluídas</span>
              <div className="metric-icon-box emerald">
                <Check size={20} />
              </div>
            </div>
            <div className="n">{concluidas}</div>
            <div className="metric-desc">Entregas finalizadas com sucesso</div>
          </div>
        </div>

        {/* Driver Details Card */}
        <div className="card">
          <h2>Informações contratuais</h2>
          <dl className="spec" style={{ marginTop: 12 }}>
            <dt>Distribuidora vinculada</dt>
            <dd>{driver?.empresa || 'TransLog Piauí'}</dd>
            <dt>Identificador do motorista</dt>
            <dd>{S.user.id}</dd>
            <dt>E-mail oficial</dt>
            <dd>{S.user.em}</dd>
          </dl>
        </div>
      </>
    );
  }

  // Client Profile
  const mine = S.orders.filter((o) => o.cli === S.user.id);

  return (
    <>
      <div className="page-header">
        <div className="page-header-content">
          <h1>Meu Perfil</h1>
          <p>Seus dados cadastrais, preferências de notificação e histórico de pedidos.</p>
        </div>
      </div>

      {/* Profile Hero Header */}
      <div className="profile-hero-card">
        <div className="profile-avatar-lg">
          {(S.user.nome || 'C').charAt(0).toUpperCase()}
        </div>
        <div>
          <h2 style={{ fontSize: '1.4rem', marginBottom: 6 }}>{S.user.nome}</h2>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="badge st-ok">
              <User size={12} />
              Cliente
            </span>
            <button
              type="button"
              className="copyable-badge"
              onClick={() => copyToClipboard(S.user.id, 'ID de Cliente')}
              title="Clique para copiar seu ID de acesso"
            >
              <Shield size={13} />
              <span>ID: {S.user.id}</span>
              {copiedField === 'ID de Cliente' ? <Check size={13} color="var(--pri)" /> : <Copy size={13} />}
            </button>
            <button
              type="button"
              className="copyable-badge"
              onClick={() => copyToClipboard(S.user.em, 'E-mail')}
              title="Clique para copiar e-mail"
            >
              <Mail size={13} />
              <span>{S.user.em}</span>
              {copiedField === 'E-mail' ? <Check size={13} color="var(--pri)" /> : <Copy size={13} />}
            </button>
          </div>
        </div>
      </div>

      <div className="two">
        {/* Purchase History */}
        <div className="card">
          <h2>Histórico de pedidos</h2>
          <p style={{ marginBottom: 16 }}>Clique em um pedido para abrir seu rastreio imediato.</p>

          {mine.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>Você ainda não possui pedidos registrados.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {mine.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 16px',
                    borderRadius: 12,
                    background: 'var(--bg-card-muted)',
                    border: '1px solid var(--border)',
                    textAlign: 'left',
                    transition: 'all 0.16s ease'
                  }}
                  onClick={() =>
                    setS((prev) => ({ ...prev, track: o.id, view: 'rastreio' }))
                  }
                >
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.92rem' }}>
                      #{o.id} — {o.prod}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {o.qtd}x • {o.cor}, tam. {o.tam}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className={`badge st-${SC[o.st]}`}>{ST[o.st]}</span>
                    <ChevronRight size={16} color="var(--text-subtle)" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notification Preferences */}
        <div className="card">
          <h2>Preferências de alertas</h2>
          <p style={{ marginBottom: 20 }}>
            Controle como deseja ser avisado sobre o andamento e entrega de suas mercadorias.
          </p>

          <label className="switch-label">
            <div className="switch">
              <input
                type="checkbox"
                checked={S.alerts}
                onChange={(e) => {
                  const checked = e.target.checked;
                  changeAlerts(
                    checked,
                    checked ? 'Alertas ativados com sucesso!' : 'Alertas desativados.'
                  );
                }}
              />
              <span className="switch-slider" />
            </div>
            <div>
              <div style={{ fontWeight: 600 }}>Notificações de alteração de rota</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Receba avisos instantâneos quando seu pedido mudar de status ou sair para entrega.
              </div>
            </div>
          </label>
        </div>
      </div>
    </>
  );
}
