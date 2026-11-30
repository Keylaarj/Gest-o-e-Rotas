import { useState } from 'react';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Building2,
  Calendar,
  Hash,
  AlertCircle,
  ArrowRight,
  Truck,
  User,
  Shield,
  KeyRound
} from 'lucide-react';
import { api } from '../api.js';
import ThemeToggle from './ThemeToggle.jsx';
import BrandLogo from './BrandLogo.jsx';

const EMAIL_RE = /^\S+@\S+\.\S+$/;

const onlyDigits = (v) => v.replace(/\D/g, '');

const formatCnpj = (value) => {
  const d = onlyDigits(value).slice(0, 14);
  if (d.length > 12) {
    return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
  }
  if (d.length > 8) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8)}`;
  if (d.length > 5) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5)}`;
  if (d.length > 2) return `${d.slice(0, 2)}.${d.slice(2)}`;
  return d;
};

export default function AuthScreen({ onAuth, addToast }) {
  const [portal, setPortal] = useState('cliente'); // 'cliente' | 'empresa' | 'entregador'
  const [empresaMode, setEmpresaMode] = useState('in'); // 'in' | 'up'

  const [clienteForm, setClienteForm] = useState({ em: '', clientId: '', pw: '' });
  const [empresaForm, setEmpresaForm] = useState({
    nome: '',
    abertura: '',
    cnpj: '',
    em: '',
    pw: ''
  });
  const [entregadorForm, setEntregadorForm] = useState({ code: '' });

  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [loginError, setLoginError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handlePortalChange = (newPortal) => {
    setPortal(newPortal);
    setErrors({});
    setLoginError('');
    setShowPassword(false);
  };

  const changeCliente = (field, val) => {
    setClienteForm((prev) => ({ ...prev, [field]: val }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
    setLoginError('');
  };

  const changeEmpresa = (field, val) => {
    setEmpresaForm((prev) => ({ ...prev, [field]: val }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
    setLoginError('');
  };

  const changeEntregador = (field, val) => {
    setEntregadorForm((prev) => ({ ...prev, [field]: val }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
    setLoginError('');
  };

  const loginCliente = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!EMAIL_RE.test(clienteForm.em.trim())) errs.em = 'Digite um e-mail válido.';
    if (!clienteForm.clientId.trim()) errs.clientId = 'Informe o ID do Cliente (ex: CLI-7K2M).';
    if (!clienteForm.pw.trim()) errs.pw = 'Informe a senha de acesso.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    setLoginError('');
    try {
      const data = await api.loginClient(
        clienteForm.em.trim(),
        clienteForm.pw.trim(),
        clienteForm.clientId.trim().toUpperCase()
      );
      onAuth(data);
    } catch (err) {
      setLoginError(err.message || 'E-mail, ID ou senha incorretos.');
    } finally {
      setSubmitting(false);
    }
  };

  const loginEntregador = async (e) => {
    e.preventDefault();
    const errs = {};
    const code = entregadorForm.code.trim().toUpperCase();
    if (!code) {
      errs.code = 'Informe o código de acesso (ex: ENT-8H2K).';
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    setLoginError('');
    try {
      const data = await api.loginDriver('', code, code);
      onAuth(data);
    } catch (err) {
      setLoginError(err.message || 'Código de acesso inválido ou inativo.');
    } finally {
      setSubmitting(false);
    }
  };

  const submitEmpresa = async (e) => {
    e.preventDefault();
    const isSignUp = empresaMode === 'up';
    const cnpjDigits = onlyDigits(empresaForm.cnpj);
    const errs = {};

    if (isSignUp && empresaForm.nome.trim().length < 2) {
      errs.nome = 'Informe o nome da empresa.';
    }
    if (isSignUp && !empresaForm.abertura) {
      errs.abertura = 'Informe a data de abertura.';
    }
    if (cnpjDigits.length !== 14) {
      errs.cnpj = 'O CNPJ deve ter 14 dígitos.';
    }
    if (isSignUp && !EMAIL_RE.test(empresaForm.em.trim())) {
      errs.em = 'Digite um e-mail corporativo válido.';
    }
    if (isSignUp && empresaForm.pw.length < 6) {
      errs.pw = 'A senha precisa ter ao menos 6 caracteres.';
    } else if (!isSignUp && !empresaForm.pw) {
      errs.pw = 'Informe a senha corporativa.';
    }

    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    setLoginError('');
    try {
      const data = isSignUp
        ? await api.registerCompany({
            nome: empresaForm.nome.trim(),
            abertura: empresaForm.abertura,
            cnpj: cnpjDigits,
            em: empresaForm.em.trim(),
            pw: empresaForm.pw
          })
        : await api.loginCompany(cnpjDigits, empresaForm.pw);

      onAuth(data);
      if (isSignUp) addToast('Empresa cadastrada e validada com sucesso!');
    } catch (err) {
      if (/CNPJ/i.test(err.message || '')) {
        setErrors({ cnpj: err.message });
      } else {
        setLoginError(err.message || 'Não foi possível concluir a autenticação corporativa.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-top-bar">
        <ThemeToggle />
      </div>

      <div className="auth-card">
        <div className="auth-card-header">
          <div className="logo-wrapper">
            <BrandLogo size="lg" />
          </div>
          <h1>
            {portal === 'cliente'
              ? 'Área do Cliente'
              : portal === 'empresa'
                ? 'Distribuidora & Admin'
                : 'Área do Entregador'}
          </h1>
          <p>
            {portal === 'cliente'
              ? 'Acesse para rastrear suas encomendas em tempo real'
              : portal === 'empresa'
                ? 'Painel de controle logístico e gestão de estoque'
                : 'Acesse suas rotas e entregas atribuídas'}
          </p>
        </div>

        {/* 3-Tab Segmented Control */}
        <div className="segmented-control" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={portal === 'cliente'}
            className={portal === 'cliente' ? 'active' : ''}
            onClick={() => handlePortalChange('cliente')}
          >
            <User size={15} style={{ marginRight: 4, verticalAlign: -2 }} />
            Cliente
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={portal === 'empresa'}
            className={portal === 'empresa' ? 'active' : ''}
            onClick={() => handlePortalChange('empresa')}
          >
            <Building2 size={15} style={{ marginRight: 4, verticalAlign: -2 }} />
            Distribuidora
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={portal === 'entregador'}
            className={portal === 'entregador' ? 'active' : ''}
            onClick={() => handlePortalChange('entregador')}
          >
            <Truck size={15} style={{ marginRight: 4, verticalAlign: -2 }} />
            Entregador
          </button>
        </div>

        {/* Global Error Alert */}
        {loginError && (
          <div className="alert-box err">
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{loginError}</span>
          </div>
        )}

        {/* CLIENT FORM: Email + ID do Cliente + Senha */}
        {portal === 'cliente' && (
          <form onSubmit={loginCliente}>
            <label className="field">
              <span className="l">E-mail cadastrado</span>
              <div className="input-icon-wrap">
                <Mail size={18} className="lead-icon" />
                <input
                  type="email"
                  placeholder="exemplo@email.com"
                  value={clienteForm.em}
                  onChange={(e) => changeCliente('em', e.target.value)}
                  autoComplete="username"
                  autoFocus
                />
              </div>
              {errors.em && (
                <div className="hint err">
                  <AlertCircle size={14} />
                  <span>{errors.em}</span>
                </div>
              )}
            </label>

            <label className="field">
              <span className="l">ID do Cliente</span>
              <div className="input-icon-wrap">
                <Shield size={18} className="lead-icon" />
                <input
                  placeholder="Ex: CLI-7K2M"
                  value={clienteForm.clientId}
                  onChange={(e) => changeCliente('clientId', e.target.value.toUpperCase())}
                  autoCapitalize="characters"
                />
              </div>
              {errors.clientId && (
                <div className="hint err">
                  <AlertCircle size={14} />
                  <span>{errors.clientId}</span>
                </div>
              )}
            </label>

            <label className="field">
              <span className="l">Senha de acesso</span>
              <div className="input-icon-wrap">
                <Lock size={18} className="lead-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Sua senha cadastrada"
                  value={clienteForm.pw}
                  onChange={(e) => changeCliente('pw', e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="trail-action"
                  onClick={() => setShowPassword(!showPassword)}
                  title={showPassword ? 'Ocultar senha' : 'Ver senha'}
                  aria-label={showPassword ? 'Ocultar senha' : 'Ver senha'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.pw && (
                <div className="hint err">
                  <AlertCircle size={14} />
                  <span>{errors.pw}</span>
                </div>
              )}
            </label>

            <button
              className="btn pri lg"
              type="submit"
              style={{ width: '100%', marginTop: 8 }}
              disabled={submitting}
            >
              {submitting ? 'Entrando…' : 'Entrar na conta'}
              <ArrowRight size={18} />
            </button>

            <p
              className="auth-note"
              style={{
                textAlign: 'center',
                marginTop: 16,
                fontSize: '0.82rem',
                color: 'var(--text-muted)'
              }}
            >
              O ID e a senha são fornecidos pela distribuidora ao cadastrar seu acesso.
            </p>
          </form>
        )}

        {/* EMPRESA / DISTRIBUIDORA FORM */}
        {portal === 'empresa' && (
          <div>
            <div className="sub-seg-control">
              <button
                type="button"
                className={`sub-seg-btn ${empresaMode === 'in' ? 'active' : ''}`}
                onClick={() => {
                  setEmpresaMode('in');
                  setErrors({});
                  setLoginError('');
                }}
              >
                Já tenho conta
              </button>
              <button
                type="button"
                className={`sub-seg-btn ${empresaMode === 'up' ? 'active' : ''}`}
                onClick={() => {
                  setEmpresaMode('up');
                  setErrors({});
                  setLoginError('');
                }}
              >
                Quero me cadastrar
              </button>
            </div>

            <form onSubmit={submitEmpresa}>
              {empresaMode === 'up' && (
                <>
                  <label className="field">
                    <span className="l">Nome da empresa</span>
                    <div className="input-icon-wrap">
                      <Building2 size={18} className="lead-icon" />
                      <input
                        placeholder="Nome fantasia ou razão social"
                        value={empresaForm.nome}
                        onChange={(e) => changeEmpresa('nome', e.target.value)}
                        autoFocus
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
                    <span className="l">Data de abertura</span>
                    <div className="input-icon-wrap">
                      <Calendar size={18} className="lead-icon" />
                      <input
                        type="date"
                        value={empresaForm.abertura}
                        max={new Date().toISOString().slice(0, 10)}
                        onChange={(e) => changeEmpresa('abertura', e.target.value)}
                      />
                    </div>
                    {errors.abertura && (
                      <div className="hint err">
                        <AlertCircle size={14} />
                        <span>{errors.abertura}</span>
                      </div>
                    )}
                  </label>
                </>
              )}

              <label className="field">
                <span className="l">CNPJ da empresa</span>
                <div className="input-icon-wrap">
                  <Hash size={18} className="lead-icon" />
                  <input
                    inputMode="numeric"
                    placeholder="00.000.000/0000-00"
                    value={empresaForm.cnpj}
                    onChange={(e) => changeEmpresa('cnpj', formatCnpj(e.target.value))}
                    autoFocus={empresaMode === 'in'}
                  />
                </div>
                {errors.cnpj && (
                  <div className="hint err">
                    <AlertCircle size={14} />
                    <span>{errors.cnpj}</span>
                  </div>
                )}
              </label>

              {empresaMode === 'up' && (
                <label className="field">
                  <span className="l">E-mail corporativo</span>
                  <div className="input-icon-wrap">
                    <Mail size={18} className="lead-icon" />
                    <input
                      type="email"
                      placeholder="contato@empresa.com.br"
                      value={empresaForm.em}
                      onChange={(e) => changeEmpresa('em', e.target.value)}
                      autoComplete="username"
                    />
                  </div>
                  {errors.em && (
                    <div className="hint err">
                      <AlertCircle size={14} />
                      <span>{errors.em}</span>
                    </div>
                  )}
                </label>
              )}

              <label className="field">
                <span className="l">Senha corporativa</span>
                <div className="input-icon-wrap">
                  <Lock size={18} className="lead-icon" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder={empresaMode === 'up' ? 'Mínimo de 6 caracteres' : 'Sua senha cadastrada'}
                    value={empresaForm.pw}
                    onChange={(e) => changeEmpresa('pw', e.target.value)}
                    autoComplete={empresaMode === 'up' ? 'new-password' : 'current-password'}
                  />
                  <button
                    type="button"
                    className="trail-action"
                    onClick={() => setShowPassword(!showPassword)}
                    title={showPassword ? 'Ocultar senha' : 'Ver senha'}
                    aria-label={showPassword ? 'Ocultar senha' : 'Ver senha'}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.pw && (
                  <div className="hint err">
                    <AlertCircle size={14} />
                    <span>{errors.pw}</span>
                  </div>
                )}
              </label>

              <button
                className="btn pri lg"
                type="submit"
                style={{ width: '100%', marginTop: 8 }}
                disabled={submitting}
              >
                {submitting
                  ? empresaMode === 'up'
                    ? 'Validando CNPJ e cadastrando…'
                    : 'Autenticando…'
                  : empresaMode === 'up'
                    ? 'Cadastrar nova empresa'
                    : 'Acessar painel'}
                <ArrowRight size={18} />
              </button>
            </form>
          </div>
        )}

        {/* ENTREGADOR FORM: Código de Acesso do Entregador */}
        {portal === 'entregador' && (
          <form onSubmit={loginEntregador}>
            <label className="field">
              <span className="l">Código de Acesso do Entregador</span>
              <div className="input-icon-wrap">
                <KeyRound size={18} className="lead-icon" />
                <input
                  placeholder="Ex: ENT-8H2K"
                  value={entregadorForm.code}
                  onChange={(e) => changeEntregador('code', e.target.value.toUpperCase())}
                  autoCapitalize="characters"
                  autoFocus
                />
              </div>
              {errors.code && (
                <div className="hint err">
                  <AlertCircle size={14} />
                  <span>{errors.code}</span>
                </div>
              )}
            </label>

            <button
              className="btn pri lg"
              type="submit"
              style={{ width: '100%', marginTop: 12 }}
              disabled={submitting}
            >
              {submitting ? 'Verificando código…' : 'Acessar entregas'}
              <ArrowRight size={18} />
            </button>

            <p
              className="auth-note"
              style={{
                textAlign: 'center',
                marginTop: 18,
                fontSize: '0.82rem',
                color: 'var(--text-muted)'
              }}
            >
              O código exclusivo é gerado pela empresa distribuidora parceira.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
