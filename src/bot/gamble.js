// Gamble mode: before the match, each player secretly predicts their own night (RR, wins, losses,
// kills, deaths). Predictions are revealed and scored in the recap.
const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, EmbedBuilder } = require('discord.js');
const sessionManager = require('../services/sessionManager');
const profiles = require('../services/profiles');
const valorantStats = require('../services/valorantStats');
const { gamble: G, stats: S } = require('./phrases');

const FIELDS = [
  { key: 'rr', min: -500, max: 500 },
  { key: 'wins', min: 0, max: 30 },
  { key: 'losses', min: 0, max: 30 },
  { key: 'kills', min: 0, max: 999 },
  { key: 'deaths', min: 0, max: 999 }
];

// Points lost per unit of error, each category being worth 100 points
const PENALTY = { rr: 2, wins: 50, losses: 50, kills: 5, deaths: 5 };

const isBettingOpen = (session) => Boolean(session) && session.status !== 'cancelled' &&
  !session.partyStartSent && Date.now() < session.partyTimestamp;

const isPlayer = (session, userId) =>
  sessionManager.calculateRosters(session).teams.flat().some(p => p.userId === userId);

// Strict integers only ("+25", "-18", "3"); returns { prediction } or { invalid: key }
function parsePrediction(raw) {
  const prediction = {};
  for (const { key, min, max } of FIELDS) {
    const text = String(raw[key] ?? '').trim().replace(/^−/, '-');
    const value = /^[+-]?\d{1,4}$/.test(text) ? Number(text) : NaN;
    if (!Number.isInteger(value) || value < min || value > max) return { invalid: key };
    prediction[key] = value;
  }
  return { prediction };
}

// Average of the categories that can be compared (RR needs a rank snapshot before and after)
function scorePrediction(prediction, actual) {
  const points = FIELDS
    .filter(({ key }) => Number.isFinite(actual[key]))
    .map(({ key }) => Math.max(0, 100 - Math.abs(prediction[key] - actual[key]) * PENALTY[key]));
  return points.length ? Math.round(points.reduce((a, b) => a + b, 0) / points.length) : 0;
}

// actuals: Map(userId -> { games, rr, wins, losses, kills, deaths })
function buildGambleEmbed(session, actuals) {
  const bets = Object.entries(session.bets || {});
  if (bets.length === 0) return null;

  const scored = [];
  const skipped = [];
  for (const [userId, prediction] of bets) {
    const actual = actuals.get(userId);
    if (!actual || actual.games === 0) skipped.push(userId);
    else scored.push({ userId, prediction, actual, score: scorePrediction(prediction, actual) });
  }
  scored.sort((a, b) => b.score - a.score);

  const blocks = scored.map((entry, i) => G.resultBlock(i, entry));
  if (skipped.length) blocks.push(G.notScored(skipped.map(id => `<@${id}>`).join(' ')));

  let description = scored.length ? `${G.winner(scored.filter(e => e.score === scored[0].score))}\n\n` : '';
  for (const block of blocks) {
    if (description.length + block.length > 2500) break;
    description += `${block}\n`;
  }
  return new EmbedBuilder().setColor(0xf5a623).setTitle(G.resultTitle).setDescription(description.trim());
}

function buildBetModal(session, existing = null) {
  const modal = new ModalBuilder().setCustomId(`modal_bet_${session.id}`).setTitle(G.modalTitle);
  for (const { key } of FIELDS) {
    const input = new TextInputBuilder()
      .setCustomId(`bet_${key}`)
      .setLabel(G.labels[key])
      .setStyle(TextInputStyle.Short)
      .setPlaceholder(G.placeholders[key])
      .setMaxLength(5)
      .setRequired(true);
    if (existing) input.setValue(String(existing[key]));
    modal.addComponents(new ActionRowBuilder().addComponents(input));
  }
  return modal;
}

// Reason why this user cannot bet right now, or null
function betRefusal(interaction, session) {
  if (!session || session.guildId !== interaction.guildId) return S.noSession;
  if (!valorantStats.isConfigured()) return S.notEnabled;
  if (!isBettingOpen(session)) return G.closed;
  if (!isPlayer(session, interaction.user.id)) return G.notPlayer;
  if (!profiles.getProfile(interaction.user.id)) return G.notLinked;
  return null;
}

async function handleBetButton(interaction, sessionId) {
  const session = sessionManager.getSession(sessionId);
  const refusal = betRefusal(interaction, session);
  if (refusal) return interaction.reply({ content: refusal, ephemeral: true });
  return interaction.showModal(buildBetModal(session, session.bets?.[interaction.user.id]));
}

async function handleBetSubmit(interaction, sessionId) {
  const session = sessionManager.getSession(sessionId);
  const refusal = betRefusal(interaction, session);
  if (refusal) return interaction.reply({ content: refusal, ephemeral: true });

  const raw = Object.fromEntries(FIELDS.map(({ key }) => [key, interaction.fields.getTextInputValue(`bet_${key}`)]));
  const { prediction, invalid } = parsePrediction(raw);
  if (invalid) return interaction.reply({ content: G.invalid(G.labels[invalid]), ephemeral: true });

  session.bets = session.bets || {};
  session.bets[interaction.user.id] = prediction;
  sessionManager.persist();
  await interaction.reply({ content: G.saved(prediction), ephemeral: true });
  // Public teaser, without the numbers
  await interaction.followUp({ content: G.announce(interaction.user.id), allowedMentions: { parse: [] } }).catch(() => {});
}

module.exports = {
  isBettingOpen,
  parsePrediction,
  scorePrediction,
  buildGambleEmbed,
  handleBetButton,
  handleBetSubmit
};
