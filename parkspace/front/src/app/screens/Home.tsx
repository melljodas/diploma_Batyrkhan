import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Search, List as ListIcon, MapPin as PinIcon, Moon, Sun, ChevronRight } from 'lucide-react';
import { useTheme } from '../components/ThemeProvider';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '../components/ui/sheet';
import { Slider } from '../components/ui/slider';
import { Label } from '../components/ui/label';
import { Eyebrow, SerifTitle, StatGroup, PillFilter } from '../components/editorial';
import { FadeIn, MotionGrid } from '../components/motion';
import { createSagePin } from '../components/map';
import { ProfileMenu } from '../components/ProfileMenu';
import { api } from '../services/auth';
import { useAuth } from '../context/AuthContext';
import { type ParkingSpot } from '../data/mockData';

const ASTANA_CENTER: [number, number] = [51.1393, 71.41];

function LanguageSwitcher() {
  const { i18n } = useTranslation();
  const langs = ['ru', 'en', 'kk'] as const;
  return (
    <div className="inline-flex p-1 gap-0.5 bg-[var(--background-muted)] rounded-lg text-[11px] font-semibold tracking-[0.04em] text-muted-foreground">
      {langs.map((l) => (
        <button key={l}
          onClick={() => { i18n.changeLanguage(l); localStorage.setItem('parkspace_lang', l); }}
          className={`px-2 py-1 rounded-md transition-colors ${i18n.language === l ? 'bg-card text-foreground shadow-sm' : ''}`}
        >{l.toUpperCase()}</button>
      ))}
    </div>
  );
}

const FILTERS = ['availableNow', 'underBudget', 'walkingDistance', 'covered', 'guarded', 'longTerm'] as const;
type FilterKey = (typeof FILTERS)[number];

