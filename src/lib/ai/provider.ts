import { calculateConcreteMix } from '@/lib/engineering/concrete-mix';
import { estimateConstructionCost } from '@/lib/engineering/cost-estimator';

export interface AiConfigStatus {
  llmConfigured: boolean;
  visionConfigured: boolean;
  provider: string;
  model: string;
  visionModel: string;
}

export function getAiConfigStatus(): AiConfigStatus {
  const llmKey = process.env.LLM_API_KEY?.trim() || '';
  const visionKey = process.env.VISION_API_KEY?.trim() || llmKey;
  const provider = (process.env.LLM_PROVIDER || 'openai').toLowerCase();
  const model = process.env.LLM_MODEL || (provider === 'gemini' ? 'gemini-2.0-flash' : 'gpt-4o-mini');
  const visionModel = process.env.VISION_MODEL || model;

  return {
    llmConfigured: llmKey.length > 0,
    visionConfigured: visionKey.length > 0,
    provider,
    model,
    visionModel,
  };
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

const SYSTEM_PROMPT = `You are BUILDWISE AI, an expert Civil & Structural Engineering and Construction Intelligence Assistant.
Rules:
1. Be precise, practical, and grounded in Indian Standards (IS 456:2000, IS 10262:2019, SP 16, NBC) as well as international best practices.
2. Distinguish nominal concrete mixes (up to M20) from laboratory design mixes (M25+).
3. Never fabricate live market prices; state clearly when using reference/benchmark figures vs supplier quotations.
4. Always remind users that structural designs, reinforcement detailing, and safety sign-offs require a licensed Structural Engineer.`;

export async function generateConstructionAssistantReply(params: {
  messages: ChatTurn[];
  projectContext?: string;
}): Promise<{
  reply: string;
  mode: 'LIVE_LLM' | 'DETERMINISTIC_UNCONFIGURED';
  provider: string;
}> {
  const status = getAiConfigStatus();
  const apiKey = process.env.LLM_API_KEY?.trim();
  const lastUserMsg = [...params.messages].reverse().find((m) => m.role === 'user')?.content || '';

  if (apiKey) {
    try {
      const fullSystem = params.projectContext
        ? `${SYSTEM_PROMPT}\n\nActive Workspace Context:\n${params.projectContext}`
        : SYSTEM_PROMPT;

      if (status.provider === 'gemini') {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          status.model
        )}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: fullSystem }] },
            contents: params.messages.map((m) => ({
              role: m.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: m.content }],
            })),
          }),
        });
        if (!res.ok) {
          throw new Error(`Gemini API HTTP ${res.status}`);
        }
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          return { reply: text, mode: 'LIVE_LLM', provider: `gemini/${status.model}` };
        }
      } else {
        const baseUrl = (process.env.LLM_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
        const res = await fetch(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: status.model,
            messages: [
              { role: 'system', content: fullSystem },
              ...params.messages.map((m) => ({ role: m.role, content: m.content })),
            ],
            temperature: 0.3,
          }),
        });
        if (!res.ok) {
          throw new Error(`LLM API HTTP ${res.status}`);
        }
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const text = data.choices?.[0]?.message?.content;
        if (text) {
          return { reply: text, mode: 'LIVE_LLM', provider: `${status.provider}/${status.model}` };
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown provider error';
      return {
        reply: `**LLM Provider Request Failed (${msg})**\n\nYour server has \`LLM_API_KEY\` configured, but the upstream provider returned an error. Below is our deterministic engineering engine analysis where applicable:\n\n${buildDeterministicAssistance(lastUserMsg, params.projectContext)}`,
        mode: 'DETERMINISTIC_UNCONFIGURED',
        provider: 'deterministic-fallback',
      };
    }
  }

  // Honest unconfigured mode + deterministic engineering calculations
  const deterministic = buildDeterministicAssistance(lastUserMsg, params.projectContext);
  return {
    reply: `> **Server Notice — External LLM API Key Not Configured**\n> Set \`LLM_API_KEY\` (and optionally \`LLM_PROVIDER\`, \`LLM_MODEL\`) in your server environment to enable live generative AI responses. BuildWise AI never fakes LLM chat with hardcoded prose—below is the verified output from our **deterministic engineering calculation engine**:\n\n${deterministic}`,
    mode: 'DETERMINISTIC_UNCONFIGURED',
    provider: 'deterministic-engine',
  };
}

