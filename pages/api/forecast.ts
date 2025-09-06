import type { NextApiRequest, NextApiResponse } from 'next';
import { supabaseAdmin } from '../../lib/supabaseAdmin';
import fetch from 'node-fetch';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'Missing Authorization' });
    const token = authHeader.split(' ')[1];

    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
    if (userErr || !userData.user) return res.status(401).json({ error: 'Invalid token' });
    const userId = userData.user.id;

    const body = req.body;
    if (!body?.company_id) return res.status(400).json({ error: 'company_id required' });

    const { data: txs, error: txErr } = await supabaseAdmin
      .from('transactions')
      .select('id,amount,occurred_at')
      .eq('company_id', body.company_id)
      .order('occurred_at', { ascending: true })
      .limit(10000);

    if (txErr) throw txErr;

    const monthly = {};
    for (const t of txs as any[]) {
      const m = new Date(t.occurred_at).toISOString().substr(0,7);
      monthly[m] = (monthly[m] || 0) + Number(t.amount);
    }
    const series = Object.keys(monthly).sort().map(k => ({ month: k, value: monthly[k] }));

    const openaiKey = process.env.OPENAI_API_KEY;
    if (!openaiKey) return res.status(500).json({ error: 'AI key not configured' });

    const prompt = `
You are a financial forecasting assistant. Given monthly cashflow series (month,value) as JSON, forecast the next ${body.horizon_months || 6} months and return JSON:
{
  "forecasts": [{"month":"YYYY-MM","value": number}],
  "method": "reasoning + statistical",
  "confidence": 0.0-1.0
}
Data: ${JSON.stringify(series)}
Return only a single valid JSON object.
`;

    const aiResp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openaiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'system', content: 'You are a helpful forecasting model.' }, { role:'user', content: prompt }],
        temperature: 0.0,
        max_tokens: 1200
      })
    });

    const aiJson = await aiResp.json();
    const aiContent = aiJson.choices?.[0]?.message?.content;
    let parsed;
    try {
      parsed = JSON.parse(aiContent);
    } catch (e) {
      const match = aiContent?.match(/\{[\s\S]*\}$/);
      parsed = match ? JSON.parse(match[0]) : { error: 'invalid ai response', raw: aiContent };
    }

    const { data: saved, error: saveErr } = await supabaseAdmin
      .from('forecasts')
      .insert([{
        company_id: body.company_id,
        name: body.name || `Forecast ${new Date().toISOString()}`,
        parameters: { horizon: body.horizon_months || 6, method: body.method || 'llm' },
        result: parsed,
        generated_by: userId
      }]).select();

    if (saveErr) throw saveErr;

    return res.status(200).json({ forecast: parsed, saved: saved?.[0] });
  } catch (err:any) {
    console.error(err);
    return res.status(500).json({ error: err.message || err });
  }
}
