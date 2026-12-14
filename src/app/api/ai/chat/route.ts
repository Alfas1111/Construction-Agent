import { NextRequest } from 'next/server';
import { getDb, uid } from '@/lib/db/sqlite';
import { jsonError, jsonOk, requireAuthUser } from '@/lib/api/helpers';
import { ChatTurn, generateConstructionAssistantReply, getAiConfigStatus } from '@/lib/ai/provider';
import { checkRateLimit } from '@/lib/security/rate-limit';

export async function GET() {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  const db = getDb();
  const conversations = db
    .prepare(
      `SELECT id, project_id, title, messages_json, updated_at, created_at
       FROM ai_conversations WHERE user_id = ? ORDER BY updated_at DESC LIMIT 25`
    )
    .all(user.userId) as Array<{
    id: string;
    project_id: string | null;
    title: string;
    messages_json: string;
    updated_at: string;
    created_at: string;
  }>;

  return jsonOk({
    conversations: conversations.map((c) => ({
      id: c.id,
      projectId: c.project_id,
      title: c.title,
      messages: JSON.parse(c.messages_json),
      updatedAt: c.updated_at,
      createdAt: c.created_at,
    })),
    aiStatus: getAiConfigStatus(),
  });
}

export async function POST(req: NextRequest) {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  const rl = checkRateLimit(`ai:${user.userId}`, 30, 60_000);
  if (!rl.allowed) {
    return jsonError('AI request rate limit exceeded. Please wait briefly.', 429);
  }

  let body: {
    conversationId?: string;
    projectId?: string | null;
    message?: string;
    attachmentNote?: string;
  };
  try {
    body = await req.json();
  } catch {
    return jsonError('Invalid JSON payload.', 400);
  }

  const userMessageText = body.message?.trim();
  if (!userMessageText) {
    return jsonError('Message cannot be empty.', 400);
  }

  const db = getDb();
  let convId = body.conversationId;
  let history: ChatTurn[] = [];
  let title = userMessageText.slice(0, 60);

  if (convId) {
    const existing = db
      .prepare('SELECT id, title, messages_json FROM ai_conversations WHERE id = ? AND user_id = ?')
      .get(convId, user.userId) as
      | { id: string; title: string; messages_json: string }
      | undefined;
    if (!existing) {
      return jsonError('Conversation not found.', 404);
    }
    title = existing.title;
    history = JSON.parse(existing.messages_json);
  } else {
    convId = uid();
  }

  const fullUserPrompt = body.attachmentNote
    ? `${userMessageText}\n\n[Attached File Context: ${body.attachmentNote}]`
    : userMessageText;

  history.push({ role: 'user', content: fullUserPrompt });

  let projectContext = '';
  if (body.projectId) {
    const proj = db
      .prepare('SELECT name, location, status, budget_inr, spent_inr, progress_percent FROM projects WHERE id = ? AND owner_id = ?')
      .get(body.projectId, user.userId) as
      | { name: string; location: string; status: string; budget_inr: number; spent_inr: number; progress_percent: number }
      | undefined;
    if (proj) {
      projectContext = `Project: ${proj.name} (${proj.location}), Status: ${proj.status}, Progress: ${proj.progress_percent}%, Budget: ₹${proj.budget_inr}, Spent: ₹${proj.spent_inr}`;
    }
  }

  const aiResponse = await generateConstructionAssistantReply({
    messages: history,
    projectContext,
  });

  history.push({ role: 'assistant', content: aiResponse.reply });

  const exists = db.prepare('SELECT id FROM ai_conversations WHERE id = ?').get(convId);
  if (exists) {
    db.prepare(
      `UPDATE ai_conversations SET messages_json = ?, project_id = ?, updated_at = datetime('now') WHERE id = ?`
    ).run(JSON.stringify(history), body.projectId || null, convId);
  } else {
    db.prepare(
      `INSERT INTO ai_conversations (id, user_id, project_id, title, messages_json) VALUES (?, ?, ?, ?, ?)`
    ).run(convId, user.userId, body.projectId || null, title, JSON.stringify(history));
  }

  return jsonOk({
    conversationId: convId,
    title,
    messages: history,
    mode: aiResponse.mode,
    provider: aiResponse.provider,
  });
}

export async function DELETE(req: NextRequest) {
  const { user, errorResponse } = await requireAuthUser();
  if (errorResponse) return errorResponse;

  const id = new URL(req.url).searchParams.get('id');
  if (!id) return jsonError('Conversation id required.', 400);

  const db = getDb();
  db.prepare('DELETE FROM ai_conversations WHERE id = ? AND user_id = ?').run(id, user.userId);
  return jsonOk({ deleted: true });
}
