const assert = require('assert');
const sessionManager = require('./src/services/sessionManager');
const { buildSessionMessagePayload } = require('./src/bot/embedBuilder');
const { renderSessionBanner } = require('./src/bot/stampRenderer');

console.log('🧪 Starting Valobot Comprehensive Test Suite...\n');

// Test 1: Session creation and sender auto-vote
console.log('Test 1: Creating session & checking auto-vote...');
const session = sessionManager.createSession({
  creator: { id: 'host_42', username: 'HostPlayer', displayName: 'HostPlayer' },
  partySize: 5,
  partyTime: 'in 2h',
  voteDeadline: 'in 1h',
  targetRoleId: 'role_valo',
  targetRoleName: '@Valorant',
  targetMemberIds: ['host_42', 'player_2', 'player_3', 'player_4', 'player_5', 'player_6', 'player_7'],
  note: 'Ascendant 5-Stack Grind'
});

assert.strictEqual(session.partySize, 5);
assert.strictEqual(session.status, 'active');
assert.ok(session.votes['host_42'], 'Host should be auto-voted');
assert.strictEqual(session.votes['host_42'].status, 'sure');
console.log('✅ Test 1 passed: Host auto-voted as "sure"');

// Test 2: Casting votes and Team 1 roster filling
console.log('\nTest 2: Casting votes for players 2, 3, 4, 5...');
sessionManager.castVote(session.id, { id: 'player_2', username: 'Player2' }, 'sure');
sessionManager.castVote(session.id, { id: 'player_3', username: 'Player3' }, 'sure');
sessionManager.castVote(session.id, { id: 'player_4', username: 'Player4' }, 'sure');
sessionManager.castVote(session.id, { id: 'player_5', username: 'Player5' }, 'sure');

let roster = sessionManager.calculateRosters(session);
assert.strictEqual(roster.team1.length, 5, 'Team 1 should have exactly 5 players');
assert.strictEqual(roster.team1[0].userId, 'host_42', 'First slot is host');
assert.strictEqual(roster.team1[4].userId, 'player_5', 'Fifth slot is player_5');
console.log('✅ Test 2 passed: Team 1 has 5 locked players');

// Test 3: Overflow into Team 2 and Backups
console.log('\nTest 3: Adding 6 more "sure" players to test Team 2 formation...');
for (let i = 6; i <= 11; i++) {
  sessionManager.castVote(session.id, { id: `player_${i}`, username: `Player${i}` }, 'sure');
}
roster = sessionManager.calculateRosters(session);
assert.strictEqual(roster.team1.length, 5, 'Team 1 still has 5');
assert.strictEqual(roster.team2.length, 5, 'Team 2 formed with 5 players!');
assert.strictEqual(roster.teams.length, 3, 'Team 3 has the 11th player in progress');
console.log('✅ Test 3 passed: Team 2 automatically created with 5 players');

// Test 4: "If a last" fill logic
console.log('\nTest 4: Testing "If a last" filler logic...');
// Create a separate session with 4 players and 1 "if a last"
const s2 = sessionManager.createSession({
  creator: { id: 's2_host', username: 'Leader' },
  partySize: 5,
  partyTime: '22:00',
  voteDeadline: '21:30'
});
sessionManager.castVote(s2.id, { id: 's2_p2', username: 'P2' }, 'sure');
sessionManager.castVote(s2.id, { id: 's2_p3', username: 'P3' }, 'sure');
sessionManager.castVote(s2.id, { id: 's2_p4', username: 'P4' }, 'sure');
sessionManager.castVote(s2.id, { id: 's2_filler', username: 'Filler' }, 'if_last');

let r2 = sessionManager.calculateRosters(s2);
assert.strictEqual(r2.team1.length, 5, 'Team 1 should be completed to 5 with the "if_last" player');
assert.strictEqual(r2.team1[4].userId, 's2_filler', 'Filler filled the 5th spot');
console.log('✅ Test 4 passed: "If a last" voter automatically completed 5-stack');