export function Home() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { theme, toggle } = useTheme();
  const { user } = useAuth();
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [searchQuery, setSearchQuery] = useState('');
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 900]);
  const [activeFilters, setActiveFilters] = useState<Set<FilterKey>>(new Set(['availableNow']));
  const [spots, setSpots] = useState<ParkingSpot[]>([]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    api.get<ParkingSpot[]>('/api/spots', { signal: controller.signal })
      .then((r) => setSpots(Array.isArray(r.data) ? r.data.slice(0, 10) : []))
      .catch((err: unknown) => { if ((err as { code?: string })?.code !== 'ERR_CANCELED') setSpots([]); });
    return () => controller.abort();
  }, []);

  const filteredSpots = spots.filter((spot) => {
    const q = searchQuery.toLowerCase();
    if (q && !spot.address.toLowerCase().includes(q) && !spot.description.toLowerCase().includes(q)) return false;
    if (spot.pricePerHour < priceRange[0] || spot.pricePerHour > priceRange[1]) return false;
    if (activeFilters.has('underBudget') && spot.pricePerHour > 300) return false;
    if (activeFilters.has('covered') && !/Крыт|Подзем|навес/i.test(spot.address)) return false;
    return true;
  });

  const spotIcons = useMemo(
    () => new Map<string, L.DivIcon>(
      filteredSpots.map((s) => [
        s.id,
        createSagePin({
          price: s.pricePerHour,
          unit: t('home.perHour'),
          selected: hoveredId === s.id,
          variant: 'filled',
        }),
      ])
    ),
    [filteredSpots, hoveredId, t]
  );

  function toggleFilter(k: FilterKey) {
    const next = new Set(activeFilters);
    if (next.has(k)) next.delete(k);
    else next.add(k);
    setActiveFilters(next);
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 backdrop-blur-xl bg-background/75 supports-[backdrop-filter]:bg-background/65 border-b border-border">
        <div className="max-w-7xl mx-auto px-8 py-4 flex items-center gap-7">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-[var(--primary)] flex items-center justify-center text-white font-serif text-[13px] font-semibold">P</div>
            <span className="font-serif text-[19px] font-medium">ParkSpace</span>
          </div>
          <nav className="flex gap-6 text-[14px] text-[var(--foreground-2)]">
            <span className="border-b border-[var(--primary)] text-foreground py-1.5">{t('home.nav.find')}</span>
            <button onClick={() => navigate('/bookings')} className="hover:text-foreground py-1.5">{t('home.nav.myBookings')}</button>
            <button onClick={() => navigate('/owner/dashboard')} className="hover:text-foreground py-1.5">{t('home.nav.lease')}</button>
            {user?.isAdmin && (
              <button onClick={() => navigate('/admin')} className="hover:text-foreground py-1.5 text-[var(--primary-dark)] font-semibold">Admin</button>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <LanguageSwitcher />
            <div className="w-px h-5 bg-border" />
            <Button variant="ghost" size="icon" onClick={toggle} className="h-8 w-8">
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
            <ProfileMenu />
          </div>
        </div>
      </header>

      <FadeIn>
        <section className="max-w-7xl mx-auto px-8 pt-14 pb-9 grid grid-cols-1 md:grid-cols-[1.4fr_1fr] gap-10 items-end">
          <div>
            <Eyebrow className="mb-3.5">Astana · {spots.length} {t('home.spotsOnline')}</Eyebrow>
            <SerifTitle as="h1" className="text-[48px] leading-[1.05] max-w-[540px] mb-4">
              {t('home.hero.title')}
            </SerifTitle>
            <p className="text-[16px] leading-[1.55] text-[var(--foreground-2)] max-w-[440px]">
              {t('home.hero.lede')}
            </p>
          </div>
          <StatGroup stats={[
            { value: String(spots.length), label: t('home.stats.spots') },
            { value: '4.8', label: t('home.stats.avgRating') },
            { value: '2 min', label: t('home.stats.avgBooking') },
          ]} />
        </section>
      </FadeIn>

      <section className="max-w-7xl mx-auto px-8 pb-7 space-y-4">
        <div className="flex gap-2.5">
          <div className="flex-1 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('home.searchPlaceholder')}
              className="pl-10 h-12 rounded-xl border-border bg-card" />
          </div>
          <Button variant="outline" size="icon"
            onClick={() => setViewMode(viewMode === 'map' ? 'list' : 'map')}
            className="h-12 w-12 rounded-xl">
            {viewMode === 'map' ? <ListIcon className="w-4 h-4" /> : <PinIcon className="w-4 h-4" />}
          </Button>
        </div>
        <div className="flex gap-2 flex-wrap">
          {FILTERS.map((k) => (
            <PillFilter key={k} active={activeFilters.has(k)} onClick={() => toggleFilter(k)}>
              {t(`home.filters.${k}`)}
            </PillFilter>
          ))}
          <Sheet>
            <SheetTrigger asChild>
              <PillFilter className="ml-auto">⊕ {t('home.filters.more')}</PillFilter>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader><SheetTitle>{t('home.filters.title')}</SheetTitle></SheetHeader>
              <div className="px-4 pb-6 pt-2 space-y-6">
                <div className="space-y-3">
                  <Label>{t('home.priceRange')}: {priceRange[0]}–{priceRange[1]}</Label>
                  <Slider min={0} max={900} step={50} value={priceRange} onValueChange={(v: number[]) => setPriceRange([v[0], v[1]])} />
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-8 pb-12 grid grid-cols-1 md:grid-cols-[1.4fr_1fr] gap-7">
        <div>
          <div className="flex items-baseline justify-between mb-4">
            <SerifTitle as="h2" className="text-[22px]">{t('home.curated')}</SerifTitle>
            <span className="text-[12px] text-muted-foreground">{filteredSpots.length} {t('home.places')}</span>
          </div>

          {viewMode === 'list' ? (
            <MotionGrid className="space-y-3" stagger={0.03}>
              {filteredSpots.map((s) => (
                <ListRow key={s.id} spot={s} t={t} onClick={() => navigate(`/spot/${s.id}`)} />
              ))}
            </MotionGrid>
          ) : (
            <MotionGrid className="grid grid-cols-1 md:grid-cols-2 gap-4" stagger={0.04}>
              {filteredSpots.map((s) => (
                <SpotCard key={s.id} spot={s} t={t}
                  onClick={() => navigate(`/spot/${s.id}`)}
                  onHover={() => setHoveredId(s.id)}
                  onLeave={() => setHoveredId(null)} />
              ))}
            </MotionGrid>
          )}
        </div>

        {viewMode === 'map' && (
          <div className="hidden md:block">
            <div className="flex items-baseline justify-between mb-4">
              <SerifTitle as="h2" className="text-[22px]">{t('home.onMap')}</SerifTitle>
            </div>
            <div className="sticky top-[88px]">
              <div className="h-[540px] rounded-2xl overflow-hidden border border-border relative">
                <MapContainer center={ASTANA_CENTER} zoom={12} className="w-full h-full" scrollWheelZoom>
                  <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  {filteredSpots.map((s) => {
                    const icon = spotIcons.get(s.id);
                    if (!icon) return null;
                    return (
                      <Marker key={s.id} position={[s.lat, s.lng]} icon={icon}
                        eventHandlers={{ click: () => navigate(`/spot/${s.id}`) }} />
                    );
                  })}
                </MapContainer>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function SpotCard({ spot, t, onClick, onHover, onLeave }: {
  spot: ParkingSpot;
  t: (k: string) => string;
  onClick: () => void;
  onHover: () => void;
  onLeave: () => void;
}) {
  return (
    <div
      onClick={onClick}
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onClick()}
      className="group bg-card border border-border rounded-xl overflow-hidden cursor-pointer transition-all duration-[350ms] hover:-translate-y-1 hover:border-[var(--primary-line)] hover:shadow-[0_16px_40px_rgba(58,57,53,0.08)]"
    >
      <div className="aspect-[4/3] relative overflow-hidden">
        <img src={spot.images[0]} alt={spot.address}
          className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-[600ms]" />
        <span className="absolute top-3 left-3 bg-white/90 backdrop-blur text-[var(--primary-deep)] uppercase tracking-[0.12em] text-[10px] font-semibold px-2.5 py-1 rounded-full">
          {t('home.availableNowBadge')}
        </span>
      </div>
      <div className="p-4 pt-3.5">
        <div className="font-serif text-[18px] leading-[1.25] mb-1">{spot.address}</div>
        <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
          <span>{spot.distance}</span>
          <span className="w-[3px] h-[3px] rounded-full bg-muted-foreground" />
          <span>★ {spot.rating}</span>
        </div>
        <div className="mt-3.5 pt-3.5 border-t border-border flex items-baseline justify-between">
          <div className="font-serif text-[19px]">
            {spot.pricePerHour}<span className="font-sans text-[12px] text-muted-foreground ml-1">{t('home.perHour')}</span>
          </div>
          <span className="text-[12px] text-[var(--foreground-2)]">{t('home.bookNow')} <ChevronRight className="w-3 h-3 inline" /></span>
        </div>
      </div>
    </div>
  );
}

function ListRow({ spot, t, onClick }: { spot: ParkingSpot; t: (k: string) => string; onClick: () => void }) {
  return (
    <div onClick={onClick} role="button" tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onClick()}
      className="group bg-card border border-border rounded-xl p-4 flex gap-4 cursor-pointer transition-all hover:border-[var(--primary-line)] hover:shadow-[0_8px_24px_rgba(58,57,53,0.06)]">
      <div className="w-28 h-24 rounded-lg overflow-hidden flex-shrink-0">
        <img src={spot.images[0]} alt={spot.address} className="w-full h-full object-cover" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-serif text-[17px] leading-[1.25] mb-1">{spot.address}</div>
        <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground mb-3">
          <span>{spot.distance}</span>
          <span className="w-[3px] h-[3px] rounded-full bg-muted-foreground" />
          <span>★ {spot.rating}</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="font-serif text-[18px]">
            {spot.pricePerHour}<span className="font-sans text-[12px] text-muted-foreground ml-1">{t('home.perHour')}</span>
          </div>
          <span className="text-[12px] text-[var(--foreground-2)]">{t('home.bookNow')} <ChevronRight className="w-3 h-3 inline" /></span>
        </div>
      </div>
    </div>
  );
}
