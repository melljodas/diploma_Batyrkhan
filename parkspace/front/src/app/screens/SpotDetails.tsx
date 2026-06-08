import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Heart, Star, Phone, Clock, CheckCircle2, MapPin } from 'lucide-react';
import { Button } from '../components/ui/button';
import { SerifTitle, EditorialDivider } from '../components/editorial';
import { FadeIn } from '../components/motion';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '../components/ui/sheet';
import { api } from '../services/auth';
import { type ParkingSpot, type SpotFeatures, type SpotReview } from '../data/mockData';

interface SpotData extends ParkingSpot {
  reviews?: SpotReview[];
  features?: SpotFeatures;
}

interface OwnerData {
  id?: string;
  name: string;
  avatar?: string | null;
  memberSince?: string;
  spotsCount?: number;
  rating?: number;
  reviewsCount?: number;
  completedBookings?: number;
  phone?: string | null;
  bio?: string | null;
  responseRate?: number | null;
  responseTimeMins?: number | null;
}

function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5 align-middle">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          style={{ width: size, height: size }}
          className={n <= Math.round(value) ? 'fill-[var(--primary-dark)] text-[var(--primary-dark)]' : 'text-[var(--border)]'}
        />
      ))}
    </span>
  );
}

function StarInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(n)}
          className="p-0.5"
          aria-label={`${n}`}
        >
          <Star
            className={`w-6 h-6 transition-colors ${n <= (hover || value) ? 'fill-[var(--primary-dark)] text-[var(--primary-dark)]' : 'text-[var(--border)]'}`}
          />
        </button>
      ))}
    </div>
  );
}

