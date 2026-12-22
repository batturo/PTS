// Small dependency-free SVG charts: bar (optionally paired with a comparison series), line and doughnut.
// Every chart has a hover/focus tooltip, recessive axes, and a table alternative supplied by the page.
import { useEffect, useRef, useState } from 'react';

/** ₹ in Indian short form: ₹950, ₹12.5K, ₹3.4L, ₹1.2Cr */
export function inrShort(n) {
  const v = Number(n || 0), a = Math.abs(v);
  const f = (x, s) => `₹${(Math.round(x * 10) / 10).toLocaleString('en-IN')}${s}`;
  if (a >= 1e7) return f(v / 1e7, 'Cr');
  if (a >= 1e5) return f(v / 1e5, 'L');
  if (a >= 1e3) return f(v / 1e3, 'K');
  return `₹${Math.round(v).toLocaleString('en-IN')}`;
}
const inrFull = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });

/** Categorical colour for slot i (0-based); slots past 8 share the neutral "other" colour. */
export const seriesColor = (i) => (i >= 0 && i < 8 ? `var(--viz-${i + 1})` : 'var(--viz-other)');

function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(600);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.floor(e.contentRect.width))));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}
function niceMax(v) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v)), n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}
function Tip({ tip }) {
  if (!tip) return null;
  return (<div className="viz-tip" style={{ left: tip.x, top: tip.y }} role="status">
    <b>{tip.title}</b>{tip.lines.map((l, i) => <div key={i} className="row" style={{ gap: 6 }}>{l.color && <i className="viz-key" style={{ background: l.color }} />}<span>{l.label}</span><span className="spacer" /><b>{l.value}</b></div>)}
  </div>);
}
const roundedTop = (x, y, w, h, r) => {
  if (h <= 0) return '';
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
};

/**
 * Bar chart. data: [{key, label, value, prev?, flag?}] · series: {name, prevName} · height in px.
 * With `prev` values a second, lighter bar is drawn beside each bar (e.g. last year).
 */
export function BarChart({ data, height = 220, name = 'Spent', prevName, onSelect, ariaLabel }) {
  const [ref, w] = useWidth();
  const [tip, setTip] = useState(null);
  const pad = { l: 52, r: 8, t: 16, b: 30 };
  const hasPrev = !!prevName && data.some(d => d.prev != null);
  const max = niceMax(Math.max(...data.map(d => Math.max(d.value || 0, hasPrev ? d.prev || 0 : 0)), 0));
  const iw = w - pad.l - pad.r, ih = height - pad.t - pad.b, band = iw / Math.max(1, data.length);
  const bw = Math.max(3, Math.min(hasPrev ? 18 : 34, (band - 6) / (hasPrev ? 2 : 1) - (hasPrev ? 1 : 0)));
  const y = (v) => pad.t + ih - (v / max) * ih;
  const every = Math.ceil(data.length / Math.max(1, Math.floor(iw / 44)));
  const show = (d, i, e) => {
    const box = ref.current.getBoundingClientRect(), cx = (e?.clientX ?? box.left + pad.l + band * (i + 0.5)) - box.left;
    setTip({ x: Math.min(Math.max(cx, 80), w - 80), y: Math.max(0, y(Math.max(d.value, d.prev || 0)) - 8), title: d.long || d.label,
      lines: [{ label: name, value: inrFull(d.value), color: d.flag ? 'var(--viz-flag)' : 'var(--viz-1)' }, ...(hasPrev ? [{ label: prevName, value: inrFull(d.prev), color: 'var(--viz-prev)' }] : []), ...(d.note ? [{ label: d.note, value: '' }] : [])] });
  };
  return (<div className="viz" ref={ref}>
    {hasPrev && <div className="viz-legend"><span><i className="viz-key" style={{ background: 'var(--viz-1)' }} />{name}</span><span><i className="viz-key" style={{ background: 'var(--viz-prev)' }} />{prevName}</span></div>}
    <svg width={w} height={height} role="img" aria-label={ariaLabel || name} onMouseLeave={() => setTip(null)}>
      {[0, 0.25, 0.5, 0.75, 1].map(f => <g key={f}>
        <line x1={pad.l} x2={w - pad.r} y1={y(max * f)} y2={y(max * f)} className={f ? 'viz-grid' : 'viz-axis'} />
        <text x={pad.l - 6} y={y(max * f) + 4} textAnchor="end" className="viz-tick">{inrShort(max * f)}</text>
      </g>)}
      {data.map((d, i) => {
        const x0 = pad.l + band * i + (band - (hasPrev ? bw * 2 + 2 : bw)) / 2;
        return (<g key={d.key || i} className="viz-hit" tabIndex={0} onMouseMove={(e) => show(d, i, e)} onFocus={() => show(d, i)} onBlur={() => setTip(null)}
          onClick={onSelect ? () => onSelect(d) : undefined} style={onSelect ? { cursor: 'pointer' } : null} aria-label={`${d.long || d.label}: ${inrFull(d.value)}`}>
          <rect x={pad.l + band * i} y={pad.t} width={band} height={ih} fill="transparent" />
          <path d={roundedTop(x0, y(d.value || 0), bw, ih + pad.t - y(d.value || 0), 4)} fill={d.flag ? 'var(--viz-flag)' : 'var(--viz-1)'} />
          {hasPrev && <path d={roundedTop(x0 + bw + 2, y(d.prev || 0), bw, ih + pad.t - y(d.prev || 0), 4)} fill="var(--viz-prev)" />}
          {d.flag && <text x={x0 + bw / 2} y={y(d.value) - 4} textAnchor="middle" className="viz-flagtxt">▲</text>}
          {i % every === 0 && <text x={pad.l + band * (i + 0.5)} y={height - 10} textAnchor="middle" className="viz-tick">{d.label}</text>}
        </g>);
      })}
    </svg>
    <Tip tip={tip} />
  </div>);
}

