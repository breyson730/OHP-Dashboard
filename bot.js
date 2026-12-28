require('dotenv').config();
const { Client, GatewayIntentBits, SlashCommandBuilder, REST, Routes, PermissionFlagsBits } = require('discord.js');
const fetch = global.fetch;
const client = new Client({ intents: [GatewayIntentBits.Guilds] });
const commands = [
 new SlashCommandBuilder().setName('hire').setDescription('Add a member to the OHP roster').addUserOption(o=>o.setName('member').setDescription('Discord member').setRequired(true)).addStringOption(o=>o.setName('roblox').setDescription('Roblox username').setRequired(true)).addStringOption(o=>o.setName('rank').setDescription('Starting rank').setRequired(true)).addStringOption(o=>o.setName('division').setDescription('Division').setRequired(true)).addStringOption(o=>o.setName('callsign').setDescription('Callsign').setRequired(false)),
 new SlashCommandBuilder().setName('promote').setDescription('Update a member rank').addStringOption(o=>o.setName('roblox').setDescription('Roblox username').setRequired(true)).addStringOption(o=>o.setName('rank').setDescription('New rank').setRequired(true)),
 new SlashCommandBuilder().setName('demote').setDescription('Update a member rank').addStringOption(o=>o.setName('roblox').setDescription('Roblox username').setRequired(true)).addStringOption(o=>o.setName('rank').setDescription('New rank').setRequired(true)),
 new SlashCommandBuilder().setName('cert').setDescription('Add a certification to a member').addStringOption(o=>o.setName('roblox').setDescription('Roblox username').setRequired(true)).addStringOption(o=>o.setName('certification').setDescription('Certification name').setRequired(true)),
 new SlashCommandBuilder().setName('award').setDescription('Add an award to a member').addStringOption(o=>o.setName('roblox').setDescription('Roblox username').setRequired(true)).addStringOption(o=>o.setName('award').setDescription('Award name').setRequired(true)),
 new SlashCommandBuilder().setName('division').setDescription('Change a member division').addStringOption(o=>o.setName('roblox').setDescription('Roblox username').setRequired(true)).addStringOption(o=>o.setName('division').setDescription('New division').setRequired(true)),
 new SlashCommandBuilder().setName('memberstatus').setDescription('Change a member status').addStringOption(o=>o.setName('roblox').setDescription('Roblox username').setRequired(true)).addStringOption(o=>o.setName('status').setDescription('New status').setRequired(true).addChoices({name:'Active',value:'Active'},{name:'LOA',value:'LOA'},{name:'Terminated',value:'Terminated'}))
].map(c=>c.toJSON());
async function sync(member, action, details, interaction) {
 const r = await fetch(`${process.env.API_PUBLIC_URL || `http://localhost:${process.env.PORT || 3000}`}/api/bot/member`, { method:'POST', headers:{'content-type':'application/json','x-ohp-bot-secret':process.env.BOT_API_SECRET}, body:JSON.stringify({member,action,details,actor:{id:interaction.user.id,username:interaction.user.tag}}) });
 const body = await r.json().catch(()=>({})); if (!r.ok) throw new Error(body.error || `API returned ${r.status}`); return body.member;
}
client.on('interactionCreate', async i => {
 if (!i.isChatInputCommand()) return;
 const allowed = (process.env.AUTHORIZED_ROLE_IDS || '').split(',').map(x=>x.trim()).filter(Boolean);
 if (!allowed.length || !i.member.roles.cache.some(role=>allowed.includes(role.id))) return i.reply({content:'You are not authorized to make roster changes.',ephemeral:true});
 await i.deferReply({ephemeral:true});
 try {
  const roblox = i.options.getString('roblox') || i.options.getUser('member')?.username;
  const member = { roblox_username:roblox };
  let action=i.commandName, details={};
  if(action==='hire'){const u=i.options.getUser('member');Object.assign(member,{discord_user_id:u.id,discord_username:u.tag,rank:i.options.getString('rank'),division:i.options.getString('division'),callsign:i.options.getString('callsign'),hire_date:new Date().toISOString().slice(0,10),status:'Active'});details={division:member.division,rank:member.rank,discord_user_id:u.id};}
  if(action==='promote'||action==='demote'){member.rank=i.options.getString('rank');details={new_rank:member.rank};}
  if(action==='division'){member.division=i.options.getString('division');details={new_division:member.division};}
  if(action==='memberstatus'){member.status=i.options.getString('status');details={new_status:member.status};}
  if(action==='cert'||action==='award'){
   const key=action==='cert'?'certifications':'awards'; const value=i.options.getString(action==='cert'?'certification':'award');
   // Read current roster so the new value is appended rather than replacing the list.
   const rr=await fetch(`${process.env.API_PUBLIC_URL || `http://localhost:${process.env.PORT || 3000}`}/api/roster`); const list=(await rr.json()).members||[]; const old=list.find(m=>m.roblox_username.toLowerCase()===roblox.toLowerCase());
   if(!old) throw new Error('Member not found. Use /hire first.'); member[key]=[...(old[key]||[]),value]; details={[action]:value};
  }
  const saved=await sync(member,action,details,i);
  await i.editReply(`Roster updated for **${saved.roblox_username}**. Action: **${action}**. The dashboard will refresh automatically.`);
 } catch(e){console.error(e);await i.editReply(`Could not sync roster update: ${e.message}`);}
});
client.once('ready',()=>console.log(`OHP bot online as ${client.user.tag}`));
(async()=>{const rest=new REST({version:'10'}).setToken(process.env.DISCORD_TOKEN);await rest.put(Routes.applicationGuildCommands(process.env.DISCORD_CLIENT_ID,process.env.DISCORD_GUILD_ID),{body:commands});await client.login(process.env.DISCORD_TOKEN);})().catch(console.error);
