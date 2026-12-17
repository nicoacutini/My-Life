import { CalendarDays, Check, ChevronDown, ChevronUp, CloudOff, Download, Dumbbell, KeyRound, Leaf, LogOut, MessageSquareQuote, Pencil, Plus, Shield, Sparkles, Timer, Trash2, Upload, Wallet, type LucideIcon } from 'lucide-react';
import { LIKE_TAGS, suggestedRewards } from '../lib/hero';
import { useRef, useState } from 'react';
import { AreaForm } from '../components/forms';
import { AreaPicker } from '../components/AreaPicker';
import { useConfirm } from '../components/Confirm';
import { useAccount } from '../components/Account';
import { sendProposalToCloud } from '../lib/cloud';
import { GoogleConnect } from '../components/GoogleConnect';
import { ensurePermission, showNotification } from '../lib/reminders';
import { AreaIcon, SectionTitle, Sheet, Toggle } from '../components/ui';
import { areaArt, heroArt } from '../lib/art';
import { TEMPLATES } from '../data/templates';
import { uid } from '../lib/id';
import { navigate } from '../lib/router';
import { clearState, exportJSON, parseImport } from '../lib/storage';
import { makeInitialState, useStore } from '../store';
import { APP_VERSION } from '../components/WhatsNew';
import type { Area, FontBody, FontDisplay, HeroFigure, ModuleFlags, Proposal, Reminders, Theme } from '../types';

const MODULE_INFO: Array<{ key: keyof ModuleFlags; icon: LucideIcon; title: string }> = [
  { key: 'hero', icon: Sparkles, title: 'Tu personaje' },
  { key: 'calendar', icon: CalendarDays, title: 'Agenda' },
  { key: 'focus', icon: Timer, title: 'Modo enfoque' },
  { key: 'quotes', icon: MessageSquareQuote, title: 'Frase del día' },
  { key: 'wellbeing', icon: Leaf, title: 'Bienestar (agua, sueño, energía)' },
  { key: 'finance', icon: Wallet, title: 'Finanzas' },
  { key: 'gym', icon: Dumbbell, title: 'Rutina de gimnasio' },
];

const FONTS: Array<{ id: FontDisplay; name: string; family: string; desc: string; adjust?: number; tracking?: string; weight?: number }> = [
  { id: 'cormorant', name: 'Cormorant Garamond', family: "'Cormorant Garamond', Georgia, serif", desc: 'Clásica y liviana, de libro antiguo. La que más acompaña al mármol.', adjust: 0.47, weight: 500 },
  { id: 'playfair', name: 'Playfair Display', family: "'Playfair Display', Georgia, serif", desc: 'Alto contraste, editorial. Un poco más presente.', weight: 400 },
  { id: 'cinzel', name: 'Cinzel', family: "'Cinzel', Georgia, serif", desc: 'Capitales romanas, como talladas en piedra. Muy Olimpo.', tracking: '0.04em', weight: 400 },
  { id: 'marcellus', name: 'Marcellus', family: "'Marcellus', Georgia, serif", desc: 'Inspirada en inscripciones romanas, pero suave y legible.', tracking: '0.02em', weight: 400 },
  { id: 'bodoni', name: 'Bodoni Moda', family: "'Bodoni Moda', Didot, Georgia, serif", desc: 'De revista de moda: elegante, fina, moderna.', weight: 400 },
  { id: 'fraunces', name: 'Fraunces', family: "'Fraunces', Georgia, serif", desc: 'La anterior: cálida y un poco más informal.', weight: 500 },
];

const BODY_FONTS: Array<{ id: FontBody; name: string; family: string }> = [
  { id: 'figtree', name: 'Figtree', family: "'Figtree', sans-serif" },
  { id: 'jost', name: 'Jost', family: "'Jost', sans-serif" },
];

const PROPOSAL_KINDS: Array<{ id: Proposal['kind']; label: string }> = [
  { id: 'idea', label: 'Idea' },
  { id: 'mejora', label: 'Mejora' },
  { id: 'premio', label: 'Premio' },
  { id: 'area', label: 'Área' },
  { id: 'problema', label: 'Algo que falla' },
];

