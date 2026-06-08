import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { Button } from '../components/ui/button';
import { Eyebrow, SerifTitle } from '../components/editorial';
import { FadeIn, MotionGrid } from '../components/motion';
import { Switch } from '../components/ui/switch';
import { api } from '../services/auth';
import { useAuth } from '../context/AuthContext';

interface OwnerSpot {
  id: string;
  address: string;
  pricePerHour: number;
  isActive: boolean;
  occupancy: number;
  revenueThisMonth: number;
  district?: string;
  type?: string;
}

export function OwnerDashboard() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user } = useAuth();
  const [spots, setSpots] = useState<OwnerSpot[]>([]);
  const [metrics, setMetrics] = useState({ revenue: 0, bookings: 0, occupancy: 0, rating: 0 });
  const [chartData, setChartData] = useState<number[]>([]);

  useEffect(() => {
    api.get<OwnerSpot[]>('/api/spots/owned').then((r) => setSpots(r.data)).catch(() => setSpots([]));
    api.get<typeof metrics>('/api/spots/owned/metrics').then((r) => setMetrics(r.data)).catch(() => {});
    api.get<number[]>('/api/spots/owned/revenue-chart').then((r) => setChartData(Array.isArray(r.data) ? r.data : [])).catch(() => {});
  }, []);

  const topSpots = [...spots].sort((a, b) => b.revenueThisMonth - a.revenueThisMonth).slice(0, 4);
  const maxRev = Math.max(...topSpots.map((s) => s.revenueThisMonth), 1);

  return (
    <div className="min-h-screen bg-background">
      <FadeIn>
        <header className="max-w-7xl mx-auto px-8 pt-9 grid grid-cols-[1fr_auto] items-end gap-6">
          <div>
            <Eyebrow className="mb-2">{t('owner.eyebrow')}</Eyebrow>
            <SerifTitle as="h1" className="text-[38px] leading-[1.1]">{t('owner.greeting', { name: user?.name ?? '' })}</SerifTitle>
            <div className="text-[14px] text-muted-foreground mt-2">{t('owner.sub', { count: spots.length })}</div>
          </div>
          <div className="flex gap-2.5">
            <Button variant="outline" className="h-11">{t('owner.export')}</Button>
            <Button className="h-11" onClick={() => navigate('/owner/add-spot')}>+ {t('owner.addSpot')}</Button>
          </div>
        </header>
      </FadeIn>

      <MotionGrid className="max-w-7xl mx-auto px-8 mt-7 grid grid-cols-4 gap-4" stagger={0.05}>
        <MetricCard label={t('owner.metric.revenue')} value={`${metrics.revenue.toLocaleString('ru-RU')} ₸`} featured />
        <MetricCard label={t('owner.metric.bookings')} value={String(metrics.bookings)} />
        <MetricCard label={t('owner.metric.occupancy')} value={`${metrics.occupancy}%`} />
        <MetricCard label={t('owner.metric.rating')} value={String(metrics.rating)} />
      </MotionGrid>

      <section className="max-w-7xl mx-auto px-8 mt-6 grid grid-cols-[1.6fr_1fr] gap-4">
        <div className="bg-card border border-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <SerifTitle as="h3" className="text-[18px]">{t('owner.chart.title')}</SerifTitle>
            <div className="flex gap-1.5 text-[12px] text-muted-foreground">
              <span className="px-2 py-1 rounded-md">7д</span>
              <span className="px-2 py-1 rounded-md bg-[var(--background-muted)] text-foreground">30д</span>
              <span className="px-2 py-1 rounded-md">90д</span>
            </div>
          </div>
          <RevenueChart data={chartData} />
        </div>

        <div className="bg-card border border-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <SerifTitle as="h3" className="text-[18px]">{t('owner.top.title')}</SerifTitle>
            <span className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{t('owner.top.by')}</span>
          </div>
          <div className="space-y-3">
            {topSpots.map((s) => (
              <div key={s.id} className="grid grid-cols-[1fr_auto] gap-x-2 pb-3 border-b border-border last:border-0">
                <div className="font-serif text-[17px]">{s.address}</div>
                <div className="font-serif text-[17px]">{s.revenueThisMonth.toLocaleString('ru-RU')} ₸</div>
                <div className="col-span-2 h-1 bg-[var(--background-muted)] rounded mt-1.5 overflow-hidden">
                  <motion.div className="h-full bg-[var(--primary)]"
                    initial={{ width: 0 }} animate={{ width: `${(s.revenueThisMonth / maxRev) * 100}%` }}
                    transition={{ duration: 0.6, ease: [0.2, 0.7, 0.2, 1] }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-8 mt-7 pb-12">
        <div className="flex items-baseline justify-between mb-3.5">
          <SerifTitle as="h3" className="text-[18px]">{t('owner.spots.title')} — {spots.length}</SerifTitle>
          <span className="text-[12px] text-muted-foreground">{t('owner.spots.sortHint')}</span>
        </div>
        <div className="space-y-2.5">
          {spots.map((s) => (
            <div key={s.id} className="bg-card border border-border rounded-xl grid grid-cols-[64px_2fr_1fr_1fr_1fr_auto] gap-4 items-center px-5 py-3.5">
              <div className="w-[60px] h-[48px] rounded-lg bg-gradient-to-br from-[var(--primary)] to-[var(--primary-dark)]" />
              <div>
                <div className="font-serif text-[16px]">{s.address}</div>
                <div className="text-[12px] text-muted-foreground mt-0.5">{s.district} · {s.type}</div>
              </div>
              <Cell label={t('owner.col.price')} value={`${s.pricePerHour} ₸/ч`} />
              <Cell label={t('owner.col.occupancy')} value={`${s.occupancy}%`} />
              <Cell label={t('owner.col.month')} value={`${s.revenueThisMonth.toLocaleString('ru-RU')} ₸`} />
              <div className="flex items-center gap-2">
                <Switch checked={s.isActive} />
                <span className="text-[12px] text-[var(--foreground-2)]">{s.isActive ? t('owner.col.active') : t('owner.col.hidden')}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground mb-1">{label}</div>
      <div className="font-serif text-[16px]">{value}</div>
    </div>
  );
}

function MetricCard({ label, value, delta, featured, down }: { label: string; value: string; delta?: string; featured?: boolean; down?: boolean }) {
  return (
    <div className={`rounded-xl border p-5 ${featured ? 'bg-[var(--primary-deep)] border-[var(--primary-deep)] text-white' : 'bg-card border-border'}`}>
      <div className={`text-[10px] uppercase tracking-[0.14em] ${featured ? 'text-white/70' : 'text-muted-foreground'}`}>{label}</div>
      <div className={`font-serif text-[32px] mt-2.5 ${featured ? 'text-white' : ''}`}>{value}</div>
      {delta && <div className={`text-[12px] mt-1.5 ${featured ? 'text-white/75' : down ? 'text-[var(--destructive)]' : 'text-[var(--primary-dark)]'}`}>{delta}</div>}
    </div>
  );
}

function RevenueChart({ data }: { data: number[] }) {
  if (data.length < 2) {
    return <div className="w-full h-[180px] flex items-center justify-center text-[13px] text-muted-foreground">Нет данных</div>;
  }
  const max = Math.max(...data, 1);
  const points = data.map((v, i) => ({
    x: (i / (data.length - 1)) * 600,
    y: 180 - Math.max(10, Math.min(160, (v / max) * 160)),
  }));
  const d = points.map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(' ');
  const area = `${d} L 600 180 L 0 180 Z`;

  return (
    <svg viewBox="0 0 600 180" preserveAspectRatio="none" className="w-full h-[180px]">
      <defs>
        <linearGradient id="rev-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7A8B5C" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#7A8B5C" stopOpacity="0" />
        </linearGradient>
      </defs>
      <motion.path d={area} fill="url(#rev-grad)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.3 }} />
      <motion.path d={d} stroke="#5A6840" strokeWidth="2" fill="none"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }} />
    </svg>
  );
}