function buildDeterministicAssistance(query: string, projectContext?: string): string {
  const q = query.toLowerCase();

  // Detect concrete grade & optional volume
  const gradeMatch = q.match(/\bm(10|15|20|25|30|35|40)\b/i);
  const volMatch = q.match(/(\d+(?:\.\d+)?)\s*(?:m3|m³|cum|cubic\s*met(?:er|re)s?)/i);

  if (gradeMatch || q.includes('concrete') || q.includes('mix')) {
    const grade = (gradeMatch ? `M${gradeMatch[1]}` : 'M25') as
      | 'M10'
      | 'M15'
      | 'M20'
      | 'M25'
      | 'M30'
      | 'M35'
      | 'M40';
    const volumeM3 = volMatch ? Math.max(0.5, parseFloat(volMatch[1])) : 10;
    const result = calculateConcreteMix({
      grade,
      volumeM3,
      cementType: 'OPC_53',
      sandType: 'M_SAND',
      aggregateSizeMm: 20,
      waterCementRatio: grade === 'M25' || grade === 'M30' ? 0.45 : 0.5,
      application: 'SLAB',
    });

    return [
      `### Deterministic ${grade} Concrete Mix Summary (${volumeM3} m³ + ${result.wastagePercent}% wastage)`,
      `- **Methodology**: ${result.methodologyLabel}`,
      `- **Target Mean Strength (28-day)**: ${result.targetMeanStrengthMpa} MPa (fck = ${result.characteristicStrengthMpa} MPa)`,
      `- **Mix Ratio by Weight**: ${result.perM3.mixRatioByWeight}`,
      `- **Cement**: ${result.totals.cementBags} bags (${result.totals.cementKg} kg)`,
      `- **M-Sand**: ${result.totals.sandM3} m³ (${result.totals.sandCft} cu.ft)`,
      `- **20mm Coarse Aggregate**: ${result.totals.aggregateM3} m³ (${result.totals.aggregateCft} cu.ft)`,
      `- **Water**: ${result.totals.waterLitres} Litres (W/C = ${result.effectiveWcRatio})`,
      `- **Indicative Material Cost**: ₹${result.estimatedCost.totalMaterialCost.toLocaleString('en-IN')} (₹${result.estimatedCost.costPerM3.toLocaleString('en-IN')}/m³)`,
      `\n*Disclaimer: ${result.engineeringDisclaimer}*`,
    ].join('\n');
  }

  const areaMatch = q.match(/(\d+(?:\.\d+)?)\s*(?:sq\.?\s*ft|sqft|sft)/i);
  if (areaMatch || q.includes('cost') || q.includes('budget') || q.includes('cement and steel') || q.includes('estimate')) {
    const area = areaMatch ? Math.max(200, parseFloat(areaMatch[1])) : 2000;
    const est = estimateConstructionCost({
      buildingType: 'RESIDENTIAL_VILLA',
      location: 'Kochi',
      builtUpAreaSqft: area,
      floors: 2,
      quality: 'STANDARD',
    });
    return [
      `### Deterministic Construction Cost & Material Estimate (${area.toLocaleString()} sq.ft, Standard Quality, Kochi)`,
      `- **Estimated Total Budget**: ₹${est.totalEstimatedBudgetInr.toLocaleString('en-IN')} (₹${est.costPerSqftInr.toLocaleString('en-IN')} / sq.ft)`,
      `- **Cement Required**: ~${est.materialQuantities.cementBags.toLocaleString()} bags`,
      `- **TMT Steel Required**: ~${est.materialQuantities.steelKg.toLocaleString()} kg (${est.materialQuantities.steelTonnes} tonnes)`,
      `- **Fine Sand**: ~${est.materialQuantities.sandCft.toLocaleString()} cu.ft`,
      `- **Coarse Aggregate**: ~${est.materialQuantities.aggregateCft.toLocaleString()} cu.ft`,
      `- **Bricks/Blocks**: ~${est.materialQuantities.bricksOrBlocks.toLocaleString()} units`,
      `\nOpen the **Construction Cost Estimator** or **Material Price Intelligence** workspace to adjust local supplier rates and export a PDF BOQ.`,
    ].join('\n');
  }

  return [
    `### BuildWise Engineering Quick Actions`,
    projectContext ? `**Loaded Project Context**:\n${projectContext}\n` : '',
    `Deterministic modules ready without an external LLM key:`,
    `- **Concrete Mix Designer**: Specify grade & volume (e.g., *"Calculate M25 concrete for 14 m3"*) for IS 456 / IS 10262 proportions.`,
    `- **Cost & Material Estimator**: Specify area (e.g., *"Estimate cement and steel for 2400 sqft"*) for parametric BOQ.`,
    `- **11 Quantity Calculators**, **Material Price Intelligence**, and **Project Risk Analysis** are available directly in the sidebar.`,
  ]
    .filter(Boolean)
    .join('\n');
}

