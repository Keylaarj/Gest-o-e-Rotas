import { useState } from 'react';
import { Search, Plus, Edit2, RotateCcw, Trash2, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import { api } from '../api.js';

export default function StockView({
  S,
  setS,
  setModalConfig,
  runAction
}) {
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'ok' | 'min'

  const { k = 'nome', d = 1 } = S.sort || {};
  const q = (S.q || '').toLowerCase();

  const rows = S.stock
    .filter((s) => {
      const matchesSearch = [s.nome, s.cor, s.tam].join(' ').toLowerCase().includes(q);
      const isLow = s.q <= s.min;
      if (filterMode === 'ok') return matchesSearch && !isLow;
      if (filterMode === 'min') return matchesSearch && isLow;
      return matchesSearch;
    })
    .sort((a, b) => (a[k] > b[k] ? 1 : -1) * d);

  const lowCount = S.stock.filter((s) => s.q <= s.min).length;
  const okCount = S.stock.length - lowCount;

  return (
    <>
      <div className="page-header">
        <div className="page-header-content">
          <h1>Gestão de Estoque</h1>
          <p>Supervisione a quantidade disponível, reabasteça itens e configure especificações.</p>
        </div>
        <button
          type="button"
          className="btn pri"
          onClick={() => {
            setModalConfig({
              title: 'Adicionar produto ao estoque',
              type: 'add',
              data: { nome: '', cor: '', tam: '', q: 10, min: 5 },
              okLbl: 'Adicionar ao estoque',
              onConfirm: (data) => {
                // We update or add via stock API
                const nextId = S.stock.length ? Math.max(...S.stock.map((s) => s.id)) + 1 : 1;
                runAction(
                  () => api.updateStock(nextId, { ...data, id: nextId }),
                  `${data.nome} adicionado ao estoque.`
                );
              }
            });
          }}
        >
          <Plus size={16} />
          <span>Novo produto</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="filter-bar">
        <div className="filter-pills" role="tablist">
          <button
            type="button"
            className={`filter-pill ${filterMode === 'all' ? 'active' : ''}`}
            onClick={() => setFilterMode('all')}
          >
            Todos ({S.stock.length})
          </button>
          <button
            type="button"
            className={`filter-pill ${filterMode === 'ok' ? 'active' : ''}`}
            onClick={() => setFilterMode('ok')}
          >
            Estoque OK ({okCount})
          </button>
          <button
            type="button"
            className={`filter-pill ${filterMode === 'min' ? 'active' : ''}`}
            onClick={() => setFilterMode('min')}
          >
            Estoque mínimo ({lowCount})
          </button>
        </div>

        <div className="search-box">
          <Search size={17} className="search-icon" />
          <input
            type="search"
            placeholder="Buscar por produto, cor ou tamanho..."
            value={S.q || ''}
            onChange={(e) => setS((prev) => ({ ...prev, q: e.target.value }))}
          />
          {S.q && (
            <button
              type="button"
              className="clear-btn"
              onClick={() => setS((prev) => ({ ...prev, q: '' }))}
              aria-label="Limpar busca"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Responsive Table */}
      <div className="tw">
        <table>
          <thead>
            <tr>
              <th>Produto</th>
              <th>Cor</th>
              <th>Tamanho</th>
              <th>Quantidade</th>
              <th>Situação</th>
              <th style={{ textAlign: 'right' }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                  Nenhum produto encontrado com os filtros atuais.
                </td>
              </tr>
            ) : (
              rows.map((s) => {
                const isCritical = s.q <= s.min;
                return (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.nome}</strong>
                    </td>
                    <td>{s.cor}</td>
                    <td>{s.tam}</td>
                    <td>
                      <strong>{s.q}</strong> <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>(mín: {s.min})</span>
                    </td>
                    <td>
                      <span className={`badge ${isCritical ? 'st-err' : 'st-ok'}`}>
                        {isCritical ? <AlertCircle size={12} /> : <CheckCircle2 size={12} />}
                        {isCritical ? 'Estoque mínimo' : 'Estoque OK'}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="btn sm"
                          onClick={() => {
                            setModalConfig({
                              title: 'Editar especificações do produto',
                              type: 'edit',
                              data: s,
                              okLbl: 'Salvar alterações',
                              onConfirm: (data) => {
                                runAction(
                                  () => api.updateStock(s.id, data),
                                  `Especificações de ${s.nome} atualizadas.`
                                );
                              }
                            });
                          }}
                          title="Editar especificações"
                        >
                          <Edit2 size={14} />
                          <span>Editar</span>
                        </button>

                        <button
                          type="button"
                          className="btn sm pri"
                          onClick={() => {
                            runAction(
                              () => api.restockStock(s.id),
                              `${s.nome} reabastecido com sucesso.`
                            );
                          }}
                          title="Reabastecer estoque com quantidade padrão"
                        >
                          <RotateCcw size={14} />
                          <span>Reabastecer</span>
                        </button>

                        <button
                          type="button"
                          className="btn sm dng"
                          onClick={() => {
                            setModalConfig({
                              title: `Excluir ${s.nome}?`,
                              message: `O item "${s.nome}" (${s.cor}, tam. ${s.tam}) será permanentemente removido do estoque.`,
                              okLbl: 'Excluir produto',
                              danger: true,
                              onConfirm: () => {
                                runAction(
                                  () => api.deleteStock(s.id),
                                  'Produto excluído com sucesso.'
                                );
                              }
                            });
                          }}
                          title="Excluir item do estoque"
                        >
                          <Trash2 size={14} />
                          <span>Excluir</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
