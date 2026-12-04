// packages/backend/src/routes/ai.ts
import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../lib/auth';
import {
  AIChatSchema,
  AIAnalyzePhotoSchema,
  AISummarizeFeedbackSchema,
  AISuggestNextActionSchema,
} from '@soilsista/shared';

const router = Router();

router.use(authenticate);

router.post('/chat', async (req, res) => {
  const body = AIChatSchema.parse(req.body);
  try {
    const reply = await callBedrock({
      system: 'You are a helpful farming assistant for Soil Sista. Help the farmer complete their onboarding form in plain language. Do not request contact details. Keep answers short.',
      messages: [{ role: 'user', content: body.message }],
    });
    res.json({ reply, suggestions: [] });
  } catch (err) {
    res.json({ reply: 'AI assistant unavailable right now. Please continue filling the form manually.', suggestions: [] });
  }
});

router.post('/analyze-photo', async (req, res) => {
  const body = AIAnalyzePhotoSchema.parse(req.body);
  try {
    const result = await callBedrock({
      system: 'Analyze this farm photo for visible problems: rockiness, flooding, poor drainage, dry soil, erosion. Return suggested sub_type and confidence only.',
      messages: [{ role: 'user', content: `Photo: ${body.photo_url}` }],
    });
    res.json({ suggested_sub_type: null, confidence: 0, description: result });
  } catch (err) {
    res.json({ suggested_sub_type: null, confidence: 0, description: null });
  }
});

router.post('/summarize-feedback', requireRole('staff', 'admin'), async (req, res) => {
  const body = AISummarizeFeedbackSchema.parse(req.body);
  try {
    const summary = await callBedrock({
      system: 'Summarize farmer feedback into recurring themes. Return themes with counts and short anonymized quotes.',
      messages: [{ role: 'user', content: `Farm IDs: ${JSON.stringify(body.farm_ids)}` }],
    });
    res.json({ themes: [{ theme: 'General feedback', count: body.farm_ids.length, example_quotes: [summary] }] });
  } catch (err) {
    res.json({ themes: [] });
  }
});

router.post('/suggest-next-action', async (req, res) => {
  const body = AISuggestNextActionSchema.parse(req.body);
  try {
    const suggestion = await callBedrock({
      system: 'Suggest a concrete next action for a farm based on its challenges and barriers. Keep it one sentence.',
      messages: [{ role: 'user', content: `Farm ID: ${body.farm_id}` }],
    });
    res.json({ suggested_next_action: suggestion, reasoning: null });
  } catch (err) {
    res.json({ suggested_next_action: null, reasoning: null });
  }
});

async function callBedrock(payload: any): Promise<string> {
  const region = process.env.AWS_REGION || 'us-east-1';
  const modelId = process.env.BEDROCK_MODEL_ID || 'anthropic.claude-3-sonnet-20240229-v1:0';
  const { BedrockRuntimeClient, InvokeModelCommand } = await import('@aws-sdk/client-bedrock-runtime');
  const client = new BedrockRuntimeClient({ region });
  const command = new InvokeModelCommand({
    modelId,
    contentType: 'application/json',
    accept: 'application/json',
    body: JSON.stringify({
      anthropic_version: 'bedrock-2023-05-31',
      max_tokens: 512,
      system: payload.system,
      messages: payload.messages,
    }),
  });
  const response = await client.send(command);
  const decoder = new TextDecoder();
  const decoded = decoder.decode(response.body as any);
  const parsed = JSON.parse(decoded);
  return parsed.content?.[0]?.text || '';
}

export const aiRouter = router;
