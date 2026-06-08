import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Label } from '../components/ui/label';
import { Eyebrow, SerifTitle } from '../components/editorial';
import { FadeIn } from '../components/motion';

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

export function Login() {
  const { t } = useTranslation();
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState<'login' | 'signup'>(searchParams.get('mode') === 'signup' ? 'signup' : 'login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isOwner, setIsOwner] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    try {
      if (mode === 'login') await login(email, password);
      else await register(name, email, password, isOwner);
      navigate('/home');
    } catch (e: unknown) {
      const status = (e as { response?: { status?: number } })?.response?.status;
      if (mode === 'login') {
        setErr(status === 401 ? t('login.invalidCredentials') : t('login.error'));
      } else {
        setErr(status === 409 ? t('login.emailInUse') : t('login.error'));
      }
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-12 bg-background relative overflow-hidden">
      <div className="absolute inset-0 -z-10 opacity-40"
           style={{ background: 'radial-gradient(ellipse 800px 400px at 50% 30%, rgba(122,139,92,0.08), transparent 60%)' }} />

      <FadeIn className="w-full max-w-[420px]">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground mb-6 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />{t('login.back')}
        </button>
        <div className="flex flex-col items-center mb-8">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-9 h-9 rounded-lg bg-[var(--primary)] flex items-center justify-center text-white font-serif font-semibold">P</div>
            <span className="font-serif text-[22px] font-medium">ParkSpace</span>
          </div>
          <Eyebrow>{t('login.eyebrow')}</Eyebrow>
        </div>

        <div className="bg-card border border-border rounded-2xl p-8">
          <SerifTitle as="h1" className="text-[28px] mb-1">
            {mode === 'login' ? t('login.title') : t('login.signupTitle')}
          </SerifTitle>
          <p className="text-[14px] text-muted-foreground mb-7">
            {mode === 'login' ? t('login.subtitle') : t('login.signupSubtitle')}
          </p>

          <form onSubmit={submit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <Label htmlFor="name" className="text-[13px]">{t('login.name')}</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required className="mt-1.5" />
              </div>
            )}
            <div>
              <Label htmlFor="email" className="text-[13px]">{t('login.email')}</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="mt-1.5" />
            </div>
            <div>
              <Label htmlFor="password" className="text-[13px]">{t('login.password')}</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="mt-1.5" />
            </div>
            {mode === 'signup' && (
              <label className="flex items-center gap-2 text-[13px] text-[var(--foreground-2)] cursor-pointer">
                <input type="checkbox" checked={isOwner} onChange={(e) => setIsOwner(e.target.checked)} />
                {t('login.iAmOwner')}
              </label>
            )}

            {err && <div className="text-[13px] text-[var(--destructive)]">{err}</div>}

            <Button type="submit" className="w-full mt-2 h-11">
              {mode === 'login' ? t('login.submit') : t('login.submitSignup')}
            </Button>
          </form>

          <button
            type="button"
            onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
            className="mt-6 text-[13px] text-muted-foreground hover:text-foreground w-full"
          >
            {mode === 'login' ? t('login.toSignup') : t('login.toLogin')}
          </button>
        </div>

        <div className="mt-6 flex justify-center"><LanguageSwitcher /></div>
      </FadeIn>
    </div>
  );
}