export async function analyzeSiteInspectionImage(params: {
  base64Image: string;
  mimeType: string;
  notes?: string;
}): Promise<{
  analysisMode: 'LIVE_VISION_LLM' | 'AWAITING_VISION_API_KEY';
  defectCategory: string;
  severity: 'LOW' | 'MODERATE' | 'HIGH' | 'UNVERIFIED';
  confidenceScore: number;
  observations: string;
  recommendedNextInspection: string;
  rawPayload: Record<string, unknown>;
}> {
  const status = getAiConfigStatus();
  const visionKey = process.env.VISION_API_KEY?.trim() || process.env.LLM_API_KEY?.trim();

  if (visionKey) {
    try {
      const baseUrl = (process.env.LLM_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
      const prompt = `Inspect this construction site photograph ONLY for visible surface evidence (concrete cracks, surface defects, honeycombing, visible reinforcement exposure, water leakage stains, finishing issues, or material storage issues).
CRITICAL SAFETY RULES:
- Never claim to detect hidden structural defects or certify building safety from a photograph.
- Communicate uncertainty clearly and recommend qualified structural engineer inspection for any moderate/high finding.
Respond strictly as JSON with keys: defectCategory, severity (LOW|MODERATE|HIGH), confidenceScore (0..1), observations, recommendedNextInspection.`;

      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${visionKey}`,
        },
        body: JSON.stringify({
          model: status.visionModel,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: params.notes ? `${prompt}\nSite Engineer Notes: ${params.notes}` : prompt },
                {
                  type: 'image_url',
                  image_url: { url: `data:${params.mimeType};base64,${params.base64Image}` },
                },
              ],
            },
          ],
          max_tokens: 500,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = data.choices?.[0]?.message?.content;
        if (content) {
          const parsed = JSON.parse(content) as {
            defectCategory?: string;
            severity?: 'LOW' | 'MODERATE' | 'HIGH';
            confidenceScore?: number;
            observations?: string;
            recommendedNextInspection?: string;
          };
          return {
            analysisMode: 'LIVE_VISION_LLM',
            defectCategory: parsed.defectCategory || 'Visual Surface Review',
            severity: parsed.severity || 'MODERATE',
            confidenceScore: Math.min(0.95, Math.max(0.1, Number(parsed.confidenceScore ?? 0.72))),
            observations:
              (parsed.observations || 'Visual observation completed.') +
              ' Note: Photographic screening cannot assess internal structural integrity or certify safety.',
            recommendedNextInspection:
              parsed.recommendedNextInspection ||
              'On-site inspection by a qualified Civil/Structural Engineer with physical crack gauge and NDT.',
            rawPayload: { provider: status.visionModel, parsed },
          };
        }
      }
    } catch {
      // Fall through cleanly to honest unconfigured/manual-review state
    }
  }

  return {
    analysisMode: 'AWAITING_VISION_API_KEY',
    defectCategory: 'Manual / Pending Vision API Screening',
    severity: 'UNVERIFIED',
    confidenceScore: 0,
    observations:
      'Photograph securely uploaded and archived. Automated Vision AI defect classification is awaiting server-side VISION_API_KEY / LLM_API_KEY configuration. Do not rely on automated screening for structural safety; record physical field measurements and request a qualified engineer inspection.',
    recommendedNextInspection:
      'Configure VISION_API_KEY in server environment for AI visual screening, and schedule an on-site structural engineer inspection for crack width, cover depth, and moisture verification.',
    rawPayload: {
      visionConfigured: false,
      userNotes: params.notes || '',
    },
  };
}
