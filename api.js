require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
const app = express();
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
app.use(cors({ origin: true }));
app.use(express.json({ limit: '100kb' }));
app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'OHP roster API' }));
app.get('/api/roster', async (_req, res) => {
  const { data, error } = await supabase.from('ohp_members').select('id,discord_username,roblox_username,rank,division,callsign,hire_date,certifications,awards,status,updated_at').order('roblox_username');
  if (error) return res.status(500).json({ error: 'Could not load roster' });
  res.json({ members: data });
});
app.post('/api/bot/member', async (req, res) => {
  if (!process.env.BOT_API_SECRET || req.get('x-ohp-bot-secret') !== process.env.BOT_API_SECRET) return res.status(401).json({ error: 'Unauthorized' });
  const { member, action, details, actor } = req.body || {};
  if (!member?.roblox_username || !action) return res.status(400).json({ error: 'roblox_username and action are required' });
  const { data: existing } = await supabase.from('ohp_members').select('*').eq('roblox_username', member.roblox_username).maybeSingle();
  const payload = { ...(existing || {}), ...member, updated_at: new Date().toISOString(), updated_by: actor?.username || 'Discord bot' };
  const { data, error } = await supabase.from('ohp_members').upsert(payload, { onConflict: 'roblox_username' }).select().single();
  if (error) return res.status(500).json({ error: 'Could not save roster update' });
  const { error: logError } = await supabase.from('ohp_audit_log').insert({ member_id: data.id, roblox_username: data.roblox_username, action, details: details || {}, actor_discord_id: actor?.id || null, actor_discord_username: actor?.username || null });
  if (logError) console.error('Audit log insert failed:', logError.message);
  res.json({ ok: true, member: data });
});
const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`OHP API listening on ${port}`));
