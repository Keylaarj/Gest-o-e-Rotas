import { AlertTriangle, Truck, CheckCircle2, PackageX, ArrowRight, X } from 'lucide-react';

export default function OverviewView({ S, changeView, changeAlerts }) {
  const low = S.stock.filter((s) => s.q <= s.min);
  const pedidosACaminho = S.orders.filter((o) => o.st === 1).length;
  const entregasHoje = S.orders.filter((o) => o.st === 2).length;

  return (
    <>
      <div className="page-header">
        <div className="page-header-content">
          <h1>Painel Geral</h1>
          <p>Métricas operacionais, situação logística e alertas de estoque em tempo real.</p>
        </div>
      </div>

      {/* Critical Stock Banner */}
      {S.alerts && low.length > 0 && (
        <div className="banner" role="alert">
          <div>
            <h2>
              <AlertTriangle size={18} />
              Alerta de Estoque Crítico
            </h2>
            <p>
              {low.map((l) => `${l.nome} (${l.q} un.)`).join(', ')} estão no limite mínimo de segurança ou abaixo.
            </p>
          </div>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn sm pri"
              onClick={() => changeView('estoque')}
            >
              Ver estoque
              <ArrowRight size={14} />
            </button>
            <button
              type="button"
              className="btn sm"
              onClick={() => changeAlerts(false, 'Alertas de estoque dispensados.')}
            >
              Dispensar
            </button>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid c3" style={{ marginBottom: 30 }}>
        <div className="card metric">
          <div className="metric-header">
            <span className="metric-title">Pedidos a caminho</span>
            <div className="metric-icon-box blue">
              <Truck size={22} />
            </div>
          </div>
          <div className="n">{pedidosACaminho}</div>
          <div className="metric-desc">Em transporte com motoristas parceiros</div>
        </div>

        <div className="card metric">
          <div className="metric-header">
            <span className="metric-title">Entregas efetuadas hoje</span>
            <div className="metric-icon-box emerald">
              <CheckCircle2 size={22} />
            </div>
          </div>
          <div className="n">{entregasHoje}</div>
          <div className="metric-desc">Finalizadas com confirmação de entrega</div>
        </div>

        <div className="card metric">
          <div className="metric-header">
            <span className="metric-title">Alertas de estoque crítico</span>
            <div className="metric-icon-box red">
              <PackageX size={22} />
            </div>
          </div>
          <div className="n" style={{ color: low.length > 0 ? 'var(--danger)' : 'inherit' }}>
            {low.length}
          </div>
          <div className="metric-desc">
            {low.length > 0
              ? 'Produtos com reposição urgente necessária'
              : 'Todos os itens com estoque equilibrado'}
          </div>
        </div>
      </div>

      {/* Quick shortcuts */}
      <div className="card">
        <h2>Atalhos rápidos do painel</h2>
        <p style={{ marginBottom: 16 }}>Acesse rapidamente as áreas de gerenciamento da sua distribuidora.</p>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <button type="button" className="btn" onClick={() => changeView('estoque')}>
            Gerenciar estoque
          </button>
          <button type="button" className="btn" onClick={() => changeView('pedidosA')}>
            Acompanhar vendas
          </button>
          <button type="button" className="btn" onClick={() => changeView('clientes')}>
            Cadastrar cliente
          </button>
          <button type="button" className="btn" onClick={() => changeView('entregadores')}>
            Cadastrar entregador
          </button>
          <button type="button" className="btn" onClick={() => changeView('chatA')}>
            Atendimento ao vivo
          </button>
        </div>
      </div>
    </>
  );
}
