import { useState } from 'react';
import { Package, Navigation, Plus } from 'lucide-react';
import { api } from '../api.js';
import { formatCount } from '../utils/formatCount.js';

const DISTS = {
  translog: 'TransLog Piauí',
  rotanorte: 'Rota Norte Distribuidora',
  express: 'Express Teresina'
};

const ST = ['Em preparação', 'A caminho', 'Entregue'];
const SC = ['prep', 'way', 'ok'];

export default function AdminOrdersView({ S, setS, addToast, applyServerState, runAction }) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [showNewOrderModal, setShowNewOrderModal] = useState(false);
  const [newOrderForm, setNewOrderForm] = useState({
    produtoId: '',
    clienteId: '',
    entregadorId: '',
    quantidade: 1,
    previsaoEntrega: 'Hoje, 16:00'
  });
  const [submittingOrder, setSubmittingOrder] = useState(false);

  const filteredOrders = S.orders.filter((o) => {
    if (statusFilter === 'all') return true;
    return o.st === Number(statusFilter);
  });

  const handleCreateOrderSubmit = async (e) => {
    e.preventDefault();
    if (!newOrderForm.produtoId) {
      addToast('Selecione um produto do estoque.', 'error');
      return;
    }
    if (!newOrderForm.clienteId) {
      addToast('Selecione o cliente destinatário.', 'error');
      return;
    }

    setSubmittingOrder(true);
    try {
      const data = await api.createOrder({
        produtoId: Number(newOrderForm.produtoId),
        clienteId: newOrderForm.clienteId,
        entregadorId: newOrderForm.entregadorId || undefined,
        quantidade: Number(newOrderForm.quantidade) || 1,
        previsaoEntrega: newOrderForm.previsaoEntrega
      });
      applyServerState(data.state);
      setShowNewOrderModal(false);
      setNewOrderForm({
        produtoId: '',
        clienteId: '',
        entregadorId: '',
        quantidade: 1,
        previsaoEntrega: 'Hoje, 16:00'
      });
      addToast(`Novo pedido #${data.order.codigoPedido} registrado com sucesso!`, 'success');
    } catch (err) {
      addToast(err.message || 'Não foi possível registrar o pedido.', 'error');
    } finally {
      setSubmittingOrder(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <div className="page-header-content">
          <h1>Pedidos e Rotas</h1>
          <p>
            Supervisione pedidos, crie novas vendas e acompanhe os status atualizados pelos entregadores.
          </p>
        </div>
        <button
          type="button"
          className="btn pri"
          onClick={() => {
            if (S.stock.length === 0) {
              addToast('Cadastre produtos no estoque antes de criar pedidos.', 'warning');
              return;
            }
            if (S.clients.length === 0) {
              addToast('Cadastre clientes antes de criar pedidos.', 'warning');
              return;
            }
            setNewOrderForm({
              produtoId: S.stock[0]?.id || '',
              clienteId: S.clients[0]?.id || '',
              entregadorId: S.drivers[0]?.id || '',
              quantidade: 1,
              previsaoEntrega: 'Hoje, 16:00'
            });
            setShowNewOrderModal(true);
          }}
        >
          <Plus size={16} />
          <span>+ Nova venda</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="filter-bar">
        <div className="filter-pills" role="tablist">
          <button
            type="button"
            className={`filter-pill ${statusFilter === 'all' ? 'active' : ''}`}
            onClick={() => setStatusFilter('all')}
          >
            Todos ({formatCount(S.orders.length, 'pedido')})
          </button>
          <button
            type="button"
            className={`filter-pill ${statusFilter === 0 ? 'active' : ''}`}
            onClick={() => setStatusFilter(0)}
          >
            Em preparação ({S.orders.filter((o) => o.st === 0).length})
          </button>
          <button
            type="button"
            className={`filter-pill ${statusFilter === 1 ? 'active' : ''}`}
            onClick={() => setStatusFilter(1)}
          >
            A caminho ({S.orders.filter((o) => o.st === 1).length})
          </button>
          <button
            type="button"
            className={`filter-pill ${statusFilter === 2 ? 'active' : ''}`}
            onClick={() => setStatusFilter(2)}
          >
            Entregues ({S.orders.filter((o) => o.st === 2).length})
          </button>
        </div>
      </div>

      {/* Grid of orders */}
      {filteredOrders.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <Package size={44} style={{ color: 'var(--text-subtle)', margin: '0 auto 12px' }} />
          <h2>Nenhum pedido nesta situação</h2>
          <p>Utilize o botão "+ Nova venda" para registrar uma nova entrega.</p>
        </div>
      ) : (
        <div className="grid c3">
          {filteredOrders.map((o) => {
            const driver = S.drivers.find((d) => d.id === o.entregador);
            const client = S.clients.find((c) => c.id === o.cli);

            return (
              <article key={o.id} className="card order-card">
                <div className="order-card-header">
                  <span className="order-code-badge">#{o.id}</span>
                  <span className={`badge st-${SC[o.st]}`}>
                    {ST[o.st]}
                  </span>
                </div>

                <h2>{o.prod}</h2>

                <dl className="spec">
                  <dt>Especificações</dt>
                  <dd>{o.cor}, tam. {o.tam} ({o.qtd}x)</dd>
                  <dt>Cliente</dt>
                  <dd>
                    <strong>{client ? client.nome : o.cli}</strong>
                  </dd>
                  <dt>Distribuidora</dt>
                  <dd>{DISTS[o.dk] || o.dk}</dd>
                  <dt>Entregador</dt>
                  <dd>
                    <span style={{ color: driver ? 'var(--text-main)' : 'var(--text-muted)' }}>
                      {driver ? driver.nome : 'Aguardando atribuição'}
                    </span>
                  </dd>
                  <dt>Local atual</dt>
                  <dd style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {o.localAtual || 'Centro de distribuição'}
                  </dd>
                </dl>

                {/* Status Selector for Admin Override */}
                <label className="field" style={{ marginTop: 'auto', marginBottom: 12 }}>
                  <span className="l">Alterar status</span>
                  <select
                    value={o.st}
                    onChange={(e) => {
                      const newSt = Number(e.target.value);
                      runAction(
                        () => api.updateOrderStatus(o.id, newSt),
                        `Status do pedido #${o.id} atualizado para "${ST[newSt]}".`
                      );
                    }}
                  >
                    {ST.map((s, i) => (
                      <option key={i} value={i}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  className="btn pri"
                  style={{ width: '100%' }}
                  onClick={() => setS((prev) => ({ ...prev, track: o.id, view: 'rastreio' }))}
                >
                  <Navigation size={16} />
                  <span>Rastrear pedido no mapa</span>
                </button>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Nova Venda / Pedido */}
      {showNewOrderModal && (
        <div id="mdl" role="dialog" aria-modal="true">
          <div className="modal-dialog">
            <div className="modal-header">
              <h2>Criar Novo Pedido de Venda</h2>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowNewOrderModal(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateOrderSubmit}>
              <label className="field">
                <span className="l">Produto em estoque</span>
                <select
                  value={newOrderForm.produtoId}
                  onChange={(e) => setNewOrderForm({ ...newOrderForm, produtoId: e.target.value })}
                  required
                >
                  {S.stock.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nome} ({s.cor}, {s.tam}) — Disp: {s.q} un.
                    </option>
                  ))}
                </select>
              </label>

              <div className="row">
                <label className="field" style={{ flex: 1 }}>
                  <span className="l">Cliente destinatário</span>
                  <select
                    value={newOrderForm.clienteId}
                    onChange={(e) => setNewOrderForm({ ...newOrderForm, clienteId: e.target.value })}
                    required
                  >
                    {S.clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome} ({c.id})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field" style={{ flex: 1 }}>
                  <span className="l">Quantidade</span>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={newOrderForm.quantidade}
                    onChange={(e) => setNewOrderForm({ ...newOrderForm, quantidade: e.target.value })}
                    required
                  />
                </label>
              </div>

              <label className="field">
                <span className="l">Entregador responsável</span>
                <select
                  value={newOrderForm.entregadorId}
                  onChange={(e) => setNewOrderForm({ ...newOrderForm, entregadorId: e.target.value })}
                >
                  <option value="">Aguardando atribuição</option>
                  {S.drivers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nome} ({d.id})
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span className="l">Previsão de entrega</span>
                <input
                  value={newOrderForm.previsaoEntrega}
                  onChange={(e) => setNewOrderForm({ ...newOrderForm, previsaoEntrega: e.target.value })}
                  placeholder="Ex: Hoje, 16:00 ou Amanhã, 14:00"
                  required
                />
              </label>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn"
                  onClick={() => setShowNewOrderModal(false)}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn pri"
                  disabled={submittingOrder}
                >
                  {submittingOrder ? 'Registrando…' : 'Criar pedido'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
