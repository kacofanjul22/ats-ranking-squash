import { useEffect, useMemo, useState } from 'react';
import { Trophy, Save, RefreshCw, AlertTriangle, CheckCircle, X, Eraser, Pencil } from 'lucide-react';
import { norm } from '../lib/data';
import {
  BOMBOS, getBombo, slot, nextSlot, placeholderDe, jugadoresDelBombo, seedDe, upsertSlot, usePlayoffs,
  type Bombo, type PlayoffMatch, type JugadorBombo, type RondaConfig, type Ronda,
} from '../lib/playoffs';

interface PlayoffsAdminProps {
  data: any;
}

type Status = { type: 'success' | 'error'; text: string } | null;
type Modo = 'guardar' | 'wo1' | 'wo2' | 'limpiarResultado' | 'vaciar';

const inputCls = 'w-full bg-surface-2 text-text border border-surface-3 rounded-md px-2 py-1.5 text-xs outline-none focus:border-[#E8521A]/60';

const NOMBRE_RONDA: Record<Ronda, string> = {
  ronda1: 'la fase previa', ronda2: 'la 2ª ronda previa', cuartos: 'cuartos de final', semis: 'semifinales', final: 'la final',
};

// ── Editor de un partido ─────────────────────────────────────────────────────
function SlotEditor({ match, titulo, placeholder1, placeholder2, jugadores, clasifican, busy, onSave }: {
  match: PlayoffMatch;
  titulo: string;
  placeholder1: string;
  placeholder2: string;
  jugadores: JugadorBombo[];
  clasifican: number;
  busy: boolean;
  onSave: (draft: PlayoffMatch, modo: Modo) => void;
}) {
  const [j1, setJ1] = useState(match.jugador1 || '');
  const [j2, setJ2] = useState(match.jugador2 || '');
  const [g1, setG1] = useState<string>(match.games1 != null ? String(match.games1) : '');
  const [g2, setG2] = useState<string>(match.games2 != null ? String(match.games2) : '');
  const [editando, setEditando] = useState(false);

  // Resincroniza cuando cambia la base (ej. avance automático desde otra ronda)
  useEffect(() => {
    setJ1(match.jugador1 || ''); setJ2(match.jugador2 || '');
    setG1(match.games1 != null ? String(match.games1) : '');
    setG2(match.games2 != null ? String(match.games2) : '');
  }, [match.jugador1, match.jugador2, match.games1, match.games2]);

  const draft = (): PlayoffMatch => ({
    ...match,
    jugador1: j1 || null,
    jugador2: j2 || null,
    games1: g1 === '' ? null : Number(g1),
    games2: g2 === '' ? null : Number(g2),
  });

  const opciones = (actual: string) => {
    const lista = [...jugadores];
    // Si el casillero tiene un nombre que ya no está en la lista (cambio de categoría, baja), lo conservamos
    if (actual && !lista.some(j => norm(j.nombre) === norm(actual))) {
      lista.unshift({ nombre: actual, categoria: '', posBombo: 0 });
    }
    return lista.map(j => (
      <option key={j.nombre} value={j.nombre}>
        {j.posBombo ? `#${j.posBombo} ` : ''}{j.nombre}{j.posBombo > clasifican ? ' (suplente)' : ''}
      </option>
    ));
  };

  const completo = !!(j1 && j2);
  const seed = (n: string) => jugadores.find(j => norm(j.nombre) === norm(n))?.posBombo;

  const fila = (nombre: string, setNombre: (v: string) => void, games: string, setGames: (v: string) => void, placeholder: string) => {
    const gano = !!match.ganador && !!nombre && norm(nombre) === norm(match.ganador);
    return (
      <div className="flex items-center gap-2">
        {editando ? (
          <select value={nombre} onChange={e => setNombre(e.target.value)} className={inputCls}>
            <option value="">— {placeholder} —</option>{opciones(nombre)}
          </select>
        ) : (
          <div className={`flex-1 min-w-0 flex items-center gap-2 px-2 py-1.5 rounded-md ${gano ? 'bg-[#E8521A]/10' : ''}`}>
            <span className="w-7 text-right font-mono text-[0.68rem] text-text-muted flex-shrink-0">{nombre && seed(nombre) ? `#${seed(nombre)}` : ''}</span>
            <span className={`truncate text-xs ${nombre ? (gano ? 'font-bold text-text' : 'font-semibold text-text-subtle') : 'italic text-text-muted'}`}>
              {nombre || placeholder}
            </span>
            {gano && <Trophy size={12} className="text-[#E8521A] flex-shrink-0" />}
          </div>
        )}
        <input
          type="number" min={0} max={3} inputMode="numeric" aria-label="Games"
          value={games} onChange={e => setGames(e.target.value)} disabled={!completo}
          className={`${inputCls} !w-14 flex-shrink-0 text-center font-mono text-sm disabled:opacity-30`}
        />
      </div>
    );
  };

  const estadoTag = match.estado === 'wo'
    ? <span className="text-[0.68rem] font-bold text-[#f5a623] border border-[#f5a623]/30 bg-[#f5a623]/10 rounded-sm px-1.5 py-0.5">W.O.</span>
    : match.estado === 'jugado'
    ? <span className="text-[0.68rem] font-bold text-green-400 border border-green-500/20 bg-green-500/10 rounded-sm px-1.5 py-0.5">Jugado</span>
    : <span className="text-[0.68rem] font-bold text-text-muted border border-surface-4 rounded-sm px-1.5 py-0.5">Pendiente</span>;

  const corto = (n: string) => n.trim().split(/\s+/).pop();

  return (
    <div className="bg-background/50 border border-surface-3/60 rounded-xl p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[0.72rem] font-bold uppercase tracking-wider text-text-subtle">{titulo}</span>
        {estadoTag}
      </div>

      <div className="space-y-1.5">
        {fila(j1, setJ1, g1, setG1, placeholder1)}
        {fila(j2, setJ2, g2, setG2, placeholder2)}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
        <button type="button" disabled={busy || (!completo && !editando)} onClick={() => { onSave(draft(), 'guardar'); setEditando(false); }}
          className="bg-[#E8521A] hover:bg-[#ff6b36] text-white text-[0.72rem] font-bold px-3 py-1.5 rounded-md flex items-center gap-1 disabled:opacity-30 transition-all">
          <Save size={12} /> {editando ? 'Guardar cruce' : 'Guardar resultado'}
        </button>
        {completo && !editando && (
          <>
            <button type="button" disabled={busy} onClick={() => onSave(draft(), 'wo1')}
              title={`${j2} no se presentó`}
              className="bg-surface-3 hover:bg-surface-4 text-[#f5a623] text-[0.72rem] font-bold px-2.5 py-1.5 rounded-md disabled:opacity-30 transition-all">
              W.O. gana {corto(j1)}
            </button>
            <button type="button" disabled={busy} onClick={() => onSave(draft(), 'wo2')}
              title={`${j1} no se presentó`}
              className="bg-surface-3 hover:bg-surface-4 text-[#f5a623] text-[0.72rem] font-bold px-2.5 py-1.5 rounded-md disabled:opacity-30 transition-all">
              W.O. gana {corto(j2)}
            </button>
          </>
        )}
        {match.estado !== 'pendiente' && !editando && (
          <button type="button" disabled={busy} onClick={() => onSave(draft(), 'limpiarResultado')}
            className="bg-surface-3 hover:bg-surface-4 text-text-subtle text-[0.72rem] px-2.5 py-1.5 rounded-md flex items-center gap-1 disabled:opacity-30 transition-all">
            <Eraser size={12} /> Borrar resultado
          </button>
        )}
        <div className="ml-auto flex items-center gap-2">
          {editando && match.id && (
            <button type="button" disabled={busy} onClick={() => { onSave(draft(), 'vaciar'); setEditando(false); }}
              className="text-red-400 hover:text-red-300 text-[0.72rem] px-1 py-1.5 flex items-center gap-1 disabled:opacity-30">
              <X size={12} /> Vaciar
            </button>
          )}
          <button type="button" onClick={() => {
              if (editando) { setJ1(match.jugador1 || ''); setJ2(match.jugador2 || ''); }
              setEditando(!editando);
            }}
            className="text-text-muted hover:text-text text-[0.72rem] px-1 py-1.5 flex items-center gap-1">
            {editando ? <><X size={12} /> Cancelar</> : <><Pencil size={11} /> Cambiar jugadores</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Sección completa ─────────────────────────────────────────────────────────
export function PlayoffsAdmin({ data }: PlayoffsAdminProps) {
  const { matches, loading, error, reload } = usePlayoffs();
  const [bombo, setBombo] = useState<Bombo>('A');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const cfg = getBombo(bombo);

  const jugadores = useMemo(() => jugadoresDelBombo(data.rankingData || [], bombo), [data.rankingData, bombo]);

  const avisosCuartos = useMemo(() => {
    const avisos: string[] = [];
    const qf = [1, 2, 3, 4].map(o => slot(matches, bombo, 'cuartos', o));
    const mitad = (seed: number) => {
      const idx = qf.findIndex(m => m.seed1 === seed || m.seed2 === seed);
      return idx < 0 ? null : idx < 2 ? 'superior' : 'inferior';
    };
    const m1 = mitad(1), m2 = mitad(2);
    if (m1 && m2 && m1 === m2) avisos.push(`El #1 y el #2 están en la misma mitad (${m1}). Deben ir en mitades opuestas: QF1-QF2 vs QF3-QF4.`);
    return avisos;
  }, [matches, bombo]);

  const repetidos = (ronda: RondaConfig['ronda']) => {
    const nombres = matches.filter(m => m.bombo === bombo && m.ronda === ronda)
      .flatMap(m => [m.jugador1, m.jugador2]).filter(Boolean).map(n => norm(n!));
    return [...new Set(nombres.filter((n, i) => nombres.indexOf(n) !== i))];
  };

  const flash = (s: Status) => { setStatus(s); if (s?.type === 'success') setTimeout(() => setStatus(null), 4000); };

  const handleSave = async (d: PlayoffMatch, modo: Modo) => {
    const prev = slot(matches, d.bombo, d.ronda, d.orden);
    let m: PlayoffMatch = { ...d, dia: null, hora: null, sede: null };

    if (modo === 'vaciar') {
      m = { ...m, jugador1: null, jugador2: null, games1: null, games2: null };
    }
    if (modo === 'limpiarResultado') { m.games1 = null; m.games2 = null; }
    if (modo === 'wo1') { m.games1 = 3; m.games2 = 0; }
    if (modo === 'wo2') { m.games1 = 0; m.games2 = 3; }

    if (m.jugador1 && m.jugador2 && norm(m.jugador1) === norm(m.jugador2)) {
      return flash({ type: 'error', text: 'Jugador 1 y Jugador 2 no pueden ser la misma persona.' });
    }

    // Resultado
    const tieneG1 = m.games1 != null, tieneG2 = m.games2 != null;
    if (tieneG1 !== tieneG2) return flash({ type: 'error', text: 'Cargá los games de ambos jugadores (o dejá los dos vacíos).' });
    if (tieneG1 && tieneG2) {
      const a = m.games1!, b = m.games2!;
      const valido = (a === 3 && b >= 0 && b <= 2) || (b === 3 && a >= 0 && a <= 2);
      if (!valido) return flash({ type: 'error', text: 'Resultado inválido: al mejor de 5, uno debe tener 3 games y el otro entre 0 y 2.' });
      if (!m.jugador1 || !m.jugador2) return flash({ type: 'error', text: 'Faltan jugadores en este cruce para cargar el resultado.' });
      m.ganador = a === 3 ? m.jugador1 : m.jugador2;
      m.estado = modo === 'wo1' || modo === 'wo2' ? 'wo' : 'jugado';
    } else {
      m.ganador = null;
      m.estado = 'pendiente';
    }

    m.seed1 = seedDe(jugadores, m.jugador1);
    m.seed2 = seedDe(jugadores, m.jugador2);

    // Avance automático: el ganador pasa a su lugar en la ronda siguiente
    const next = nextSlot(m.bombo, m.ronda, m.orden);
    let nextUpdate: PlayoffMatch | null = null;
    if (next) {
      const n = slot(matches, m.bombo, next.ronda, next.orden);
      const keyJ = next.lado === 1 ? 'jugador1' : 'jugador2';
      const keyS = next.lado === 1 ? 'seed1' : 'seed2';
      const actualEnSiguiente = n[keyJ];
      // Si no hay ganador y el lugar lo ocupaba el ganador anterior, se libera; si lo cargaron a mano, se respeta
      const nuevoValor = m.ganador || (actualEnSiguiente && prev.ganador && norm(actualEnSiguiente) === norm(prev.ganador) ? null : actualEnSiguiente);
      const cambia = norm(actualEnSiguiente || '') !== norm(nuevoValor || '');
      if (cambia) {
        if (n.estado !== 'pendiente') {
          return flash({ type: 'error', text: `Ese cambio modifica quién pasa a ${NOMBRE_RONDA[next.ronda]}, que ya tiene resultado. Borrá primero ese resultado.` });
        }
        nextUpdate = { ...n, [keyJ]: nuevoValor, [keyS]: seedDe(jugadores, nuevoValor), dia: null, hora: null, sede: null };
      }
    }

    setBusy(true);
    const { error: err } = await upsertSlot(m);
    let err2 = null;
    if (!err && nextUpdate) err2 = (await upsertSlot(nextUpdate)).error;
    setBusy(false);

    if (err || err2) return flash({ type: 'error', text: `Error al guardar: ${(err || err2)!.message}` });
    await reload();
    const avanzo = nextUpdate && m.ganador;
    flash({
      type: 'success',
      text: avanzo ? `Guardado. ${m.ganador} pasa a ${NOMBRE_RONDA[next!.ronda]}.` : 'Guardado.',
    });
  };

  const titulo = (r: RondaConfig, i: number) => {
    if (r.ronda === 'cuartos') return `QF${i + 1} · Mitad ${i < 2 ? 'superior' : 'inferior'}`;
    if (r.ronda === 'semis') return `SF${i + 1}`;
    if (r.ronda === 'final') return 'Final';
    return `${r.label} · Partido ${i + 1}`;
  };

  return (
    <div className="glass-card rounded-2xl p-5 border border-[#E8521A]/20 space-y-5 bg-gradient-to-b from-[#E8521A]/5 to-transparent">
      <div className="flex items-center justify-between gap-3 flex-wrap pb-3 border-b border-surface-3">
        <div className="flex items-center gap-2">
          <Trophy size={16} className="text-[#E8521A]" />
          <h3 className="font-bold text-sm text-text uppercase tracking-wider">Playoffs · Torneo Final 2026</h3>
        </div>
        <div className="flex items-center gap-1.5">
          {BOMBOS.map(b => (
            <button key={b.bombo} type="button" onClick={() => setBombo(b.bombo)}
              className={`px-3 py-1 rounded-lg text-xs font-bold border transition-all ${bombo === b.bombo ? 'bg-[#E8521A] border-[#E8521A] text-white' : 'bg-surface-2 border-surface-3 text-text-subtle hover:text-text'}`}>
              {b.bombo}
            </button>
          ))}
          <button type="button" onClick={reload} className="ml-1 p-1.5 rounded-lg bg-surface-3 text-text-subtle hover:text-text"><RefreshCw size={12} className={loading ? 'animate-spin' : ''} /></button>
        </div>
      </div>

      <p className="text-[0.75rem] text-text-muted leading-relaxed">
        Cargá solo el resultado: los games de cada jugador, o W.O. si alguno no se presentó.
        El ganador pasa solo a su lugar en la ronda siguiente.
      </p>

      {status && (
        <div className={`p-2.5 rounded-xl text-[0.75rem] font-semibold flex items-center gap-2 border ${status.type === 'success' ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
          {status.type === 'success' ? <CheckCircle size={13} /> : <AlertTriangle size={13} />} {status.text}
          <button type="button" onClick={() => setStatus(null)} className="ml-auto"><X size={12} /></button>
        </div>
      )}

      {error ? (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs space-y-1">
          <div className="font-bold flex items-center gap-1.5"><AlertTriangle size={13} /> No se pudo leer la tabla "playoffs".</div>
          <div className="text-[0.75rem] text-text-muted">Detalle: {error}</div>
        </div>
      ) : (
        cfg.rondas.map(r => {
          const dup = repetidos(r.ronda);
          return (
            <div key={r.ronda} className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2 flex-wrap">
                <div className="text-xs font-bold uppercase tracking-wider text-text">{r.label}</div>
                <div className="text-[0.68rem] text-text-muted">{r.detalle}</div>
              </div>
              {r.ronda === 'cuartos' && avisosCuartos.map(a => (
                <div key={a} className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[0.72rem] flex gap-1.5"><AlertTriangle size={12} className="flex-shrink-0 mt-0.5" /> {a}</div>
              ))}
              {dup.length > 0 && (
                <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[0.72rem] flex gap-1.5"><AlertTriangle size={12} className="flex-shrink-0 mt-0.5" /> Jugador repetido en esta ronda: {dup.join(', ')}</div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {Array.from({ length: r.partidos }, (_, i) => (
                  <SlotEditor
                    key={`${bombo}-${r.ronda}-${i}`}
                    match={slot(matches, bombo, r.ronda, i + 1)}
                    titulo={titulo(r, i)}
                    placeholder1={placeholderDe(matches, bombo, r.ronda, i + 1, 1)}
                    placeholder2={placeholderDe(matches, bombo, r.ronda, i + 1, 2)}
                    jugadores={jugadores}
                    clasifican={cfg.clasifican}
                    busy={busy}
                    onSave={handleSave}
                  />
                ))}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
