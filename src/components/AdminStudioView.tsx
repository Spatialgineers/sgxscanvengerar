import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Box,
  ChevronLeft,
  Download,
  Lock,
  Plus,
  Trash2,
  X
} from 'lucide-react';
import {
  OFFICIAL_MODEL_PRESETS,
  PILLAR_ORDER,
  SGX_PILLARS
} from '../data/sgxCatalog';
import {
  createPublicAsset,
  deletePublicAsset,
  OFFICIAL_QR_BASE_URL
} from '../lib/firebase';
import type { HuntRelic, PillarKey } from '../types/sgx';

interface AdminStudioViewProps {
  cloudAssets: HuntRelic[];
  onExit: () => void;
}

export function AdminStudioView({ cloudAssets, onExit }: AdminStudioViewProps) {
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [pillar, setPillar] = useState<PillarKey>('showcase');
  const [xp, setXp] = useState(250);
  const [zone, setZone] = useState('Estación Spatialgineers · Día 3');
  const [clue, setClue] = useState('');
  const [modelUrl, setModelUrl] = useState(OFFICIAL_MODEL_PRESETS[0].modelUrl);
  const [thumbnailUrl, setThumbnailUrl] = useState(OFFICIAL_MODEL_PRESETS[0].thumbnailUrl);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const buildQrs = async () => {
      const next: Record<string, string> = {};
      for (const asset of cloudAssets) {
        const url = `${OFFICIAL_QR_BASE_URL}?code=${asset.id}`;
        try {
          next[asset.id] = await QRCode.toDataURL(url, {
            width: 160,
            margin: 1,
            color: { dark: '#050505', light: '#FFFFFF' }
          });
        } catch {
          // Skip QR generation failure
        }
      }
      if (active) setQrMap(next);
    };
    void buildQrs();
    return () => {
      active = false;
    };
  }, [cloudAssets]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === 'sgx2026') {
      setAuthenticated(true);
      setAuthError(null);
      setPassword('');
    } else {
      setAuthError('Contraseña incorrecta');
    }
  };

  const handleApplyPreset = (presetIndex: number) => {
    const preset = OFFICIAL_MODEL_PRESETS[presetIndex];
    if (!preset) return;
    setPillar(preset.pillar);
    setModelUrl(preset.modelUrl);
    setThumbnailUrl(preset.thumbnailUrl);
    if (!title) {
      setTitle(preset.label.replace(' (.glb)', ''));
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setFormError(null);
    try {
      await createPublicAsset({
        title: title.trim(),
        description:
          description.trim() || 'Activo 3D desplegado para proyección WebXR en el circuito SGX.',
        modelUrl: modelUrl.trim(),
        thumbnailUrl: thumbnailUrl.trim(),
        pillar,
        xp: Number(xp) || 250,
        zone: zone.trim() || 'Estación Spatialgineers',
        clue: clue.trim() || 'Escanea el marcador físico SGX para desbloquear esta reliquia.'
      });
      setTitle('');
      setDescription('');
      setClue('');
      setShowCreateForm(false);
    } catch {
      setFormError('No se pudo guardar en Firestore. Verifica permisos de red.');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadQr = (assetId: string) => {
    const dataUrl = qrMap[assetId];
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `SGX-QR-${assetId}.png`;
    a.click();
  };

  if (!authenticated) {
    return (
      <div className="max-w-md mx-auto py-12">
        <div className="sgx-panel sgx-visor space-y-6">
          <div className="flex items-center gap-3">
            <Lock className="w-7 h-7 text-[#FDCC0D]" />
            <div>
              <h2 className="sgx-type-title-sm text-[var(--ink)]">Acceso a Estudio SGX</h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Consola privada de despliegue de reliquias y códigos QR.
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-pwd" className="sgx-type-caption text-[var(--ink-muted)] block mb-1.5">
                Clave de Estudio
              </label>
              <input
                id="admin-pwd"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Contraseña"
                className="sgx-input text-center"
              />
            </div>

            {authError && (
              <div className="sgx-alert" role="alert">
                <span className="sgx-alert__tag">Acceso</span>
                <span className="text-sm text-[var(--ink)]">{authError}</span>
              </div>
            )}

            <button type="submit" className="sgx-btn sgx-btn--primary w-full">
              Ingresar al Estudio
            </button>
          </form>

          <button
            type="button"
            onClick={onExit}
            className="sgx-btn sgx-btn--subtle sgx-btn--sm w-full"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Volver a la Caza AR</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--line)] pb-4">
        <div>
          <p className="sgx-type-telemetry text-xs">CENTRO DE MANDO · #ADMIN</p>
          <h2 className="sgx-type-title-sm text-[var(--ink)] mt-1">
            Spatialgineers Hub · Despliegue QR
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCreateForm((prev) => !prev)}
            className="sgx-btn sgx-btn--primary sgx-btn--sm"
          >
            {showCreateForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{showCreateForm ? 'Cerrar Formulario' : 'Nueva Reliquia'}</span>
          </button>
          <button
            type="button"
            onClick={onExit}
            className="sgx-btn sgx-btn--subtle sgx-btn--sm"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Salir</span>
          </button>
        </div>
      </div>

      {showCreateForm && (
        <form onSubmit={handleCreate} className="sgx-panel space-y-4">
          <h3 className="sgx-type-hud text-[#FDCC0D]">
            Desplegar Nueva Experiencia AR en Firestore
          </h3>

          <div>
            <label htmlFor="preset-select" className="sgx-type-caption text-[var(--ink-muted)] block mb-1.5">
              Cargar Modelo Oficial Spatialgineers (Opcional)
            </label>
            <select
              id="preset-select"
              onChange={(e) => handleApplyPreset(Number(e.target.value))}
              defaultValue=""
              className="sgx-input"
            >
              <option value="" disabled>
                Selecciona un activo .glb oficial...
              </option>
              {OFFICIAL_MODEL_PRESETS.map((preset, idx) => (
                <option key={preset.label} value={idx}>
                  {preset.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="asset-title" className="sgx-type-caption text-[var(--ink-muted)] block mb-1">
                Nombre del Activo
              </label>
              <input
                id="asset-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Highbot Edición San Juan"
                className="sgx-input"
              />
            </div>

            <div>
              <label htmlFor="asset-pillar" className="sgx-type-caption text-[var(--ink-muted)] block mb-1">
                Pilar SGX
              </label>
              <select
                id="asset-pillar"
                value={pillar}
                onChange={(e) => setPillar(e.target.value as PillarKey)}
                className="sgx-input"
              >
                {PILLAR_ORDER.map((k) => (
                  <option key={k} value={k}>
                    {SGX_PILLARS[k].label} ({SGX_PILLARS[k].guildRole})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="asset-xp" className="sgx-type-caption text-[var(--ink-muted)] block mb-1">
                Recompensa XP
              </label>
              <input
                id="asset-xp"
                type="number"
                min={50}
                max={1000}
                step={50}
                value={xp}
                onChange={(e) => setXp(Number(e.target.value))}
                className="sgx-input font-mono"
              />
            </div>

            <div>
              <label htmlFor="asset-zone" className="sgx-type-caption text-[var(--ink-muted)] block mb-1">
                Zona Física / Transmisión
              </label>
              <input
                id="asset-zone"
                type="text"
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                className="sgx-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="asset-desc" className="sgx-type-caption text-[var(--ink-muted)] block mb-1">
              Descripción
            </label>
            <input
              id="asset-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Activo optimizado para WebXR"
              className="sgx-input"
            />
          </div>

          <div>
            <label htmlFor="asset-clue" className="sgx-type-caption text-[var(--ink-muted)] block mb-1">
              Pista de Caza (Visible en el Radar)
            </label>
            <input
              id="asset-clue"
              type="text"
              value={clue}
              onChange={(e) => setClue(e.target.value)}
              placeholder="Ej. Busca el marcador amarillo junto al escenario principal"
              className="sgx-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="asset-model" className="sgx-type-caption text-[var(--ink-muted)] block mb-1">
                URL del Modelo 3D (.glb)
              </label>
              <input
                id="asset-model"
                type="text"
                required
                value={modelUrl}
                onChange={(e) => setModelUrl(e.target.value)}
                className="sgx-input font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor="asset-thumb" className="sgx-type-caption text-[var(--ink-muted)] block mb-1">
                URL de Miniatura
              </label>
              <input
                id="asset-thumb"
                type="text"
                required
                value={thumbnailUrl}
                onChange={(e) => setThumbnailUrl(e.target.value)}
                className="sgx-input font-mono text-xs"
              />
            </div>
          </div>

          {formError && (
            <div className="sgx-alert" role="alert">
              <span className="sgx-alert__tag">Error</span>
              <span className="text-sm">{formError}</span>
            </div>
          )}

          <button type="submit" disabled={saving} className="sgx-btn sgx-btn--primary w-full">
            {saving ? 'Guardando en Firestore...' : 'Generar Código SGX y QR'}
          </button>
        </form>
      )}

      {/* Cloud Assets Deployed */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="sgx-type-hud text-[var(--ink)]">
            Activos Desplegados en Firestore ({cloudAssets.length})
          </h3>
        </div>

        {cloudAssets.length === 0 ? (
          <div className="sgx-panel text-center py-10">
            <Box className="w-10 h-10 mx-auto text-[var(--ink-muted)] mb-2" />
            <p className="sgx-type-body text-sm text-[var(--ink-muted)]">
              No hay activos personalizados en Firestore aún. Las 8 reliquias oficiales del Summit ya están activas en el Radar.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {cloudAssets.map((asset) => {
              const pMeta = SGX_PILLARS[asset.pillar];
              return (
                <div key={asset.id} className="sgx-panel flex gap-4 items-center">
                  <div className="bg-white p-2 shrink-0 text-center text-[#050505]">
                    {qrMap[asset.id] ? (
                      <img
                        src={qrMap[asset.id]}
                        alt={`QR ${asset.id}`}
                        className="w-20 h-20 block"
                      />
                    ) : (
                      <div className="w-20 h-20 bg-slate-200" />
                    )}
                    <span className="font-mono font-bold text-xs tracking-widest block mt-1">
                      {asset.id}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs" style={{ color: pMeta.color }}>
                        {pMeta.label} · +{asset.xp} XP
                      </span>
                    </div>
                    <h4 className="sgx-type-title-sm text-sm text-[var(--ink)] truncate">
                      {asset.title}
                    </h4>
                    <p className="text-xs text-[var(--ink-muted)] truncate">{asset.description}</p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleDownloadQr(asset.id)}
                        className="sgx-btn sgx-btn--subtle sgx-btn--sm"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>QR PNG</span>
                      </button>

                      {confirmDeleteId === asset.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              void deletePublicAsset(asset.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[36px] px-2.5 bg-[#FFBB00] text-[#050505] font-mono text-xs font-bold"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[36px] px-2 border border-[var(--panel-line)] text-xs"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(asset.id)}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center border border-[var(--panel-line)] text-[var(--ink-muted)] hover:text-[#FFBB00] hover:border-[#FFBB00]"
                          aria-label={`Eliminar ${asset.title}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