// Test 5: Host removing / changing vote
console.log('\nTest 5: Testing vote change and removal...');
sessionManager.castVote(s2.id, { id: 's2_host', username: 'Leader' }, 'maybe');
assert.strictEqual(s2.votes['s2_host'].status, 'maybe');

sessionManager.castVote(s2.id, { id: 's2_host', username: 'Leader' }, 'remove');
assert.strictEqual(s2.votes['s2_host'], undefined, 'Host vote removed');
console.log('✅ Test 5 passed: Vote updated to maybe and removed');

// Test 6: Cancellation and Diagonal CANCELLED stamp
console.log('\nTest 6: Cancelling session and generating CANCELLED stamp banner...');
sessionManager.cancelSession(session.id, { id: 'host_42', username: 'HostPlayer' });
assert.strictEqual(session.status, 'cancelled');

const cancelledBannerBuffer = renderSessionBanner(session, roster, true);
assert.ok(cancelledBannerBuffer && cancelledBannerBuffer.length > 1000, 'Stamp buffer generated');
console.log(`✅ Test 6 passed: CANCELLED stamp generated (${cancelledBannerBuffer.length} bytes)`);

// Test 7: Discord Embed Builder payload verification
console.log('\nTest 7: Verifying Discord Embed & ActionRows payload...');
const discordPayload = buildSessionMessagePayload(session, roster, 'https://valobot.example.com');
assert.ok(discordPayload.embeds.length === 1, 'Has embed');
assert.ok(discordPayload.components.length === 2, 'Has 2 action rows');
assert.ok(discordPayload.files.length === 1, 'Has banner attachment');
assert.ok(discordPayload.embeds[0].data.title.includes('ANNULÉ'), 'Title indicates cancelled');
console.log('✅ Test 7 passed: Discord payload generated with buttons and attachments');

// Test 8: Timezone parsing & formatting
console.log('\nTest 8: Verifying Timezone parsing and formatting...');
const refDate = new Date('2026-10-28T17:00:00.000Z');
const parsedCet = sessionManager.parseTimeString('21:00 CET', refDate);
const parsedUtc = sessionManager.parseTimeString('21:00 UTC', refDate);
assert.strictEqual(parsedCet.toISOString(), '2026-10-28T20:00:00.000Z', '21:00 CET should be 20:00:00 UTC');
assert.strictEqual(parsedUtc.toISOString(), '2026-10-28T21:00:00.000Z', '21:00 UTC should be 21:00:00 UTC');
console.log('✅ Test 8 passed: Timezone parsing correctly converts CET and UTC');

// Test 9: Unlogged web vote prevention & purge
console.log('\nTest 9: Testing unlogged web vote rejection and purge...');
const testSession = sessionManager.createSession({
  creator: { id: 'auth_host', username: 'AuthHost' },
  partySize: 5,
  partyTime: 'in 1h'
});

// Voting from web without logged-in Discord user should fail
assert.throws(() => {
  sessionManager.castVote(testSession.id, { id: 'web_abc12', username: 'Web Player' }, 'sure', { source: 'web' });
}, /Authentication required/, 'Should reject unauthenticated web votes');

// Inject a mock unlogged vote manually to test purgeUnloggedVotes
testSession.votes['web_ghost'] = {
  userId: 'web_ghost',
  username: 'Web Player',
  status: 'sure'
};
assert.ok(testSession.votes['web_ghost'], 'Ghost vote added');
const purgedCount = sessionManager.purgeUnloggedVotes();
assert.strictEqual(testSession.votes['web_ghost'], undefined, 'Ghost vote should be purged');
assert.ok(purgedCount >= 1, 'Should report purged count');
console.log('✅ Test 9 passed: Unlogged web votes rejected and purged');

