import { useEffect, useMemo, useState } from 'react';
import { Trophy, Save, RefreshCw, AlertTriangle, CheckCircle, X, Eraser } from 'lucide-react';
import { norm } from '../lib/data';
import {
  BOMBOS, getBombo, slot, nextSlot, jugadoresDelBombo, seedDe, upsertSlot, usePlayoffs,
  type Bombo, type PlayoffMatch, type JugadorBombo, type RondaConfig,
} from '../lib/playoffs';

interface PlayoffsAdminProps {
  data: any;
}

type Status = { type: 'success' | 'error'; text: string } | null;

const inputCls = 'w-full bg-surface-2 text-text border border-surface-3 rounded-md px-2 py-1 text-xs outline-none focus:border-[#E8521A]/60';

// ── Editor de un casillero ───────────────────────────────────────────────────
function SlotEditor({ match, titulo, jugadores, clasifican, busy, onSave }: {
  match: PlayoffMatch;
  titulo: string;
  jugadores: JugadorBombo[];
  clasifican: number;
  busy: boolean;
  onSave: (draft: PlayoffMatch, modo: 'guardar' | 'wo1' | 'wo2' | 'limpiarResultado' | 'vaciar') => void;
}) {
  const [j1, setJ1] = useState(match.jugador1 || '');
  const [j2, setJ2] = useState(match.jugador2 || '');
  const [g1, setG1] = useState<string>(match.games1 != null ? String(match.games1) : '');
  const [g2, setG2] = useState<string>(match.games2 != null ? String(match.games2) : '');
  const [dia, setDia] = useState(match.dia || '');
  const [hora, setHora] = useState(match.hora || '');
  const [sede, setSede] = useState(match.sede || '');

  // Resincroniza cuando cambia la base (ej. avance automático desde otra ronda)
  useEffect(() => {
    setJ1(match.jugador1 || ''); setJ2(match.jugador2 || '');
    setG1(match.games1 != null ? String(match.games1) : '');
    setG2(match.games2 != null ? String(match.games2) : '');
    setDia(match.dia || ''); setHora(match.hora || ''); setSede(match.sede || '');
  }, [match.jugador1, match.jugador2, match.games1, match.games2, match.dia, match.hora, match.sede]);

  const draft = (): PlayoffMatch => ({
    ...match,
    jugador1: j1 || null,
    jugador2: j2 || null,
    games1: g1 === '' ? null : Number(g1),
    games2: g2 === '' ? null : Number(g2),
    dia: dia || null,
    hora: hora.trim() || null,
    sede: sede.trim() || null,
  });

  const opciones = (actual: string) => {
    const lista = [...jugadores];
    // Si el casillero tiene un nombre que ya no está en la lista (cambio de categoría, baja), lo conservamos
    if (actual && !lista.some(j => norm(j.nombre) === norm(actual))) {
      lista.unshift({ nombre: actual, categoria: '', posBombo: 0 });
    }
    return lista.map(j => (
      <option key={j.nombre} value={j.nombre}>
        {j.posBombo ? `#${j.posBombo} ` : ''}{j.nombre}{j.posBombo > clasifican ? ' (reemplazo)' : ''}
      </option>
    ));
  };

  const estadoTag = match.estado === 'wo'
    ? <span className="text-[0.65rem] font-bold text-[#f5a623] border border-[#f5a623]/30 bg-[#f5a623]/10 rounded-sm px-1.5 py-0.5">W.O. · gana {match.ganador}</span>
    : match.estado === 'jugado'
    ? <span className="text-[0.65rem] font-bold text-green-400 border border-green-500/20 bg-green-500/10 rounded-sm px-1.5 py-0.5">Jugado · gana {match.ganador}</span>
    : <span className="text-[0.65rem] font-bold text-text-muted border border-surface-4 rounded-sm px-1.5 py-0.5">Pendiente</span>;

  return (
    <div className="bg-background/50 border border-surface-3/60 rounded-xl p-3 space-y-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-[0.72rem] font-bold uppercase tracking-wider text-text-subtle">{titulo}</span>
        {estadoTag}
      </div>

      <div className="grid grid-cols-[1fr_52px] gap-2 items-end">
        <div><label className="block text-[0.68rem] text-text-muted mb-0.5">Jugador 1</label>
          <select value={j1} onChange={e => setJ1(e.target.value)} className={inputCls}>
            <option value="">— A definir —</option>{opciones(j1)}
          </select>
        </div>
        <div><label className="block text-[0.68rem] text-text-muted mb-0.5">Games</label>
          <input type="number" min={0} max={3} value={g1} onChange={e => setG1(e.target.value)} className={`${inputCls} text-center font-mono`} />
        </div>
        <div><label className="block text-[0.68rem] text-text-muted mb-0.5">Jugador 2</label>
          <select value={j2} onChange={e => setJ2(e.target.value)} className={inputCls}>
            <option value="">— A definir —</option>{opciones(j2)}
          </select>
        </div>
        <div>
          <input type="number" min={0} max={3} value={g2} onChange={e => setG2(e.target.value)} className={`${inputCls} text-center font-mono`} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div><label className="block text-[0.68rem] text-text-muted mb-0.5">Día</label>
          <input type="date" value={dia} onChange={e => setDia(e.target.value)} className={`${inputCls} font-mono`} />
        </div>
        <div><label className="block text-[0.68rem] text-text-muted mb-0.5">Hora</label>
          <input type="text" value={hora} onChange={e => setHora(e.target.value)} placeholder="19:00" className={`${inputCls} font-mono`} />
        </div>
        <div><label className="block text-[0.68rem] text-text-muted mb-0.5">Sede</label>
          <input type="text" value={sede} onChange={e => setSede(e.target.value)} placeholder="Único Sport" className={inputCls} />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 pt-1">
        <button type="button" disabled={busy} onClick={() => onSave(draft(), 'guardar')}
          className="bg-[#E8521A] hover:bg-[#ff6b36] text-white text-[0.72rem] font-bold px-3 py-1.5 rounded-md flex items-center gap-1 disabled:opacity-40 transition-all">
          <Save size={11} /> Guardar
        </button>
        <button type="button" disabled={busy || !j1 || !j2} onClick={() => onSave(draft(), 'wo1')}
          className="bg-surface-3 hover:bg-surface-4 text-[#f5a623] text-[0.72rem] font-bold px-2.5 py-1.5 rounded-md disabled:opacity-30 transition-all">
          W.O. gana J1
        </button>
        <button type="button" disabled={busy || !j1 || !j2} onClick={() => onSave(draft(), 'wo2')}
          className="bg-surface-3 hover:bg-surface-4 text-[#f5a623] text-[0.72rem] font-bold px-2.5 py-1.5 rounded-md disabled:opacity-30 transition-all">
          W.O. gana J2
        </button>
        {match.estado !== 'pendiente' && (
          <button type="button" disabled={busy} onClick={() => onSave(draft(), 'limpiarResultado')}
            className="bg-surface-3 hover:bg-surface-4 text-text-subtle text-[0.72rem] px-2.5 py-1.5 rounded-md flex items-center gap-1 disabled:opacity-30 transition-all">
            <Eraser size={11} /> Borrar resultado
          </button>
        )}
        {match.id && (
          <button type="button" disabled={busy} onClick={() => onSave(draft(), 'vaciar')}
            className="ml-auto text-red-400 hover:text-red-300 text-[0.72rem] px-2 py-1.5 flex items-center gap-1 disabled:opacity-30 transition-all">
            <X size={11} /> Vaciar
          </button>
        )}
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

  const flash = (s: Status) => { setStatus(s); if (s?.type === 'success') setTimeout(() => setStatus(null), 3500); };

  const handleSave = async (d: PlayoffMatch, modo: 'guardar' | 'wo1' | 'wo2' | 'limpiarResultado' | 'vaciar') => {
    const prev = slot(matches, d.bombo, d.ronda, d.orden);
    let m: PlayoffMatch = { ...d };

    if (modo === 'vaciar') {
      m = { ...m, jugador1: null, jugador2: null, games1: null, games2: null, dia: null, hora: null, sede: null };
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
      if (!m.jugador1 || !m.jugador2) return flash({ type: 'error', text: 'Asigná los dos jugadores antes de cargar el resultado.' });
      m.ganador = a === 3 ? m.jugador1 : m.jugador2;
      m.estado = modo === 'wo1' || modo === 'wo2' ? 'wo' : 'jugado';
    } else {
      m.ganador = null;
      m.estado = 'pendiente';
    }

    m.seed1 = seedDe(jugadores, m.jugador1);
    m.seed2 = seedDe(jugadores, m.jugador2);

    // Avance automático dentro del cuadro fijo (cuartos → semis → final)
    const next = nextSlot(m.ronda, m.orden);
    let nextUpdate: PlayoffMatch | null = null;
    if (next) {
      const n = slot(matches, m.bombo, next.ronda, next.orden);
      const keyJ = next.lado === 1 ? 'jugador1' : 'jugador2';
      const keyS = next.lado === 1 ? 'seed1' : 'seed2';
      const actualEnSiguiente = n[keyJ];
      const nuevoValor = m.ganador || (actualEnSiguiente && prev.ganador && norm(actualEnSiguiente) === norm(prev.ganador) ? null : actualEnSiguiente);
      const cambia = norm(actualEnSiguiente || '') !== norm(nuevoValor || '');
      if (cambia) {
        if (n.estado !== 'pendiente') {
          return flash({ type: 'error', text: `Ese cambio modifica quién pasa a ${next.ronda}, que ya tiene resultado. Borrá primero ese resultado.` });
        }
        nextUpdate = { ...n, [keyJ]: nuevoValor, [keyS]: seedDe(jugadores, nuevoValor) };
      }
    }

    setBusy(true);
    const { error: err } = await upsertSlot(m);
    let err2 = null;
    if (!err && nextUpdate) err2 = (await upsertSlot(nextUpdate)).error;
    setBusy(false);

    if (err || err2) return flash({ type: 'error', text: `Error al guardar: ${(err || err2)!.message}` });
    await reload();
    flash({
      type: 'success',
      text: nextUpdate?.[next!.lado === 1 ? 'jugador1' : 'jugador2']
        ? `Guardado. ${m.ganador} avanza a ${next!.ronda === 'final' ? 'la final' : 'semifinales'}.`
        : 'Casillero guardado.',
    });
  };

  const titulo = (r: RondaConfig, i: number) => {
    if (r.ronda === 'cuartos') return `QF${i + 1} · Mitad ${i < 2 ? 'superior' : 'inferior'}`;
    if (r.ronda === 'semis') return `SF${i + 1} · Ganadores QF${i * 2 + 1} y QF${i * 2 + 2}`;
    if (r.ronda === 'final') return 'Final · Ganadores SF1 y SF2';
    return `${r.label} · Partido ${i + 1}`;
  };

  return (
    <div className="glass-card rounded-2xl p-5 border border-[#E8521A]/20 space-y-4 bg-gradient-to-b from-[#E8521A]/5 to-transparent">
      <div className="flex items-center justify-between gap-3 flex-wrap pb-2 border-b border-surface-3">
        <div className="flex items-center gap-2">
          <Trophy size={16} className="text-[#E8521A]" />
          <h3 className="font-bold text-sm text-text uppercase tracking-wider">🏆 Playoffs · Torneo Final 2026</h3>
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
        Cargá a mano los cruces que salgan del sorteo. Bombo {bombo}: clasifican {cfg.clasifican} de {cfg.participantes}.
        Los jugadores aparecen con su puesto dentro del bombo (#). Al cargar un resultado de cuartos o semis, el ganador pasa solo a la ronda siguiente.
        Los ganadores de la fase previa se ubican en cuartos según el sorteo.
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
          <div className="text-[0.75rem] text-text-muted">Corré el script <span className="font-mono">supabase/playoffs.sql</span> en el SQL Editor de Supabase. Detalle: {error}</div>
        </div>
      ) : (
        cfg.rondas.map(r => {
          const dup = repetidos(r.ronda);
          return (
            <div key={r.ronda} className="space-y-2">
              <div className="flex items-baseline justify-between gap-2 flex-wrap">
                <div className="text-xs font-bold uppercase tracking-wider text-text">{r.label}</div>
                <div className="text-[0.68rem] font-mono text-text-muted">{r.detalle} · {r.cuando}</div>
              </div>
              {r.ronda === 'cuartos' && avisosCuartos.map(a => (
                <div key={a} className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[0.72rem] flex gap-1.5"><AlertTriangle size={12} className="flex-shrink-0 mt-0.5" /> {a}</div>
              ))}
              {dup.length > 0 && (
                <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[0.72rem] flex gap-1.5"><AlertTriangle size={12} className="flex-shrink-0 mt-0.5" /> Jugador repetido en esta ronda: {dup.join(', ')}</div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {Array.from({ length: r.partidos }, (_, i) => (
                  <SlotEditor
                    key={`${bombo}-${r.ronda}-${i}`}
                    match={slot(matches, bombo, r.ronda, i + 1)}
                    titulo={titulo(r, i)}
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
