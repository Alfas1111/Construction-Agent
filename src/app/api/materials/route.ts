import { NextRequest } from 'next/server';
import { getDb, uid } from '@/lib/db/sqlite';
import { getSessionFromCookies } from '@/lib/security/auth';
import { jsonError, jsonOk, requireAuthUser } from '@/lib/api/helpers';
import { quotationSchema } from '@/lib/security/validation';
import { forecastMaterialPrice } from '@/lib/engineering/analytics';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const city = searchParams.get('city') || 'Kochi';
  const db = getDb();
  const session = await getSessionFromCookies();

  const rows = db
    .prepare(
      `SELECT m.id AS material_id, m.code, m.name, m.category, m.unit,
              mp.current_price, mp.previous_price, mp.supplier_name, mp.source_type, mp.recorded_at, mp.city
       FROM materials m
       JOIN material_prices mp ON mp.material_id = m.id
       WHERE mp.city = ?
       ORDER BY m.category, m.name`
    )
    .all(city) as Array<{
    material_id: string;
    code: string;
    name: string;
    category: string;
    unit: string;
    current_price: number;
    previous_price: number;
    supplier_name: string;
    source_type: string;
    recorded_at: string;
    city: string;
  }>;

  const cities = db
    .prepare('SELECT DISTINCT city FROM material_prices ORDER BY city')
    .all() as Array<{ city: string }>;

  let userQuotations: Array<{
    id: string;
    material_code: string;
    material_name: string;
    supplier_name: string;
    city: string;
    quoted_price: number;
    unit: string;
    notes: string;
    created_at: string;
  }> = [];

  if (session) {
    userQuotations = db
      .prepare(
        `SELECT sq.id, m.code AS material_code, m.name AS material_name, sq.supplier_name, sq.city, sq.quoted_price, sq.unit, sq.notes, sq.created_at
         FROM supplier_quotations sq
         JOIN materials m ON m.id = sq.material_id
         WHERE sq.user_id = ?
         ORDER BY sq.created_at DESC LIMIT 30`
      )
      .all(session.userId) as typeof userQuotations;
  }

  // City comparison for primary materials
  const cityComparison = db
    .prepare(
      `SELECT mp.city, m.code, mp.current_price
       FROM material_prices mp JOIN materials m ON m.id = mp.material_id
       WHERE m.code IN ('CEMENT_OPC53', 'TMT_STEEL', 'M_SAND', 'READY_MIX_M25')`
    )
    .all() as Array<{ city: string; code: string; current_price: number }>;

  const comparisonMap = new Map<string, Record<string, number | string>>();
  for (const r of cityComparison) {
    if (!comparisonMap.has(r.city)) {
      comparisonMap.set(r.city, { city: r.city });
    }
    comparisonMap.get(r.city)![r.code] = r.current_price;
  }

  const enriched = rows.map((r) => {
    const diff = r.current_price - r.previous_price;
    const pctChange = r.previous_price > 0 ? Math.round((diff / r.previous_price) * 10000) / 100 : 0;
    const trend = pctChange > 0.2 ? 'UP' : pctChange < -0.2 ? 'DOWN' : 'STABLE';
    // Build synthetic 6-step series anchored to current & previous price for chart visualization
    const series = [
      { date: 'Jul', price: Math.round(r.previous_price * 0.96 * 100) / 100 },
      { date: 'Aug', price: Math.round(r.previous_price * 0.975 * 100) / 100 },
      { date: 'Sep', price: Math.round(r.previous_price * 0.985 * 100) / 100 },
      { date: 'Oct', price: r.previous_price },
      { date: 'Nov', price: Math.round(((r.previous_price + r.current_price) / 2) * 100) / 100 },
      { date: 'Dec', price: r.current_price },
    ];
    const forecast = forecastMaterialPrice(r.name, series);
    return {
      ...r,
      pctChange,
      trend,
      historySeries: series,
      forecast,
    };
  });

  return jsonOk({
    city,
    availableCities: cities.map((c) => c.city),
    externalFeedConfigured: Boolean(process.env.MARKET_PRICE_API_URL),
    materials: enriched,
    cityComparison: Array.from(comparisonMap.values()),
    userQuotations,
  });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError('Invalid JSON payload.', 400);
  }

  const parsed = quotationSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || 'Validation failed.', 400);
  }

  const db = getDb();
  const mat = db.prepare('SELECT id, name FROM materials WHERE code = ?').get(parsed.data.materialCode) as
    | { id: string; name: string }
    | undefined;
  if (!mat) {
    return jsonError('Unknown material code.', 404);
  }

  const id = uid();
  db.prepare(
    `INSERT INTO supplier_quotations (id, user_id, material_id, supplier_name, city, quoted_price, unit, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    user.userId,
    mat.id,
    parsed.data.supplierName,
    parsed.data.city,
    parsed.data.quotedPrice,
    parsed.data.unit,
    parsed.data.notes
  );

  // Also update city material price entry with SUPPLIER_QUOTE source
  const existingCityPrice = db
    .prepare('SELECT id, current_price FROM material_prices WHERE material_id = ? AND city = ?')
    .get(mat.id, parsed.data.city) as { id: string; current_price: number } | undefined;

  if (existingCityPrice) {
    db.prepare(
      `UPDATE material_prices
       SET previous_price = current_price, current_price = ?, supplier_name = ?, source_type = 'SUPPLIER_QUOTE', recorded_at = datetime('now')
       WHERE id = ?`
    ).run(parsed.data.quotedPrice, parsed.data.supplierName, existingCityPrice.id);
  }

  return jsonOk({ id, materialName: mat.name }, 201);
}
