import { generateUsers, generateSpots, generateBookings, generateReviews } from '../seed/generators';

describe('seed generators', () => {
  it('generates 25 users with 8 owners', async () => {
    const users = await generateUsers();
    expect(users).toHaveLength(25);
    expect(users.filter((u) => u.isOwner)).toHaveLength(8);
    expect(users[0].email).toMatch(/@parkspace\.test$/);
  });

  it('generates 100 spots distributed among given owners', () => {
    const ownerIds = ['o1', 'o2', 'o3', 'o4', 'o5', 'o6', 'o7', 'o8'];
    const spots = generateSpots(ownerIds);
    expect(spots).toHaveLength(100);
    expect(spots.every((s) => s.lat > 51 && s.lat < 51.3)).toBe(true);
    expect(spots.every((s) => s.lng > 71.3 && s.lng < 71.55)).toBe(true);
    expect(spots.every((s) => s.pricePerHour >= 200 && s.pricePerHour <= 900)).toBe(true);
    expect(spots.every((s) => s.pricePerHour % 50 === 0)).toBe(true);
  });

  it('generates spots with features and both house and parking images', () => {
    const spots = generateSpots(['o1', 'o2']);
    expect(spots.every((s) => s.features && s.features.type.length > 0)).toBe(true);
    expect(spots.every((s) => s.features.security.length > 0)).toBe(true);
    expect(spots.every((s) => s.images.length >= 2)).toBe(true);
    // Должны быть и реальные фото Астаны (Wikimedia), и фото паркинга (Unsplash).
    expect(spots.every((s) => s.images.some((i) => i.includes('wikimedia.org')))).toBe(true);
    expect(spots.every((s) => s.images.some((i) => i.includes('unsplash.com')))).toBe(true);
  });

  it('gives owners a profile (bio, phone, response rate)', async () => {
    const users = await generateUsers();
    const owners = users.filter((u) => u.isOwner);
    expect(owners.every((o) => !!o.bio && !!o.phone)).toBe(true);
    expect(owners.every((o) => (o.responseRate ?? 0) >= 90 && (o.responseRate ?? 0) <= 99)).toBe(true);
    // Покупатели без профильных полей владельца.
    expect(users.filter((u) => !u.isOwner).every((u) => u.bio === undefined)).toBe(true);
  });

  it('generates reviews with aggregates (rating 1-5, count matches)', () => {
    const spotIds = Array.from({ length: 30 }, (_, i) => `s${i}`);
    const buyers = Array.from({ length: 10 }, (_, i) => ({ id: `b${i}`, name: `Buyer ${i}` }));
    const { reviews, aggregates } = generateReviews(spotIds, buyers);
    expect(reviews.every((r) => r.rating >= 1 && r.rating <= 5)).toBe(true);
    expect(reviews.every((r) => r.body.length > 0 && r.authorName.length > 0)).toBe(true);
    // Сумма reviewCount по агрегатам равна числу отзывов.
    const totalCount = Object.values(aggregates).reduce((s, a) => s + a.reviewCount, 0);
    expect(totalCount).toBe(reviews.length);
    // Средняя оценка в допустимом диапазоне для мест с отзывами.
    expect(Object.values(aggregates).every((a) => a.reviewCount === 0 || (a.rating >= 1 && a.rating <= 5))).toBe(true);
  });

  it('generates 300 bookings with mix of statuses', () => {
    const spotsWithPrice = Array.from({ length: 100 }, (_, i) => ({
      id: `s${i}`,
      pricePerHour: 300 + (i % 10) * 50,
    }));
    const buyerIds = Array.from({ length: 17 }, (_, i) => `b${i}`);
    const bookings = generateBookings(spotsWithPrice, buyerIds);
    expect(bookings).toHaveLength(300);
    const statuses = new Set(bookings.map((b) => b.status));
    expect(statuses.has('completed')).toBe(true);
    expect(statuses.has('confirmed')).toBe(true);
    expect(statuses.has('cancelled')).toBe(true);
    expect(bookings.every((b) => b.totalPrice > 0)).toBe(true);
  });
});
