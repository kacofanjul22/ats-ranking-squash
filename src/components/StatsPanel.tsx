import React, { useState, useMemo } from 'react';
import { ChevronUp, ChevronDown, Trophy, Percent, Flame, TrendingUp, TrendingDown, Swords, Shield, HeartPulse, Activity, Zap, PlusCircle, MinusCircle } from 'lucide-react';
import { PlayerAvatar } from './PlayerAvatar';
import { norm, computeFullStats } from '../lib/data';
import type { PlayerFullStats } from '../types';

interface StatsPanelProps {
  data: any;
}

type CatFilter = 'todos' | 'A' | 'B' | 'C' | 'D';

/* Lista grande (top 10) */
function StatRankList({ title, subtitle, icon, items, renderValue, loading }: {
  title: string; subtitle?: string; icon: React.ReactNode; items: PlayerFullStats[]; renderValue: (p: PlayerFullStats) => React.ReactNode; loading?: boolean;
}) {
  return (
    <div className="glass-card rounded-2xl p-4 flex flex-col h-[400px] border border-surface-3/10">
      <div className="pb-3 border-b border-surface-3 mb-2">
        <div className="flex items-center gap-2">
          <div className="text-[#E8521A]">{icon}</div>
          <h3 className="font-display text-lg tracking-wide text-text uppercase">{title}</h3>
        </div>
        {subtitle && <div className="text-[0.68rem] text-text-muted mt-0.5">{subtitle}</div>}
      </div>
      <div className="flex-1 overflow-y-auto no-scrollbar space-y-1.5">
        {loading ? (
          [...Array(5)].map((_, idx) => (
            <div key={idx} className="flex items-center gap-2.5 py-1.5 px-1.5 animate-pulse">
              <div className="w-4 h-4 bg-surface-3/40 rounded-sm flex-shrink-0" />
              <div className="flex-1 space-y-1.5 min-w-0">
                <div className="h-3 bg-surface-3/50 rounded-sm w-2/3" />
                <div className="h-2 bg-surface-3/20 rounded-sm w-10" />
              </div>
              <div className="w-10 h-4 bg-surface-3/30 rounded-sm flex-shrink-0" />
            </div>
          ))
        ) : items.length === 0 ? (
          <div className="text-center py-12 text-xs text-text-muted">Sin datos</div>
        ) : (
          items.map((p, idx) => (
            <div key={p.nombre} className="flex items-center gap-2.5 py-1 px-1.5 rounded-lg hover:bg-surface-2/50 transition-colors">
              <span className="rank-num text-sm text-text-muted w-5 text-right font-mono">{idx + 1}</span>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-xs text-text truncate">{p.nombre}</div>
                {p.cat && <span className={`cat-badge cat-${p.cat.toLowerCase()} text-[0.65rem] px-1 mt-0.5`}>CAT {p.cat}</span>}
              </div>
              <div className="text-right flex-shrink-0 font-mono text-xs font-bold">{renderValue(p)}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/* Tarjeta chica */
function MiniList({ title, subtitle, icon, color, items, renderValue, loading }: {
  title: string; subtitle: string; icon: React.ReactNode; color: string; items: PlayerFullStats[]; renderValue: (p: PlayerFullStats) => React.ReactNode; loading?: boolean;
}) {
  return (
    <div className="glass-card rounded-2xl p-4 flex flex-col h-[260px] border border-surface-3/10">
      <div className="pb-2 border-b border-surface-3 mb-2">
        <div className="flex items-center gap-1.5" style={{ color }}>
          {icon}
          <span className="text-[0.72rem] font-bold tracking-wider uppercase">{title}</span>
        </div>
        <div className="text-[0.65rem] text-text-muted mt-0.5">{subtitle}</div>
      </div>
      <div className="flex-1 overflow-y-auto no-scrollbar space-y-1.5 text-xs">
        {loading ? (
          [...Array(3)].map((_, i) => <div key={i} className="h-3 bg-surface-3/30 rounded-sm w-3/4 animate-pulse" />)
        ) : items.length === 0 ? (
          <div className="text-text-muted text-center py-8">Ninguno</div>
        ) : items.map(p => (
          <div key={p.nombre} className="flex justify-between py-0.5 text-text-subtle">
            <span className="truncate pr-2">{p.nombre}</span>
            <span className="font-bold flex-shrink-0 font-mono" style={{ color }}>{renderValue(p)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function StatsPanel({ data }: StatsPanelProps) {
  const { rankingData = [], fechasData = [], playerStats = {}, playerPhotos = {}, resultadosData = [], rankingByFecha = {}, loading = false } = data;
  const [catFilter, setCatFilter] = useState<CatFilter>('todos');
  const [sortCol, setSortCol] = useState<string>('posActual');
  const [sortDesc, setSortDesc] = useState(false);

  const fechaKeys = useMemo(() => (fechasData || []).map((f: any) => f.nombre), [fechasData]);
  const players = useMemo(() => rankingData.map((p: any) => ({ ...p, posNum: p.posicion || p.posNum || 1 })), [rankingData]);

  const allStats = useMemo(
    () => computeFullStats(players, playerStats, resultadosData, fechaKeys, rankingByFecha),
    [players, playerStats, resultadosData, fechaKeys, rankingByFecha],
  );

  const filteredStats = useMemo(() => {
    const list = catFilter === 'todos' ? allStats : allStats.filter(p => p.cat === catFilter);
    return [...list].sort((a: any, b: any) => {
      const va = a[sortCol];
      const vb = b[sortCol];
      if (va === null) return 1;
      if (vb === null) return -1;
      if (typeof va === 'string') return sortDesc ? (vb as string).localeCompare(va) : va.localeCompare(vb as string);
      return sortDesc ? (vb as number) - (va as number) : (va as number) - (vb as number);
    });
  }, [allStats, catFilter, sortCol, sortDesc]);

  const listas = useMemo(() => {
    const conPartidos = allStats.filter(p => p.total > 0);
    // Efectividad: solo cuenta quien jugó al menos la mitad de los partidos del que más jugó
    const minPartidos = Math.ceil(Math.max(0, ...conPartidos.map(p => p.total)) / 2);
    const top = (arr: PlayerFullStats[], n = 10) => arr.slice(0, n);

    return {
      minPartidos,
      victorias: top([...conPartidos].filter(p => p.wins > 0).sort((a, b) => b.wins - a.wins || b.pct - a.pct)),
      efectividad: top([...conPartidos].filter(p => p.total >= minPartidos).sort((a, b) => b.pct - a.pct || b.wins - a.wins)),
      rachas: top([...conPartidos].filter(p => p.rachaMax >= 3).sort((a, b) => b.rachaMax - a.rachaMax || b.wins - a.wins)),
      escaladas: [...allStats].filter(p => p.subida !== null && p.subida > 0).sort((a, b) => (b.subida || 0) - (a.subida || 0)),
      caidas: [...allStats].filter(p => p.subida !== null && p.subida < 0).sort((a, b) => (a.subida || 0) - (b.subida || 0)),
      desafios: [...conPartidos].filter(p => p.desafiosG > 0).sort((a, b) => b.desafiosG - a.desafiosG || (b.desafiosG / b.desafiosT) - (a.desafiosG / a.desafiosT)),
      defensas: [...conPartidos].filter(p => p.defensasG > 0).sort((a, b) => b.defensasG - a.defensasG || (b.defensasG / b.defensasT) - (a.defensasG / a.defensasT)),
      ajustados: [...conPartidos].filter(p => p.ganados32 > 0).sort((a, b) => b.ganados32 - a.ganados32),
      palizas: [...conPartidos].filter(p => p.ganados30 > 0).sort((a, b) => b.ganados30 - a.ganados30 || b.wins - a.wins),
      mejorDif: top([...conPartidos].filter(p => p.dif > 0).sort((a, b) => b.dif - a.dif), 5),
      peorDif: top([...conPartidos].filter(p => p.dif < 0).sort((a, b) => a.dif - b.dif), 5),
      jugados: [...conPartidos].sort((a, b) => b.pj - a.pj || b.wins - a.wins),
    };
  }, [allStats]);

  const cats: { key: CatFilter; label: string }[] = [
    { key: 'todos', label: 'General' },
    { key: 'A', label: 'Cat. A' },
    { key: 'B', label: 'Cat. B' },
    { key: 'C', label: 'Cat. C' },
    { key: 'D', label: 'Cat. D' },
  ];

  const handleSort = (col: string) => {
    if (loading) return;
    if (sortCol === col) setSortDesc(!sortDesc);
    else { setSortCol(col); setSortDesc(col !== 'posActual' && col !== 'mejorPos' && col !== 'nombre'); }
  };

  const SortIcon = ({ col }: { col: string }) => {
    if (sortCol !== col) return <span className="text-text-muted opacity-30 ml-0.5 font-sans">↕</span>;
    return sortDesc
      ? <ChevronDown size={11} className="inline text-[#E8521A] ml-0.5" />
      : <ChevronUp size={11} className="inline text-[#E8521A] ml-0.5" />;
  };

  const columnas = [
    { key: 'posActual', label: '#',        title: 'Posición final' },
    { key: 'nombre',    label: 'Jugador',  title: '' },
    { key: 'cat',       label: 'Cat.',     title: 'Categoría' },
    { key: 'wins',      label: 'G',        title: 'Ganados' },
    { key: 'losses',    label: 'P',        title: 'Perdidos (incluye partidos no jugados 0-0)' },
    { key: 'pj',        label: 'PJ',       title: 'Partidos jugados (sin contar 0-0)' },
    { key: 'pct',       label: '%',        title: 'Efectividad: ganados / (ganados + perdidos)' },
    { key: 'dif',       label: 'Dif.',     title: 'Diferencia de games' },
    { key: 'subida',    label: 'Var.',     title: 'Puestos ganados o perdidos desde su primera fecha' },
    { key: 'mejorPos',  label: 'Mejor',    title: 'Mejor posición alcanzada en la temporada' },
    { key: 'rachaMax',  label: 'Racha',    title: 'Racha de victorias más larga de la temporada' },
  ];

  return (
    <div className="animate-in fade-in slide-in-from-bottom-3 duration-300 space-y-7">
      <div>
        <h2 className="font-display text-3xl sm:text-4xl text-text tracking-wide">
          ESTADÍSTICAS <span className="text-[#E8521A]">🏆</span>
        </h2>
        <div className="section-label mt-0.5">Temporada 2026 · ranking final</div>
      </div>

      {/* LÍDERES */}
      <div>
        <div className="section-label mb-3">⭐ Líderes de la temporada</div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatRankList title="Top 10 Victorias" icon={<Trophy size={18} />} items={listas.victorias} loading={loading}
            renderValue={p => <span className="text-[#4dff91]">{p.wins} G</span>} />
          <StatRankList title="Top 10 Efectividad" subtitle={`Mínimo ${listas.minPartidos} partidos`} icon={<Percent size={18} />} items={listas.efectividad} loading={loading}
            renderValue={p => <span className="text-[#ffc107]">{p.pct}%</span>} />
          <StatRankList title="Racha más larga" subtitle="Victorias seguidas en la temporada" icon={<Flame size={18} />} items={listas.rachas} loading={loading}
            renderValue={p => <span className="text-gradient font-extrabold">🔥 {p.rachaMax}{p.losses === 0 ? ' · invicto' : ''}</span>} />
        </div>
      </div>

      {/* MÉTRICAS COMPLEMENTARIAS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <MiniList title="Mayor escalada" subtitle="Puestos ganados desde su primera fecha" icon={<TrendingUp size={15} />} color="#4dff91"
          items={listas.escaladas} loading={loading} renderValue={p => `▲${p.subida}`} />
        <MiniList title="Desafíos ganados" subtitle="Victorias como desafiante (para subir)" icon={<Swords size={15} />} color="#E8521A"
          items={listas.desafios} loading={loading} renderValue={p => `${p.desafiosG}/${p.desafiosT}`} />
        <MiniList title="Defensas exitosas" subtitle="Victorias como aceptante (puesto sostenido)" icon={<Shield size={15} />} color="#4fc3f7"
          items={listas.defensas} loading={loading} renderValue={p => `${p.defensasG}/${p.defensasT}`} />
        <MiniList title="Mayor caída" subtitle="Puestos perdidos desde su primera fecha" icon={<TrendingDown size={15} />} color="#ff5c5c"
          items={listas.caidas} loading={loading} renderValue={p => `▼${Math.abs(p.subida || 0)}`} />
        <MiniList title="Ganados 3-0" subtitle="Victorias sin ceder un game" icon={<Zap size={15} />} color="#4dff91"
          items={listas.palizas} loading={loading} renderValue={p => `${p.ganados30}`} />
        <MiniList title="Ganados 3-2" subtitle="Partidos definidos en el quinto game" icon={<HeartPulse size={15} />} color="#f5a623"
          items={listas.ajustados} loading={loading} renderValue={p => `${p.ganados32}`} />
        <MiniList title="Mejor diferencia" subtitle="Top 5 · games a favor menos en contra" icon={<PlusCircle size={15} />} color="#E8521A"
          items={listas.mejorDif} loading={loading} renderValue={p => `+${p.dif}`} />
        <MiniList title="Peor diferencia" subtitle="Top 5 · games a favor menos en contra" icon={<MinusCircle size={15} />} color="#ff5c5c"
          items={listas.peorDif} loading={loading} renderValue={p => `${p.dif}`} />
        <MiniList title="Más partidos jugados" subtitle="Sin contar los no jugados (0-0)" icon={<Activity size={15} />} color="#81c784"
          items={listas.jugados} loading={loading} renderValue={p => `${p.pj} PJ`} />
      </div>

      {/* TABLA COMPLETA */}
      <div className="space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="section-label">📊 Tabla completa interactiva</div>
          <div className="flex gap-1.5 flex-wrap">
            {cats.map(c => (
              <button
                key={c.key}
                disabled={loading}
                onClick={() => setCatFilter(c.key)}
                className={`px-3 py-1 rounded-full text-[0.72rem] font-bold tracking-wider border transition-all ${
                  catFilter === c.key
                    ? 'bg-[rgba(232,82,26,0.12)] text-[#E8521A] border-[rgba(232,82,26,0.4)] shadow-xs'
                    : 'bg-surface-2 text-text-muted border-surface-3 hover:border-surface-4 hover:text-text-subtle disabled:opacity-40'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto no-scrollbar rounded-2xl border border-surface-3">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-surface-3 bg-surface-1">
                {columnas.map(col => (
                  <th
                    key={col.key}
                    title={col.title}
                    onClick={() => handleSort(col.key)}
                    className="text-left px-3 py-3 text-[0.68rem] font-bold tracking-widest uppercase text-text-muted cursor-pointer hover:text-text-subtle whitespace-nowrap select-none transition-colors"
                  >
                    {col.label}<SortIcon col={col.key} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody key={catFilter} className="animate-in fade-in duration-200">
              {loading ? (
                [...Array(5)].map((_, rIdx) => (
                  <tr key={rIdx} className="border-b border-surface-3/50 bg-surface-1/10 animate-pulse">
                    <td className="px-3 py-3"><div className="w-5 h-5 bg-surface-3/40 rounded-sm" /></td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-6 h-6 rounded-full bg-surface-3/40 border border-white/5 flex-shrink-0" />
                        <div className="w-24 h-3.5 bg-surface-3/40 rounded-sm" />
                      </div>
                    </td>
                    {[...Array(columnas.length - 2)].map((_, cIdx) => (
                      <td key={cIdx} className="px-3 py-3"><div className="w-8 h-3.5 bg-surface-3/30 rounded-sm" /></td>
                    ))}
                  </tr>
                ))
              ) : (
                filteredStats.map((p, i) => {
                  const photoUrl = playerPhotos[norm(p.nombre)];
                  return (
                    <tr key={p.nombre} className={`border-b border-surface-3/50 hover:bg-surface-2/40 transition-colors ${i % 2 === 0 ? '' : 'bg-surface-1/30'}`}>
                      <td className="px-3 py-2.5"><span className="rank-num text-lg text-text-muted font-mono">{p.posActual ?? '—'}</span></td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2.5 min-w-[140px]">
                          <PlayerAvatar nombre={p.nombre} photoUrl={photoUrl} categoria={p.cat} size="sm" />
                          <span className="font-medium text-text truncate max-w-[140px]">{p.nombre}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5">{p.cat ? <span className={`cat-badge cat-${p.cat.toLowerCase()}`}>{p.cat}</span> : '—'}</td>
                      <td className="px-3 py-2.5"><span className="text-[#4dff91] font-bold font-mono">{p.wins}</span></td>
                      <td className="px-3 py-2.5"><span className="text-[#ff5c5c] font-bold font-mono">{p.losses}</span></td>
                      <td className="px-3 py-2.5 text-text-subtle font-mono">{p.pj}</td>
                      <td className="px-3 py-2.5 font-semibold text-text-subtle font-mono">{p.pct}%</td>
                      <td className="px-3 py-2.5 font-mono">
                        <span className={p.dif > 0 ? 'text-[#E8521A] font-bold' : p.dif < 0 ? 'text-[#ff5c5c]' : 'text-text-muted'}>
                          {p.dif > 0 ? `+${p.dif}` : p.dif}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-mono">
                        {p.subida === null ? '—' : p.subida > 0
                          ? <span className="text-[#4dff91] font-bold">▲{p.subida}</span>
                          : p.subida < 0
                          ? <span className="text-[#ff5c5c]">▼{Math.abs(p.subida)}</span>
                          : <span className="text-text-muted opacity-40">=</span>}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-text-subtle">{p.mejorPos ?? '—'}</td>
                      <td className="px-3 py-2.5 font-mono">
                        {p.rachaMax >= 3
                          ? <span className="text-[#4dff91] font-bold">🔥{p.rachaMax}</span>
                          : <span className="text-text-muted">{p.rachaMax || '—'}</span>}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <p className="text-[0.68rem] text-text-muted">
          Los partidos no jugados (0-0) cuentan como derrota para ambos jugadores según el reglamento, pero no suman partidos jugados.
        </p>
      </div>
    </div>
  );
}
