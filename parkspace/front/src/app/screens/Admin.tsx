import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { Trash2, Shield, ShieldOff, Pencil, Check, X } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Eyebrow, SerifTitle } from '../components/editorial';
import { FadeIn, MotionGrid } from '../components/motion';
import { api } from '../services/auth';

interface AdminStats {
  users: number; owners: number; admins: number;
  spots: number; activeSpots: number;
  bookings: number; completed: number; confirmed: number; cancelled: number;
}

interface AdminUser {
  id: string; name: string; email: string;
  isOwner: boolean; isAdmin: boolean; createdAt?: string;
}

interface AdminSpot {
  id: string; address: string; pricePerHour: number; isActive: boolean;
  ownerId?: { id?: string; _id?: string; name?: string; email?: string } | string;
}

interface AdminBooking {
  id: string; date: string; timeStart: string; timeEnd: string;
  totalPrice: number; status: 'confirmed' | 'completed' | 'cancelled';
  spotId?: { address?: string } | string;
  userId?: { name?: string; email?: string } | string;
}

type Tab = 'users' | 'spots' | 'bookings';

export function Admin() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('users');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [spots, setSpots] = useState<AdminSpot[]>([]);
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [search, setSearch] = useState('');

  const loadStats = useCallback(() => {
    api.get<AdminStats>('/api/admin/stats').then((r) => setStats(r.data)).catch(() => {});
  }, []);

  const loadUsers = useCallback(() => {
    api.get<AdminUser[]>('/api/admin/users').then((r) => setUsers(r.data)).catch(() => {});
  }, []);

  const loadSpots = useCallback(() => {
    api.get<AdminSpot[]>('/api/admin/spots').then((r) => setSpots(r.data)).catch(() => {});
  }, []);

  const loadBookings = useCallback(() => {
    api.get<AdminBooking[]>('/api/admin/bookings').then((r) => setBookings(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    loadStats();
    loadUsers();
    loadSpots();
    loadBookings();
  }, [loadStats, loadUsers, loadSpots, loadBookings]);

  const filteredUsers = users.filter((u) =>
    !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase())
  );
  const filteredSpots = spots.filter((s) => !search || s.address.toLowerCase().includes(search.toLowerCase()));
  const filteredBookings = bookings.filter((b) => {
    if (!search) return true;
    const addr = typeof b.spotId === 'object' ? (b.spotId?.address ?? '') : '';
    const usr = typeof b.userId === 'object' ? (b.userId?.email ?? '') : '';
    return addr.toLowerCase().includes(search.toLowerCase()) || usr.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="min-h-screen bg-background">
      <FadeIn>
        <header className="max-w-7xl mx-auto px-8 pt-9 pb-6 border-b border-border flex items-end justify-between gap-6">
          <div>
            <Eyebrow className="mb-2">Admin · system overview</Eyebrow>
            <SerifTitle as="h1" className="text-[38px] leading-[1.1]">Панель администратора</SerifTitle>
            <div className="text-[14px] text-muted-foreground mt-2">
              Управление пользователями, парковками и бронированиями.
            </div>
          </div>
          <Button variant="outline" className="h-11" onClick={() => navigate('/home')}>
            ← К приложению
          </Button>
        </header>
      </FadeIn>

      {stats && (
        <MotionGrid className="max-w-7xl mx-auto px-8 mt-7 grid grid-cols-4 gap-4" stagger={0.04}>
          <MetricCard featured label="Пользователи" value={String(stats.users)} sub={`${stats.admins} админ · ${stats.owners} владельцев`} />
          <MetricCard label="Парковки" value={String(stats.spots)} sub={`${stats.activeSpots} активных`} />
          <MetricCard label="Бронирования" value={String(stats.bookings)} sub={`${stats.completed} завершённых`} />
          <MetricCard label="Подтверждено / отменено" value={`${stats.confirmed} / ${stats.cancelled}`} sub="в процессе и отменённые" />
        </MotionGrid>
      )}

      <div className="max-w-7xl mx-auto px-8 mt-7">
        <div className="flex items-center gap-6 border-b border-border text-[14px]">
          {(['users', 'spots', 'bookings'] as Tab[]).map((tk) => (
            <button
              key={tk}
              onClick={() => { setTab(tk); setSearch(''); }}
              className={`pb-3 -mb-px border-b-2 transition-colors ${tab === tk ? 'border-[var(--primary)] text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
            >
              {tk === 'users' ? 'Пользователи' : tk === 'spots' ? 'Парковки' : 'Бронирования'}
            </button>
          ))}
          <div className="ml-auto py-2">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск…"
              className="h-9 w-64 rounded-lg"
            />
          </div>
        </div>

        <div className="mt-6 pb-12">
          {tab === 'users' && (
            <UsersTable users={filteredUsers} onChange={() => { loadUsers(); loadStats(); }} />
          )}
          {tab === 'spots' && (
            <SpotsTable spots={filteredSpots} onChange={() => { loadSpots(); loadStats(); }} />
          )}
          {tab === 'bookings' && (
            <BookingsTable bookings={filteredBookings} onChange={() => { loadBookings(); loadStats(); }} />
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Users ---------------- */

function UsersTable({ users, onChange }: { users: AdminUser[]; onChange: () => void }) {
  async function toggleAdmin(u: AdminUser) {
    if (!confirm(u.isAdmin ? `Снять с ${u.email} права админа?` : `Сделать ${u.email} админом?`)) return;
    await api.patch(`/api/admin/users/${u.id}`, { isAdmin: !u.isAdmin });
    onChange();
  }
  async function toggleOwner(u: AdminUser) {
    await api.patch(`/api/admin/users/${u.id}`, { isOwner: !u.isOwner });
    onChange();
  }
  async function del(u: AdminUser) {
    if (!confirm(`Удалить пользователя ${u.email}? Связанные парковки и брони тоже будут удалены.`)) return;
    try {
      await api.delete(`/api/admin/users/${u.id}`);
      onChange();
    } catch (e: unknown) {
      alert((e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Не получилось');
    }
  }
  if (users.length === 0) return <div className="text-center text-muted-foreground py-12 text-[14px]">Пользователей не найдено</div>;
  return (
    <div className="space-y-2.5">
      {users.map((u) => (
        <div key={u.id} className="bg-card border border-border rounded-xl grid grid-cols-[44px_2fr_1fr_auto_auto] gap-4 items-center px-5 py-3.5">
          <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--primary-dark)]" />
          <div className="min-w-0">
            <div className="font-serif text-[16px] truncate">{u.name}</div>
            <div className="text-[12px] text-muted-foreground mt-0.5 truncate">{u.email}</div>
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {u.isAdmin && <span className="px-2 py-0.5 rounded-full text-[10px] uppercase tracking-[0.1em] font-semibold bg-[var(--primary-deep)] text-white">Admin</span>}
            {u.isOwner && <span className="px-2 py-0.5 rounded-full text-[10px] uppercase tracking-[0.1em] font-semibold bg-[var(--primary-soft)] text-[var(--primary-deep)] border border-[var(--primary-line)]">Owner</span>}
            {!u.isOwner && !u.isAdmin && <span className="px-2 py-0.5 rounded-full text-[10px] uppercase tracking-[0.1em] font-semibold bg-[var(--background-muted)] text-muted-foreground">User</span>}
          </div>
          <div className="flex gap-1">
            <Button variant="outline" size="sm" className="h-8 px-2.5 text-[12px]" onClick={() => toggleOwner(u)} title={u.isOwner ? 'Снять Owner' : 'Сделать Owner'}>
              {u.isOwner ? <ShieldOff className="w-3.5 h-3.5" /> : <Shield className="w-3.5 h-3.5" />}
              <span className="ml-1.5">{u.isOwner ? 'Снять owner' : 'Owner'}</span>
            </Button>
            <Button variant="outline" size="sm" className="h-8 px-2.5 text-[12px]" onClick={() => toggleAdmin(u)} title={u.isAdmin ? 'Снять Admin' : 'Сделать Admin'}>
              {u.isAdmin ? <ShieldOff className="w-3.5 h-3.5" /> : <Shield className="w-3.5 h-3.5" />}
              <span className="ml-1.5">{u.isAdmin ? 'Снять admin' : 'Admin'}</span>
            </Button>
          </div>
          <Button variant="outline" size="sm" className="h-8 px-2.5 text-[12px] text-[var(--destructive)] hover:bg-[var(--destructive)]/10" onClick={() => del(u)} title="Удалить">
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      ))}
    </div>
  );
}

/* ---------------- Spots ---------------- */

function SpotsTable({ spots, onChange }: { spots: AdminSpot[]; onChange: () => void }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ address: string; pricePerHour: number }>({ address: '', pricePerHour: 0 });

  async function toggleActive(s: AdminSpot) {
    await api.patch(`/api/admin/spots/${s.id}`, { isActive: !s.isActive });
    onChange();
  }
  async function saveEdit(id: string) {
    await api.patch(`/api/admin/spots/${id}`, draft);
    setEditing(null);
    onChange();
  }
  async function del(s: AdminSpot) {
    if (!confirm(`Удалить парковку «${s.address}»? Связанные брони тоже будут удалены.`)) return;
    await api.delete(`/api/admin/spots/${s.id}`);
    onChange();
  }

  if (spots.length === 0) return <div className="text-center text-muted-foreground py-12 text-[14px]">Парковок не найдено</div>;
  return (
    <div className="space-y-2.5">
      {spots.map((s) => {
        const owner = typeof s.ownerId === 'object' ? s.ownerId : null;
        const isEditing = editing === s.id;
        return (
          <div key={s.id} className="bg-card border border-border rounded-xl grid grid-cols-[2fr_1fr_1fr_auto] gap-4 items-center px-5 py-3.5">
            <div className="min-w-0">
              {isEditing ? (
                <Input value={draft.address} onChange={(e) => setDraft((d) => ({ ...d, address: e.target.value }))} className="h-8 text-[14px]" />
              ) : (
                <>
                  <div className="font-serif text-[16px] truncate">{s.address}</div>
                  <div className="text-[12px] text-muted-foreground mt-0.5 truncate">
                    {owner?.name ?? '—'} · {owner?.email ?? ''}
                  </div>
                </>
              )}
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground mb-1">Цена</div>
              {isEditing ? (
                <Input
                  type="number"
                  step={50}
                  value={draft.pricePerHour}
                  onChange={(e) => setDraft((d) => ({ ...d, pricePerHour: Number(e.target.value) }))}
                  className="h-8 w-24 text-[14px]"
                />
              ) : (
                <div className="font-serif text-[16px]">{s.pricePerHour} ₸/ч</div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => toggleActive(s)} className="flex items-center gap-2 text-[12px]">
                <span className={`inline-block w-8 h-4 rounded-full relative ${s.isActive ? 'bg-[var(--primary)]' : 'bg-border'}`}>
                  <span className={`absolute top-0.5 ${s.isActive ? 'right-0.5' : 'left-0.5'} w-3 h-3 bg-white rounded-full`} />
                </span>
                {s.isActive ? 'активна' : 'скрыта'}
              </button>
            </div>
            <div className="flex gap-1">
              {isEditing ? (
                <>
                  <Button variant="outline" size="sm" className="h-8 px-2.5" onClick={() => saveEdit(s.id)} title="Сохранить">
                    <Check className="w-3.5 h-3.5" />
                  </Button>
                  <Button variant="outline" size="sm" className="h-8 px-2.5" onClick={() => setEditing(null)} title="Отмена">
                    <X className="w-3.5 h-3.5" />
                  </Button>
                </>
              ) : (
                <Button variant="outline" size="sm" className="h-8 px-2.5" onClick={() => { setEditing(s.id); setDraft({ address: s.address, pricePerHour: s.pricePerHour }); }} title="Редактировать">
                  <Pencil className="w-3.5 h-3.5" />
                </Button>
              )}
              <Button variant="outline" size="sm" className="h-8 px-2.5 text-[var(--destructive)] hover:bg-[var(--destructive)]/10" onClick={() => del(s)} title="Удалить">
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ---------------- Bookings ---------------- */

function BookingsTable({ bookings, onChange }: { bookings: AdminBooking[]; onChange: () => void }) {
  async function setStatus(b: AdminBooking, status: AdminBooking['status']) {
    await api.patch(`/api/admin/bookings/${b.id}`, { status });
    onChange();
  }
  async function del(b: AdminBooking) {
    if (!confirm('Удалить бронирование?')) return;
    await api.delete(`/api/admin/bookings/${b.id}`);
    onChange();
  }
  if (bookings.length === 0) return <div className="text-center text-muted-foreground py-12 text-[14px]">Бронирований не найдено</div>;
  return (
    <div className="space-y-2.5">
      {bookings.map((b) => {
        const spot = typeof b.spotId === 'object' ? b.spotId : null;
        const user = typeof b.userId === 'object' ? b.userId : null;
        return (
          <div key={b.id} className="bg-card border border-border rounded-xl grid grid-cols-[2fr_1.2fr_1fr_auto_auto] gap-4 items-center px-5 py-3.5">
            <div className="min-w-0">
              <div className="font-serif text-[16px] truncate">{spot?.address ?? '—'}</div>
              <div className="text-[12px] text-muted-foreground mt-0.5 truncate">{user?.email ?? user?.name ?? '—'}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground mb-1">Дата · время</div>
              <div className="font-serif text-[15px]">{b.date} · {b.timeStart}–{b.timeEnd}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground mb-1">Сумма</div>
              <div className="font-serif text-[15px]">{b.totalPrice} ₸</div>
            </div>
            <select
              value={b.status}
              onChange={(e) => setStatus(b, e.target.value as AdminBooking['status'])}
              className="bg-card border border-border rounded-md px-2 py-1.5 text-[12px]"
            >
              <option value="confirmed">Подтверждено</option>
              <option value="completed">Завершено</option>
              <option value="cancelled">Отменено</option>
            </select>
            <Button variant="outline" size="sm" className="h-8 px-2.5 text-[var(--destructive)] hover:bg-[var(--destructive)]/10" onClick={() => del(b)} title="Удалить">
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        );
      })}
    </div>
  );
}

/* ---------------- shared ---------------- */

function MetricCard({ label, value, sub, featured }: { label: string; value: string; sub: string; featured?: boolean }) {
  return (
    <div className={`rounded-xl border p-5 ${featured ? 'bg-[var(--primary-deep)] border-[var(--primary-deep)] text-white' : 'bg-card border-border'}`}>
      <div className={`text-[10px] uppercase tracking-[0.14em] ${featured ? 'text-white/70' : 'text-muted-foreground'}`}>{label}</div>
      <div className={`font-serif text-[32px] mt-2.5 ${featured ? 'text-white' : ''}`}>{value}</div>
      <div className={`text-[12px] mt-1.5 ${featured ? 'text-white/75' : 'text-[var(--primary-dark)]'}`}>{sub}</div>
    </div>
  );
}