/** Line chart for trends. series: [{name, color, points: [{label, value}]}] sharing the same labels. */
export function LineChart({ series, height = 220, ariaLabel }) {
  const [ref, w] = useWidth();
  const [hover, setHover] = useState(null);
  const pad = { l: 52, r: 14, t: 16, b: 30 };
  const labels = series[0]?.points.map(p => p.label) || [];
  const max = niceMax(Math.max(0, ...series.flatMap(s => s.points.map(p => p.value || 0))));
  const iw = w - pad.l - pad.r, ih = height - pad.t - pad.b;
  const x = (i) => pad.l + (labels.length <= 1 ? iw / 2 : (iw * i) / (labels.length - 1));
  const y = (v) => pad.t + ih - (v / max) * ih;
  const every = Math.ceil(labels.length / Math.max(1, Math.floor(iw / 60)));
  const move = (e) => {
    const box = ref.current.getBoundingClientRect(), px = e.clientX - box.left;
    let best = 0; labels.forEach((_, i) => { if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i; });
    setHover(best);
  };
  const tip = hover == null ? null : { x: Math.min(Math.max(x(hover), 80), w - 80), y: 0, title: series[0].points[hover].long || labels[hover],
    lines: series.map(s => ({ label: s.name, value: inrFull(s.points[hover]?.value), color: s.color })) };
  return (<div className="viz" ref={ref}>
    {series.length > 1 && <div className="viz-legend">{series.map(s => <span key={s.name}><i className="viz-key" style={{ background: s.color }} />{s.name}</span>)}</div>}
    <svg width={w} height={height} role="img" aria-label={ariaLabel} onMouseMove={move} onMouseLeave={() => setHover(null)} tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') setHover(h => Math.min(labels.length - 1, (h ?? -1) + 1)); if (e.key === 'ArrowLeft') setHover(h => Math.max(0, (h ?? labels.length) - 1)); }}
      onBlur={() => setHover(null)}>
      {[0, 0.25, 0.5, 0.75, 1].map(f => <g key={f}>
        <line x1={pad.l} x2={w - pad.r} y1={y(max * f)} y2={y(max * f)} className={f ? 'viz-grid' : 'viz-axis'} />
        <text x={pad.l - 6} y={y(max * f) + 4} textAnchor="end" className="viz-tick">{inrShort(max * f)}</text>
      </g>)}
      {labels.map((l, i) => i % every === 0 && <text key={i} x={x(i)} y={height - 10} textAnchor="middle" className="viz-tick">{l}</text>)}
      {hover != null && <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ih} className="viz-cross" />}
      {series.map(s => <g key={s.name}>
        <polyline fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" points={s.points.map((p, i) => `${x(i)},${y(p.value || 0)}`).join(' ')} />
        {s.points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.value || 0)} r={hover === i ? 5 : 3.5} fill={s.color} stroke="var(--surface)" strokeWidth="2" />)}
      </g>)}
    </svg>
    <Tip tip={tip} />
  </div>);
}

