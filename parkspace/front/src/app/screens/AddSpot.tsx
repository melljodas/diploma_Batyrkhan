import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { Button } from '../components/ui/button';
import { Eyebrow, SerifTitle, EditorialDivider } from '../components/editorial';
import { FadeIn } from '../components/motion';
import { api } from '../services/auth';

const SPOT_TYPES = ['Крытая', 'Открытая', 'Подземная', 'С навесом', 'С охраной'];

// Реальные фото Астаны по умолчанию, чтобы новое объявление не было пустым.
const DEFAULT_IMAGES = [
  'https://commons.wikimedia.org/wiki/Special:FilePath/SaraishykDistrictAstana.jpg?width=1000',
  'https://images.unsplash.com/photo-1506521781263-d8422e82f27a?w=1000&h=700&fit=crop',
];

export function AddSpot() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [form, setForm] = useState({
    address: '',
    lat: 51.139,
    lng: 71.41,
    pricePerHour: 350,
    description: '',
    type: SPOT_TYPES[0],
  });

  function set<K extends keyof typeof form>(k: K, v: typeof form[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const isOpen = form.type === 'Открытая' || form.type === 'С навесом';
    try {
      await api.post('/api/spots', {
        address: form.address,
        lat: form.lat,
        lng: form.lng,
        pricePerHour: form.pricePerHour,
        description: form.description,
        rules: [],
        images: DEFAULT_IMAGES,
        availability: [],
        features: {
          type: form.type,
          height: isOpen ? 'Без ограничений' : '2.0 м',
          security: form.type === 'С охраной' ? 'Охрана 24/7' : 'Видеонаблюдение',
          entry: 'По коду',
        },
      });
      navigate('/owner/dashboard');
    } catch {}
  }

  return (
    <div className="min-h-screen bg-background pb-32">
      <FadeIn>
        <header className="max-w-7xl mx-auto px-8 pt-9 pb-6 border-b border-border">
          <Eyebrow className="mb-2">{t('addSpot.eyebrow')}</Eyebrow>
          <SerifTitle as="h1" className="text-[36px] leading-[1.1]">{t('addSpot.title')}</SerifTitle>
        </header>
      </FadeIn>

      <form onSubmit={submit} className="max-w-7xl mx-auto px-8 grid grid-cols-1 md:grid-cols-[3fr_2fr] gap-10 pt-8">
        <div className="space-y-2">
          <Section title={t('addSpot.section.address')}>
            <Label className="text-[13px]">{t('addSpot.field.address')}</Label>
            <Input value={form.address} onChange={(e) => set('address', e.target.value)} className="mt-1.5" />
            <div className="grid grid-cols-2 gap-3 mt-3">
              <div>
                <Label className="text-[13px]">{t('addSpot.field.lat')}</Label>
                <Input type="number" step="0.0001" value={form.lat} onChange={(e) => set('lat', Number(e.target.value))} className="mt-1.5" />
              </div>
              <div>
                <Label className="text-[13px]">{t('addSpot.field.lng')}</Label>
                <Input type="number" step="0.0001" value={form.lng} onChange={(e) => set('lng', Number(e.target.value))} className="mt-1.5" />
              </div>
            </div>
          </Section>

          <Section title={t('addSpot.section.price')}>
            <Label className="text-[13px]">{t('addSpot.field.pricePerHour')}</Label>
            <Input type="number" min={50} step={50} value={form.pricePerHour} onChange={(e) => set('pricePerHour', Number(e.target.value))} className="mt-1.5" />
            <Label className="text-[13px] mt-4 block">{t('addSpot.field.type')}</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {SPOT_TYPES.map((tp) => (
                <button
                  key={tp}
                  type="button"
                  onClick={() => set('type', tp)}
                  className={`px-3 py-1.5 rounded-lg text-[13px] border transition-colors ${form.type === tp ? 'bg-[var(--primary)] text-white border-[var(--primary)]' : 'bg-card border-border text-[var(--foreground-2)] hover:border-[var(--primary-line)]'}`}
                >
                  {tp}
                </button>
              ))}
            </div>
          </Section>

          <Section title={t('addSpot.section.description')}>
            <Label className="text-[13px]">{t('addSpot.field.description')}</Label>
            <Textarea rows={5} value={form.description} onChange={(e) => set('description', e.target.value)} className="mt-1.5" />
          </Section>
        </div>

        <aside className="md:sticky md:top-6 self-start">
          <div className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground mb-2.5">{t('addSpot.preview')}</div>
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="aspect-[4/3] bg-gradient-to-br from-[var(--primary-line)] to-[var(--primary)]" />
            <div className="p-4">
              <div className="font-serif text-[17px]">{form.address || t('addSpot.previewAddress')}</div>
              <div className="text-[12px] text-muted-foreground mt-1">Astana</div>
              <div className="mt-3 pt-3 border-t border-border flex justify-between items-baseline">
                <div className="font-serif text-[18px]">
                  {form.pricePerHour}<span className="font-sans text-[12px] text-muted-foreground ml-1">{t('home.perHour')}</span>
                </div>
                <span className="text-[12px] text-[var(--foreground-2)]">{t('home.bookNow')} →</span>
              </div>
            </div>
          </div>
        </aside>

        <div className="fixed bottom-0 left-0 right-0 border-t border-border bg-card/95 backdrop-blur z-30">
          <div className="max-w-7xl mx-auto px-8 py-4 flex justify-end gap-3">
            <Button type="button" variant="outline" className="h-11" onClick={() => navigate(-1)}>{t('addSpot.cancel')}</Button>
            <Button type="submit" className="h-11">{t('addSpot.publish')}</Button>
          </div>
        </div>
      </form>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <EditorialDivider>
      <SerifTitle as="h2" className="text-[20px] mb-3.5">{title}</SerifTitle>
      <div>{children}</div>
    </EditorialDivider>
  );
}
