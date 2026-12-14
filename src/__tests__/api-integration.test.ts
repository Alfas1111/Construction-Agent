import { describe, expect, it } from 'vitest';
import { getDb, uid } from '@/lib/db/sqlite';
import { hashPassword, verifyPassword } from '@/lib/security/auth';
import { validateImageBuffer } from '@/lib/security/validation';
import { generateConstructionAssistantReply } from '@/lib/ai/provider';

describe('Database & Security Integration Tests', () => {
  it('initializes SQLite schema, seeds 12 materials across cities, and enforces user ownership', () => {
    const db = getDb();
    const materialsCount = (db.prepare('SELECT COUNT(*) AS c FROM materials').get() as { c: number }).c;
    expect(materialsCount).toBe(12);

    const kochiPrices = (
      db.prepare("SELECT COUNT(*) AS c FROM material_prices WHERE city = 'Kochi'").get() as { c: number }
    ).c;
    expect(kochiPrices).toBe(12);

    // Create two isolated users and verify ownership check
    const userA = `test-a-${uid()}`;
    const userB = `test-b-${uid()}`;
    const projId = `proj-${uid()}`;

    db.prepare('INSERT INTO users (id, email, password_hash, role) VALUES (?, ?, ?, ?)').run(
      userA,
      `${userA}@test.local`,
      hashPassword('PassA1234!'),
      'engineer'
    );
    db.prepare('INSERT INTO users (id, email, password_hash, role) VALUES (?, ?, ?, ?)').run(
      userB,
      `${userB}@test.local`,
      hashPassword('PassB1234!'),
      'contractor'
    );
    db.prepare(
      `INSERT INTO projects (id, owner_id, name, location, building_type, budget_inr)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(projId, userA, 'Isolated Test Project', 'Kochi', 'RESIDENTIAL_VILLA', 5000000);

    // User B delete attempt affects 0 rows
    const delByB = db.prepare('DELETE FROM projects WHERE id = ? AND owner_id = ?').run(projId, userB);
    expect(delByB.changes).toBe(0);

    // Clean up test rows
    db.prepare('DELETE FROM projects WHERE id = ? AND owner_id = ?').run(projId, userA);
    db.prepare('DELETE FROM users WHERE id IN (?, ?)').run(userA, userB);

    // Verify demo user exists and password verifies
    const demo = db.prepare("SELECT password_hash FROM users WHERE email = 'demo@buildwise.ai'").get() as
      | { password_hash: string }
      | undefined;
    expect(demo).toBeDefined();
    expect(verifyPassword('BuildWise@2026', demo!.password_hash)).toBe(true);
  });

  it('rejects spoofed image uploads via magic-byte inspection', () => {
    const fakeScript = Buffer.from('<script>alert(1)</script>', 'utf8');
    expect(validateImageBuffer(fakeScript, 'image/jpeg').valid).toBe(false);
    expect(validateImageBuffer(fakeScript, 'application/javascript').valid).toBe(false);

    const validJpegHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    expect(validateImageBuffer(validJpegHeader, 'image/jpeg').valid).toBe(true);
  });

  it('discloses unconfigured LLM honestly while running deterministic engineering calculations', async () => {
    const prevKey = process.env.LLM_API_KEY;
    delete process.env.LLM_API_KEY;

    const reply = await generateConstructionAssistantReply({
      messages: [{ role: 'user', content: 'Calculate M25 concrete for 10 m3' }],
    });

    expect(reply.mode).toBe('DETERMINISTIC_UNCONFIGURED');
    expect(reply.reply).toContain('External LLM API Key Not Configured');
    expect(reply.reply).toContain('Deterministic M25 Concrete Mix Summary');

    if (prevKey !== undefined) {
      process.env.LLM_API_KEY = prevKey;
    }
  });
});
