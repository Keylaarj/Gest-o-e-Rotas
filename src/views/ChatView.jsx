import { useState, useEffect, useRef } from 'react';
import { Send, ArrowLeft, MessageSquare } from 'lucide-react';
import { api } from '../api.js';
import { formatCount } from '../utils/formatCount.js';

function buildDriverStore(S) {
  return { ...S.chatsA, ...S.chats };
}

export default function ChatView({
  S,
  setS,
  addToast,
  applyServerState,
  isAdmin,
  isDriver,
  ph
}) {
  const [inputMsg, setInputMsg] = useState('');
  const [sending, setSending] = useState(false);
  const logRef = useRef(null);

  const store = isDriver
    ? buildDriverStore(S)
    : isAdmin
      ? S.chatsA
      : Object.fromEntries(
          Object.entries(S.chats).filter(([, x]) => !x.cli || x.cli === S.user.id)
        );

  const k = S.cur[S.role];

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [store, k]);

  // List of all conversations when no conversation is actively selected
  if (!k) {
    const entries = Object.entries(store);
    return (
      <>
        <div className="page-header">
          <div className="page-header-content">
            <h1>
              {isAdmin
                ? 'Central de Atendimento'
                : isDriver
                  ? 'Mensagens de Entrega'
                  : 'Mensagens'}
            </h1>
            <p>
              {isAdmin
                ? 'Atenda chamados de clientes e motoristas em tempo real.'
                : 'Converse diretamente com a distribuidora responsável pelos seus pedidos.'}
            </p>
          </div>
        </div>

        {entries.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
            <MessageSquare size={44} style={{ color: 'var(--text-subtle)', margin: '0 auto 12px' }} />
            <h2>Nenhuma conversa iniciada</h2>
            <p>{formatCount(0, 'conversa')} registrada no sistema.</p>
          </div>
        ) : (
          <ul className="conversation-list">
            {entries.map(([id, x]) => {
              const lastMsg = x.msgs?.length ? x.msgs[x.msgs.length - 1] : null;
              const initials = (x.nome || 'U').slice(0, 2).toUpperCase();
              return (
                <li key={id}>
                  <button
                    type="button"
                    className="conversation-item"
                    onClick={() =>
                      setS((prev) => ({
                        ...prev,
                        cur: { ...prev.cur, [prev.role]: id }
                      }))
                    }
                  >
                    <div className="chat-avatar">{initials}</div>
                    <div className="conversation-item-info">
                      <strong>{x.nome}</strong>
                      <span>
                        {lastMsg ? lastMsg.t : 'Nenhuma mensagem ainda'}
                      </span>
                    </div>
                    {lastMsg && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>
                        {lastMsg.h}
                      </div>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </>
    );
  }

  const c = store[k];

  if (!c) {
    return (
      <>
        <div style={{ marginBottom: 16 }}>
          <button
            type="button"
            className="btn sm"
            onClick={() =>
              setS((prev) => ({ ...prev, cur: { ...prev.cur, [prev.role]: null } }))
            }
          >
            <ArrowLeft size={15} />
            <span>Todas as conversas</span>
          </button>
        </div>
        <div className="card" style={{ textAlign: 'center', padding: '36px' }}>
          <h2>Conversa não encontrada</h2>
          <p>Esta conversa pode ter sido arquivada ou não está mais acessível.</p>
        </div>
      </>
    );
  }

  const handleSend = async (e) => {
    if (e) e.preventDefault();
    const text = inputMsg.trim();
    if (!text || sending) return;

    const targetStore = isDriver ? c.targetStore : isAdmin ? 'chatsA' : 'chats';
    if (!targetStore) {
      addToast('Conversa indisponível no momento.');
      return;
    }

    setSending(true);
    try {
      const data = await api.sendMessage(targetStore, k, text);
      applyServerState(data.state);
      setInputMsg('');
    } catch (err) {
      addToast(err.message || 'Não foi possível enviar a mensagem.');
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const initials = (c.nome || 'U').slice(0, 2).toUpperCase();

  return (
    <>
      <div style={{ marginBottom: 16 }}>
        <button
          type="button"
          className="btn sm"
          onClick={() =>
            setS((prev) => ({ ...prev, cur: { ...prev.cur, [prev.role]: null } }))
          }
        >
          <ArrowLeft size={15} />
          <span>Todas as conversas</span>
        </button>
      </div>

      <div className="chat-card">
        {/* Chat Header */}
        <div className="chat-header">
          <div className="chat-header-user">
            <div className="chat-avatar">{initials}</div>
            <div className="chat-header-info">
              <h2>{c.nome}</h2>
              <div className="chat-online-badge">
                <i />
                <span>Online agora</span>
              </div>
            </div>
          </div>
        </div>

        {/* Chat Messages */}
        <div className="chat-messages" ref={logRef}>
          {c.msgs.length === 0 ? (
            <div className="chat-empty-state">
              <MessageSquare size={36} style={{ color: 'var(--text-subtle)' }} />
              <p>Nenhuma mensagem trocada ainda.</p>
              <small>Envie uma mensagem abaixo para iniciar o diálogo.</small>
            </div>
          ) : (
            c.msgs.map((m, idx) => {
              const mine = isDriver ? !m.me : m.me;
              return (
                <div key={idx} className={`chat-msg ${mine ? 'me' : ''}`}>
                  <div>{m.t}</div>
                  <small>
                    {mine ? 'Você' : c.outro || c.nome} • {m.h}
                  </small>
                </div>
              );
            })
          )}
        </div>

        {/* Input Bar */}
        <form className="chat-input-bar" onSubmit={handleSend}>
          <input
            placeholder={ph || 'Digite sua mensagem e pressione Enter...'}
            value={inputMsg}
            onChange={(e) => setInputMsg(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={sending}
            autoFocus
          />
          <button
            type="submit"
            className="btn pri"
            disabled={sending || !inputMsg.trim()}
          >
            <Send size={16} />
            <span>{sending ? 'Enviando…' : 'Enviar'}</span>
          </button>
        </form>
      </div>
    </>
  );
}
