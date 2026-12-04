// Reinforcements: a full stack started playing and somebody left. One button asks how many players
// are needed, then pings the reserves, topped up with the people who never voted if reserves are short.
const {
  ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder,
  ButtonBuilder, ButtonStyle, EmbedBuilder, PermissionFlagsBits
} = require('discord.js');
const sessionManager = require('../services/sessionManager');
const profiles = require('../services/profiles');
const valorantStats = require('../services/valorantStats');
const { reinforce: R, msg } = require('./phrases');

const WINDOW_MS = 12 * 60 * 60 * 1000; // after the match time, reinforcements can be called for this long
const COOLDOWN_MS = 60 * 1000;
const MAX_NEEDED = 50;
const CHUNK_SIZE = 50;

const inFlight = new Set();

function isStackFull(session) {
  return sessionManager.calculateRosters(session).team1.length >= (session.partySize || 5);
}

const canCallReinforcements = (session) => Boolean(session) && session.status !== 'cancelled' &&
  Boolean(session.partyStartSent) && Date.now() - session.partyTimestamp < WINDOW_MS && isStackFull(session);

function canRequest(interaction, session) {
  if (interaction.user.id === session.creator.id) return true;
  if (session.reinforcementPlayers?.includes(interaction.user.id)) return true;
  if (sessionManager.calculateRosters(session).teams.flat().some(p => p.userId === interaction.user.id)) return true;
  return Boolean(interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild));
}

// People who offered to play but are not in the first team: extra "sure", backups, "if last", "maybe"
function reserveIds(session, excluded = new Set()) {
  const roster = sessionManager.calculateRosters(session);
  const playing = new Set(roster.team1.map(p => p.userId));
  const reserves = [...roster.teams.slice(1).flat(), ...roster.backups, ...roster.maybes];
  return [...new Set(reserves.map(p => p.userId))].filter(id => !playing.has(id) && !excluded.has(id));
}

// Reserves first. If there are not enough of them (or none), also ping the members who never voted.
async function pickTargets(session, needed, requesterId, findUnresponsive) {
  const alreadyIn = new Set([requesterId, ...(session.reinforcementPlayers || [])]);
  const reserves = reserveIds(session, alreadyIn);
  if (reserves.length >= needed) return reserves;
  const silent = (await findUnresponsive()).filter(id => !alreadyIn.has(id) && !session.votes?.[id]);
  return [...new Set([...reserves, ...silent])];
}

function buildCallPayload(session) {
  const call = session.reinforcement;
  const full = call.joined.length >= call.needed;
  const embed = new EmbedBuilder()
    .setColor(full ? 0x00f59b : 0xff4655)
    .setTitle(full ? R.titleFull : R.title(call.needed - call.joined.length))
    .setDescription(R.description(call.requestedBy, call.joined.map(id => `<@${id}>`).join(' '), call.joined.length, call.needed));
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`rjoin_${call.id}_${session.id}`)
      .setLabel(R.btnJoin)
      .setStyle(ButtonStyle.Success)
      .setEmoji('🙋')
      .setDisabled(full)
  );
  return { embeds: [embed], components: [row] };
}

function buildNeededModal(session) {
  return new ModalBuilder()
    .setCustomId(`modal_reinforce_${session.id}`)
    .setTitle(R.modalTitle)
    .addComponents(new ActionRowBuilder().addComponents(
      new TextInputBuilder()
        .setCustomId('input_needed')
        .setLabel(R.modalLabel)
        .setStyle(TextInputStyle.Short)
        .setValue('1')
        .setMaxLength(2)
        .setRequired(true)
    ));
}

function refusal(interaction, session) {
  if (!session || session.guildId !== interaction.guildId) return msg.sessionNotFound;
  if (!canCallReinforcements(session)) return R.unavailable;
  if (!canRequest(interaction, session)) return R.notAllowed;
  const wait = (session.reinforcement?.createdAt || 0) + COOLDOWN_MS - Date.now();
  if (inFlight.has(session.id) || wait > 0) return R.cooldown(Math.max(5, Math.ceil(wait / 1000)));
  return null;
}

