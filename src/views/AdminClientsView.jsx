import { useState } from 'react';
import { UserPlus, Mail, User, Shield, MessageSquare, AlertCircle, Copy, Check, X } from 'lucide-react';
import { api } from '../api.js';

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export default function AdminClientsView({ S, setS, addToast, applyServerState }) {
  const [form, setForm] = useState({ nome: '', em: '' });
  const [errors, setErrors] = useState({});
  const [created, setCreated] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCreate = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.nome.trim().length < 3) errs.nome = 'Informe o nome completo do cliente.';
    if (!EMAIL_RE.test(form.em.trim())) {
      errs.em = 'Digite um e-mail válido.';
    } else if (S.clients.some((c) => c.em.toLowerCase() === form.em.trim().toLowerCase())) {
      errs.em = 'Já existe um cliente cadastrado com este e-mail.';
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    try {
      const data = await api.createClient({ nome: form.nome.trim(), em: form.em.trim() });
      applyServerState(data.state);
      setCreated(data.client);
      setForm({ nome: '', em: '' });
      addToast(`Acesso criado! ID ${data.client.id} gerado com sucesso.`);
    } catch (err) {
      setErrors({ em: err.message || 'Não foi possível criar o acesso do cliente.' });
    } finally {
      setSubmitting(false);
    }
  };

  const copyCreds = () => {
    if (!created) return;
    navigator.clipboard.writeText(`E-mail: ${created.em}\nSenha (ID): ${created.id}`);
    setCopied(true);
    addToast('Credenciais copiadas!');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <div className="page-header">
        <div className="page-header-content">
          <h1>Gestão de Clientes</h1>
          <p>
            Crie o acesso de seus clientes. O ID gerado aleatoriamente funciona como senha inicial no login.
          </p>
        </div>
      </div>

      {/* Success banner for newly created client */}
      {created && (
        <div className="banner ok" style={{ marginBottom: 24 }}>
          <div>
            <h2>Acesso criado com sucesso!</h2>
            <p>
              Cliente: <strong>{created.nome}</strong> • E-mail:{' '}
              <strong>{created.em}</strong> • Senha de acesso (ID):{' '}
              <strong style={{ fontSize: '1.05rem', color: 'var(--pri)' }}>{created.id}</strong>
            </p>
          </div>
          <div className="row">
            <button type="button" className="btn sm pri" onClick={copyCreds}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              <span>{copied ? 'Copiado' : 'Copiar dados'}</span>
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

      {/* Create client card */}
      <section className="card" style={{ marginBottom: 24 }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <UserPlus size={18} color="var(--pri)" />
          Novo cliente
        </h2>
        <p style={{ marginBottom: 16 }}>
          Preencha os dados abaixo para gerar o acesso imediato do cliente ao portal.
        </p>

        <form onSubmit={handleCreate}>
          <div className="two">
            <label className="field">
              <span className="l">Nome do cliente</span>
              <div className="input-icon-wrap">
                <User size={18} className="lead-icon" />
                <input
                  placeholder="Nome completo"
                  value={form.nome}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, nome: e.target.value }));
                    setErrors((prev) => ({ ...prev, nome: '' }));
                  }}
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
              <span className="l">E-mail para login</span>
              <div className="input-icon-wrap">
                <Mail size={18} className="lead-icon" />
                <input
                  type="email"
                  placeholder="cliente@exemplo.com"
                  value={form.em}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, em: e.target.value }));
                    setErrors((prev) => ({ ...prev, em: '' }));
                  }}
                />
              </div>
              {errors.em && (
                <div className="hint err">
                  <AlertCircle size={14} />
                  <span>{errors.em}</span>
                </div>
              )}
            </label>
          </div>

          <div style={{ marginTop: 8 }}>
            <button className="btn pri" type="submit" disabled={submitting}>
              <UserPlus size={16} />
              <span>{submitting ? 'Gerando acesso…' : 'Criar acesso do cliente'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Clients Table */}
      <div className="tw">
        <table>
          <thead>
            <tr>
              <th>Nome</th>
              <th>E-mail</th>
              <th>ID de acesso (senha)</th>
              <th>Pedidos</th>
              <th style={{ textAlign: 'right' }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {S.clients.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                  Nenhum cliente cadastrado ainda.
                </td>
              </tr>
            ) : (
              S.clients.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.nome}</strong></td>
                  <td>{c.em}</td>
                  <td>
                    <span className="copyable-badge">
                      <Shield size={12} />
                      {c.id}
                    </span>
                  </td>
                  <td>{S.orders.filter((o) => o.cli === c.id).length} pedidos</td>
                  <td>
                    <div className="table-actions" style={{ justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        className="btn sm"
                        onClick={() => {
                          setS((prev) => ({
                            ...prev,
                            cur: { ...prev.cur, admin: `cliente-${c.id}` },
                            from: null,
                            view: 'chatA'
                          }));
                        }}
                      >
                        <MessageSquare size={14} />
                        <span>Conversar</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