/** Doughnut for shares of a whole. items: [{name, value, color}] (already ordered and folded into "Other"). */
export function Donut({ items, size = 190, center, onSelect }) {
  const [active, setActive] = useState(null);
  const total = items.reduce((a, i) => a + (i.value || 0), 0);
  const r = size / 2 - 6, inner = r * 0.62, cx = size / 2, cy = size / 2;
  let angle = -Math.PI / 2;
  const arcs = items.filter(i => i.value > 0).map(i => {
    const a = (i.value / total) * Math.PI * 2, start = angle, end = angle + a; angle = end;
    const gap = items.length > 1 ? Math.min(0.02, a / 4) : 0;
    const p = (rad, ang) => [cx + rad * Math.cos(ang), cy + rad * Math.sin(ang)];
    const s0 = start + gap, e0 = end - gap, large = e0 - s0 > Math.PI ? 1 : 0;
    const [x1, y1] = p(r, s0), [x2, y2] = p(r, e0), [x3, y3] = p(inner, e0), [x4, y4] = p(inner, s0);
    const d = a >= Math.PI * 2 - 1e-6
      ? `M${cx},${cy - r}A${r},${r} 0 1 1 ${cx - 0.01},${cy - r}L${cx - 0.01},${cy - inner}A${inner},${inner} 0 1 0 ${cx},${cy - inner}Z`
      : `M${x1},${y1}A${r},${r} 0 ${large} 1 ${x2},${y2}L${x3},${y3}A${inner},${inner} 0 ${large} 0 ${x4},${y4}Z`;
    return { ...i, d };
  });
  const act = items.find(i => i.name === active);
  if (!total) return <div className="empty">No spending in this selection.</div>;
  return (<div className="viz-donut">
    <svg width={size} height={size} role="img" aria-label="Share of spending by category" onMouseLeave={() => setActive(null)}>
      {arcs.map(a => <path key={a.name} d={a.d} fill={a.color} opacity={active && active !== a.name ? 0.35 : 1} tabIndex={0}
        onMouseEnter={() => setActive(a.name)} onFocus={() => setActive(a.name)} onBlur={() => setActive(null)}
        onClick={onSelect ? () => onSelect(a) : undefined} style={onSelect ? { cursor: 'pointer' } : null}><title>{`${a.name}: ${inrFull(a.value)}`}</title></path>)}
      <text x={cx} y={cy - 4} textAnchor="middle" className="viz-center">{act ? `${Math.round(act.value / total * 1000) / 10}%` : (center ?? inrShort(total))}</text>
      <text x={cx} y={cy + 14} textAnchor="middle" className="viz-tick">{act ? act.name.slice(0, 18) : 'total'}</text>
    </svg>
    <ul className="viz-list">{items.filter(i => i.value > 0).map(i => <li key={i.name} className={active === i.name ? 'on' : ''} onMouseEnter={() => setActive(i.name)} onMouseLeave={() => setActive(null)}>
      <i className="viz-key" style={{ background: i.color }} /><span>{i.name}</span><span className="spacer" />
      <b>{inrShort(i.value)}</b><span className="muted small" style={{ width: 44, textAlign: 'right' }}>{Math.round(i.value / total * 1000) / 10}%</span>
    </li>)}</ul>
  </div>);
}
