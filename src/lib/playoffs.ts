import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import { norm } from './data';

// ─── Tipos ────────────────────────────────────────────────────────────────────

export type Bombo = 'A' | 'B' | 'C' | 'D';
export type Ronda = 'ronda1' | 'ronda2' | 'cuartos' | 'semis' | 'final';
export type EstadoPlayoff = 'pendiente' | 'jugado' | 'wo';

export interface PlayoffMatch {
  id?: number;
  bombo: Bombo;
  ronda: Ronda;
  orden: number;
  jugador1: string | null;
  jugador2: string | null;
  seed1: number | null;
  seed2: number | null;
  games1: number | null;
  games2: number | null;
  estado: EstadoPlayoff;
  ganador: string | null;
  dia: string | null;   // YYYY-MM-DD
  hora: string | null;
  sede: string | null;
}

export interface RondaConfig {
  ronda: Ronda;
  label: string;
  partidos: number;
  detalle: string;
  cuando: string;
}

export interface BomboConfig {
  bombo: Bombo;
  participantes: number;
  clasifican: number;
  rondas: RondaConfig[];
}

// ─── Configuración oficial (mensaje de la organización) ───────────────────────

const PREVIAS_CUANDO = 'Del 01/12 al 08/12 · reserva 09/12';

const CUADRO_FINAL: RondaConfig[] = [
  { ronda: 'cuartos', label: 'Cuartos de final', partidos: 4, detalle: '1° al 4° + ganadores de la previa', cuando: 'Jue 10/12 · Único Sport' },
  { ronda: 'semis',   label: 'Semifinales',      partidos: 2, detalle: 'Cuadro fijo desde cuartos',          cuando: 'Vie 11/12 · Único Sport' },
  { ronda: 'final',   label: 'Final',            partidos: 1, detalle: 'Gran final del bombo',               cuando: 'Sáb 12/12 · Épico Sport' },
];

const FORMATO_12: RondaConfig[] = [
  { ronda: 'ronda1', label: 'Fase previa', partidos: 4, detalle: 'Puestos 5° al 12° · sorteo libre', cuando: PREVIAS_CUANDO },
  ...CUADRO_FINAL,
];

const FORMATO_16: RondaConfig[] = [
  { ronda: 'ronda1', label: '1ª ronda previa', partidos: 4, detalle: 'Puestos 9° al 16° · sorteo libre', cuando: PREVIAS_CUANDO },
  { ronda: 'ronda2', label: '2ª ronda previa', partidos: 4, detalle: 'Puestos 5° al 8° vs ganadores 1ª ronda', cuando: PREVIAS_CUANDO },
  ...CUADRO_FINAL,
];

export const BOMBOS: BomboConfig[] = [
  { bombo: 'A', participantes: 17, clasifican: 12, rondas: FORMATO_12 },
  { bombo: 'B', participantes: 26, clasifican: 16, rondas: FORMATO_16 },
  { bombo: 'C', participantes: 16, clasifican: 12, rondas: FORMATO_12 },
  { bombo: 'D', participantes: 24, clasifican: 16, rondas: FORMATO_16 },
];

export const getBombo = (b: Bombo) => BOMBOS.find(x => x.bombo === b)!;

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function emptyMatch(bombo: Bombo, ronda: Ronda, orden: number): PlayoffMatch {
  return {
    bombo, ronda, orden,
    jugador1: null, jugador2: null, seed1: null, seed2: null,
    games1: null, games2: null, estado: 'pendiente', ganador: null,
    dia: null, hora: null, sede: null,
  };
}

/** Busca el casillero (bombo, ronda, orden); si no existe devuelve uno vacío. */
export function slot(matches: PlayoffMatch[], bombo: Bombo, ronda: Ronda, orden: number): PlayoffMatch {
  return matches.find(m => m.bombo === bombo && m.ronda === ronda && m.orden === orden)
    || emptyMatch(bombo, ronda, orden);
}

const tieneRonda2 = (bombo: Bombo) => getBombo(bombo).rondas.some(r => r.ronda === 'ronda2');

/**
 * Casillero al que avanza el ganador.
 * - Fases previas: el ganador del partido N ocupa el lugar 2 del partido N de la ronda siguiente
 *   (ronda1 → ronda2 → cuartos en bombos de 16; ronda1 → cuartos en bombos de 12).
 * - Cuadro fijo: QF1-QF2 → SF1, QF3-QF4 → SF2, SF1-SF2 → final.
 */
