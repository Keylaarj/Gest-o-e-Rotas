import { useState } from 'react';
import { MapPin, Navigation, Package, User, Clock, CheckCircle2, Edit3, Check } from 'lucide-react';
import { api } from '../api.js';

const DISTS = {
  translog: 'TransLog Piauí',
  rotanorte: 'Rota Norte Distribuidora',
  express: 'Express Teresina'
};

const ST = ['Em preparação', 'A caminho', 'Entregue'];
const SC = ['prep', 'way', 'ok'];

export default function DriverDeliveriesView({ S, setS, runAction }) {
  const [editingLocId, setEditingLocId] = useState(null);
  const [locInput, setLocInput] = useState('');

  const assignedOrders = S.orders.filter(
    (o) => !o.entregador || o.entregador === S.user.id
  );

  const handleUpdateLocation = async (orderId, currentSt) => {
    if (!locInput.trim()) {
      setEditingLocId(null);
      return;
    }
    await runAction(
      () =>
        api.updateOrderStatus(
          orderId,
          currentSt,
          locInput.trim(),
          `Localização atualizada para "${locInput.trim()}" pelo entregador.`
        ),
      'Localização do pedido atualizada com sucesso no histórico.'
    );
    setEditingLocId(null);
    setLocInput('');
  };

  return (
    <>
      <div className="page-header">
        <div className="page-header-content">
          <h1>Minhas entregas</h1>
          <p>
            Atualize o status da entrega e a localização em tempo real para sincronizar o mapa dos clientes.
          </p>
        </div>
      </div>

      {assignedOrders.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <Package size={44} style={{ color: 'var(--text-subtle)', margin: '0 auto 12px' }} />
          <h2>Nenhuma entrega atribuída no momento</h2>
          <p>Quando a distribuidora vincular pedidos à sua rota, eles aparecerão aqui.</p>
        </div>
      ) : (
        <div className="grid c3">
          {assignedOrders.map((o) => {
            const cliente = S.clients.find((c) => c.id === o.cli);
            const isEditingThisLoc = editingLocId === o.id;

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
                  <dt>Item</dt>
                  <dd>{o.cor}, tam. {o.tam} ({o.qtd}x)</dd>
                  <dt>Destinatário</dt>
                  <dd><strong>{cliente ? cliente.nome : o.cli}</strong></dd>
                  <dt>Distribuidora</dt>
                  <dd>{DISTS[o.dk] || o.dk}</dd>
                  <dt>Local atual</dt>
                  <dd>
                    {isEditingThisLoc ? (
                      <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                        <input
                          size="sm"
                          value={locInput}
                          onChange={(e) => setLocInput(e.target.value)}
                          placeholder="Ex: Av. Frei Serafim, Centro"
                          autoFocus
                          style={{ fontSize: '0.82rem', padding: '4px 8px' }}
                        />
                        <button
                          type="button"
                          className="btn sm pri"
                          style={{ padding: '4px 8px' }}
                          onClick={() => handleUpdateLocation(o.id, o.st)}
                        >
                          <Check size={14} />
                        </button>
                      </div>
                    ) : (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'flex-end',
                          gap: 6,
                          cursor: 'pointer'
                        }}
                        onClick={() => {
                          setEditingLocId(o.id);
                          setLocInput(o.localAtual || '');
                        }}
                        title="Clique para editar localização"
                      >
                        <MapPin size={13} color="var(--pri)" />
                        <span style={{ fontSize: '0.82rem' }}>
                          {o.localAtual || 'Centro de distribuição'}
                        </span>
                        <Edit3 size={11} color="var(--text-subtle)" />
                      </div>
                    )}
                  </dd>
                </dl>

                {/* Status select with instant feedback */}
                <label className="field" style={{ marginTop: 'auto', marginBottom: 12 }}>
                  <span className="l">Alterar status da entrega</span>
                  <select
                    value={o.st}
                    onChange={(e) => {
                      const newSt = Number(e.target.value);
                      runAction(
                        () =>
                          api.updateOrderStatus(
                            o.id,
                            newSt,
                            undefined,
                            `Status alterado para "${ST[newSt]}" pelo entregador.`
                          ),
                        `Status do pedido #${o.id} alterado para "${ST[newSt]}".`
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
                  <span>Ver rota no mapa</span>
                </button>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
