import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/button';
import { Eyebrow, SerifTitle } from '../components/editorial';
import { FadeIn, MotionGrid } from '../components/motion';
import { api } from '../services/auth';

interface Booking {
  id: string;
  spotId: string | null;
  spotAddress: string;
  spotImage: string;
  date: string;
  timeStart: string;
  timeEnd: string;
  total: number;
  status: 'confirmed' | 'completed' | 'cancelled';
}

type Tab = 'upcoming' | 'completed' | 'cancelled';

export function BookingHistory() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('upcoming');
  const [bookings, setBookings] = useState<Booking[]>([]);

  useEffect(() => {
    api.get<Booking[]>('/api/bookings').then((r) => setBookings(r.data)).catch(() => setBookings([]));
  }, []);

  const filtered = bookings.filter((b) => {
    if (tab === 'upcoming') return b.status === 'confirmed';
    if (tab === 'completed') return b.status === 'completed';
    return b.status === 'cancelled';
  });

  return (
    <div className="min-h-screen bg-background">
      <FadeIn>
        <header className="max-w-5xl mx-auto px-8 pt-10 pb-7 border-b border-border">
          <Eyebrow className="mb-2">{t('bookings.eyebrow')}</Eyebrow>
          <SerifTitle as="h1" className="text-[36px]">{t('bookings.title')}</SerifTitle>
          <div className="text-[14px] text-muted-foreground mt-2">
            {bookings.filter((b) => b.status === 'completed').length} {t('bookings.completed')} ·{' '}
            {bookings.filter((b) => b.status === 'confirmed').length} {t('bookings.upcoming')}
          </div>
        </header>
      </FadeIn>

      <div className="max-w-5xl mx-auto px-8 pt-6">
        <div className="flex gap-6 border-b border-border text-[14px]">
          {(['upcoming', 'completed', 'cancelled'] as Tab[]).map((tk) => (
            <button key={tk}
              onClick={() => setTab(tk)}
              className={`pb-3 -mb-px border-b-2 transition-colors ${tab === tk ? 'border-[var(--primary)] text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
            >
              {t(`bookings.tab.${tk}`)}
            </button>
          ))}
        </div>

        <MotionGrid className="space-y-3 mt-6 pb-12" stagger={0.04}>
          {filtered.length === 0 && (
            <div className="text-center text-muted-foreground py-12 text-[14px]">{t('bookings.empty')}</div>
          )}
          {filtered.map((b) => (
            <div key={b.id} className={`bg-card border border-border rounded-xl p-4 grid grid-cols-[80px_1fr_auto_auto] gap-4 items-center ${b.status === 'completed' ? 'opacity-75' : ''}`}>
              <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-[var(--primary-line)] to-[var(--primary)] overflow-hidden">
                {b.spotImage && <img src={b.spotImage} alt="" className="w-full h-full object-cover" />}
              </div>
              <div>
                <div className="font-serif text-[16px]">{b.spotAddress}</div>
                <div className="text-[12px] text-muted-foreground mt-1">
                  {b.date} · {b.timeStart}–{b.timeEnd}
                </div>
                <div className="font-serif text-[15px] mt-2">{b.total} ₸</div>
              </div>
              <StatusBadge status={b.status} t={t} />
              <Button variant="outline" className="h-9" disabled={!b.spotId} onClick={() => b.spotId && navigate(`/spot/${b.spotId}`)}>{t('bookings.details')}</Button>
            </div>
          ))}
        </MotionGrid>
      </div>
    </div>
  );
}

function StatusBadge({ status, t }: { status: Booking['status']; t: (k: string) => string }) {
  const styles = {
    confirmed: 'bg-[var(--primary-soft)] text-[var(--primary-deep)] border-[var(--primary-line)]',
    completed: 'bg-[var(--background-muted)] text-muted-foreground border-border',
    cancelled: 'bg-transparent text-[var(--destructive)] border-[var(--destructive)]/40',
  } as const;
  return <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-[0.1em] border ${styles[status]}`}>{t(`bookings.status.${status}`)}</span>;
}
