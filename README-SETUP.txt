OHP DASHBOARD — DISCORD BOT + SHARED ROSTER SETUP
=================================================

WHAT THIS PACKAGE DOES
- Discord slash commands update a shared Supabase roster.
- The website reads the shared roster from the API and refreshes periodically.
- Every bot update is recorded in ohp_audit_log.
- Commands: /hire, /promote, /demote, /cert, /award, /division, /memberstatus.

IMPORTANT: THIS IS A STARTER PACKAGE, NOT A LIVE DEPLOYMENT.
You must create the Discord application/bot, Supabase project, configure secrets,
and host the Node service. Never share your Discord bot token or Supabase service
role key in chat or put either secret in the website HTML.

1) CREATE THE SUPABASE DATABASE
- Create a project at https://supabase.com/
- Open SQL Editor and run schema.sql.
- Copy Project URL and service_role key from Project Settings > API.

2) CREATE THE DISCORD BOT
- Go to https://discord.com/developers/applications and create an application.
- Add a Bot under the Bot tab and copy its token.
- Under OAuth2 > URL Generator, select scopes: bot and applications.commands.
- Invite it to your server with permissions sufficient to use slash commands.
- Copy Application ID and your Discord Server (Guild) ID.
- Copy IDs of staff roles that may make roster changes.

3) CONFIGURE THE SERVICE
- Copy .env.example to .env and fill in every value.
- Set API_PUBLIC_URL to the public URL of this Node service, e.g. https://your-api.example.com
  (add this variable to .env; it is used by the bot).
- Set a long random BOT_API_SECRET. Keep it private.
- Install Node.js 20 or newer.
- Run: npm install
- Run: npm start
- Deploy slash commands are registered automatically when the bot starts.

4) HOSTING
Deploy this folder to a Node-capable host (Render, Railway, Fly.io, or your own server).
Set the environment variables in the host dashboard. Keep the API and bot running.
The website's roster screen has a Shared Database API URL field. Enter the public
service URL there and press Connect. It will refresh the shared roster every 20 seconds.

5) CONNECT THE WEBSITE
Open index.html, go to Roster, enter the API URL, and connect. The Discord bot writes
updates to Supabase; the website reads them through /api/roster. The local Add/Update
form remains a browser-only convenience and is not a shared write path in this starter.

SECURITY NOTES
- Never expose SUPABASE_SERVICE_ROLE_KEY or DISCORD_TOKEN in index.html.
- Restrict AUTHORIZED_ROLE_IDS to trusted OHP leadership roles.
- Keep the API behind HTTPS in production and rotate secrets if exposed.
- The public roster endpoint returns roster fields; do not put sensitive/private data there.
- This is for the OHP roleplay department dashboard, not a real-world personnel system.
