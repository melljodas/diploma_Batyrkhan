import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { MapPin, ShieldCheck, Clock, Star } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Eyebrow, SerifTitle } from '../components/editorial';
import { FadeIn } from '../components/motion';

const HERO_IMAGE =
  'https://commons.wikimedia.org/wiki/Special:FilePath/210719%20View%20from%20Palace%20of%20Peace%20and%20Reconciliation%20to%20Skyline.jpg?width=1200';

function LanguageSwitcher() {
  const { i18n } = useTranslation();
  const langs = ['ru', 'en', 'kk'] as const;
  return (
    <div className="inline-flex p-1 gap-0.5 bg-[var(--background-muted)] rounded-lg text-[11px] font-semibold tracking-[0.04em] text-muted-foreground">
      {langs.map((l) => (
        <button
          key={l}
          onClick={() => { i18n.changeLanguage(l); localStorage.setItem('parkspace_lang', l); }}
          className={`px-2 py-1 rounded-md transition-colors ${i18n.language === l ? 'bg-card text-foreground shadow-sm' : ''}`}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

export function Welcome() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const features = [
    { icon: MapPin, title: t('welcome.feat.location.title'), text: t('welcome.feat.location.text') },
    { icon: ShieldCheck, title: t('welcome.feat.secure.title'), text: t('welcome.feat.secure.text') },
    { icon: Clock, title: t('welcome.feat.fast.title'), text: t('welcome.feat.fast.text') },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="max-w-7xl w-full mx-auto px-6 md:px-8 py-5 flex items-center">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[var(--primary)] flex items-center justify-center text-white font-serif font-semibold">P</div>
          <span className="font-serif text-[20px] font-medium">ParkSpace</span>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <LanguageSwitcher />
          <Button variant="outline" className="h-9 hidden sm:inline-flex" onClick={() => navigate('/auth?mode=login')}>
            {t('welcome.signIn')}
          </Button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 md:px-8 grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-10 lg:gap-14 items-center py-10 lg:py-16">
        <FadeIn className="order-2 lg:order-1">
          <Eyebrow className="mb-4">{t('welcome.eyebrow')}</Eyebrow>
          <SerifTitle as="h1" className="text-[40px] md:text-[54px] leading-[1.04] mb-5">
            {t('welcome.title')}
          </SerifTitle>
          <p className="text-[16px] md:text-[17px] leading-[1.6] text-[var(--foreground-2)] max-w-[460px] mb-8">
            {t('welcome.lede')}
          </p>

          <div className="flex flex-col sm:flex-row gap-3 max-w-[420px]">
            <Button className="h-12 flex-1 text-[15px]" onClick={() => navigate('/auth?mode=signup')}>
              {t('welcome.getStarted')}
            </Button>
            <Button variant="outline" className="h-12 flex-1 text-[15px]" onClick={() => navigate('/auth?mode=login')}>
              {t('welcome.signIn')}
            </Button>
          </div>

          <div className="mt-10 grid grid-cols-3 gap-4 max-w-[460px]">
            <Stat value="100+" label={t('welcome.stats.spots')} />
            <Stat value="4.8" label={t('welcome.stats.rating')} icon />
            <Stat value="2 мин" label={t('welcome.stats.booking')} />
          </div>
        </FadeIn>

        <FadeIn delay={0.1} className="order-1 lg:order-2">
          <div className="relative">
            <div className="aspect-[4/5] sm:aspect-[5/4] lg:aspect-[4/5] rounded-2xl overflow-hidden border border-border shadow-[0_24px_60px_rgba(58,57,53,0.12)]">
              <img src={HERO_IMAGE} alt="Astana" className="w-full h-full object-cover" />
            </div>
            <div className="absolute -bottom-4 -left-4 bg-card border border-border rounded-xl p-3.5 shadow-lg hidden sm:flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[var(--primary)]/12 flex items-center justify-center">
                <Star className="w-4 h-4 fill-[var(--primary-dark)] text-[var(--primary-dark)]" />
              </div>
              <div>
                <div className="font-serif text-[16px] leading-none">4.8 / 5</div>
                <div className="text-[11px] text-muted-foreground mt-1">{t('welcome.stats.rating')}</div>
              </div>
            </div>
          </div>
        </FadeIn>
      </main>

      <section className="border-t border-border">
        <div className="max-w-7xl w-full mx-auto px-6 md:px-8 py-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <FadeIn key={i} delay={0.05 * i} className="flex gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-[var(--background-muted)] flex items-center justify-center flex-shrink-0">
                <f.icon className="w-5 h-5 text-[var(--primary-dark)]" />
              </div>
              <div>
                <div className="font-serif text-[16px] mb-1">{f.title}</div>
                <div className="text-[13px] leading-[1.5] text-muted-foreground">{f.text}</div>
              </div>
            </FadeIn>
          ))}
        </div>
      </section>
    </div>
  );
}

function Stat({ value, label, icon }: { value: string; label: string; icon?: boolean }) {
  return (
    <div>
      <div className="font-serif text-[26px] leading-none flex items-center gap-1">
        {icon && <Star className="w-4 h-4 text-[var(--primary-dark)]" />}
        {value}
      </div>
      <div className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground mt-1.5">{label}</div>
    </div>
  );
}
