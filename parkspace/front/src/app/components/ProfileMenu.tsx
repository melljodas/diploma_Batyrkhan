import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { User as UserIcon, LogOut, Trash2, Mail, Calendar, ShieldCheck, Store } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from './ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from './ui/sheet';
import {
  AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader,
  AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from './ui/alert-dialog';
import { getMe, type MeProfile } from '../services/auth';

export function ProfileMenu() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, logout, deleteAccount } = useAuth();
  const [open, setOpen] = useState(false);
  const [me, setMe] = useState<MeProfile | null>(null);
  const [deleting, setDeleting] = useState(false);

  function handleOpen(o: boolean) {
    setOpen(o);
    if (o && !me) getMe().then(setMe).catch(() => {});
  }

  async function handleLogout() {
    setOpen(false);
    await logout();
    navigate('/');
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteAccount();
      navigate('/');
    } catch {
      setDeleting(false);
    }
  }

  if (!user) return null;

  const memberSince = me?.createdAt
    ? new Date(me.createdAt).toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' })
    : null;
  const initial = (user.name?.[0] ?? '?').toUpperCase();

  return (
    <Sheet open={open} onOpenChange={handleOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label={t('profile.title')}
          className="relative w-8 h-8 rounded-full overflow-hidden flex items-center justify-center bg-gradient-to-br from-[var(--primary)] to-[var(--primary-dark)] text-white ring-1 ring-border hover:ring-[var(--primary)] transition-shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
        >
          <UserIcon className="w-4 h-4" />
        </button>
      </SheetTrigger>

      <SheetContent side="right" className="overflow-y-auto">
        <SheetHeader><SheetTitle>{t('profile.title')}</SheetTitle></SheetHeader>

        <div className="px-4 pb-6 pt-2">
          <div className="flex items-center gap-3.5 mb-5">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--primary-dark)] flex items-center justify-center text-white font-serif text-[24px] flex-shrink-0">
              {initial}
            </div>
            <div className="min-w-0">
              <div className="font-serif text-[20px] truncate">{user.name}</div>
              <div className="flex gap-1.5 mt-1.5 flex-wrap">
                {user.isAdmin && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--primary-soft)] text-[var(--primary-deep)] border border-[var(--primary-line)]">
                    <ShieldCheck className="w-3 h-3" />{t('profile.role.admin')}
                  </span>
                )}
                {user.isOwner && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--background-muted)] text-[var(--foreground-2)] border border-border">
                    <Store className="w-3 h-3" />{t('profile.role.owner')}
                  </span>
                )}
                {!user.isOwner && !user.isAdmin && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--background-muted)] text-[var(--foreground-2)] border border-border">
                    <UserIcon className="w-3 h-3" />{t('profile.role.user')}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 text-[14px] border-t border-border pt-4">
            <div className="flex items-center gap-2.5 text-[var(--foreground-2)]">
              <Mail className="w-4 h-4 text-muted-foreground" />
              <span className="truncate">{user.email}</span>
            </div>
            {memberSince && (
              <div className="flex items-center gap-2.5 text-[var(--foreground-2)]">
                <Calendar className="w-4 h-4 text-muted-foreground" />
                <span className="text-muted-foreground">{t('profile.memberSince')}:</span>
                <span>{memberSince}</span>
              </div>
            )}
          </div>

          <div className="mt-7 space-y-2.5">
            <Button variant="outline" className="w-full h-11 justify-start gap-2.5" onClick={handleLogout}>
              <LogOut className="w-4 h-4" />{t('profile.logout')}
            </Button>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="w-full h-11 justify-start gap-2.5 text-[var(--destructive)] border-[var(--destructive)]/40 hover:bg-[var(--destructive)]/8 hover:border-[var(--destructive)]/60">
                  <Trash2 className="w-4 h-4" />{t('profile.delete')}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t('profile.deleteConfirmTitle')}</AlertDialogTitle>
                  <AlertDialogDescription>{t('profile.deleteConfirmText')}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={deleting}>{t('profile.deleteCancel')}</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={(e) => { e.preventDefault(); handleDelete(); }}
                    disabled={deleting}
                    className="bg-[var(--destructive)] text-white hover:bg-[var(--destructive)]/90"
                  >
                    {deleting ? t('common.loading') : t('profile.deleteConfirm')}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