const ROADMAP: Array<{ id: string; title: string; desc: string }> = [
  { id: 'tienda', title: 'Tienda y accesorios', desc: 'Laurel, capa, pedestal: comprados con oro.' },
  { id: 'transiciones', title: 'La estatua cambia en vivo', desc: 'Las grietas aparecen y el oro se enciende frente a tus ojos.' },
  { id: 'avisos', title: 'Avisos de peligro', desc: 'Un toque cuando la estatua está por agrietarse.' },
  { id: 'semanal', title: 'Resumen semanal', desc: 'Cómo fue tu semana, área por área.' },
  { id: 'sync', title: 'Cuentas y sincronización', desc: 'Tus datos en todos tus dispositivos.' },
  { id: 'comunidad', title: 'Comunidad', desc: 'Amigos, rachas compartidas, desafíos.' },
];

function ReminderRow({ label, hint, on, onToggle, children }: { label: string; hint: string; on: boolean; onToggle: () => void; children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{label}</p>
        <p className="text-xs text-muted">{hint}</p>
      </div>
      {on && children}
      <Toggle on={on} onChange={onToggle} label={label} />
    </div>
  );
}

function NumberField({ label, value, min, max, step = 1, onChange, suffix }: { label: string; value: number; min: number; max: number; step?: number; onChange: (n: number) => void; suffix: string }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span>{label}</span>
      <div className="flex items-center gap-2">
        <button className="btn-ghost h-8 w-8 p-0" onClick={() => onChange(Math.max(min, value - step))} aria-label={`Menos ${label}`}>−</button>
        <span className="w-14 text-center font-semibold tabular-nums">{value} {suffix}</span>
        <button className="btn-ghost h-8 w-8 p-0" onClick={() => onChange(Math.min(max, value + step))} aria-label={`Más ${label}`}>+</button>
      </div>
    </div>
  );
}

