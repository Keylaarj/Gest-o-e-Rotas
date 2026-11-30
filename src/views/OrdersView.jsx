import { useState } from 'react';
import { Package, Search, Navigation, Clock, Truck, CheckCircle2, ChevronRight, X } from 'lucide-react';

const DISTS = {
  translog: 'TransLog Piauí',
  rotanorte: 'Rota Norte Distribuidora',
  express: 'Express Teresina'
};

const ST = ['Em preparação', 'A caminho', 'Entregue'];
const SC = ['prep', 'way', 'ok'];

const StatusIcon = ({ index }) => {
  if (index === 0) return <Clock size={13} />;
  if (index === 1) return <Truck size={13} />;
  return <CheckCircle2 size={13} />;
};

const ShirtIllustration = ({ label }) => (
  <svg width="78" height="78" viewBox="0 0 96 96" role="img" aria-label={label} style={{ filter: 'drop-shadow(0 4px 12px rgba(16, 185, 129, 0.15))' }}>
    <rect x="18" y="38" width="60" height="34" rx="10" fill="#334155" opacity="0.8" />
    <path d="M22 54 Q48 18 74 54" fill="none" stroke="#10b981" strokeWidth="8" strokeLinecap="round" />
  </svg>
);

export default function OrdersView({ S, setS }) {
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 0 | 1 | 2
  const [searchQuery, setSearchQuery] = useState('');

  const mine = S.orders.filter((o) => o.cli === S.user.id);

  const filteredOrders = mine.filter((o) => {
    const matchesStatus =
      statusFilter === 'all' || o.st === Number(statusFilter);
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      o.id.toLowerCase().includes(q) ||
      o.prod.toLowerCase().includes(q) ||
      (o.cor && o.cor.toLowerCase().includes(q)) ||
      (DISTS[o.dk] && DISTS[o.dk].toLowerCase().includes(q));
    return matchesStatus && matchesSearch;
  });

  return (
    <>
      <div className="page-header">
        <div className="page-header-content">
          <h1>
            Meus pedidos
            <span className="badge-live">
              <span className="pulse-dot" />
              Ao vivo
            </span>
          </h1>
          <p>Acompanhe suas compras em tempo real, especificações e rastreamento de rota.</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="filter-bar">
        <div className="filter-pills" role="tablist">
          <button
            type="button"
            className={`filter-pill ${statusFilter === 'all' ? 'active' : ''}`}
            onClick={() => setStatusFilter('all')}
          >
            Todos ({mine.length})
          </button>
          <button
            type="button"
            className={`filter-pill ${statusFilter === 0 ? 'active' : ''}`}
            onClick={() => setStatusFilter(0)}
          >
            Em preparação ({mine.filter((o) => o.st === 0).length})
          </button>
          <button
            type="button"
            className={`filter-pill ${statusFilter === 1 ? 'active' : ''}`}
            onClick={() => setStatusFilter(1)}
          >
            A caminho ({mine.filter((o) => o.st === 1).length})
          </button>
          <button
            type="button"
            className={`filter-pill ${statusFilter === 2 ? 'active' : ''}`}
            onClick={() => setStatusFilter(2)}
          >
            Entregue ({mine.filter((o) => o.st === 2).length})
          </button>
        </div>

        <div className="search-box">
          <Search size={17} className="search-icon" />
          <input
            type="search"
            placeholder="Buscar por produto ou código (ex: P-1042)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="clear-btn"
              onClick={() => setSearchQuery('')}
              aria-label="Limpar busca"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Orders Grid */}
      {filteredOrders.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <Package size={44} style={{ color: 'var(--text-subtle)', margin: '0 auto 12px' }} />
          <h2>Nenhum pedido encontrado</h2>
          <p>
            {searchQuery
              ? 'Nenhum resultado corresponde à sua pesquisa.'
              : 'Você ainda não possui pedidos cadastrados nesta categoria.'}
          </p>
          {searchQuery && (
            <button
              className="btn sm"
              style={{ marginTop: 14 }}
              onClick={() => setSearchQuery('')}
            >
              Limpar filtros
            </button>
          )}
        </div>
      ) : (
        <div className="grid c3">
          {filteredOrders.map((o) => (
            <article key={o.id} className="card order-card">
              <div className="order-card-header">
                <span className="order-code-badge">#{o.id}</span>
                <span className={`badge st-${SC[o.st]}`}>
                  <StatusIcon index={o.st} />
                  {ST[o.st]}
                </span>
              </div>

              <div className="order-image-frame">
                <ShirtIllustration label={`${o.prod}, cor ${o.cor.toLowerCase()}, tamanho ${o.tam}`} />
              </div>

              <h2>{o.prod}</h2>

              <dl className="spec">
                <dt>Cor</dt>
                <dd>{o.cor}</dd>
                <dt>Tamanho</dt>
                <dd>{o.tam}</dd>
                <dt>Quantidade</dt>
                <dd>{o.qtd} unidade{o.qtd > 1 ? 's' : ''}</dd>
                <dt>Distribuidora</dt>
                <dd>{DISTS[o.dk] || o.dk}</dd>
              </dl>

              <button
                className="btn pri"
                style={{ width: '100%', marginTop: 'auto' }}
                onClick={() => setS((prev) => ({ ...prev, track: o.id, view: 'rastreio' }))}
              >
                <Navigation size={16} />
                <span>Rastrear encomenda</span>
                <ChevronRight size={16} style={{ marginLeft: 'auto' }} />
              </button>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