// Test 10: 30-minute prior reminder ping for unresponsive channel members
(async () => {
  console.log('\nTest 10: Testing 30-min prior reminder and unresponsive user detection...');
  const reminderSession = sessionManager.createSession({
    creator: { id: 'reminder_host', username: 'Host' },
    partySize: 5,
    partyTime: 'in 2h',
    targetMemberIds: ['reminder_host', 'user_a', 'user_b', 'user_c']
  });

  // user_a votes 'sure'
  sessionManager.castVote(reminderSession.id, { id: 'user_a', username: 'UserA' }, 'sure');

  // Mock Discord client and channel
  const mockChannel = {
    isTextBased: () => true,
    members: new Map([
      ['user_a', { user: { id: 'user_a', bot: false } }],
      ['user_b', { user: { id: 'user_b', bot: false } }],
      ['user_c', { user: { id: 'user_c', bot: false } }],
      ['user_d', { user: { id: 'user_d', bot: false } }],
      ['bot_user', { user: { id: 'bot_user', bot: true } }]
    ]),
    messages: {
      fetch: async () => new Map()
    }
  };

  const mockClient = {
    user: { id: 'valobot_id' },
    channels: {
      fetch: async () => mockChannel
    }
  };

  const { getUnresponsiveChannelMembers } = require('./src/bot/handlers');
  const unresponsive = await getUnresponsiveChannelMembers(mockClient, reminderSession, mockChannel);

  // Host and user_a voted. bot_user is bot. valobot_id is bot.
  // Unresponsive should be user_b, user_c, and user_d!
  assert.ok(!unresponsive.includes('reminder_host'), 'Host should not be marked unresponsive');
  assert.ok(!unresponsive.includes('user_a'), 'Voted user should not be marked unresponsive');
  assert.ok(!unresponsive.includes('bot_user'), 'Bots should not be marked unresponsive');
  assert.ok(unresponsive.includes('user_b'), 'user_b should be unresponsive');
  assert.ok(unresponsive.includes('user_c'), 'user_c should be unresponsive');
  assert.ok(unresponsive.includes('user_d'), 'user_d should be unresponsive');

  const roleReminderSession = {
    ...reminderSession,
    guildId: 'guild_1',
    targetRole: { id: 'target_role' },
    targetMemberIds: ['user_b', 'user_c']
  };
  const roleUnresponsive = await getUnresponsiveChannelMembers(mockClient, roleReminderSession, mockChannel);
  assert.deepStrictEqual(roleUnresponsive.sort(), ['user_b', 'user_c'], 'Reminder should only include unresponsive members of the target role');

  // Test reminder event triggering
  let reminderFired = false;
  sessionManager.once('sessionReminder', (s) => {
    if (s.id === reminderSession.id) reminderFired = true;
  });
  sessionManager.triggerReminder(reminderSession.id);
  assert.strictEqual(reminderFired, true, 'Reminder event should fire');
  assert.strictEqual(reminderSession.reminderSent, true, 'reminderSent flag should be set');

  console.log('✅ Test 10 passed: Reminder and unresponsive user detection verified');

  // Test 11: Customizable ping target and reminder prior settings
  console.log('\nTest 11: Testing customizable ping target and reminder prior...');
  const { parsePingSettingsInput } = require('./src/bot/handlers');
  const phrases = require('./src/bot/phrases');

  // Test modal input parsing
  const opt1 = parsePingSettingsInput('only on time, 15m');
  assert.strictEqual(opt1.pingTarget, 'only_on_time');
  assert.strictEqual(opt1.reminderPrior, '15m');

  const opt2 = parsePingSettingsInput('role, 1h');
  assert.strictEqual(opt2.pingTarget, 'role');
  assert.strictEqual(opt2.reminderPrior, '1h');

  const opt3 = parsePingSettingsInput('none, off');
  assert.strictEqual(opt3.pingTarget, 'none');
  assert.strictEqual(opt3.reminderPrior, 'off');

  const opt4 = parsePingSettingsInput('');
  assert.strictEqual(opt4.pingTarget, 'role');
  assert.strictEqual(opt4.reminderPrior, '15m');

  const reminderDescription = phrases.channel.reminderDescription('Competitive 5-Stack', 1794231600, 2, 5);
  assert.ok(reminderDescription.startsWith('La session **"Competitive 5-Stack"**'), 'Reminder should start with the session details');
  assert.ok(!reminderDescription.includes('Vote maintenant'), 'Reminder should omit the extra voting phrase');
  assert.ok(!reminderDescription.includes('Ton « j’arrive »'), 'Reminder should omit the random intro');

  // Test session creation with custom pingTarget and reminderPrior
  const customSession = sessionManager.createSession({
    creator: { id: 'custom_host', username: 'CustomHost' },
    partySize: 5,
    partyTime: 'in 3h',
    pingTarget: 'only_on_time',
    reminderPrior: '15m'
  });
  assert.strictEqual(customSession.pingTarget, 'only_on_time');
  assert.strictEqual(customSession.reminderPrior, '15m');

  const defaultPingSession = sessionManager.createSession({
    creator: { id: 'default_ping_host', username: 'DefaultPingHost' },
    partySize: 5,
    partyTime: 'in 3h'
  });
  assert.strictEqual(defaultPingSession.pingTarget, 'role', 'Default ping target should be the target role');

  // Test session with disabled reminder (off)
  const silentSession = sessionManager.createSession({
    creator: { id: 'silent_host', username: 'SilentHost' },
    partySize: 5,
    partyTime: 'in 2h',
    pingTarget: 'none',
    reminderPrior: 'off'
  });
  assert.strictEqual(silentSession.pingTarget, 'none');
  assert.strictEqual(silentSession.reminderPrior, 'off');
  assert.ok(!sessionManager.reminderTimers.has(silentSession.id), 'Disabled reminder should not schedule a timer');

  console.log('✅ Test 11 passed: Custom ping target and reminder prior settings verified');

  // Test 12: Smart open time parsing (now, tomorrow, future days, any time of day)
  console.log('\nTest 12: Testing open flexible time parsing (now, future days, any time)...');
  const baseWed = new Date('2026-10-28T20:00:00.000Z');

  // "now"
  const parsedNow = sessionManager.parseTimeString('now', baseWed);
  assert.strictEqual(parsedNow.getTime(), baseWed.getTime(), 'now should match baseDate');

  // "tomorrow 20:00"
  const parsedTomorrow = sessionManager.parseTimeString('tomorrow 20:00', baseWed);
  assert.strictEqual(parsedTomorrow.getDate(), baseWed.getDate() + 1, 'tomorrow should be next day');

  // "in 2 days 18:30"
  const parsedIn2Days = sessionManager.parseTimeString('in 2 days 18:30', baseWed);
  assert.strictEqual(parsedIn2Days.getDate(), baseWed.getDate() + 2, 'in 2 days should advance 2 days');

  // "friday 21:00" (Base is Wednesday Oct 28 -> Friday is Oct 30)
  const parsedFriday = sessionManager.parseTimeString('friday 21:00', baseWed);
  assert.strictEqual(parsedFriday.getDay(), 5, 'friday should have getDay() === 5');

  // Any time of the day: e.g. 14:00, 16:30, 08:00
  const parsed14 = sessionManager.parseTimeString('14:00', baseWed);
  assert.ok(parsed14 instanceof Date, '14:00 should be parsed as valid Date');

  // Test Discord Autocomplete Handler
  const { handleAutocomplete } = require('./src/bot/handlers');
  let autocompleteResponses = null;
  const mockAutocompleteInteraction = {
    options: {
      getFocused: () => ({ name: 'party_time', value: 'tom' })
    },
    respond: async (items) => {
      autocompleteResponses = items;
    }
  };
  await handleAutocomplete(mockAutocompleteInteraction);
  assert.ok(Array.isArray(autocompleteResponses), 'Autocomplete should return array');
  assert.ok(autocompleteResponses.some(r => r.value.includes('tomorrow')), 'Should suggest tomorrow options');

  console.log('✅ Test 12 passed: Open time parsing and Discord autocomplete verified');

  // Test 13: Strict validation for invalid/gibberish time inputs
  console.log('\nTest 13: Testing strict rejection of invalid time strings...');
  const invalidInputs = ['gibberish', 'asdf123', 'someday', 'not a time', 'tomorrow maybe'];
  for (const inv of invalidInputs) {
    const res = sessionManager.parseTimeString(inv, baseWed);
    assert.strictEqual(res, null, `Invalid string "${inv}" should return null`);
  }
  console.log('✅ Test 13 passed: Invalid time inputs properly rejected');

  // Test 14: latest play session without a party
  console.log('\nTest 14: Testing latest play session selection (5h break)...');
  const { latestPlaySession } = require('./src/bot/statsReport');
  const hour = 60 * 60 * 1000;
  const at = (h) => ({ matchId: `m${h}`, startedAt: h * hour });
  assert.deepStrictEqual(latestPlaySession([at(1), at(30), at(34), at(35), at(10)]).map(m => m.matchId), ['m35', 'm34', 'm30']);
  assert.deepStrictEqual(latestPlaySession([at(10), at(15)]).map(m => m.matchId), ['m15'], 'a 5h pause is a new session');
  assert.deepStrictEqual(latestPlaySession([]), []);
  console.log('✅ Test 14 passed');

  // Test 15: gamble mode parsing, scoring and secrecy
  console.log('\nTest 15: Testing gamble mode...');
  const gamble = require('./src/bot/gamble');
  const raw = { rr: '+25', wins: '2', losses: '1', kills: '45', deaths: '38' };
  const { prediction } = gamble.parsePrediction(raw);
  assert.strictEqual(prediction.rr, 25);
  assert.strictEqual(gamble.parsePrediction({ ...raw, wins: '-1' }).invalid, 'wins');
  assert.strictEqual(gamble.parsePrediction({ ...raw, kills: 'beaucoup' }).invalid, 'kills');
  assert.strictEqual(gamble.scorePrediction(prediction, { ...prediction }), 100);
  assert.strictEqual(gamble.scorePrediction(prediction, { ...prediction, rr: null }), 100, 'unknown RR is ignored');
  assert.strictEqual(gamble.scorePrediction(prediction, { ...prediction, wins: 3 }), 90);
  const betSession = sessionManager.createSession({ creator: { id: 'bet_host' }, partySize: 2, partyTime: 'in 2h' });
  betSession.bets = { bet_host: prediction };
  assert.ok(gamble.isBettingOpen(betSession));
  assert.strictEqual(sessionManager.toPublic(betSession).bets, undefined, 'bets stay secret');
  const revealed = gamble.buildGambleEmbed(betSession, new Map([['bet_host', { ...prediction, games: 3 }]]));
  assert.ok(revealed.data.description.includes('100/100'));
  console.log('✅ Test 15 passed');

  // Test 16: reinforcements
  console.log('\nTest 16: Testing reinforcement targets and button...');
  const reinforcements = require('./src/bot/reinforcements');
  const full = sessionManager.createSession({ creator: { id: 'r_host' }, partySize: 2, partyTime: 'in 2h' });
  sessionManager.castVote(full.id, { id: 'r_p2' }, 'sure');
  assert.ok(!reinforcements.canCallReinforcements(full), 'not before the match');
  full.partyStartSent = true;
  full.partyTimestamp = Date.now();
  assert.ok(reinforcements.canCallReinforcements(full));
  const buttons = buildSessionMessagePayload(full, sessionManager.calculateRosters(full)).components[1].components;
  assert.ok(buttons.some(b => b.data.custom_id === `reinforce_${full.id}`));
  const silent = async () => ['silent_1', 'silent_2'];
  assert.deepStrictEqual(await reinforcements.pickTargets(full, 1, 'r_host', silent), ['silent_1', 'silent_2'], 'no reserve: ping non-voters');
  full.votes.r_bench = { userId: 'r_bench', status: 'backup', timestamp: Date.now() };
  assert.deepStrictEqual(await reinforcements.pickTargets(full, 1, 'r_host', silent), ['r_bench'], 'enough reserves');
  assert.deepStrictEqual(await reinforcements.pickTargets(full, 3, 'r_host', silent), ['r_bench', 'silent_1', 'silent_2'], 'reserves short');
  console.log('✅ Test 16 passed');

  console.log('\n🎉 ALL 16 UNIT TESTS PASSED SUCCESSFULLY!\n');
  process.exit(0);
})();