export function Settings() {
  const { state, dispatch, modules } = useStore();
  const { ask, notify } = useConfirm();
  const account = useAccount();
  const [newPass, setNewPass] = useState<string | null>(null);
  const [areaSheet, setAreaSheet] = useState<Area | 'new' | null>(null);
  const [newQuote, setNewQuote] = useState('');
  const [newReward, setNewReward] = useState('');
  const [newCost, setNewCost] = useState(20);
  const [propKind, setPropKind] = useState<Proposal['kind']>('idea');
  const [propText, setPropText] = useState('');
  const sendProposal = async () => {
    const text = propText.trim();
    if (!text) return;
    const p: Proposal = { id: uid(), kind: propKind, text, date: new Date().toISOString().slice(0, 10) };
    dispatch({ type: 'SETTINGS', patch: { community: { ...s.community, proposals: [p, ...s.community.proposals].slice(0, 50) } } });
    setPropText('');
    if (account) {
      try {
        await sendProposalToCloud(p, s.community.interests);
        notify('Gracias. La recibimos y la vamos a leer.');
        return;
      } catch {
        /* sin conexión: se comparte como antes */
      }
    }
    const body = `Propuesta para My Life (${PROPOSAL_KINDS.find((k) => k.id === p.kind)?.label}):\n${text}\n\nMe interesa de lo que viene: ${s.community.interests.map((i) => ROADMAP.find((r) => r.id === i)?.title).filter(Boolean).join(', ') || 'nada marcado'}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Propuesta para My Life', text: body });
      else {
        await navigator.clipboard.writeText(body);
        notify('Copiada. Pegala donde quieras mandarla: WhatsApp, mail, donde sea.');
      }
    } catch {
      /* cancelado */
    }
  };
  const [newAuthor, setNewAuthor] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const sorted = state.areas.slice().sort((a, b) => a.order - b.order);
  const s = state.settings;
  const setReminder = async (patch: Partial<Reminders>) => {
    const turningOn = Object.values(patch).some((v) => v === true);
    if (turningOn && !(await ensurePermission())) {
      notify('Para recibir recordatorios, permití las notificaciones cuando el navegador lo pregunte.');
      return;
    }
    dispatch({ type: 'SETTINGS', patch: { reminders: { ...s.reminders, ...patch } } });
  };

  const doExport = () => {
    const blob = new Blob([exportJSON(state)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-life-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const doImport = async (file: File) => {
    try {
      const imported = parseImport(await file.text());
      if (await ask('Esto reemplaza todos tus datos actuales por los del archivo. ¿Continuar?', { ok: 'Reemplazar', danger: true })) {
        dispatch({ type: 'REPLACE', state: imported });
      }
    } catch (e) {
      notify((e as Error).message);
    }
  };

  return (
    <div>
      <h1 className="text-2xl">Ajustes</h1>

      {account && (
        <>
          <SectionTitle>Cuenta</SectionTitle>
          <div className="card space-y-3 p-4">
            <div>
              <p className="text-sm font-medium">{account.email}</p>
              <p className={`mt-1 inline-flex items-center gap-1 text-xs ${account.status === 'offline' ? 'text-warn' : 'text-muted'}`}>
                {account.status === 'offline' ? <CloudOff size={12} /> : <Check size={12} />}
                {account.status === 'offline' ? 'Sin conexión. Se guarda en tu cuenta cuando vuelva.' : account.status === 'saving' ? 'Guardando en tu cuenta…' : 'Todo guardado en tu cuenta.'}
              </p>
            </div>
            {newPass === null ? (
              <div className="grid grid-cols-2 gap-2">
                <button className="btn-ghost" onClick={() => setNewPass('')}><KeyRound size={16} /> Contraseña</button>
                <button className="btn-ghost" onClick={() => void account.signOut()}><LogOut size={16} /> Cerrar sesión</button>
              </div>
            ) : (
              <form
                className="space-y-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (newPass.length < 8) return notify('La contraseña tiene que tener al menos 8 caracteres.');
                  const err = await account.changePassword(newPass);
                  if (err) return notify(err);
                  setNewPass(null);
                  notify('Listo, tu contraseña cambió.');
                }}
              >
                <input className="input" type="password" autoComplete="new-password" value={newPass} onChange={(e) => setNewPass(e.target.value)} placeholder="Nueva contraseña, mínimo 8" aria-label="Nueva contraseña" autoFocus />
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" className="btn-ghost" onClick={() => setNewPass(null)}>Cancelar</button>
                  <button type="submit" className="btn-primary">Guardar</button>
                </div>
              </form>
            )}
          </div>
        </>
      )}

      <SectionTitle>Perfil</SectionTitle>
      <div className="card space-y-3 p-4">
        <div>
          <label className="label">Nombre</label>
          <input className="input" value={s.name} onChange={(e) => dispatch({ type: 'SETTINGS', patch: { name: e.target.value } })} />
        </div>
        <div>
          <label className="label">Tema</label>
          <div className="grid grid-cols-4 gap-2">
            {(
              [
                ['light', 'Día'],
                ['dark', 'Noche'],
                ['schedule', 'Horario'],
                ['system', 'Sistema'],
              ] as Array<[Theme, string]>
            ).map(([t, l]) => (
              <button key={t} onClick={() => dispatch({ type: 'SETTINGS', patch: { theme: t } })} className={`${s.theme === t ? 'btn-primary' : 'btn-ghost'} px-2`}>
                {l}
              </button>
            ))}
          </div>
          {s.theme === 'schedule' && (
            <div className="mt-3 space-y-2 rounded-xl bg-surface-2/60 p-3">
              <NumberField label="Modo día desde las" value={s.themeSchedule.dayStart} min={0} max={23} suffix="h" onChange={(n) => dispatch({ type: 'SETTINGS', patch: { themeSchedule: { ...s.themeSchedule, dayStart: n } } })} />
              <NumberField label="Modo noche desde las" value={s.themeSchedule.nightStart} min={0} max={23} suffix="h" onChange={(n) => dispatch({ type: 'SETTINGS', patch: { themeSchedule: { ...s.themeSchedule, nightStart: n } } })} />
            </div>
          )}
          <p className="mt-2 text-xs text-muted">"Sistema" sigue la configuración del celular. Desde la pantalla Más también podés cambiar día/noche con un toque.</p>
        </div>
        <div>
          <label className="label">La semana empieza el</label>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => dispatch({ type: 'SETTINGS', patch: { weekStartsOn: 1 } })} className={s.weekStartsOn === 1 ? 'btn-primary' : 'btn-ghost'}>Lunes</button>
            <button onClick={() => dispatch({ type: 'SETTINGS', patch: { weekStartsOn: 0 } })} className={s.weekStartsOn === 0 ? 'btn-primary' : 'btn-ghost'}>Domingo</button>
          </div>
        </div>
      </div>

      <SectionTitle>Tipografía</SectionTitle>
      <div className="card p-4">
        <p className="mb-3 text-xs text-muted">Elegí el estilo de los títulos. Se aplica al instante en toda la app.</p>
        <div className="space-y-2">
          {FONTS.map((f) => (
            <button
              key={f.id}
              onClick={() => dispatch({ type: 'SETTINGS', patch: { fontDisplay: f.id } })}
              className={`w-full rounded-xl border px-3 py-3 transition-colors ${s.fontDisplay === f.id ? 'border-accent bg-accent-soft/50' : 'border-line'}`}
              aria-pressed={s.fontDisplay === f.id}
            >
              <div className="text-2xl leading-tight" style={{ fontFamily: f.family, fontSizeAdjust: f.adjust, letterSpacing: f.tracking, fontWeight: f.weight }}>Tu vida, en un solo lugar.</div>
              <div className="mt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">{f.name}</div>
              <div className="text-xs text-muted">{f.desc}</div>
            </button>
          ))}
        </div>
        <label className="label mt-4">Texto</label>
        <div className="grid grid-cols-2 gap-2">
          {BODY_FONTS.map((f) => (
            <button key={f.id} onClick={() => dispatch({ type: 'SETTINGS', patch: { fontBody: f.id } })} className={s.fontBody === f.id ? 'btn-primary' : 'btn-ghost'} style={{ fontFamily: f.family }}>
              {f.name}
            </button>
          ))}
        </div>
      </div>

      <SectionTitle>Módulos</SectionTitle>
      <ul className="card divide-y divide-line">
        {MODULE_INFO.map((m) => (
          <li key={m.key} className="flex items-center gap-3 px-4 py-3">
            <span className="text-muted"><m.icon size={18} strokeWidth={1.8} /></span>
            <span className="flex-1 text-sm font-semibold">{m.title}</span>
            <Toggle on={modules[m.key]} onChange={() => dispatch({ type: 'MODULES', patch: { [m.key]: !modules[m.key] } })} label={m.title} />
          </li>
        ))}
      </ul>

      {modules.hero && (
        <>
          <SectionTitle>Tu personaje</SectionTitle>
          <div className="card space-y-4 p-4">
            <div>
              <label className="label">Energía de tu estatua</label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['him', 'Masculina'],
                    ['her', 'Femenina'],
                  ] as Array<[HeroFigure, string]>
                ).map(([f, l]) => (
                  <button key={f} onClick={() => { dispatch({ type: 'HERO_SETTINGS', patch: { figure: f } }); dispatch({ type: 'SETTINGS', patch: { address: f === 'her' ? 'f' : 'm' } }); }} className={`${s.hero.figure === f ? 'border-accent bg-accent-soft/50' : 'border-line'} rounded-xl border p-2`} aria-pressed={s.hero.figure === f}>
                    <img src={heroArt(f, 'plain', false)} alt="" className="mx-auto h-28 w-auto rounded-lg object-cover" />
                    <span className="mt-1 block text-sm font-semibold">{l}</span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label">Apodo (opcional)</label>
              <input className="input" value={s.hero.nickname} onChange={(e) => dispatch({ type: 'HERO_SETTINGS', patch: { nickname: e.target.value } })} placeholder="Ej: el Incansable" />
              <p className="mt-1 text-xs text-muted">La estatua lleva tu nombre{s.name ? ` (${s.name})` : ''}. El apodo va entre comillas.</p>
            </div>
            <div>
              <label className="label"><Shield size={11} className="inline" /> Áreas obligatorias</label>
              <p className="mb-2 text-xs text-muted">Si un día no cumplís ninguna misión de un área obligatoria, perdés 15 de vida.</p>
              <div className="flex flex-wrap justify-center gap-2">
                {sorted.filter((a) => a.enabled).map((a) => {
                  const on = s.hero.mandatoryAreaIds.includes(a.id);
                  return (
                    <button key={a.id} onClick={() => dispatch({ type: 'HERO_SETTINGS', patch: { mandatoryAreaIds: on ? s.hero.mandatoryAreaIds.filter((x) => x !== a.id) : [...s.hero.mandatoryAreaIds, a.id] } })} className={`chip px-3 py-1.5 text-xs ${on ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted'}`} aria-pressed={on}>
                      {a.name}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <label className="label">Mis premios</label>
              <p className="mb-2 text-xs text-muted">Permitidos que te das a cambio de oro. Vos ponés el precio.</p>
              {s.hero.rewards.length > 0 && (
                <ul className="mb-2 space-y-1">
                  {s.hero.rewards.map((r) => (
                    <li key={r.id} className="flex items-center gap-2 text-sm">
                      <span className="flex-1">{r.title}</span>
                      <span className="text-xs tabular-nums text-accent">{r.cost} oro</span>
                      <button className="p-1 text-danger" onClick={() => dispatch({ type: 'HERO_SETTINGS', patch: { rewards: s.hero.rewards.filter((x) => x.id !== r.id) } })} aria-label="Borrar premio"><Trash2 size={14} /></button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex gap-2">
                <input className="input" value={newReward} onChange={(e) => setNewReward(e.target.value)} placeholder="Ej: Una pizza" />
                <input className="input w-20" type="number" min={1} max={999} value={newCost} onChange={(e) => setNewCost(Number(e.target.value))} aria-label="Costo en oro" />
                <button
                  className="btn-primary"
                  disabled={!newReward.trim() || newCost < 1}
                  onClick={() => {
                    dispatch({ type: 'HERO_SETTINGS', patch: { rewards: [...s.hero.rewards, { id: uid(), title: newReward.trim(), cost: newCost, source: 'user' }] } });
                    setNewReward('');
                  }}
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>
            <div>
              <label className="label">Lo que me gusta</label>
              <p className="mb-2 text-xs text-muted">Para que las sugerencias y los premios sorpresa apunten bien.</p>
              <div className="flex flex-wrap justify-center gap-2">
                {LIKE_TAGS.map((t) => {
                  const on = s.hero.likes.includes(t.id);
                  return (
                    <button key={t.id} onClick={() => dispatch({ type: 'HERO_SETTINGS', patch: { likes: on ? s.hero.likes.filter((x) => x !== t.id) : [...s.hero.likes, t.id] } })} className={`chip px-3 py-1.5 text-xs ${on ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted'}`} aria-pressed={on}>
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="flex-1 text-sm">Sugerencias de la app</span>
              <Toggle on={s.hero.suggestions} onChange={() => dispatch({ type: 'HERO_SETTINGS', patch: { suggestions: !s.hero.suggestions } })} label="Sugerencias de premios" />
            </div>
            {s.hero.suggestions && (
              <div>
                <p className="mb-1 text-xs text-muted">Sumá sugerencias a tus premios con un toque:</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {suggestedRewards(s.hero).slice(0, 6).map((r) => (
                    <button key={r.id} className="chip bg-surface-2 px-3 py-1.5 text-xs text-ink" onClick={() => dispatch({ type: 'HERO_SETTINGS', patch: { rewards: [...s.hero.rewards, { ...r, id: uid(), source: 'app' }] } })}>
                      + {r.title} · {r.cost}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <button className="btn-danger w-full" onClick={async () => { if (await ask('¿Reiniciar el personaje? Vuelve a vida completa, sin oro ni nivel.', { ok: 'Reiniciar', danger: true })) dispatch({ type: 'HERO_RESET' }); }}>
              Reiniciar personaje
            </button>
          </div>
        </>
      )}

      {modules.focus && (
        <>
          <SectionTitle>Modo enfoque</SectionTitle>
          <div className="card space-y-3 p-4">
            <NumberField label="Bloque de trabajo" value={s.focus.workMin} min={5} max={90} step={5} suffix="min" onChange={(n) => dispatch({ type: 'SETTINGS', patch: { focus: { ...s.focus, workMin: n } } })} />
            <NumberField label="Descanso" value={s.focus.breakMin} min={1} max={30} step={1} suffix="min" onChange={(n) => dispatch({ type: 'SETTINGS', patch: { focus: { ...s.focus, breakMin: n } } })} />
          </div>
        </>
      )}

      {modules.wellbeing && (
        <>
          <SectionTitle>Bienestar</SectionTitle>
          <div className="card space-y-3 p-4">
            <NumberField label="Meta de agua" value={s.wellbeing.waterGoal} min={1} max={20} suffix="vasos" onChange={(n) => dispatch({ type: 'SETTINGS', patch: { wellbeing: { ...s.wellbeing, waterGoal: n } } })} />
            <NumberField label="Meta de sueño" value={s.wellbeing.sleepGoal} min={4} max={12} step={0.5} suffix="h" onChange={(n) => dispatch({ type: 'SETTINGS', patch: { wellbeing: { ...s.wellbeing, sleepGoal: n } } })} />
          </div>
        </>
      )}

      {modules.quotes && (
        <>
          <SectionTitle>Frases propias</SectionTitle>
          <div className="card space-y-3 p-4">
            <p className="text-xs text-muted">Se mezclan con las frases del día. Ideal para tus mantras, versos o recordatorios.</p>
            {s.customQuotes.length > 0 && (
              <ul className="space-y-1">
                {s.customQuotes.map((q) => (
                  <li key={q.id} className="flex items-start gap-2 text-sm">
                    <span className="flex-1 italic">“{q.text}”{q.author && <span className="not-italic text-muted"> — {q.author}</span>}</span>
                    <button className="p-1 text-danger" onClick={() => dispatch({ type: 'QUOTE_DELETE', id: q.id })} aria-label="Borrar frase"><Trash2 size={14} /></button>
                  </li>
                ))}
              </ul>
            )}
            <textarea className="input" rows={2} value={newQuote} onChange={(e) => setNewQuote(e.target.value)} placeholder="Escribí una frase" />
            <div className="flex gap-2">
              <input className="input" value={newAuthor} onChange={(e) => setNewAuthor(e.target.value)} placeholder="Autor (opcional)" />
              <button
                className="btn-primary"
                disabled={!newQuote.trim()}
                onClick={() => {
                  dispatch({ type: 'QUOTE_ADD', quote: { id: uid(), text: newQuote.trim(), author: newAuthor.trim() || undefined, topics: ['general'] } });
                  setNewQuote('');
                  setNewAuthor('');
                }}
              >
                Agregar
              </button>
            </div>
          </div>
        </>
      )}

      <SectionTitle>Recordatorios</SectionTitle>
      <div className="card divide-y divide-line">
        <ReminderRow label="Resumen de la mañana" hint="Eventos, tareas y hábitos del día" on={s.reminders.morning} onToggle={() => setReminder({ morning: !s.reminders.morning })}>
          <input type="time" className="input w-28 py-1.5 text-sm" value={s.reminders.morningTime} onChange={(e) => setReminder({ morningTime: e.target.value })} />
        </ReminderRow>
        {modules.calendar && (
          <ReminderRow label="Antes de cada evento" hint="Aviso con la hora y el lugar" on={s.reminders.events} onToggle={() => setReminder({ events: !s.reminders.events })}>
            <select className="input w-28 py-1.5 text-sm" value={s.reminders.eventsMinutes} onChange={(e) => setReminder({ eventsMinutes: Number(e.target.value) })}>
              {[5, 10, 15, 30, 60].map((m) => <option key={m} value={m}>{m} min</option>)}
            </select>
          </ReminderRow>
        )}
        {modules.hero && (
          <ReminderRow label="Antes de que cierre el día" hint="Si queda una obligatoria sin cumplir" on={s.reminders.evening} onToggle={() => setReminder({ evening: !s.reminders.evening })}>
            <input type="time" className="input w-28 py-1.5 text-sm" value={s.reminders.eveningTime} onChange={(e) => setReminder({ eveningTime: e.target.value })} />
          </ReminderRow>
        )}
        <ReminderRow label="Revisión semanal" hint="Domingos a la tarde, si todavía no la hiciste" on={s.reminders.weeklyReview} onToggle={() => setReminder({ weeklyReview: !s.reminders.weeklyReview })} />
        <div className="px-4 py-3">
          <button className="btn-ghost w-full text-xs" onClick={async () => { if (await ensurePermission()) showNotification('My Life', 'Así se ven los recordatorios.', 'test'); else notify('El navegador no permite notificaciones. Revisá los permisos del sitio.'); }}>
            Probar una notificación
          </button>
          <p className="mt-2 text-xs text-muted">Los avisos funcionan mientras la app está abierta o en segundo plano reciente. Para avisos garantizados con la app cerrada hace falta la versión nativa (en el roadmap).</p>
        </div>
      </div>

      <SectionTitle>Conexiones</SectionTitle>
      <GoogleConnect />

      <SectionTitle
        action={
          <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setAreaSheet('new')}>
            <Plus size={14} /> Área
          </button>
        }
      >
        Mis áreas
      </SectionTitle>
      <ul className="card divide-y divide-line">
        {sorted.map((a, i) => (
          <li key={a.id} className={`flex items-center gap-2 px-3 py-2 ${a.enabled ? '' : 'opacity-50'}`}>
            <AreaIcon icon={a.icon} image={a.image} color={a.color} size="sm" />
            <span className="flex-1 truncate text-sm font-semibold">{a.name}</span>
            <button className="p-1 text-muted disabled:opacity-30" disabled={i === 0} onClick={() => dispatch({ type: 'AREA_MOVE', id: a.id, dir: -1 })} aria-label="Subir"><ChevronUp size={18} /></button>
            <button className="p-1 text-muted disabled:opacity-30" disabled={i === sorted.length - 1} onClick={() => dispatch({ type: 'AREA_MOVE', id: a.id, dir: 1 })} aria-label="Bajar"><ChevronDown size={18} /></button>
            <button className="p-1 text-muted" onClick={() => setAreaSheet(a)} aria-label="Editar"><Pencil size={16} /></button>
            <Toggle on={a.enabled} onChange={() => dispatch({ type: 'AREA_UPSERT', area: { ...a, enabled: !a.enabled } })} label={a.enabled ? 'Desactivar' : 'Activar'} />
          </li>
        ))}
        {sorted.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted">Sin áreas. Agregá una o aplicá una plantilla.</li>}
      </ul>

      <SectionTitle>Plantillas</SectionTitle>
      <div className="card p-4">
        <p className="mb-3 text-xs text-muted">Aplicar una plantilla reemplaza tus áreas, hábitos y metas actuales. Exportá antes si querés conservar algo.</p>
        <div className="grid grid-cols-2 gap-2">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              className={`rounded-xl border p-3 text-sm ${s.templateId === t.id ? 'border-accent bg-accent-soft' : 'border-line'}`}
              onClick={async () => {
                if (await ask(`¿Aplicar la plantilla "${t.name}"? Se reemplazan áreas, hábitos, metas, tareas y check-ins.`, { ok: 'Aplicar', danger: true })) {
                  dispatch({ type: 'APPLY_TEMPLATE', templateId: t.id, withSuggestions: true });
                }
              }}
            >
              <div className="font-semibold">{t.name}</div>
              <div className="mt-2 flex flex-wrap justify-center gap-1">
                {t.areas.filter((a) => !a.optional).map((a) => <AreaIcon key={a.key} icon={a.icon} image={a.image ?? areaArt(a.key)} color={a.color} size="xs" />)}
                {t.areas.length === 0 && <span className="text-xs text-muted">Sin áreas</span>}
              </div>
            </button>
          ))}
        </div>
      </div>

      <SectionTitle>Ayudanos a ayudarte</SectionTitle>
      <div className="card space-y-4 p-4">
        <p className="text-sm text-muted">My Life se arma con quienes lo usan. Contanos qué mejorarías, qué premio te gustaría tener, qué área falta o qué no te cierra.</p>
        <div className="flex flex-wrap justify-center gap-2">
          {PROPOSAL_KINDS.map((k) => (
            <button key={k.id} onClick={() => setPropKind(k.id)} className={`chip px-3 py-1.5 text-xs ${propKind === k.id ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted'}`} aria-pressed={propKind === k.id}>{k.label}</button>
          ))}
        </div>
        <textarea className="input" rows={3} value={propText} onChange={(e) => setPropText(e.target.value)} placeholder="Contanos con tus palabras" />
        <button className="btn-primary w-full" disabled={!propText.trim()} onClick={sendProposal}>Enviar propuesta</button>
        {s.community.proposals.length > 0 && (
          <ul className="space-y-1 border-t border-line pt-3 text-sm">
            {s.community.proposals.slice(0, 5).map((p) => (
              <li key={p.id} className="flex items-start gap-2">
                <span className="chip shrink-0 bg-surface-2 text-muted">{PROPOSAL_KINDS.find((k) => k.id === p.kind)?.label}</span>
                <span className="flex-1 text-ink/80">{p.text}</span>
              </li>
            ))}
          </ul>
        )}
        <div>
          <label className="label">Lo que viene</label>
          <p className="mb-2 text-xs text-muted">Marcá lo que te interesa. Lo que más gente pida, va primero.</p>
          <ul className="divide-y divide-line rounded-xl border border-line">
            {ROADMAP.map((r) => {
              const on = s.community.interests.includes(r.id);
              return (
                <li key={r.id} className="flex items-center gap-3 px-3 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{r.title}</span>
                    <span className="block text-xs text-muted">{r.desc}</span>
                  </span>
                  <button onClick={() => dispatch({ type: 'SETTINGS', patch: { community: { ...s.community, interests: on ? s.community.interests.filter((x) => x !== r.id) : [...s.community.interests, r.id] } } })} className={`chip shrink-0 px-3 py-1.5 text-xs ${on ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted'}`} aria-pressed={on}>
                    {on ? 'Me interesa' : 'Me interesa'}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <SectionTitle>Recorrido</SectionTitle>
      <div className="card p-4">
        <p className="mb-3 text-xs text-muted">El paso a paso de la primera vez, por si querés volver a verlo.</p>
        <button className="btn-ghost w-full" onClick={() => { dispatch({ type: 'SETTINGS', patch: { tourDone: false } }); navigate({ page: 'today' }); }}>Ver el recorrido de nuevo</button>
      </div>

      <SectionTitle>Datos</SectionTitle>
      <div className="card space-y-2 p-4">
        <p className="text-xs text-muted">
          {account ? 'Tus datos se guardan en tu cuenta y te siguen a cualquier dispositivo. También podés bajar un respaldo.' : 'Tus datos viven solo en este dispositivo. Exportá un respaldo para moverlos o guardarlos.'}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-ghost" onClick={doExport}><Download size={16} /> Exportar</button>
          <button className="btn-ghost" onClick={() => fileRef.current?.click()}><Upload size={16} /> Importar</button>
          <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) doImport(f); e.target.value = ''; }} />
        </div>
        <button
          className="btn-danger w-full"
          onClick={async () => {
            if (await ask(account ? '¿Borrar TODO y volver a empezar? Se borra también de tu cuenta y no se puede deshacer.' : '¿Borrar TODO y volver a empezar? No se puede deshacer.', { ok: 'Borrar todo', danger: true })) {
              clearState();
              dispatch({ type: 'REPLACE', state: makeInitialState() });
              window.location.hash = '';
            }
          }}
        >
          Reiniciar todo
        </button>
        {account && (
          <button
            className="w-full pt-2 text-xs text-muted underline-offset-4 hover:underline"
            onClick={async () => {
              if (!(await ask('¿Borrar tu cuenta? Se borra tu progreso, tu personaje y tu acceso. No se puede deshacer.', { ok: 'Borrar mi cuenta', danger: true }))) return;
              try {
                await account.deleteAccount();
              } catch {
                notify('No pudimos borrar la cuenta. Revisá la conexión y probá de nuevo.');
              }
            }}
          >
            Borrar mi cuenta
          </button>
        )}
      </div>

      <SectionTitle>Instalar en el celular</SectionTitle>
      <div className="card p-4 text-sm text-ink/80">
        <p><strong>Android (Chrome):</strong> menú ⋮ → "Agregar a pantalla de inicio" / "Instalar app".</p>
        <p className="mt-2"><strong>iPhone (Safari):</strong> botón Compartir → "Agregar a inicio".</p>
        <p className="mt-2 text-xs text-muted">Funciona sin conexión una vez instalada.</p>
      </div>

      <p className="mt-8 text-center text-xs text-faint">My Life v{APP_VERSION} · Tu vida, en un solo lugar.</p>

      <Sheet open={areaSheet !== null} onClose={() => setAreaSheet(null)} title={areaSheet === 'new' ? 'Nueva área' : 'Editar área'}>
        {areaSheet === 'new' ? (
          <AreaPicker existing={state.areas} nextOrder={state.areas.length} onPick={(a) => { dispatch({ type: 'AREA_UPSERT', area: a }); setAreaSheet(null); }} />
        ) : (
        <AreaForm
          initial={areaSheet ?? undefined}
          nextOrder={state.areas.length}
          onSave={(a) => { dispatch({ type: 'AREA_UPSERT', area: a }); setAreaSheet(null); }}
          onDelete={areaSheet ? async () => {
            if (await ask(`¿Eliminar "${areaSheet.name}" con sus metas y hábitos?`, { ok: 'Eliminar', danger: true })) { dispatch({ type: 'AREA_DELETE', id: areaSheet.id }); setAreaSheet(null); }
          } : undefined}
        />
        )}
      </Sheet>
    </div>
  );
}
