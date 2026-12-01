import { useMemo, useState } from 'react';
import { Trophy, CalendarDays, Crown, Users } from 'lucide-react';
import { norm } from '../lib/data';
import {
  BOMBOS, getBombo, slot, formatDia, jugadoresDelBombo, usePlayoffs,
  type Bombo, type PlayoffMatch, type RondaConfig,
} from '../lib/playoffs';

interface PlayoffsPanelProps {
  data: any;
}

const CAT_COLOR: Record<Bombo, string> = { A: '#E8521A', B: '#f5a623', C: '#4fc3f7', D: '#81c784' };

// ── Tarjeta de un partido ─────────────────────────────────────────────────────
function MatchCard({ m, placeholder1, placeholder2, highlight }: {
  m: PlayoffMatch;
  placeholder1: string;
  placeholder2: string;
  highlight?: boolean;
}) {
  const hayGanador = !!m.ganador;
  const esWO = m.estado === 'wo';

  const fila = (nombre: string | null, seed: number | null, games: number | null, placeholder: string) => {
    const gano = hayGanador && nombre && norm(nombre) === norm(m.ganador || '');
    const perdio = hayGanador && nombre && !gano;
    return (
      <div className={`flex items-center gap-2 px-3 py-2 ${gano ? 'bg-[rgba(232,82,26,0.08)]' : ''}`}>
        <span className="w-6 text-[0.68rem] font-mono text-text-muted text-right flex-shrink-0">
          {seed ? `#${seed}` : ''}
        </span>
        <span className={`flex-1 text-xs truncate ${
          !nombre ? 'italic text-text-muted' : gano ? 'font-bold text-text' : perdio ? 'text-text-muted line-through decoration-text-muted/40' : 'font-semibold text-text-subtle'
        }`}>
          {nombre || placeholder}
        </span>
        {gano && <Trophy size={11} className="text-[#E8521A] flex-shrink-0" />}
        <span className={`w-5 text-center font-mono text-sm font-bold flex-shrink-0 ${gano ? 'text-[#E8521A]' : 'text-text-muted'}`}>
          {games ?? ''}
        </span>
      </div>
    );
  };

  return (
    <div className={`rounded-xl border bg-surface-1/80 overflow-hidden ${highlight ? 'border-[#E8521A]/50 shadow-lg shadow-[#E8521A]/10' : 'border-surface-3'}`}>
      {fila(m.jugador1, m.seed1, m.games1, placeholder1)}
      <div className="h-px bg-surface-3" />
      {fila(m.jugador2, m.seed2, m.games2, placeholder2)}
      {(m.dia || m.hora || m.sede || esWO) && (
        <div className="flex items-center gap-2 px-3 py-1.5 border-t border-surface-3 bg-background/40 text-[0.68rem] font-mono text-text-muted">
          {esWO && <span className="text-[#f5a623] font-bold">W.O.</span>}
          {(m.dia || m.hora) && (
            <span className="flex items-center gap-1">
              <CalendarDays size={10} /> {formatDia(m.dia)} {m.hora && `· ${m.hora}`}
            </span>
          )}
          {m.sede && <span className="ml-auto truncate">{m.sede}</span>}
        </div>
      )}
    </div>
  );
}

function RondaHeader({ r }: { r: RondaConfig }) {
  return (
    <div className="mb-2">
      <div className="font-display text-lg tracking-wide text-text uppercase leading-none">{r.label}</div>
      <div className="text-[0.68rem] font-mono text-text-muted mt-1">{r.cuando}</div>
    </div>
  );
}

