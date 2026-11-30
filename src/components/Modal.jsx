import { useState, useRef } from 'react';
import { X, AlertTriangle, Upload, Plus, Minus, Image as ImageIcon } from 'lucide-react';

export default function Modal({ config, onClose }) {
  const {
    title,
    message,
    okLbl = 'Salvar',
    danger = false,
    type,
    data,
    onConfirm
  } = config;

  const [formData, setFormData] = useState({
    nome: data?.nome || '',
    cor: data?.cor || '',
    tam: data?.tam || '',
    q: data?.q !== undefined ? data.q : 10,
    min: data?.min !== undefined ? data.min : 5
  });

  const [imagePreview, setImagePreview] = useState(data?.image || null);
  const fileInputRef = useRef(null);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setImagePreview(ev.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleStepperChange = (field, delta, minVal = 0) => {
    setFormData((prev) => ({
      ...prev,
      [field]: Math.max(minVal, (Number(prev[field]) || 0) + delta)
    }));
  };

  const handleConfirm = () => {
    onConfirm({ ...formData, image: imagePreview });
    onClose();
  };

  return (
    <div
      id="mdl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target.id === 'mdl') onClose();
      }}
    >
      <div className="modal-dialog">
        <div className="modal-header">
          <h2 id="modal-title">{title}</h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Fechar modal"
          >
            <X size={20} />
          </button>
        </div>

        {type === 'edit' || type === 'add' ? (
          <form onSubmit={(e) => { e.preventDefault(); handleConfirm(); }}>
            <label className="field">
              <span className="l">Nome do produto</span>
              <input
                value={formData.nome}
                onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                placeholder="Ex: Tênis de corrida"
                required
                autoFocus
              />
            </label>

            <div className="row">
              <label className="field" style={{ flex: 1 }}>
                <span className="l">Cor</span>
                <input
                  value={formData.cor}
                  onChange={(e) => setFormData({ ...formData, cor: e.target.value })}
                  placeholder="Ex: Verde esmeralda"
                  required
                />
              </label>

              <label className="field" style={{ flex: 1 }}>
                <span className="l">Tamanho</span>
                <input
                  value={formData.tam}
                  onChange={(e) => setFormData({ ...formData, tam: e.target.value })}
                  placeholder="Ex: 41 ou M"
                  required
                />
              </label>
            </div>

            {/* Stepper for Quantity / Min */}
            {data?.q !== undefined && (
              <div className="row" style={{ marginTop: 4, marginBottom: 16 }}>
                <div className="field" style={{ flex: 1, marginBottom: 0 }}>
                  <span className="l">Quantidade em estoque</span>
                  <div className="stepper-input">
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => handleStepperChange('q', -1, 0)}
                      aria-label="Diminuir quantidade"
                    >
                      <Minus size={15} />
                    </button>
                    <span className="stepper-val">{formData.q}</span>
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => handleStepperChange('q', 1)}
                      aria-label="Aumentar quantidade"
                    >
                      <Plus size={15} />
                    </button>
                  </div>
                </div>

                <div className="field" style={{ flex: 1, marginBottom: 0 }}>
                  <span className="l">Estoque mínimo</span>
                  <div className="stepper-input">
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => handleStepperChange('min', -1, 1)}
                      aria-label="Diminuir estoque mínimo"
                    >
                      <Minus size={15} />
                    </button>
                    <span className="stepper-val">{formData.min}</span>
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => handleStepperChange('min', 1)}
                      aria-label="Aumentar estoque mínimo"
                    >
                      <Plus size={15} />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Image Upload Area with Preview */}
            <div className="field">
              <span className="l">Imagem do produto</span>
              <input
                type="file"
                ref={fileInputRef}
                style={{ display: 'none' }}
                accept="image/*"
                onChange={handleImageChange}
              />
              <div
                className="image-dropzone"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = (ev) => setImagePreview(ev.target.result);
                    reader.readAsDataURL(file);
                  }
                }}
              >
                {imagePreview ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                    <img
                      src={imagePreview}
                      alt="Prévia do produto"
                      style={{ maxHeight: 90, borderRadius: 8, objectFit: 'contain' }}
                    />
                    <span style={{ fontSize: '0.8rem', color: 'var(--pri)' }}>
                      Clique para trocar de foto
                    </span>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <Upload size={24} style={{ color: 'var(--pri)', marginBottom: 4 }} />
                    <strong style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>
                      Arraste uma foto ou clique para escolher
                    </strong>
                    <p>PNG, JPG ou WEBP (até 5MB)</p>
                  </div>
                )}
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn" onClick={onClose}>
                Cancelar
              </button>
              <button type="submit" className="btn pri">
                {okLbl}
              </button>
            </div>
          </form>
        ) : (
          <div>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, margin: '16px 0 24px' }}>
              {danger && (
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 12,
                    background: 'var(--danger-soft)',
                    color: 'var(--danger)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  <AlertTriangle size={22} />
                </div>
              )}
              <p style={{ color: 'var(--text-main)', fontSize: '0.95rem', lineHeight: 1.5 }}>
                {message}
              </p>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn" onClick={onClose}>
                Cancelar
              </button>
              <button
                type="button"
                className={`btn ${danger ? 'dng' : 'pri'}`}
                onClick={handleConfirm}
              >
                {okLbl}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