async function handleReinforceButton(interaction, sessionId) {
  const session = sessionManager.getSession(sessionId);
  const reason = refusal(interaction, session);
  if (reason) return interaction.reply({ content: reason, ephemeral: true });
  return interaction.showModal(buildNeededModal(session));
}

async function handleReinforceSubmit(interaction, sessionId, findUnresponsive) {
  const session = sessionManager.getSession(sessionId);
  const reason = refusal(interaction, session);
  if (reason) return interaction.reply({ content: reason, ephemeral: true });

  const text = interaction.fields.getTextInputValue('input_needed').trim();
  const needed = /^\d{1,2}$/.test(text) ? Number(text) : 0;
  if (needed < 1 || needed > MAX_NEEDED) {
    return interaction.reply({ content: R.invalid(MAX_NEEDED), ephemeral: true });
  }

  inFlight.add(session.id);
  try {
    await interaction.deferReply({ ephemeral: true });
    const targets = await pickTargets(session, needed, interaction.user.id,
      () => findUnresponsive(interaction.client, session, interaction.channel));
    if (targets.length === 0) return await interaction.editReply(R.nobody);

    session.reinforcement = { id: String(Date.now()), needed, joined: [], requestedBy: interaction.user.id, createdAt: Date.now() };

    for (let i = 0; i < targets.length; i += CHUNK_SIZE) {
      const chunk = targets.slice(i, i + CHUNK_SIZE);
      await interaction.channel.send({
        content: `🚨 ${chunk.map(id => `<@${id}>`).join(' ')}`,
        ...(i === 0 ? buildCallPayload(session) : {}),
        allowedMentions: { parse: [], users: chunk }
      });
    }
    sessionManager.persist();
    await interaction.editReply(R.sent(targets.length));
  } catch (err) {
    console.error(`❌ [Reinforcements] Call failed for ${session.id}:`, err.message);
    await interaction.editReply(R.failed).catch(() => {});
  } finally {
    inFlight.delete(session.id);
  }
}

// Add a newcomer to the players of the recap, with a rank snapshot so their RR change can be shown
async function addToRecap(session, userId) {
  session.reinforcementPlayers = [...new Set([...(session.reinforcementPlayers || []), userId])];
  const stats = session.stats;
  if (!stats) return;
  stats.players = [...new Set([...(stats.players || []), userId])];
  const profile = profiles.getProfile(userId);
  if (profile && valorantStats.isConfigured() && !stats.before?.[userId]) {
    const rank = await valorantStats.getRank(profile, { fresh: true }).catch(() => null);
    stats.before = { ...stats.before, [userId]: rank };
  }
}

// rjoin_<callId>_<sessionId>
async function handleJoinButton(interaction) {
  const [, callId, ...rest] = interaction.customId.split('_');
  const session = sessionManager.getSession(rest.join('_'));
  const call = session?.reinforcement;
  if (!session || session.guildId !== interaction.guildId || !call || call.id !== callId ||
      session.status === 'cancelled' || Date.now() - session.partyTimestamp >= WINDOW_MS) {
    return interaction.reply({ content: R.expired, ephemeral: true });
  }
  const userId = interaction.user.id;
  if (call.joined.includes(userId) || sessionManager.calculateRosters(session).team1.some(p => p.userId === userId)) {
    return interaction.reply({ content: R.alreadyIn, ephemeral: true });
  }
  if (call.joined.length >= call.needed) return interaction.reply({ content: R.full, ephemeral: true });

  call.joined.push(userId); // reserve the spot before any await
  await interaction.update(buildCallPayload(session));
  await addToRecap(session, userId);
  sessionManager.persist();
  await interaction.followUp({ content: R.joined(userId, call.requestedBy), allowedMentions: { parse: [], users: [call.requestedBy] } }).catch(() => {});
}

module.exports = {
  canCallReinforcements,
  reserveIds,
  pickTargets,
  handleReinforceButton,
  handleReinforceSubmit,
  handleJoinButton
};
