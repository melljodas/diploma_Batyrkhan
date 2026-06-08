import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import confetti from 'canvas-confetti';
import { Button } from '../components/ui/button';
import { Eyebrow, SerifTitle, EditorialDivider } from '../components/editorial';
import { FadeIn } from '../components/motion';

interface BookingState {
  bookingId?: string;
  code?: string;
  spotId?: string;
  spotAddress?: string;
  duration?: number;
  total?: number;
}

export function BookingConfirmation() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const state = (location.state ?? {}) as BookingState;

  useEffect(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      confetti({ particleCount: 24, spread: 50, origin: { y: 0.3 }, colors: ['#7A8B5C', '#A7B580', '#D4DDB8'] });
    }
  }, []);

  const displayCode = state.code ?? (state.bookingId ? `PS-${state.bookingId.slice(-4).toUpperCase()}` : '—');

  return (
    <FadeIn className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="max-w-[560px] w-full">
        <Eyebrow className="mb-3">{t('booking.confirmation.eyebrow')}</Eyebrow>
        <SerifTitle as="h1" className="text-[42px] leading-[1.1] mb-3">
          {t('booking.confirmation.title')}
        </SerifTitle>
        <p className="text-[16px] leading-[1.6] text-[var(--foreground-2)]">{t('booking.confirmation.lede')}</p>

        <EditorialDivider className="mt-9">
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            {[
              { l: t('booking.confirmation.spot'), v: state.spotAddress ?? state.spotId ?? '—' },
              { l: t('booking.confirmation.duration'), v: state.duration ? `${state.duration} ${t('spot.hours')}` : '—' },
              { l: t('booking.confirmation.total'), v: state.total ? `${state.total} ₸` : '—' },
              { l: t('booking.confirmation.code'), v: displayCode },
            ].map((row, i) => (
              <div key={i}>
                <div className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground mb-1.5">{row.l}</div>
                <div className="font-serif text-[18px]">{row.v}</div>
              </div>
            ))}
          </div>
        </EditorialDivider>

        <div className="mt-9 flex gap-3">
          <Button variant="outline" className="flex-1 h-12">{t('booking.confirmation.openMap')}</Button>
          <Button className="flex-1 h-12" onClick={() => navigate('/bookings')}>{t('booking.confirmation.myBookings')}</Button>
        </div>
      </div>
    </FadeIn>
  );
}
