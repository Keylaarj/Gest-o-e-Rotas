import { useState } from 'react';
import { Truck, Phone, User, Shield, MessageSquare, AlertCircle, Copy, Check, X, Power } from 'lucide-react';
import { api } from '../api.js';

export default function AdminDriversView({ S, setS, addToast, applyServerState }) {
  const [form, setForm] = useState({ nome: '', telefone: '', codigoAcesso: '' });
  const [errors, setErrors] = useState({});
  const [created, setCreated] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCreate = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.nome.trim().length < 3) errs.nome = 'Informe o nome completo do entregador.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    try {
      const data = await api.createDriver({
        nome: form.nome.trim(),
        telefone: form.telefone.trim(),
        codigoAcesso: form.codigoAcesso.trim().toUpperCase() || undefined
      });
      applyServerState(data.state);
      setCreated(data.driver);
      setForm({ nome: '', telefone: '', codigoAcesso: '' });
      addToast(`Acesso criado! Código ${data.driver.id} gerado com sucesso.`);
    } catch (err) {
      setErrors({ nome: err.message || 'Não foi possível cadastrar o entregador.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (driverId) => {
    try {
      const data = await api.toggleDriverStatus(driverId);
      applyServerState(data.state);
      addToast('Status do entregador alterado com sucesso.');
    } catch (err) {
      addToast(err.message || 'Não foi possível alterar o status do entregador.', 'error');
    }
  };

  const copyCreds = () => {
    if (!created) return;
    navigator.clipboard.writeText(`Entregador: ${created.nome}\nCódigo de Acesso: ${created.id}`);
    setCopied(true);
    addToast('Código copiado!');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <div className="page-header">
        <div className="page-header-content">
          <h1>Gestão de Entregadores</h1>
          <p>
            Cadastre motoristas parceiros e gerencie os códigos de acesso exclusivos vinculados à sua distribuidora.
          </p>
        </div>
      </div>

      {/* Success banner for newly created driver */}
      {created && (
        <div className="banner ok" style={{ marginBottom: 24 }}>
          <div>
            <h2>Entregador cadastrado com sucesso!</h2>
            <p>
              Nome: <strong>{created.nome}</strong> • Código exclusivo para login:{' '}
              <strong style={{ fontSize: '1.1rem', color: 'var(--pri)' }}>{created.id}</strong>
            </p>
          </div>
          <div className="row">
            <button type="button" className="btn sm pri" onClick={copyCreds}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              <span>{copied ? 'Copiado' : 'Copiar código'}</span>
            </button>
            <button
              type="button"
              className="btn sm"
              onClick={() => setCreated(null)}
              aria-label="Fechar aviso"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Create driver card */}
      <section className="card" style={{ marginBottom: 24 }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Truck size={18} color="var(--pri)" />
          Cadastrar novo entregador
        </h2>
        <p style={{ marginBottom: 16 }}>
          O código de acesso gerado (padrão <code>ENT-XXXX</code>) será a chave de autenticação do entregador.
        </p>

        <form onSubmit={handleCreate}>
          <div className="two">
            <label className="field">
              <span className="l">Nome completo do motorista</span>
              <div className="input-icon-wrap">
                <User size={18} className="lead-icon" />
                <input
                  placeholder="Nome do entregador"
                  value={form.nome}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, nome: e.target.value }));
                    setErrors((prev) => ({ ...prev, nome: '' }));
                  }}
                  required
                />
              </div>
              {errors.nome && (
                <div className="hint err">
                  <AlertCircle size={14} />
                  <span>{errors.nome}</span>
                </div>
              )}
            </label>

            <label className="field">
              <span className="l">Telefone / Contato (opcional)</span>
              <div className="input-icon-wrap">
                <Phone size={18} className="lead-icon" />
                <input
                  placeholder="(86) 99999-9999"
                  value={form.telefone}
                  onChange={(e) => setForm((prev) => ({ ...prev, telefone: e.target.value }))}
                />
              </div>
            </label>
          </div>

          <div style={{ marginTop: 8 }}>
            <button className="btn pri" type="submit" disabled={submitting}>
              <Truck size={16} />
              <span>{submitting ? 'Gerando acesso…' : 'Gerar acesso de entregador'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Drivers Table */}
      <div className="tw">
        <table>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Código de Acesso</th>
              <th>Contato</th>
              <th>Status</th>
              <th>Entregas</th>
              <th style={{ textAlign: 'right' }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {S.drivers.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                  Nenhum entregador cadastrado ainda.
                </td>
              </tr>
            ) : (
              S.drivers.map((d) => {
                const isActive = d.ativo !== false;
                return (
                  <tr key={d.id}>
                    <td><strong>{d.nome}</strong></td>
                    <td>
                      <span className="copyable-badge">
                        <Shield size={12} />
                        {d.id}
                      </span>
                    </td>
                    <td>{d.em || '—'}</td>
                    <td>
                      <span className={`badge ${isActive ? 'st-ok' : 'st-err'}`}>
                        {isActive ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td>{S.orders.filter((o) => o.entregador === d.id).length} pacotes</td>
                    <td>
                      <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="btn sm"
                          onClick={() => handleToggleStatus(d.id)}
                          title={isActive ? 'Desativar acesso' : 'Reativar acesso'}
                        >
                          <Power size={13} color={isActive ? 'var(--danger)' : 'var(--pri)'} />
                          <span>{isActive ? 'Desativar' : 'Ativar'}</span>
                        </button>

                        <button
                          type="button"
                          className="btn sm"
                          onClick={() => {
                            setS((prev) => ({
                              ...prev,
                              cur: {
                                ...prev.cur,
                                admin: `entregador-${d.id}-${S.user.companyId}`
                              },
                              from: null,
                              view: 'chatA'
                            }));
                          }}
                        >
                          <MessageSquare size={14} />
                          <span>Mensagem</span>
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