// ── Panel ─────────────────────────────────────────────────────────────────────
export function PlayoffsPanel({ data }: PlayoffsPanelProps) {
  const { matches, loading, error } = usePlayoffs();
  const [bombo, setBombo] = useState<Bombo>('A');
  const cfg = getBombo(bombo);

  const jugadores = useMemo(() => jugadoresDelBombo(data.rankingData || [], bombo), [data.rankingData, bombo]);
  const suplentes = jugadores.slice(cfg.clasifican);
  const delBombo = matches.filter(m => m.bombo === bombo);
  const hayCruces = delBombo.some(m => m.jugador1 || m.jugador2);

  const previas = cfg.rondas.filter(r => r.ronda === 'ronda1' || r.ronda === 'ronda2');
  const cuadro = cfg.rondas.filter(r => r.ronda === 'cuartos' || r.ronda === 'semis' || r.ronda === 'final');
  const final = slot(matches, bombo, 'final', 1);
  const campeon = final.ganador;

  const placeholder = (ronda: string, lado: 1 | 2, orden: number) => {
    if (ronda === 'cuartos') return 'A definir (sorteo)';
    if (ronda === 'semis') return `Ganador QF${(orden - 1) * 2 + lado}`;
    if (ronda === 'final') return `Ganador SF${lado}`;
    if (ronda === 'ronda2' && lado === 2) return 'Ganador 1ª ronda';
    return 'A definir (sorteo)';
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-3 duration-300 space-y-5">
      {/* HEADER */}
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display text-3xl sm:text-4xl text-text tracking-wide">
            PLAYOFFS <span className="text-[#E8521A]">2026</span>
          </h2>
          <div className="section-label mt-0.5">Torneo Final · Ranking Desafío ATS</div>
        </div>
        <div className="grid grid-cols-4 sm:flex gap-1.5 w-full sm:w-auto">
          {BOMBOS.map(b => (
            <button
              key={b.bombo}
              onClick={() => setBombo(b.bombo)}
              className={`px-2 sm:px-3 py-1.5 rounded-lg text-xs font-bold tracking-wider uppercase whitespace-nowrap border transition-all ${
                bombo === b.bombo ? 'text-background' : 'bg-surface-2 border-surface-3 text-text-subtle hover:text-text'
              }`}
              style={bombo === b.bombo ? { background: CAT_COLOR[b.bombo], borderColor: CAT_COLOR[b.bombo] } : undefined}
            >
              Bombo {b.bombo}
            </button>
          ))}
        </div>
      </div>

      {/* CAMPEÓN */}
      {campeon && (
        <div className="glass-card rounded-2xl p-5 border border-[#E8521A]/40 flex items-center gap-4 bg-gradient-to-r from-[#E8521A]/15 to-transparent">
          <div className="w-12 h-12 rounded-2xl bg-[#E8521A]/15 border border-[#E8521A]/30 flex items-center justify-center text-[#E8521A]">
            <Crown size={24} />
          </div>
          <div>
            <div className="text-[0.68rem] font-bold tracking-widest uppercase text-text-muted">Campeón Bombo {bombo} · 2026</div>
            <div className="font-display text-2xl sm:text-3xl text-text tracking-wide">{campeon}</div>
          </div>
        </div>
      )}

      {/* INFO DEL BOMBO */}
      <div className="glass-card rounded-2xl p-4 border border-surface-3/30 grid grid-cols-3 gap-3 text-center">
        <div><div className="font-display text-2xl text-text">{cfg.participantes}</div><div className="section-label !tracking-normal !text-[0.68rem] sm:!text-xs sm:!tracking-widest">Participantes</div></div>
        <div><div className="font-display text-2xl" style={{ color: CAT_COLOR[bombo] }}>{cfg.clasifican}</div><div className="section-label !tracking-normal !text-[0.68rem] sm:!text-xs sm:!tracking-widest">Clasifican</div></div>
        <div><div className="font-display text-2xl text-text">1°–4°</div><div className="section-label !tracking-normal !text-[0.68rem] sm:!text-xs sm:!tracking-widest">Directo a cuartos</div></div>
      </div>

      {loading ? (
        <div className="glass-card rounded-2xl p-8 text-center text-xs text-text-muted animate-pulse">Cargando cuadro…</div>
      ) : error ? (
        <div className="glass-card rounded-2xl p-8 text-center text-xs text-text-muted">
          🏗️ El cuadro de playoffs todavía no está disponible.
        </div>
      ) : (
        <>
          {!hayCruces && (
            <div className="rounded-xl border border-surface-3 bg-surface-2/30 p-5 text-center text-xs text-text-muted">
              🎲 Los cruces del Bombo {bombo} se publican después del sorteo.
            </div>
          )}

          {/* FASES PREVIAS */}
          {previas.map(r => (
            <div key={r.ronda} className="glass-card rounded-2xl p-4 border border-surface-3/30">
              <RondaHeader r={r} />
              <div className="text-[0.72rem] text-text-muted mb-3">{r.detalle}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {Array.from({ length: r.partidos }, (_, i) => (
                  <MatchCard
                    key={i}
                    m={slot(matches, bombo, r.ronda, i + 1)}
                    placeholder1={placeholder(r.ronda, 1, i + 1)}
                    placeholder2={placeholder(r.ronda, 2, i + 1)}
                  />
                ))}
              </div>
            </div>
          ))}

          {/* CUADRO FINAL */}
          <div className="glass-card rounded-2xl p-4 border border-surface-3/30">
            <div className="flex items-center gap-2 mb-4">
              <Trophy size={16} className="text-[#E8521A]" />
              <h3 className="font-bold text-sm text-text uppercase tracking-wider">Cuadro final · Bombo {bombo}</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {cuadro.map(r => (
                <div key={r.ronda} className="flex flex-col">
                  <RondaHeader r={r} />
                  <div className="flex flex-col justify-around flex-1 gap-3">
                    {Array.from({ length: r.partidos }, (_, i) => (
                      <MatchCard
                        key={i}
                        m={slot(matches, bombo, r.ronda, i + 1)}
                        placeholder1={placeholder(r.ronda, 1, i + 1)}
                        placeholder2={placeholder(r.ronda, 2, i + 1)}
                        highlight={r.ronda === 'final'}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[0.68rem] text-text-muted mt-4 leading-relaxed">
              Los cabezas de serie (#1 y #2 del bombo) van en mitades opuestas y solo pueden cruzarse en la final.
              Una vez sorteados los cuartos, el cuadro queda fijo hasta la final. Todos los partidos al mejor de 5 games.
            </p>
          </div>

          {/* CLASIFICADOS SEGÚN RANKING */}
          {jugadores.length > 0 && (
            <div className="glass-card rounded-2xl p-4 border border-surface-3/30">
              <div className="flex items-center gap-2 mb-3">
                <Users size={16} className="text-text-subtle" />
                <h3 className="font-bold text-sm text-text uppercase tracking-wider">Clasificados según ranking</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {jugadores.slice(0, cfg.clasifican).map(j => {
                  const etapa = j.posBombo <= 4 ? 'Directo a cuartos'
                    : cfg.clasifican === 16 && j.posBombo <= 8 ? '2ª ronda previa'
                    : cfg.clasifican === 16 ? '1ª ronda previa' : 'Fase previa';
                  return (
                    <div key={j.nombre} className="flex items-center gap-3 px-3 py-2 rounded-lg bg-surface-2/40 border border-surface-3/30">
                      <span className="w-6 text-right font-mono text-[0.72rem] text-text-muted">{j.posBombo}°</span>
                      <span className="flex-1 text-xs font-semibold text-text truncate">{j.nombre}</span>
                      <span className={`text-[0.65rem] font-bold uppercase tracking-wider ${j.posBombo <= 4 ? 'text-[#E8521A]' : 'text-text-muted'}`}>{etapa}</span>
                    </div>
                  );
                })}
              </div>

              {/* SUPLENTES EN ORDEN DE RANKING */}
              {suplentes.length > 0 && (
                <>
                  <div className="flex items-center gap-2 mt-6 mb-3">
                    <h3 className="font-bold text-sm text-text uppercase tracking-wider">Suplentes</h3>
                    <span className="text-[0.68rem] text-text-muted">en orden de ingreso</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {suplentes.map((j, i) => (
                      <div key={j.nombre} className="flex items-center gap-3 px-3 py-2 rounded-lg border border-dashed border-surface-3/60">
                        <span className="w-6 text-right font-mono text-[0.72rem] text-text-muted">{j.posBombo}°</span>
                        <span className="flex-1 text-xs font-semibold text-text-subtle truncate">{j.nombre}</span>
                        <span className="text-[0.65rem] font-bold uppercase tracking-wider text-[#f5a623]">{i + 1}° suplente</span>
                      </div>
                    ))}
                  </div>
                </>
              )}

              <p className="text-[0.68rem] text-text-muted mt-4">
                Si un clasificado no puede participar, se corre el ranking y entra el siguiente jugador disponible.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
