import { ArrowLeft, MessageSquare, MapPin, Calendar, Clock, User, ShieldCheck, Check, Navigation } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Marker, Popup, Polyline, CircleMarker } from 'react-leaflet';

const DISTS = {
  translog: 'TransLog Piauí',
  rotanorte: 'Rota Norte Distribuidora',
  express: 'Express Teresina'
};

const ST = ['Em preparação', 'A caminho', 'Entregue'];
const STEP_TIMES = ['Ontem, 16:30', 'Hoje, 09:15', 'Previsão: Hoje 16:00'];

export default function TrackingView({ S, setS, changeView }) {
  const mine = S.orders.filter((o) => o.cli === S.user.id);
  const backView =
    S.role === 'admin' ? 'pedidosA' : S.role === 'entregador' ? 'entregas' : 'pedidos';
  const backLabel =
    S.role === 'admin'
      ? 'Voltar para pedidos'
      : S.role === 'entregador'
        ? 'Voltar para entregas'
        : 'Voltar para meus pedidos';

  const o = S.orders.find((x) => x.id === S.track) || mine[0] || S.orders[0];

  if (!o) {
    return (
      <>
        <button
          type="button"
          className="btn sm"
          style={{ marginBottom: '16px' }}
          onClick={() => changeView(backView)}
        >
          <ArrowLeft size={16} />
          {backLabel}
        </button>
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          <h2>Rastreamento indisponível</h2>
          <p>Nenhum pedido foi selecionado para rastrear no momento.</p>
        </div>
      </>
    );
  }

  const st = typeof o.st === 'number' && o.st >= 0 && o.st <= 2 ? o.st : 0;
  const driver = S.drivers.find((d) => d.id === o.entregador);
  const driverName = driver ? driver.nome : 'Aguardando atribuição';

  const locations = [
    'Centro de distribuição (Teresina - PI)',
    'Av. Frei Serafim, Centro (Em trânsito)',
    'Endereço de entrega do cliente'
  ];
  const forecasts = ['Amanhã, 14:00', 'Hoje, 16:00', 'Entregue com sucesso'];

  const coords = [
    [-5.08921, -42.8016],
    [-5.08551, -42.8055],
    [-5.08012, -42.8123]
  ];
  const center = coords[st];
  const progressPercent = st === 0 ? 0 : st === 1 ? 50 : 100;

  return (
    <>
      <div style={{ marginBottom: 16 }}>
        <button
          type="button"
          className="btn sm"
          onClick={() => changeView(backView)}
        >
          <ArrowLeft size={15} />
          <span>{backLabel}</span>
        </button>
      </div>

      <div className="page-header">
        <div className="page-header-content">
          <h1>
            Rastreamento do pedido #{o.id}
            <span className={`badge st-${st === 0 ? 'prep' : st === 1 ? 'way' : 'ok'}`}>
              {ST[st]}
            </span>
          </h1>
          <p>
            {o.prod} • {o.cor}, tamanho {o.tam} ({o.qtd}x). Distribuidora:{' '}
            <strong>{DISTS[o.dk] || o.dk}</strong>.
          </p>
        </div>

        {/* Contact actions */}
        <div className="row" style={{ flexWrap: 'wrap' }}>
          {S.role === 'cliente' && (
            <>
              <button
                type="button"
                className="btn pri"
                onClick={() => {
                  setS((prev) => ({
                    ...prev,
                    cur: { ...prev.cur, cliente: `empresa-${o.empresaId}` },
                    from: 'rastreio',
                    view: 'chat'
                  }));
                }}
              >
                <MessageSquare size={16} />
                <span>Falar com a distribuidora</span>
              </button>
              {o.entregador && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setS((prev) => ({
                      ...prev,
                      cur: { ...prev.cur, cliente: `entregador-${o.entregador}-${o.id}` },
                      from: 'rastreio',
                      view: 'chat'
                    }));
                  }}
                >
                  <MessageSquare size={16} />
                  <span>Falar com o entregador</span>
                </button>
              )}
            </>
          )}

          {S.role === 'admin' && o.entregador && (
            <button
              type="button"
              className="btn pri"
              onClick={() => {
                setS((prev) => ({
                  ...prev,
                  cur: {
                    ...prev.cur,
                    admin: `entregador-${o.entregador}-${S.user.companyId}`
                  },
                  from: 'rastreio',
                  view: 'chatA'
                }));
              }}
            >
              <MessageSquare size={16} />
              <span>Falar com o entregador</span>
            </button>
          )}

          {S.role === 'entregador' && (
            <>
              <button
                type="button"
                className="btn pri"
                onClick={() => {
                  setS((prev) => ({
                    ...prev,
                    cur: {
                      ...prev.cur,
                      entregador: `entregador-${S.user.id}-${S.user.companyId}`
                    },
                    from: 'rastreio',
                    view: 'chatE'
                  }));
                }}
              >
                <MessageSquare size={16} />
                <span>Falar com a empresa</span>
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setS((prev) => ({
                    ...prev,
                    cur: { ...prev.cur, entregador: `entregador-${S.user.id}-${o.id}` },
                    from: 'rastreio',
                    view: 'chatE'
                  }));
                }}
              >
                <MessageSquare size={16} />
                <span>Falar com o cliente</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Stepper Horizontal with animated connector */}
      <div className="stepper-container">
        <div className="steps-list" role="list">
          <div
            className="steps-progress-fill"
            style={{ width: `calc(${progressPercent}% * 0.88)` }}
            aria-hidden="true"
          />
          {ST.map((label, idx) => {
            const isDone = idx < st;
            const isActive = idx === st;
            return (
              <div
                key={label}
                className={`step-item ${isDone ? 'done' : ''} ${isActive ? 'active' : ''}`}
                role="listitem"
              >
                <div className="step-circle" aria-label={`Etapa ${idx + 1}: ${label}`}>
                  {isDone ? <Check size={18} strokeWidth={3} /> : idx + 1}
                </div>
                <div className="step-label">{label}</div>
                <div className="step-time">{STEP_TIMES[idx]}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Two Column Layout: Map + Location Info Card */}
      <div className="two">
        {/* Leaflet Map Card */}
        <div className="map-container-wrap">
          <div style={{ height: '340px', width: '100%', position: 'relative' }}>
            <MapContainer
              key={`${o.id}-${st}`}
              center={center}
              zoom={14}
              style={{ width: '100%', height: '100%' }}
              scrollWheelZoom={false}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <Polyline
                positions={coords}
                pathOptions={{ color: '#10b981', weight: 4, dashArray: '6 8' }}
              />
              <Marker position={coords[2]}>
                <Popup>
                  <strong>Destino final da entrega</strong>
                  <br />Endereço do cliente
                </Popup>
              </Marker>
              <CircleMarker
                center={center}
                radius={13}
                pathOptions={{
                  color: '#059669',
                  fillColor: '#10b981',
                  fillOpacity: 0.95,
                  weight: 3
                }}
              >
                <Popup>
                  <strong>{driverName}</strong>
                  <br />{ST[st]} em {locations[st]}
                </Popup>
              </CircleMarker>
            </MapContainer>
          </div>
        </div>

        {/* Text Location Card */}
        <div className="card">
          <h2>Informações da rota em tempo real</h2>
          <p style={{ marginBottom: 18 }}>
            Atualizações enviadas pelo sistema de telemetria da transportadora.
          </p>

          <div className="tracking-info-grid">
            <div className="tracking-info-row">
              <div className="tracking-info-icon">
                <Navigation size={18} />
              </div>
              <div className="tracking-info-text">
                <div className="tracking-info-label">Status atual</div>
                <div className="tracking-info-val">
                  <span className={`badge st-${st === 0 ? 'prep' : st === 1 ? 'way' : 'ok'}`}>
                    {ST[st]}
                  </span>
                </div>
              </div>
            </div>

            <div className="tracking-info-row">
              <div className="tracking-info-icon">
                <MapPin size={18} />
              </div>
              <div className="tracking-info-text">
                <div className="tracking-info-label">Localização atual</div>
                <div className="tracking-info-val">{locations[st]}</div>
              </div>
            </div>

            <div className="tracking-info-row">
              <div className="tracking-info-icon">
                <Clock size={18} />
              </div>
              <div className="tracking-info-text">
                <div className="tracking-info-label">Previsão de entrega</div>
                <div className="tracking-info-val">
                  <span className="eta-highlight">{forecasts[st]}</span>
                </div>
              </div>
            </div>

            <div className="tracking-info-row">
              <div className="tracking-info-icon">
                <User size={18} />
              </div>
              <div className="tracking-info-text">
                <div className="tracking-info-label">Entregador responsável</div>
                <div className="tracking-info-val">{driverName}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