export function SpotDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [spot, setSpot] = useState<SpotData | null>(null);
  const [duration, setDuration] = useState(3);
  const [isBooking, setIsBooking] = useState(false);
  const [bookingError, setBookingError] = useState(false);
  const [contactMsg, setContactMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [ownerOpen, setOwnerOpen] = useState(false);
  const [ownerData, setOwnerData] = useState<OwnerData | null>(null);

  // Форма отзыва
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewBody, setReviewBody] = useState('');
  const [reviewSending, setReviewSending] = useState(false);
  const [reviewError, setReviewError] = useState(false);

  useEffect(() => {
    api.get<SpotData>(`/api/spots/${id}`)
      .then((r) => setSpot(r.data))
      .catch(() => {});
  }, [id]);

  const total = (spot?.pricePerHour ?? 0) * duration;
  const fee = 50;
  const grand = total + fee;

  async function handleBookNow() {
    if (!spot) return;
    setIsBooking(true);
    setBookingError(false);
    try {
      const today = new Date().toISOString().split('T')[0];
      const timeStart = '14:00';
      const timeEnd = `${Math.min(14 + duration, 23)}:00`;
      const res = await api.post<{ id: string; code?: string }>('/api/bookings', {
        spotId: spot.id,
        date: today,
        timeStart,
        timeEnd,
        total: grand,
      });
      navigate('/booking/confirm', {
        state: {
          bookingId: res.data.id,
          code: res.data.code,
          spotId: spot.id,
          spotAddress: spot.address,
          duration,
          total: grand,
        },
      });
    } catch {
      setBookingError(true);
      setIsBooking(false);
    }
  }

  function openOwnerProfile() {
    setOwnerOpen(true);
    if (!ownerData && spot?.ownerId) {
      api.get<OwnerData>(`/api/users/${spot.ownerId}`)
        .then((r) => setOwnerData(r.data))
        .catch(() => setOwnerData({ name: spot!.ownerName ?? '' }));
    }
  }

  async function handleSendMessage() {
    if (!contactMsg.trim() || !spot) return;
    setSending(true);
    try {
      await api.post(`/api/spots/${spot.id}/contact`, { message: contactMsg });
      setSent(true);
    } finally {
      setSending(false);
    }
  }

  async function handleSubmitReview() {
    if (!spot || !reviewBody.trim()) return;
    setReviewSending(true);
    setReviewError(false);
    try {
      const res = await api.post<{ review: SpotReview; rating: number; reviewCount: number }>(
        `/api/spots/${spot.id}/reviews`,
        { rating: reviewRating, body: reviewBody.trim() }
      );
      setSpot({
        ...spot,
        reviews: [res.data.review, ...(spot.reviews ?? [])],
        rating: res.data.rating,
        reviewCount: res.data.reviewCount,
      });
      setReviewBody('');
      setReviewRating(5);
    } catch {
      setReviewError(true);
    } finally {
      setReviewSending(false);
    }
  }

  if (!spot) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">{t('common.loading')}</div>;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border sticky top-0 z-20 backdrop-blur-xl bg-background/75 supports-[backdrop-filter]:bg-background/65">
        <div className="max-w-7xl mx-auto px-8 py-4 text-[13px] text-muted-foreground">
          <Link to="/home" className="hover:text-foreground">{t('spot.crumb.home')}</Link>
          <span className="mx-2">→</span>
          <span className="text-[var(--foreground-2)]">{spot.address}</span>
        </div>
      </header>

      <FadeIn>
        <section className="max-w-7xl mx-auto px-8 pt-6 grid grid-cols-1 md:grid-cols-[1.4fr_1fr] gap-6">
          <div className="grid grid-cols-3 grid-rows-2 gap-2 h-[420px]">
            <div className="col-span-1 row-span-2 rounded-xl overflow-hidden relative">
              <img src={spot.images[0]} alt={spot.address} className="w-full h-full object-cover" />
              <button className="absolute top-3.5 right-3.5 bg-white/90 backdrop-blur rounded-full px-3 py-1.5 text-[12px] font-semibold flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5" />{t('spot.save')}
              </button>
            </div>
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded-xl overflow-hidden">
                <img src={spot.images[i % spot.images.length]} alt="" className="w-full h-full object-cover" />
              </div>
            ))}
            <div className="rounded-xl overflow-hidden relative">
              <img src={spot.images[4 % spot.images.length]} alt="" className="w-full h-full object-cover" />
              {spot.images.length > 4 && (
                <div className="absolute inset-0 bg-foreground/60 text-white flex items-center justify-center text-[13px] backdrop-blur-sm">
                  +{spot.images.length - 4} {t('spot.morePhotos')}
                </div>
              )}
            </div>
          </div>

          <aside className="sticky top-[80px] self-start bg-card border border-border rounded-2xl p-6">
            <div className="flex items-baseline">
              <span className="font-serif text-[34px]">{spot.pricePerHour}</span>
              <span className="text-[13px] text-muted-foreground ml-1.5">{t('home.perHour')}</span>
            </div>
            <div className="text-[12px] text-[var(--foreground-2)] mt-1.5 flex items-center gap-1.5">
              <Stars value={spot.rating} /> <span>{spot.rating || '—'}</span>
              <span className="text-muted-foreground">· {spot.reviewCount ?? 0} {t('spot.reviews')}</span>
            </div>

            <div className="mt-5 border border-border rounded-xl overflow-hidden grid grid-cols-2 text-[14px]">
              <div className="p-3 border-b border-r border-border">
                <div className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground mb-1">{t('spot.date')}</div>
                <div>{new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'short' })}</div>
              </div>
              <div className="p-3 border-b border-border">
                <div className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground mb-1">{t('spot.duration')}</div>
                <input
                  type="number" min={1} max={12} value={duration}
                  onChange={(e) => setDuration(Math.max(1, Math.min(12, Number(e.target.value))))}
                  className="w-full bg-transparent outline-none"
                />
              </div>
              <div className="p-3 border-r border-border">
                <div className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground mb-1">{t('spot.from')}</div>
                <div>14:00</div>
              </div>
              <div className="p-3">
                <div className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground mb-1">{t('spot.to')}</div>
                <div>{`${Math.min(14 + duration, 23)}:00`}</div>
              </div>
            </div>

            <div className="mt-5 pt-5 border-t border-dashed border-border space-y-1.5 text-[13px] text-[var(--foreground-2)]">
              <div className="flex justify-between"><span>{spot.pricePerHour} ₸ × {duration} {t('spot.hours')}</span><span>{total} ₸</span></div>
              <div className="flex justify-between"><span>{t('spot.fee')}</span><span>{fee} ₸</span></div>
            </div>
            <div className="mt-3 pt-3 border-t border-border flex justify-between font-serif text-[22px]">
              <span>{t('spot.total')}</span><span>{grand} ₸</span>
            </div>

            {bookingError && (
              <p className="mt-3 text-[12px] text-[var(--destructive)] text-center">{t('spot.bookingError')}</p>
            )}

            <Button className="w-full mt-5 h-12" onClick={handleBookNow} disabled={isBooking}>
              {isBooking ? t('common.loading') : t('spot.bookNow')}
            </Button>

            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" className="w-full mt-2 h-11 text-[13px]">{t('spot.contactOwner')}</Button>
              </SheetTrigger>
              <SheetContent side="right">
                <SheetHeader><SheetTitle>{t('spot.contactOwner')}</SheetTitle></SheetHeader>
                <div className="px-4 pb-6 pt-2 space-y-4">
                  {sent ? (
                    <p className="text-[14px] text-[var(--primary-dark)]">{t('spot.messageSent')}</p>
                  ) : (
                    <>
                      <p className="text-[13px] text-muted-foreground">{spot.ownerName}</p>
                      <textarea
                        value={contactMsg}
                        onChange={(e) => setContactMsg(e.target.value)}
                        placeholder={t('spot.messagePlaceholder')}
                        rows={5}
                        className="w-full rounded-lg border border-border bg-card p-3 text-[14px] resize-none outline-none focus:border-[var(--primary)]"
                      />
                      <Button className="w-full" onClick={handleSendMessage} disabled={sending || !contactMsg.trim()}>
                        {sending ? t('common.loading') : t('spot.send')}
                      </Button>
                    </>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </aside>
        </section>

        <section className="max-w-7xl mx-auto px-8 py-9 grid grid-cols-1 md:grid-cols-[1.4fr_1fr] gap-7">
          <div>
            <SerifTitle as="h1" className="text-[38px] leading-[1.1] max-w-[540px]">{spot.address}</SerifTitle>
            <div className="flex gap-3 mt-2 text-[13px] text-muted-foreground items-center">
              <span>{spot.distance ?? 'Esil District, Астана'}</span>
              <span className="w-[3px] h-[3px] self-center rounded-full bg-muted-foreground" />
              <span className="flex items-center gap-1"><Stars value={spot.rating} size={13} /> {spot.rating || '—'} ({spot.reviewCount ?? 0})</span>
            </div>

            <div className="mt-7 pt-7 border-t border-border grid grid-cols-4 gap-3">
              {[
                { l: t('spot.feat.type'), v: spot.features?.type || '—' },
                { l: t('spot.feat.height'), v: spot.features?.height || '—' },
                { l: t('spot.feat.security'), v: spot.features?.security || '—' },
                { l: t('spot.feat.entry'), v: spot.features?.entry || '—' },
              ].map((f, i) => (
                <div key={i} className={`pl-4 ${i === 0 ? 'border-l-0 pl-0' : 'border-l border-border'}`}>
                  <div className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground mb-1.5">{f.l}</div>
                  <div className="font-serif text-[18px]">{f.v}</div>
                </div>
              ))}
            </div>

            <EditorialDivider>
              <SerifTitle as="h2" className="text-[22px] mb-4">{t('spot.aboutTitle')}</SerifTitle>
              <p className="text-[15px] leading-[1.7] text-[var(--foreground-2)] max-w-[580px]">{spot.description}</p>
            </EditorialDivider>

            <EditorialDivider>
              <SerifTitle as="h2" className="text-[22px] mb-2">{t('spot.rulesTitle')}</SerifTitle>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
                {spot.rules.map((r, i) => (
                  <li key={i} className="text-[14px] text-[var(--foreground-2)] py-2 border-b border-border flex gap-2.5">
                    <span className="text-[var(--primary)] text-[18px] leading-none">·</span>{r}
                  </li>
                ))}
              </ul>
            </EditorialDivider>

            <EditorialDivider>
              <div className="flex items-baseline justify-between mb-4 flex-wrap gap-2">
                <SerifTitle as="h2" className="text-[22px]">
                  {t('spot.reviewsTitle')} <span className="text-muted-foreground font-normal">— {spot.reviewCount ?? 0}</span>
                </SerifTitle>
                {(spot.reviewCount ?? 0) > 0 && (
                  <div className="flex items-center gap-2 text-[14px]">
                    <Stars value={spot.rating} /> <span className="font-serif text-[18px]">{spot.rating}</span>
                    <span className="text-muted-foreground text-[12px]">/ 5</span>
                  </div>
                )}
              </div>

              {/* Форма нового отзыва */}
              <div className="bg-card border border-border rounded-xl p-4 mb-5">
                <div className="text-[13px] font-semibold mb-2">{t('spot.leaveReview')}</div>
                <StarInput value={reviewRating} onChange={setReviewRating} />
                <textarea
                  value={reviewBody}
                  onChange={(e) => setReviewBody(e.target.value)}
                  placeholder={t('spot.reviewPlaceholder')}
                  rows={3}
                  className="w-full mt-3 rounded-lg border border-border bg-background p-3 text-[14px] resize-none outline-none focus:border-[var(--primary)]"
                />
                {reviewError && <p className="text-[12px] text-[var(--destructive)] mt-2">{t('common.error')}</p>}
                <Button className="mt-3 h-10" onClick={handleSubmitReview} disabled={reviewSending || !reviewBody.trim()}>
                  {reviewSending ? t('common.loading') : t('spot.submitReview')}
                </Button>
              </div>

              {(spot.reviews ?? []).length === 0 && (
                <p className="text-[14px] text-muted-foreground py-4">{t('spot.noReviews')}</p>
              )}
              {(spot.reviews ?? []).map((rv, i) => (
                <div key={rv.id ?? i} className="grid grid-cols-[44px_1fr] gap-3.5 py-4 border-b border-border">
                  <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--primary-dark)] flex items-center justify-center text-white font-serif text-[16px]">
                    {rv.author?.[0] ?? '?'}
                  </div>
                  <div>
                    <div className="flex gap-2.5 items-center text-[13px] flex-wrap">
                      <span className="font-semibold text-foreground">{rv.author}</span>
                      {rv.rating != null && <Stars value={rv.rating} size={12} />}
                      <span className="text-muted-foreground">{rv.date}</span>
                    </div>
                    <div className="text-[14px] leading-[1.55] text-[var(--foreground-2)] mt-1">{rv.body}</div>
                  </div>
                </div>
              ))}
            </EditorialDivider>
          </div>

          <aside className="md:sticky md:top-[80px] self-start">
            <div className="bg-card border border-border rounded-xl p-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[var(--primary-dark)] to-[var(--primary-deep)] flex items-center justify-center text-white font-serif text-[18px] flex-shrink-0">
                  {(spot.ownerName?.[0] ?? '?').toUpperCase()}
                </div>
                <div>
                  <div className="font-serif text-[17px]">{spot.ownerName ?? t('spot.ownerName')}</div>
                  <div className="text-[12px] text-muted-foreground mt-0.5">{t('spot.ownerSub')}</div>
                </div>
              </div>

              <Sheet open={ownerOpen} onOpenChange={setOwnerOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" className="w-full mt-3.5 h-10 text-[13px]" onClick={openOwnerProfile}>
                    {t('spot.ownerProfile')}
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="overflow-y-auto">
                  <SheetHeader><SheetTitle>{t('spot.ownerProfile')}</SheetTitle></SheetHeader>
                  {ownerData ? (
                    <div className="px-4 pb-6 pt-2">
                      <div className="flex items-center gap-3.5 mb-5">
                        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[var(--primary-dark)] to-[var(--primary-deep)] flex items-center justify-center text-white font-serif text-[24px] flex-shrink-0">
                          {(ownerData.name?.[0] ?? '?').toUpperCase()}
                        </div>
                        <div>
                          <div className="font-serif text-[20px]">{ownerData.name}</div>
                          {ownerData.rating ? (
                            <div className="flex items-center gap-1.5 text-[13px] mt-1">
                              <Stars value={ownerData.rating} size={13} />
                              <span>{ownerData.rating}</span>
                              <span className="text-muted-foreground">· {ownerData.reviewsCount ?? 0} {t('spot.reviews')}</span>
                            </div>
                          ) : (
                            <div className="text-[12px] text-muted-foreground mt-1">{t('spot.newOwner')}</div>
                          )}
                        </div>
                      </div>

                      {ownerData.bio && (
                        <p className="text-[14px] leading-[1.6] text-[var(--foreground-2)] mb-5">{ownerData.bio}</p>
                      )}

                      <div className="grid grid-cols-2 gap-3 mb-5">
                        <ProfileStat value={String(ownerData.spotsCount ?? 0)} label={t('spot.profile.spots')} />
                        <ProfileStat value={String(ownerData.completedBookings ?? 0)} label={t('spot.profile.completed')} />
                        {ownerData.responseRate != null && (
                          <ProfileStat value={`${ownerData.responseRate}%`} label={t('spot.profile.responseRate')} />
                        )}
                        {ownerData.responseTimeMins != null && (
                          <ProfileStat value={`~${ownerData.responseTimeMins} ${t('spot.profile.min')}`} label={t('spot.profile.responseTime')} />
                        )}
                      </div>

                      <div className="space-y-2.5 text-[14px] border-t border-border pt-4">
                        {ownerData.memberSince && (
                          <div className="flex items-center gap-2.5 text-[var(--foreground-2)]">
                            <Clock className="w-4 h-4 text-muted-foreground" />
                            <span className="text-muted-foreground">{t('spot.profile.memberSince')}:</span>
                            <span>{ownerData.memberSince}</span>
                          </div>
                        )}
                        {ownerData.phone && (
                          <div className="flex items-center gap-2.5 text-[var(--foreground-2)]">
                            <Phone className="w-4 h-4 text-muted-foreground" />
                            <a href={`tel:${ownerData.phone}`} className="hover:text-foreground">{ownerData.phone}</a>
                          </div>
                        )}
                        <div className="flex items-center gap-2.5 text-[var(--foreground-2)]">
                          <CheckCircle2 className="w-4 h-4 text-[var(--primary-dark)]" />
                          <span>{t('spot.profile.verified')}</span>
                        </div>
                        <div className="flex items-center gap-2.5 text-[var(--foreground-2)]">
                          <MapPin className="w-4 h-4 text-muted-foreground" />
                          <span>Астана, Казахстан</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="px-4 pb-6 pt-2 text-[13px] text-muted-foreground">{t('common.loading')}</div>
                  )}
                </SheetContent>
              </Sheet>

              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="outline" className="w-full mt-2 h-10 text-[13px]">{t('spot.ownerContact')}</Button>
                </SheetTrigger>
                <SheetContent side="right">
                  <SheetHeader><SheetTitle>{t('spot.contactOwner')}</SheetTitle></SheetHeader>
                  <div className="px-4 pb-6 pt-2 space-y-4">
                    {sent ? (
                      <p className="text-[14px] text-[var(--primary-dark)]">{t('spot.messageSentReply')}</p>
                    ) : (
                      <>
                        <p className="text-[13px] text-muted-foreground">{spot.ownerName ?? t('spot.ownerName')}</p>
                        <textarea
                          value={contactMsg}
                          onChange={(e) => setContactMsg(e.target.value)}
                          placeholder={t('spot.messagePlaceholder')}
                          rows={5}
                          className="w-full rounded-lg border border-border bg-card p-3 text-[14px] resize-none outline-none focus:border-[var(--primary)]"
                        />
                        <Button className="w-full" onClick={handleSendMessage} disabled={sending || !contactMsg.trim()}>
                          {sending ? t('common.loading') : t('spot.send')}
                        </Button>
                      </>
                    )}
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </aside>
        </section>
      </FadeIn>
    </div>
  );
}

function ProfileStat({ value, label }: { value: string; label: string }) {
  return (
    <div className="bg-[var(--background-muted)] rounded-lg p-3">
      <div className="font-serif text-[20px] leading-none">{value}</div>
      <div className="text-[11px] text-muted-foreground mt-1.5">{label}</div>
    </div>
  );
}