export function nextSlot(bombo: Bombo, ronda: Ronda, orden: number): { ronda: Ronda; orden: number; lado: 1 | 2 } | null {
  if (ronda === 'ronda1')  return { ronda: tieneRonda2(bombo) ? 'ronda2' : 'cuartos', orden, lado: 2 };
  if (ronda === 'ronda2')  return { ronda: 'cuartos', orden, lado: 2 };
  if (ronda === 'cuartos') return { ronda: 'semis', orden: Math.ceil(orden / 2), lado: orden % 2 === 1 ? 1 : 2 };
  if (ronda === 'semis')   return { ronda: 'final', orden: 1, lado: orden === 1 ? 1 : 2 };
  return null;
}

/** Partido del que sale el jugador de un lado (inverso de nextSlot), o null si ese lugar se carga a mano. */
export function feederSlot(bombo: Bombo, ronda: Ronda, orden: number, lado: 1 | 2): { ronda: Ronda; orden: number } | null {
  if (ronda === 'final') return { ronda: 'semis', orden: lado };
  if (ronda === 'semis') return { ronda: 'cuartos', orden: (orden - 1) * 2 + lado };
  if (lado === 2 && ronda === 'cuartos') return { ronda: tieneRonda2(bombo) ? 'ronda2' : 'ronda1', orden };
  if (lado === 2 && ronda === 'ronda2') return { ronda: 'ronda1', orden };
  return null;
}

/** Última palabra del nombre ("JUAN PABLO MORAN" → "MORAN") para que el texto entre en la tarjeta. */
const apellido = (n: string) => n.trim().split(/\s+/).pop() || n;

/** Texto para un lugar vacío: "Ganador MORAN / BELMONT" o, si ese cruce no está cargado, "Ganador Fase previa 1". */
export function placeholderDe(matches: PlayoffMatch[], bombo: Bombo, ronda: Ronda, orden: number, lado: 1 | 2): string {
  const f = feederSlot(bombo, ronda, orden, lado);
  if (!f) return 'A definir';
  const origen = slot(matches, bombo, f.ronda, f.orden);
  if (origen.jugador1 && origen.jugador2) return `Ganador ${apellido(origen.jugador1)} / ${apellido(origen.jugador2)}`;
  const etiqueta = { ronda1: tieneRonda2(bombo) ? '1ª previa ' : 'Previa ', ronda2: '2ª previa ', cuartos: 'QF', semis: 'SF', final: 'Final ' }[f.ronda];
  return `Ganador ${etiqueta}${f.orden}`;
}

/** DD/MM/AAAA con día de la semana abreviado. */
export function formatDia(iso: string | null): string {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const dow = new Date(`${iso}T12:00:00`).getDay();
  return `${dias[dow]} ${d}/${m}/${y}`;
}

export interface JugadorBombo {
  nombre: string;
  categoria: string;
  posBombo: number;
}

/** Jugadores de un bombo ordenados por su posición dentro de la categoría. */
export function jugadoresDelBombo(rankingData: any[], bombo: Bombo): JugadorBombo[] {
  const lista = [...(rankingData || [])]
    .filter((p: any) => (p.categoria || '').toUpperCase() === bombo)
    .sort((a: any, b: any) => (Number(a.posicion ?? a.posNum) || 999) - (Number(b.posicion ?? b.posNum) || 999));
  return lista.map((p: any, i: number) => ({ nombre: p.nombre, categoria: bombo, posBombo: i + 1 }));
}

export function seedDe(jugadores: JugadorBombo[], nombre: string | null): number | null {
  if (!nombre) return null;
  return jugadores.find(j => norm(j.nombre) === norm(nombre))?.posBombo ?? null;
}

// ─── Datos ────────────────────────────────────────────────────────────────────

export function usePlayoffs() {
  const [matches, setMatches] = useState<PlayoffMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    const { data, error: err } = await supabase
      .from('playoffs')
      .select('*')
      .order('bombo').order('ronda').order('orden');
    if (err) {
      setError(err.message);
      setMatches([]);
    } else {
      setError(null);
      setMatches((data || []) as PlayoffMatch[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => { reload(); }, [reload]);

  return { matches, loading, error, reload };
}

/** Guarda (crea o actualiza) un casillero por su clave única. */
export async function upsertSlot(m: PlayoffMatch) {
  const { id: _id, ...row } = m;
  return supabase.from('playoffs').upsert(row, { onConflict: 'bombo,ronda,orden' });
}
