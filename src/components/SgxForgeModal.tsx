import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { PILLAR_ORDER, SGX_BRAND_ASSETS, SGX_PILLARS } from '../data/sgxCatalog';
import type { HighbotShopItem } from '../lib/pilotAvatar';
import type {
  CreatorProfile,
  CreatorRoleId,
  PassTier,
  PillarKey,
  PilotConfig
} from '../types/sgx';
import { PilotBuilder } from './PilotBuilder';
import { SgxPilotGlyph } from './SgxPilotGlyph';

type ForgeStep = 'intro' | 'name' | 'pillar' | 'pilot' | 'print' | 'done';

interface SgxForgeModalProps {
  profile: CreatorProfile;
  editMode?: boolean;
  liteMode?: boolean;
  availableXp?: number;
  onUnlockUpgrade?: (item: HighbotShopItem) => boolean;
  onSaveProfile: (next: CreatorProfile) => void;
  onClose: () => void;
  onSound?: (freq?: number) => void;
}

export function SgxForgeModal({
  profile,
  editMode = false,
  liteMode = false,
  availableXp = 0,
  onUnlockUpgrade,
  onSaveProfile,
  onClose,
  onSound
}: SgxForgeModalProps) {
  const [step, setStep] = useState<ForgeStep>(editMode ? 'name' : 'intro');
  const [fullName, setFullName] = useState(profile.fullName || profile.callsign);
  const [callsign, setCallsign] = useState(profile.callsign);
  const [email, setEmail] = useState(profile.email || 'creador@spatialgineers.com');
  const [organization, setOrganization] = useState(profile.organization);
  const [roleTitle, setRoleTitle] = useState(profile.roleTitle);
  const [topic, setTopic] = useState(profile.topic || '');
  const [tier, setTier] = useState<PassTier>(profile.tier || 'DIGITAL');
  const [role, setRole] = useState<CreatorRoleId>(profile.role || 'visitor');
  const [affinity, setAffinity] = useState<PillarKey>(profile.affinity);
  const [pilot, setPilot] = useState<PilotConfig>(profile.pilot);
  const [consent, setConsent] = useState(true);

  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (step === 'name') {
      nameInputRef.current?.focus();
    }
  }, [step]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const accentColor = SGX_PILLARS[affinity].color;

  const commitForge = () => {
    onSound?.(980);
    const cleanedName = fullName.trim() || 'Creador SGX';
    const cleanedCallsign =
      callsign.trim() ||
      cleanedName
        .split(/\s+/)[0]
        .replace(/[^a-zA-Z0-9_-]/g, '')
        .toUpperCase();

    const nextProfile: CreatorProfile = {
      ...profile,
      fullName: cleanedName,
      callsign: cleanedCallsign,
      email: email.trim(),
      organization: organization.trim(),
      roleTitle: roleTitle.trim(),
      topic: topic.trim() || undefined,
      affinity,
      tier,
      passStatus: tier === 'SHOWCASE' ? 'REQUESTED' : 'CONFIRMED',
      role,
      credStatus: 'official',
      pilot: {
        ...pilot,
        chest:
          pilot.chest === 'SGX'
            ? SGX_PILLARS[affinity].upperKey
            : pilot.chest
      }
    };

    onSaveProfile(nextProfile);

    if (editMode) {
      onClose();
      return;
    }

    setStep('print');
    window.setTimeout(() => {
      onSound?.(1120);
      setStep('done');
    }, 1100);
  };

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    if (editMode) {
      commitForge();
    } else {
      onSound?.(740);
      setStep('pillar');
    }
  };

  const stepOrder: ForgeStep[] = ['intro', 'name', 'pillar', 'pilot', 'done'];
  const currentStepIdx = stepOrder.indexOf(step === 'print' ? 'done' : step);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-2 sm:p-5 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="La Forja · SGX Pass"
    >
      <div
        className="sgx-forge__frame w-full max-w-4xl"
        style={{ '--pass-accent': accentColor } as React.CSSProperties}
      >
        {/* Header */}
        <div className="sgx-forge__head">
          <div className="sgx-forge__title">
            <img src={SGX_BRAND_ASSETS.boltSvg} alt="" />
            <span>{editMode ? 'EDITAR MI SGX PASS' : 'LA FORJA · SGX PASS'}</span>
          </div>

          {!editMode && (
            <ol className="sgx-forge__steps" aria-label="Pasos de La Forja">
              {['00', '01', '02', '03', '04'].map((num, idx) => (
                <li
                  key={num}
                  className={
                    idx === currentStepIdx
                      ? 'is-on'
                      : idx < currentStepIdx
                      ? 'is-done'
                      : ''
                  }
                >
                  {num}
                </li>
              ))}
            </ol>
          )}

          <button
            type="button"
            onClick={onClose}
            className="sgx-forge__close flex items-center justify-center"
            aria-label="Cerrar La Forja"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* STEP 0: INTRO */}
        {step === 'intro' && (
          <section className="sgx-forge__stage">
            <div className="sgx-forge__scroll">
              <p className="sgx-forge__kicker">SPATIALGINEERS SUMMIT 2026 · 11–12 DIC + DÍA 3 ENE 2027</p>
              <h2>Forja tu SGX Pass y tu Highbot</h2>
              <p>
                Tu SGX Pass es tu credencial oficial para el Spatialgineers Summit 2026, tu Holo Card
                coleccionable y tu llave para desbloquear reliquias 3D en realidad aumentada.
              </p>
              <ul className="sgx-forge__bullets">
                <li>
                  Elige tu afinidad entre los 6 pilares del SGX Framework (Story, Showcase, Spark,
                  Stage, System, Synthesize).
                </li>
                <li>
                  Arma tu Highbot en 2D y 3D con piezas de sockets, visores XR, placas y texturas de
                  metal cepillado.
                </li>
                <li>
                  Genera tu Holo Card con código QR para networking (Rolodex) y entrada al Día 3
                  presencial en enero de 2027.
                </li>
              </ul>
            </div>
            <div className="sgx-forge__actions">
              <span className="sgx-glow">
                <button
                  type="button"
                  className="sgx-btn"
                  onClick={() => {
                    onSound?.(740);
                    setStep('name');
                  }}
                >
                  [ ⚡ Comenzar La Forja ]
                </button>
              </span>
              <button
                type="button"
                className="sgx-btn sgx-btn--ground"
                onClick={onClose}
              >
                Ahora no
              </button>
            </div>
          </section>
        )}

        {/* STEP 1: NAME & DETAILS (OR EDIT FORM) */}
        {step === 'name' && (
          <form className="sgx-forge__stage" onSubmit={handleNameSubmit}>
            <div className="sgx-forge__scroll">
              <p className="sgx-forge__kicker">
                {editMode
                  ? `Tu SGX Pass · ${profile.passCode}`
                  : '01 · Identifícate'}
              </p>
              <h2>{editMode ? 'Edita tus datos' : '¿Cómo te llamas?'}</h2>

            <div className="sgx-forge__fields">
              <label className="sgx-forge__field">
                <span>Nombre completo</span>
                <input
                  ref={nameInputRef}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  maxLength={80}
                  required
                  placeholder="Tu nombre y apellido"
                />
              </label>

              <label className="sgx-forge__field">
                <span>Callsign (alias en tu Holo Card)</span>
                <input
                  value={callsign}
                  onChange={(e) => setCallsign(e.target.value)}
                  maxLength={32}
                  required
                  placeholder="Ej. BORIKUA_XR"
                />
              </label>

              <label className="sgx-forge__field">
                <span>Organización / Estudio (opcional)</span>
                <input
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  maxLength={80}
                  placeholder="Spatialgineers, Indie, Universidad…"
                />
              </label>

              <label className="sgx-forge__field">
                <span>Rol o Especialidad (opcional)</span>
                <input
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  maxLength={80}
                  placeholder="Creador XR, Game Dev, Artista 3D…"
                />
              </label>

              <label className="sgx-forge__field">
                <span>Credencial en la Holo Card</span>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as CreatorRoleId)}
                  className="sgx-input"
                >
                  <option value="visitor">Creador (SGX Pass General)</option>
                  <option value="speaker">Speaker Oficial · SGX Stage</option>
                  <option value="initiate">SGX Guild · Initiate 2026</option>
                  <option value="sponsor">Sponsor Oficial · Summit 2026</option>
                  <option value="press">Prensa Acreditada</option>
                </select>
              </label>

              <label className="sgx-forge__field">
                <span>
                  {role === 'speaker'
                    ? 'Tema de tu charla'
                    : role === 'initiate'
                    ? 'Nombre de tu portafolio'
                    : role === 'sponsor'
                    ? 'Activación / Showcase'
                    : 'Correo (no aparece en el QR)'}
                </span>
                {role === 'visitor' ? (
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    maxLength={120}
                    required
                  />
                ) : (
                  <input
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    maxLength={90}
                    placeholder="Título que aparecerá en tu Holo Card"
                  />
                )}
              </label>
            </div>

            <fieldset className="sgx-forge__tiers">
              <legend>¿Cómo vives el Summit?</legend>
              <label className={tier === 'DIGITAL' ? 'is-on' : ''}>
                <input
                  type="radio"
                  name="tier"
                  checked={tier === 'DIGITAL'}
                  onChange={() => setTier('DIGITAL')}
                />
                <strong>Digital global</strong>
                <span className="text-xs text-white/75">
                  Días 1 y 2 por YouTube Live, en español. Gratis y confirmado al instante.
                </span>
              </label>

              <label className={tier === 'SHOWCASE' ? 'is-on' : ''}>
                <input
                  type="radio"
                  name="tier"
                  checked={tier === 'SHOWCASE'}
                  onChange={() => setTier('SHOWCASE')}
                />
                <strong>Día 3 presencial · Enero 2027</strong>
                <span className="text-xs text-white/75">
                  Fecha y venue por anunciar. Por invitación y cupo limitado con tu QR del SGX Pass.
                </span>
              </label>
            </fieldset>

            {editMode && (
              <fieldset className="sgx-forge__affinity">
                <legend>Tu pilar</legend>
                <div>
                  {PILLAR_ORDER.map((pKey) => {
                    const meta = SGX_PILLARS[pKey];
                    return (
                      <button
                        key={pKey}
                        type="button"
                        className={affinity === pKey ? 'is-on' : ''}
                        style={{ '--pillar-accent': meta.color } as React.CSSProperties}
                        aria-pressed={affinity === pKey}
                        onClick={() => setAffinity(pKey)}
                      >
                        <img src={meta.holoIconUrl} alt="" />
                        <span>{meta.upperKey}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}

            <label className="flex items-start gap-2.5 text-xs text-white/80 cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                required
                className="mt-0.5 accent-[#FDCC0D]"
              />
              <span>
                Acepto que Spatialgineers use fotos y video en los que aparezca durante el Summit
                (transmisión, redes y materiales del evento).
              </span>
            </label>
            </div>

            <div className="sgx-forge__actions">
              {editMode && (
                <button
                  type="button"
                  className="sgx-btn sgx-btn--ground"
                  onClick={onClose}
                >
                  Cancelar
                </button>
              )}
              <span className="sgx-glow">
                <button type="submit" className="sgx-btn">
                  [ {editMode ? 'Guardar cambios' : 'Siguiente'} ]
                </button>
              </span>
            </div>
          </form>
        )}

        {/* STEP 2: PILLAR AFFINITY */}
        {step === 'pillar' && (
          <section className="sgx-forge__stage">
            <div className="sgx-forge__scroll">
              <p className="sgx-forge__kicker">02 · Afinidad</p>
              <h2>¿Qué pilar te mueve?</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
              {PILLAR_ORDER.map((pKey, idx) => {
                const meta = SGX_PILLARS[pKey];
                const isSelected = affinity === pKey;
                return (
                  <button
                    key={pKey}
                    type="button"
                    onClick={() => {
                      onSound?.(520 + idx * 60);
                      setAffinity(pKey);
                      setPilot((prev) => ({
                        ...prev,
                        chest: meta.upperKey
                      }));
                    }}
                    aria-pressed={isSelected}
                    className={`p-4 text-left border transition-all cursor-pointer flex flex-col gap-2 ${
                      isSelected
                        ? 'bg-[#FDCC0D]/15 border-[#FDCC0D] shadow-[0_0_20px_rgba(253,204,13,0.25)]'
                        : 'bg-[#0b0d12] border-white/15 hover:border-white/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <img src={meta.holoIconUrl} alt="" className="w-9 h-9 object-contain" />
                      <span
                        className="font-mono text-xs font-bold"
                        style={{ color: meta.color }}
                      >
                        {meta.index} · {meta.upperKey}
                      </span>
                    </div>
                    <strong className="font-['Orbitron'] text-sm uppercase text-white">
                      {meta.label}
                    </strong>
                    <span className="text-xs text-white/75">{meta.lineEs}</span>
                  </button>
                );
              })}
              </div>
            </div>

            <div className="sgx-forge__actions">
              <button
                type="button"
                className="sgx-btn sgx-btn--ground"
                onClick={() => setStep('name')}
              >
                Atrás
              </button>
              <span className="sgx-glow">
                <button
                  type="button"
                  className="sgx-btn"
                  onClick={() => {
                    onSound?.(780);
                    setStep('pilot');
                  }}
                >
                  [ Siguiente · Tu Highbot ]
                </button>
              </span>
            </div>
          </section>
        )}

        {/* STEP 3: BUILD YOUR HIGHBOT */}
        {step === 'pilot' && (
          <section className="sgx-forge__stage">
            <div className="sgx-forge__scroll">
              <p className="sgx-forge__kicker">03 · Tu Highbot</p>
              <h2>Arma tu Highbot</h2>
              <div className="min-h-[420px] flex-1 flex flex-col">
                <PilotBuilder
                  value={pilot}
                  onChange={setPilot}
                  accent={accentColor}
                  callsign={callsign}
                  compact
                  liteMode={liteMode}
                  availableXp={availableXp}
                  ownedUpgrades={profile.ownedUpgrades}
                  onUnlockUpgrade={onUnlockUpgrade}
                  onSound={onSound}
                />
              </div>
            </div>
            <div className="sgx-forge__actions">
              <button
                type="button"
                className="sgx-btn sgx-btn--ground"
                onClick={() => setStep('pillar')}
              >
                Atrás
              </button>
              <span className="sgx-glow">
                <button
                  type="button"
                  className="sgx-btn"
                  onClick={commitForge}
                >
                  [ ⚡ Forjar mi SGX Pass ]
                </button>
              </span>
            </div>
          </section>
        )}

        {/* STEP 4 & 5: PRINTING & DONE */}
        {(step === 'print' || step === 'done') && (
          <section className="sgx-forge__stage">
            <div className="sgx-forge__scroll items-center text-center justify-center py-4">
              <div className="p-4 border border-[#FDCC0D]/60 bg-[#07080b] inline-flex flex-col items-center gap-3 mx-auto">
                <SgxPilotGlyph config={pilot} size={140} animate liteMode={liteMode} />
                <p className="font-mono text-xs text-[#00DDFF]">{profile.passCode}</p>
              </div>

              {step === 'print' ? (
                <h2 className="text-[#FDCC0D] animate-pulse">
                  SELLANDO TU SGX PASS EN EL NÚCLEO…
                </h2>
              ) : (
                <>
                  <h2 className="text-[#FDCC0D]">¡Pase Forjado!</h2>
                  <p className="text-sm text-white/80 max-w-md mx-auto">
                    Está guardado en este dispositivo y en Tu Estudio. Tu Holo Card y tu Highbot 3D ya
                    están listos para exportar o compartir.
                  </p>
                </>
              )}
            </div>
            {step === 'done' && (
              <div className="sgx-forge__actions justify-center">
                <span className="sgx-glow">
                  <button
                    type="button"
                    className="sgx-btn"
                    onClick={onClose}
                  >
                    [ Abrir mi Estudio ]
                  </button>
                </span>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
