import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from '@/lib/security/auth';

declare global {
  var __buildwiseDb: DatabaseSync | undefined;
}

function getDbPath(): string {
  const configured = process.env.DATABASE_PATH;
  if (configured) {
    return path.isAbsolute(configured) ? configured : path.resolve(process.cwd(), configured);
  }
  return path.resolve(process.cwd(), 'data', 'buildwise.db');
}

export function getDb(): DatabaseSync {
  if (globalThis.__buildwiseDb) {
    return globalThis.__buildwiseDb;
  }

  const dbPath = getDbPath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');

  initializeSchema(db);
  seedInitialData(db);

  globalThis.__buildwiseDb = db;
  return db;
}

export function uid(): string {
  return crypto.randomUUID();
}

function initializeSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'engineer',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS user_profiles (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      full_name TEXT NOT NULL,
      company TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      location TEXT DEFAULT 'Kochi, Kerala',
      license_number TEXT DEFAULT '',
      bio TEXT DEFAULT '',
      preferred_theme TEXT NOT NULL DEFAULT 'architectural-premium',
      preferred_unit_system TEXT NOT NULL DEFAULT 'metric',
      preferred_currency TEXT NOT NULL DEFAULT 'INR',
      dashboard_widgets TEXT NOT NULL DEFAULT '["kpis","priceChart","expenditureChart","budgetDist","progressChart","consumptionChart","activities","aiRecs","alerts"]',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      location TEXT NOT NULL,
      building_type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PLANNING',
      budget_inr REAL NOT NULL DEFAULT 0,
      spent_inr REAL NOT NULL DEFAULT 0,
      progress_percent INTEGER NOT NULL DEFAULT 0,
      built_up_area_sqft REAL DEFAULT 0,
      floors INTEGER DEFAULT 1,
      start_date TEXT DEFAULT '',
      target_end_date TEXT DEFAULT '',
      description TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS project_members (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      member_name TEXT NOT NULL,
      member_email TEXT NOT NULL,
      project_role TEXT NOT NULL DEFAULT 'Engineer',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      phase TEXT NOT NULL DEFAULT 'Execution',
      status TEXT NOT NULL DEFAULT 'TODO',
      priority TEXT NOT NULL DEFAULT 'MEDIUM',
      assignee_name TEXT DEFAULT '',
      due_date TEXT DEFAULT '',
      is_milestone INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS daily_activities (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      activity_date TEXT NOT NULL,
      summary TEXT NOT NULL,
      weather TEXT DEFAULT 'Clear',
      workforce_count INTEGER DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS suppliers (
      id TEXT PRIMARY KEY,
      owner_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      city TEXT NOT NULL,
      categories TEXT NOT NULL,
      phone TEXT DEFAULT '',
      email TEXT DEFAULT '',
      rating REAL DEFAULT 4.5,
      reliability_score INTEGER DEFAULT 90,
      verified INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS materials (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      unit TEXT NOT NULL,
      benchmark_note TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS material_prices (
      id TEXT PRIMARY KEY,
      material_id TEXT NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
      city TEXT NOT NULL,
      current_price REAL NOT NULL,
      previous_price REAL NOT NULL,
      supplier_name TEXT NOT NULL,
      source_type TEXT NOT NULL DEFAULT 'DEMO_BENCHMARK',
      recorded_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS supplier_quotations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      supplier_id TEXT REFERENCES suppliers(id) ON DELETE SET NULL,
      material_id TEXT NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
      supplier_name TEXT NOT NULL,
      city TEXT NOT NULL,
      quoted_price REAL NOT NULL,
      unit TEXT NOT NULL,
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS concrete_calculations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      grade TEXT NOT NULL,
      volume_m3 REAL NOT NULL,
      input_json TEXT NOT NULL,
      result_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS quantity_calculations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
      calculator_type TEXT NOT NULL,
      title TEXT NOT NULL,
      input_json TEXT NOT NULL,
      result_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS cost_estimates (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      location TEXT NOT NULL,
      built_up_area_sqft REAL NOT NULL,
      total_budget_inr REAL NOT NULL,
      input_json TEXT NOT NULL,
      result_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS uploaded_images (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_inspections (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      image_url TEXT NOT NULL,
      comparison_image_url TEXT DEFAULT '',
      analysis_mode TEXT NOT NULL,
      defect_category TEXT NOT NULL,
      severity TEXT NOT NULL,
      confidence_score REAL NOT NULL DEFAULT 0,
      observations TEXT NOT NULL,
      recommended_next_inspection TEXT NOT NULL,
      raw_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ai_conversations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      messages_json TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category TEXT NOT NULL DEFAULT 'SYSTEM',
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      severity TEXT NOT NULL DEFAULT 'INFO',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
      report_type TEXT NOT NULL,
      title TEXT NOT NULL,
      format TEXT NOT NULL DEFAULT 'PDF',
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS project_expenses (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      amount_inr REAL NOT NULL,
      vendor_name TEXT DEFAULT '',
      expense_date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_projects_owner ON projects(owner_id);
    CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
    CREATE INDEX IF NOT EXISTS idx_mat_prices_lookup ON material_prices(material_id, city);
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
  `);
}

function seedInitialData(db: DatabaseSync) {
  const matCount = db.prepare('SELECT COUNT(*) AS c FROM materials').get() as { c: number };
  if (matCount.c === 0) {
    const materialsSeed: Array<{
      id: string;
      code: string;
      name: string;
      category: string;
      unit: string;
      base: number;
      prev: number;
      supplier: string;
    }> = [
      { id: 'mat-cement', code: 'CEMENT_OPC53', name: 'Cement (OPC 53 / PPC)', category: 'Binders', unit: '50 kg bag', base: 425, prev: 412, supplier: 'Malabar Cement Depot' },
      { id: 'mat-steel', code: 'TMT_STEEL', name: 'TMT Steel (Fe-500D)', category: 'Reinforcement', unit: 'kg', base: 72.5, prev: 74.0, supplier: 'Kalliyath Steel Yard' },
      { id: 'mat-msand', code: 'M_SAND', name: 'M-Sand (Zone II)', category: 'Fine Aggregate', unit: 'cu.ft', base: 58, prev: 56, supplier: 'Cochin Crusher Works' },
      { id: 'mat-rsand', code: 'RIVER_SAND', name: 'River Sand (Screened)', category: 'Fine Aggregate', unit: 'cu.ft', base: 86, prev: 83, supplier: 'Periyar River Aggregates' },
      { id: 'mat-agg', code: 'COARSE_AGG', name: 'Coarse Aggregate (20mm)', category: 'Coarse Aggregate', unit: 'cu.ft', base: 49, prev: 48, supplier: 'Thrissur Quarry Guild' },
      { id: 'mat-bricks', code: 'CLAY_BRICKS', name: 'Wire-Cut Clay Bricks', category: 'Masonry', unit: 'piece', base: 11.5, prev: 11.0, supplier: 'Feroke Kiln Traders' },
      { id: 'mat-blocks', code: 'CONCRETE_BLOCKS', name: 'Solid / AAC Concrete Blocks', category: 'Masonry', unit: 'piece (400x200x200)', base: 64, prev: 65, supplier: 'Travancore Precast' },
      { id: 'mat-rmc', code: 'READY_MIX_M25', name: 'Ready-Mix Concrete (M25)', category: 'Concrete', unit: 'm³', base: 5650, prev: 5520, supplier: 'Vyttila RMC Batching' },
      { id: 'mat-tiles', code: 'VITRIFIED_TILES', name: 'Vitrified Flooring Tiles (600x600)', category: 'Finishing', unit: 'sq.ft', base: 84, prev: 82, supplier: 'Kochi Ceramic Hub' },
      { id: 'mat-paint', code: 'EMULSION_PAINT', name: 'Weatherproof Exterior Emulsion', category: 'Finishing', unit: 'Litre', base: 445, prev: 430, supplier: 'South India Coatings' },
      { id: 'mat-elec', code: 'ELECTRICAL_CABLE', name: 'FR Copper Wiring & Conduits', category: 'MEP', unit: '90m coil eq.', base: 2380, prev: 2320, supplier: 'Ernakulam Electro Mart' },
      { id: 'mat-plumb', code: 'PLUMBING_CPVC', name: 'CPVC / uPVC Piping Kit', category: 'MEP', unit: '3m length eq.', base: 515, prev: 520, supplier: 'Kottayam Hydro Pipes' },
    ];

    const cities: Array<{ name: string; mult: number }> = [
      { name: 'Kochi', mult: 1.0 },
      { name: 'Thiruvananthapuram', mult: 1.02 },
      { name: 'Kozhikode', mult: 0.98 },
      { name: 'Thrissur', mult: 0.97 },
      { name: 'Kannur', mult: 0.99 },
      { name: 'Bengaluru', mult: 1.05 },
      { name: 'Chennai', mult: 0.96 },
      { name: 'Mumbai', mult: 1.14 },
      { name: 'Delhi', mult: 1.03 },
    ];

    const insMat = db.prepare(
      'INSERT INTO materials (id, code, name, category, unit, benchmark_note) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const insPrice = db.prepare(
      'INSERT INTO material_prices (id, material_id, city, current_price, previous_price, supplier_name, source_type, recorded_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );

    for (const m of materialsSeed) {
      insMat.run(
        m.id,
        m.code,
        m.name,
        m.category,
        m.unit,
        'Clearly labeled demo benchmark until live supplier quotation or market API feed is connected.'
      );
      for (const c of cities) {
        const cur = Math.round(m.base * c.mult * 100) / 100;
        const prev = Math.round(m.prev * c.mult * 100) / 100;
        insPrice.run(
          uid(),
          m.id,
          c.name,
          cur,
          prev,
          `${m.supplier} (${c.name})`,
          'DEMO_BENCHMARK',
          '2026-12-14T09:00:00Z'
        );
      }
    }
  }

  // Seed sample demo engineer account & showcase data if no users exist yet
  const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get() as { c: number };
  if (userCount.c === 0) {
    const demoUserId = 'user-demo-engineer';
    const passwordHash = hashPassword('BuildWise@2026');
    db.prepare('INSERT INTO users (id, email, password_hash, role) VALUES (?, ?, ?, ?)').run(
      demoUserId,
      'demo@buildwise.ai',
      passwordHash,
      'engineer'
    );
    db.prepare(
      `INSERT INTO user_profiles (user_id, full_name, company, phone, location, license_number, bio, preferred_theme)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      demoUserId,
      'Arjun Menon, PE',
      'BuildWise Structural & Civil Studio',
      '+91 98470 00112',
      'Kochi, Kerala',
      'KL-STRUCT-2041',
      'Principal Civil & Structural Engineer managing coastal commercial and residential RCC builds across Kerala.',
      'architectural-premium'
    );

    // Suppliers
    const sup1 = 'sup-malabar';
    const sup2 = 'sup-kalliyath';
    const sup3 = 'sup-cochin';
    db.prepare(
      'INSERT INTO suppliers (id, owner_id, name, city, categories, phone, email, rating, reliability_score, verified) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(sup1, demoUserId, 'Malabar Cement & RMC Depot', 'Kochi', 'Cement, Ready-Mix Concrete', '+91 484 220 4411', 'quotes@malabarcement-demo.in', 4.8, 96, 1);
    db.prepare(
      'INSERT INTO suppliers (id, owner_id, name, city, categories, phone, email, rating, reliability_score, verified) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(sup2, demoUserId, 'Kalliyath TMT Steel Yard', 'Thrissur', 'TMT Steel, Binding Wire', '+91 487 232 9900', 'sales@kalliyath-demo.in', 4.7, 94, 1);
    db.prepare(
      'INSERT INTO suppliers (id, owner_id, name, city, categories, phone, email, rating, reliability_score, verified) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(sup3, demoUserId, 'Cochin Quarry & M-Sand Works', 'Kochi', 'M-Sand, Coarse Aggregate, Concrete Blocks', '+91 484 266 7710', 'dispatch@cochinagg-demo.in', 4.5, 89, 0);

    // Projects
    const p1 = 'proj-marina-tower';
    const p2 = 'proj-kakkanaad-villa';
    const p3 = 'proj-trivandrum-hub';

    db.prepare(
      `INSERT INTO projects (id, owner_id, name, location, building_type, status, budget_inr, spent_inr, progress_percent, built_up_area_sqft, floors, start_date, target_end_date, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      p1,
      demoUserId,
      'Marine Drive Crest Tower',
      'Kochi',
      'COMMERCIAL_OFFICE',
      'IN_PROGRESS',
      48500000,
      29850000,
      64,
      18500,
      7,
      '2026-03-01',
      '2027-06-30',
      '7-storey coastal commercial structure using M30 design-mix RCC columns and glazed curtain facade.'
    );
    db.prepare(
      `INSERT INTO projects (id, owner_id, name, location, building_type, status, budget_inr, spent_inr, progress_percent, built_up_area_sqft, floors, start_date, target_end_date, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      p2,
      demoUserId,
      'Kakkanad Courtyard Residence',
      'Kochi',
      'RESIDENTIAL_VILLA',
      'IN_PROGRESS',
      8400000,
      3620000,
      43,
      3200,
      2,
      '2026-07-15',
      '2027-03-20',
      'Modern two-storey tropical concrete residence with AAC block infill and solar roof deck.'
    );
    db.prepare(
      `INSERT INTO projects (id, owner_id, name, location, building_type, status, budget_inr, spent_inr, progress_percent, built_up_area_sqft, floors, start_date, target_end_date, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      p3,
      demoUserId,
      'Technopark Logistics Annex',
      'Thiruvananthapuram',
      'WAREHOUSE_INDUSTRIAL',
      'PLANNING',
      21000000,
      1850000,
      12,
      14000,
      2,
      '2026-11-01',
      '2027-10-15',
      'High-bay steel & concrete industrial storage bay with laser-screeded M30 floor slab.'
    );

    // Tasks & milestones
    const insTask = db.prepare(
      'INSERT INTO tasks (id, project_id, title, phase, status, priority, assignee_name, due_date, is_milestone) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    insTask.run(uid(), p1, '5th Floor Slab Reinforcement & Conduit Inspection', 'Superstructure', 'IN_PROGRESS', 'HIGH', 'R. Nair', '2026-12-20', 1);
    insTask.run(uid(), p1, 'M30 Cube 28-Day Compression Test Verification', 'QA / Lab', 'REVIEW', 'CRITICAL', 'Arjun Menon', '2026-12-18', 1);
    insTask.run(uid(), p1, 'Curtain Wall Mullion Anchor Bolt Layout', 'Facade', 'TODO', 'MEDIUM', 'S. Joseph', '2027-01-05', 0);
    insTask.run(uid(), p2, 'First Floor Lintel & Sunshade Concrete Pour', 'Superstructure', 'DONE', 'HIGH', 'K. Varghese', '2026-12-08', 1);
    insTask.run(uid(), p2, 'AAC Block Masonry & Electrical Chasing', 'Masonry', 'IN_PROGRESS', 'MEDIUM', 'M. Thomas', '2026-12-28', 0);
    insTask.run(uid(), p3, 'Geotechnical Borelog & Soil Bearing Approval', 'Substructure', 'IN_PROGRESS', 'CRITICAL', 'Arjun Menon', '2026-12-22', 1);

    // Expenses
    const insExp = db.prepare(
      'INSERT INTO project_expenses (id, project_id, user_id, category, description, amount_inr, vendor_name, expense_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    insExp.run(uid(), p1, demoUserId, 'Concrete & Cement', 'M30 Ready-Mix Concrete Batch (4th Floor Slab)', 642000, 'Malabar Cement & RMC Depot', '2026-11-24');
    insExp.run(uid(), p1, demoUserId, 'TMT Steel', '18 Tonnes Fe-500D 16mm & 20mm Rebar', 1305000, 'Kalliyath TMT Steel Yard', '2026-11-18');
    insExp.run(uid(), p1, demoUserId, 'Labour', 'Monthly Bar-Bending & Shuttering Subcontractor Bill', 780000, 'Southern Formwork Crew', '2026-12-01');
    insExp.run(uid(), p2, demoUserId, 'Aggregates & Masonry', 'AAC Blocks & M-Sand First Floor Lot', 315000, 'Cochin Quarry & M-Sand Works', '2026-12-04');

    // Daily activities
    db.prepare(
      'INSERT INTO daily_activities (id, project_id, user_id, activity_date, summary, weather, workforce_count) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(uid(), p1, demoUserId, '2026-12-14', 'Completed rebar tying for Level-5 North Grid columns; slump test measured 95mm.', 'Humid / Partly Cloudy', 38);
    db.prepare(
      'INSERT INTO daily_activities (id, project_id, user_id, activity_date, summary, weather, workforce_count) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(uid(), p2, demoUserId, '2026-12-13', 'Curing compound and hessian cloth wetting maintained on FF slab.', 'Clear', 14);

    // Notifications
    const insNotif = db.prepare(
      'INSERT INTO notifications (id, user_id, category, title, message, severity, is_read) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    insNotif.run(uid(), demoUserId, 'PRICE_ALERT', 'Cement Benchmark +3.1% in Kochi', 'OPC 53 / PPC demo benchmark moved from ₹412 to ₹425 per 50 kg bag. Verify live dealer quotes before next bulk pour.', 'WARNING', 0);
    insNotif.run(uid(), demoUserId, 'TASK_DUE', 'M30 Cube Test Due Dec 18', '28-day compressive strength verification scheduled for Marine Drive Crest Tower.', 'INFO', 0);
    insNotif.run(uid(), demoUserId, 'INSPECTION', 'Site Inspection Sample Available', 'Review sample column-beam junction honeycombing & hairline crack workflow in AI Site Inspector.', 'INFO', 0);

    // Sample inspection using generated site-inspection-sample.jpg
    db.prepare(
      `INSERT INTO site_inspections (id, user_id, project_id, title, image_url, analysis_mode, defect_category, severity, confidence_score, observations, recommended_next_inspection, raw_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      'insp-sample-1',
      demoUserId,
      p1,
      'Level-4 Column-Beam Junction Surface Check (Demo Sample)',
      '/images/site-inspection-sample.jpg',
      'DEMO_BASELINE',
      'Surface Honeycombing & Fine Hairline Crack',
      'MODERATE',
      0.78,
      'Demo baseline example: Visible localized aggregate pockets (surface honeycombing) near formwork seam and a fine diagonal hairline crack. Photographs cannot measure crack depth or internal voids; non-destructive testing (UPV / rebound hammer) and site structural engineer verification are required before plastering or load application.',
      'Physical cover-meter scan, crack-width gauge measurement, and structural engineer inspection within 48 hours.',
      JSON.stringify({ demoSample: true, note: 'Illustrative baseline record using local sample inspection photograph.' })
    );
  }
}
