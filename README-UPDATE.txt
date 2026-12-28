OHP DISCORD LOGIN UPDATE

Upload index.html, vercel.json, and the api folder (including portal.js and dashboard-data.js) to the root of your existing repository, preserving paths. Back up the old index.html first. Do not leave other publicly accessible copies of the old dashboard. This is a replacement package, not a complete repository.

Vercel environment variables (Production):
DISCORD_CLIENT_ID = Discord application ID
DISCORD_CLIENT_SECRET = Discord OAuth secret (keep private)
DISCORD_BOT_TOKEN = bot token (keep private; install bot in main OHP server with read access to members)
SESSION_SECRET = random secret at least 32 characters (keep private)
SUPABASE_URL = your Supabase project URL
SUPABASE_SERVICE_ROLE_KEY = server-only service role key (keep private)

Discord OAuth redirect:
https://ohp-dashboard.vercel.app/api/auth/callback/discord

Guild and employee role are already configured in api/portal.js. Bot checks current roles on each request; no separate continuously running bot is included. Run supabase-setup.sql in your Supabase SQL editor to enable application submissions. Applications are not available until database setup is complete. Redeploy after environment variables are set.

IMPORTANT: Existing dashboard records and OPS cases remain browser-local and are not secured shared records. Leadership, OPS, division authorization, application review UI, and roster backend are not included. Do not use this for sensitive or real personnel data. Test with a non-employee and employee account before use. Do not upload real secrets to GitHub.
