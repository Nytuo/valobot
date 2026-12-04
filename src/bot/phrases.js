// Phrases du bot : français, humour d'informaticien (dev, ops, algo, réseau)
const pick = (list) => list[Math.floor(Math.random() * list.length)];

const recruitment = [
  "🔎 `SELECT * FROM amis WHERE dispo = true;` → 0 rows. On cherche un 5ème, désespérément.",
  "📣 Offre de stage : 5ème joueur. Stack technique : une souris, un clavier, zéro ragequit.",
  "🖥️ La party tourne en mode dégradé. Besoin de scaler horizontalement : ramenez vos fraises.",
  "🐛 Ce soir on tente un déploiement en prod un vendredi : jouer ensemble ET communiquer.",
  "🔁 `while (joueurs < 5) { ping(tout_le_monde); }` Aidez-nous à sortir de la boucle.",
  "🐳 `docker compose up squad` a échoué : conteneurs manquants. C'est vous, les conteneurs."
];

const joined = [
  "{name} a rejoint la squad ! `git merge` sans conflit, c'est assez rare pour être signalé. 🔀",
  "{name} vient de se connecter. Handshake TCP validé : SYN, SYN-ACK, « j'arrive ». 🤝",
  "Nouveau process détecté : {name}. Consommation RAM : élevée. Utilité : à benchmarker. 📈",
  "{name} a été ajouté à la stack. Dernier arrivé, premier dépilé (LIFO oblige). 📚",
  "{name} rejoint la party et jure que « ça marche sur sa machine ». 💻"
];

const locked = [
  "⏳ **Deadline passée**, mais comme sur tout projet IT, elle reste négociable jusqu'au match. 📅",
  "⏳ **Votes en feature freeze**... avec les hotfix de dernière minute acceptés. 🔧"
];

const lockedSquad = [
  "Build réussi, squad compilée ! Zéro warning (on ne les a pas lus) : {mentions}",
  "Pipeline au vert ! Hydratez-vous et videz votre cache avant le round 1 : {mentions}",
  "Squad déployée en prod. Aucun rollback possible : {mentions}"
];

const cancelled = [
  "🛑 **Session annulée** par {who}. `kill -9`, sans sommation. 💀",
  "🛑 **Annulé** par {who}. Ticket fermé en « won't fix ». 🎫"
];

const flopTitles = [
  "🪑 404 : squad not found",
  "🦗 Connection timed out",
  "🫥 NullPointerException : joueurs"
];

const flopLines = [
  "Seulement **{n}/{size}** présents. Les autres sont bloqués sur une mise à jour Windows. 🪟",
  "**{n}/{size}** joueurs : le quorum du cluster n'est pas atteint. 🗳️",
  "**{n}/{size}** ! Les autres ont dû partir en garbage collection. 🗑️",
  "Il manque du monde (**{n}/{size}**). Paquets perdus quelque part entre le canapé et le PC. 📦"
];

const reminders = [
  "Le match commence dans **{label}** ! Lance Valo maintenant, Vanguard va sûrement réclamer un reboot. 🔄",
  "Plus que **{label}** ! Ton « j'arrive » est toujours à l'état *pending*. ⏳",
  "**{label}** avant la game. `sudo apt install bouteille-d-eau` et reviens. 🥤",
  "**{label}** avant le match ! Ceux qui n'ont pas voté : on voit vos requêtes dans les logs. 👀"
];

const statsBefore = [
  "Snapshot avant la game ! On fera un `git diff` après pour pleurer ensemble. 📸",
  "Backup des rangs effectué. En cas de désastre, on ne pourra quand même rien restaurer. 💾",
  "Baseline du benchmark enregistrée. Toute régression sera attribuée au dernier commit. 📊"
];

const statsAfter = [
  "Voici le post-mortem ! « Blameless », évidemment. (C'est la faute du réseau.) 🧾",
  "Les logs sont tombés. Quelques erreurs non gérées à signaler. 🪵",
  "Tests terminés. Pour les réclamations, ouvrez un ticket, il sera lu en 2038. 📮"
];

const mvp = [
  "👑 MVP de la soirée : {name} avec **{acs} ACS**. Complexité O(1) : un tir, un kill. ⚡",
  "👑 {name} a porté la squad avec **{acs} ACS**. Single point of success. 🏗️",
  "👑 {name} (**{acs} ACS**) a clairement les droits `root` sur le lobby. 🔑"
];

const boulet = [
  "🥔 Mention « legacy code » : {name} (**{acs} ACS**). Personne ne sait comment ça tient encore. 🏚️",
  "🥔 {name} ferme la marche avec **{acs} ACS**. Probablement en train de tourner sur un Pentium II. 🐢",
  "🥔 {name} (**{acs} ACS**) : « Ce n'est pas un bug, c'est une feature. » 🐞"
];

const voteAck = {
  sure: "🟢 Présent ! `HTTP 200 OK`. ✅",
  maybe: "🟡 Un « peut-être »... une Promise non résolue, quoi. 🤷",
  if_last: "🟣 Noté en fallback : le `catch` de la squad, on t'appelle si ça plante. 🦇",
  backup: "🟠 Remplaçant noté ! Tu es notre serveur de secours, reste allumé. 🔌",
  no: "🔴 Non ? `403 Forbidden`, on a compris. 🚫",
  remove: "🗑️ Vote effacé. `DROP TABLE` propre, aucune trace. 🙈"
};

// ---------- Interaction replies (errors, confirmations) ----------
const msg = {
  guildOnly: "⛔ Cette commande ne marche que dans un serveur. « Hors scope, ferme le ticket. »",
  guildOnlyShort: "⛔ Cette commande ne marche que dans un serveur.",
  channelRestricted: (mentions) => `⛔ **Channel Restricted:** Valobot commands are locked to ${mentions} on this server.`,
  channelRestrictedModal: "⛔ **Channel Restricted:** Valobot votes cannot be launched in this channel.",
  invalidTime: (time, withAutocomplete = false) =>
    `❌ **Invalid Match Time:** \`${time}\` could not be recognized.\n💡 **Allowed examples:** \`21:00\`, \`in 30m\`, \`in 1h\`, \`tomorrow 20:30\`, \`now\`${withAutocomplete ? ', or pick from the autocomplete suggestions' : ''}.`,
  createFailed: (detail) => `❌ Impossible de créer la session : ${detail}`,
  launchFailed: (detail) => `❌ Impossible de lancer la session : ${detail}`,
  internalError: "erreur interne.",
  sessionNotFound: "⚠️ Session not found or expired.",
  sessionNotFoundShort: "⚠️ Session not found.",
  voteOnCancelled: "🚫 Session annulée. Ce process est mort, inutile de lui envoyer des signaux. 🧟",
  votingClosed: "🔒 Le match a déjà commencé : `408 Request Timeout`. 😴",
  otherGuild: "⛔ Cette session appartient à un autre serveur.",
  voteRecorded: (ack) => `✅ Vote enregistré : ${ack}`,
  voteFailed: (err) => `❌ Impossible d'enregistrer ton vote : ${err}`,
  alreadyCancelled: "ℹ️ This session has already been cancelled.",
  cancelNotAllowed: (creatorId) => `⛔ \`Permission denied\` : seul <@${creatorId}> ou un admin peut annuler. Et non, \`sudo\` ne marche pas. 🧙`,
  cancelDone: "🛑 **Session annulée !** Le tampon CANCELLED est commité et pushé en force. 🎭",
  cancelFailed: (err) => `❌ Could not cancel session: ${err}`
};

// ---------- Messages posted in the channel ----------
const channel = {
  recruitHeaderPing: (pingText) => `🎮 **ÇA RECRUTE POUR VALO !** ${pingText}`,
  recruitHeaderSilent: (pingTarget) => `🎮 **ÇA RECRUTE POUR VALO !** *(Notifs : ${pingTarget === 'only_on_time' ? "juste à l'heure H" : 'silencieux, mode ninja'})*`,
  cancelledNotEnough: "🛑 **Session annulée** : pas assez de joueurs. `Error: not enough threads` 🧵",
  theHost: "l'hôte",
  matchStarted: "🏁 **MATCH LANCÉ** — votes en lecture seule. `exit code 0`, GL HF 🤝",
  aPlayer: "Un joueur",
  defaultNote: "Competitive Stack",
  defaultNoteModal: "Valorant Stack",
  reminderTitle: (label) => `⏰ MATCH DANS ${label.toUpperCase()} — ON ATTEND TA RÉPONSE`,
  reminderLabelHours: (h) => `${h} hour(s)`,
  reminderLabelMinutes: (m) => `${m} minutes`,
  reminderDescription: (note, partyUnix, locked, size) =>
    `La session **"${note}"** démarre <t:${partyUnix}:R> !\n\n` +
    `🛡️ **Squad actuelle :** **${locked}/${size}**\n` +
    `⏰ **Début du match :** <t:${partyUnix}:t> (<t:${partyUnix}:F>)`,
  reminderFooter: (label) => `Valobot • Rappel automatique ${label} avant le match`,
  reminderButton: "👉 Aller voter (c'est O(1))",
  flopContent: (n, size, mentions) => `💀 **FLOP DU MATCH** — seulement ${n}/${size} joueur(s) présent(s) à l'heure prévue. ${mentions}`,
  flopDescription: (note) => `La partie **${note}** devait commencer maintenant.`,
  flopFooter: "Valobot • Match flop"
};

// ---------- Session embed (title, fields, buttons) ----------
const embed = {
  titleCancelled: (n) => `🚫 [ANNULÉ] SESSION VALORANT ${n}-STACK`,
  titleStarted: (n) => `🏁 [MATCH LANCÉ] SESSION VALORANT ${n}-STACK`,
  titleLocked: (n) => `⏳ [DEADLINE PASSÉE] SESSION VALORANT ${n}-STACK`,
  titleOpen: (n) => `🎯 RECRUTEMENT VALORANT • [${n}-STACK]`,
  none: "None",
  header: (roleMention, creatorId, note) => `**Cible :** ${roleMention} • **Organisé par :** <@${creatorId}>\n**Mode / Note :** ${note}\n`,
  cancelledAuto: "\n> ⚠️ **SESSION ANNULÉE AUTOMATIQUEMENT** : pas assez de joueurs au moment du match.\n> `Process terminated: not enough players.`\n",
  cancelledBy: (who) => `\n> ⚠️ **SESSION ANNULÉE** par ${who}.\n> \`SIGTERM\` reçu, les votes sont terminés.\n`,
  started: "\n> 🏁 **Le match a commencé.** Les votes sont clos. `git push --force-with-gg`\n",
  locked: "\n> ⏳ **Deadline dépassée**, mais les retardataires sont acceptés jusqu'au match. « Eventual consistency »\n",
  fieldStart: "⏰ Début du match",
  fieldDeadline: "⏳ Deadline des votes",
  hostSaid: (text) => `*(Hôte : ${text})*`,
  fieldSquad: "🛡️ Squad",
  squadValue: (n, size) => `**${n}/${size} en place**`,
  badgeHost: " *(Hôte)*",
  badgeFiller: " *(Bouche-trou)*",
  badgeBackup: " *(Remplaçant)*",
  freeSpotTeam1: (i) => `*[Slot ${i} : \`undefined\`]*`,
  freeSpot: "*[Place libre]*",
  team1Name: (n, size) => `⚔️ ÉQUIPE 1 (${n}/${size})`,
  team1Empty: "*Personne... `Array(0)`*",
  team2Name: (n, size) => `⚔️ ÉQUIPE 2 (${n}/${size})`,
  backups: (n) => `🎒 Banc de touche (${n})`,
  maybes: (n) => `🤔 Peut-être (${n}) 🐇`,
  ifLast: (n) => `⚡ Si dernier recours (${n})`,
  declined: (n) => `❌ Indispo / Lâches (${n})`,
  unresponsive: (n) => `👻 Aux abonnés absents (${n})`,
  footer: (id) => `Session ID: ${id} • Valobot by Nytuo`,
  btnSure: "Je suis chaud",
  btnMaybe: "Je tente (peut-être)",
  btnIfLast: "Si dernier recours",
  btnBackup: "Remplaçant",
  btnNo: "Nan, flemme",
  btnRemove: "Effacer mon vote",
  btnCancelled: "Annulé",
  btnCancel: "Annuler",
  btnResults: "Résultats",
  btnBet: "Parier",
  btnReinforce: "Renforts",
  btnDashboard: "Dashboard web"
};

// ---------- Stats / results ----------
const stats = {
  footer: "Valobot • Données HenrikDev API • Non affilié à Riot Games",
  unknownRank: "*rang inconnu*",
  errRateLimited: (seconds) => `Trop de requêtes vers l'API de stats, réessaie dans ${seconds}s. \`429 Too Many Requests\` 🐢`,
  errUnauthorized: "La clé API de stats est invalide ou absente (admin du bot : vérifie `HENRIK_API_KEY`).",
  errUnavailable: "L'API de stats ne répond pas pour le moment. « As-tu essayé d'éteindre et rallumer ? » 🔧",
  notLinked: (userId) => `<@${userId}> — 🔗 pas lié (\`/valolink\`)`,
  beforeTitle: "📊 Avant la partie : état des lieux",
  whenDoneName: "Quand c'est fini",
  whenDoneValue: "Clique sur **📊 Résultats** sous le message de la session (ou tape `/valoresult`). Plusieurs parties dans la soirée ? Le bilan les additionne toutes.",
  resultTitle: "🏁 Bilan de la soirée",
  nobodyLinked: "Personne n'a lié son compte Riot. Tapez `/valolink riot_id:Pseudo#TAG` puis relancez le bilan. « `SELECT` sur une table vide. » 🕳️",
  noGames: (allModes) =>
    `Aucune partie ${allModes ? '' : 'compétitive '}jouée ensemble détectée depuis le début de la session.${allModes ? '' : ' Pour inclure les autres modes : `/valoresult all:True`.'} Les parties mettent parfois une minute à apparaître : réessaie dans un instant. « L'API est en cohérence éventuelle. » 🧘`,
  gamesPlayed: (n) => `🎮 Parties jouées (${n})`,
  rankLabel: (text) => `Rang : ${text}`,
  noSquadGame: "*Pas de partie avec l'escouade.*",
  gamesLine: (g, w, l) => `Parties : **${g}** (${w}V-${l}D)`,
  kdaLine: (k, d, a, kda) => `K/D/A : **${k}/${d}/${a}** · KDA **${kda}**`,
  avgLine: (acs, adr, hs) => `ACS moy. : **${acs}** · ADR **${adr}** · HS **${hs}%**`,
  agentsField: "🎭 Agents joués",
  agentsValue: "Un portrait par partie, dans l'ordre. Bordure verte = victoire, rouge = défaite.",
  noStatsFor: "🔗 Pas de stats pour",
  noStatsForValue: (n) => `${n} joueur(s) sans compte lié. Utilise \`/valolink\` pour apparaître dans le prochain bilan.`,
  guildOnly: "⛔ Seulement dans un serveur.",
  notEnabled: "📊 Les stats ne sont pas activées sur ce bot (`HENRIK_API_KEY` manquante).",
  noSession: "🤷 Aucune session trouvée ici.",
  lastSessionTitle: "🏁 Bilan de ta dernière session de jeu",
  lastSessionNeedsLink: "🔗 Aucune session récente ici. Lie ton compte avec `/valolink` pour avoir le bilan de ta dernière session de jeu.",
  noRecentGames: (allModes) =>
    `Aucune partie ${allModes ? '' : 'compétitive '}trouvée dans ta dernière session de jeu.${allModes ? '' : ' Essaie `/valoresult all:True` pour les autres modes.'} \`0 rows returned\` 🧘`,
  sessionCancelled: "🚫 Session annulée, pas de bilan à faire.",
  notStarted: "⏳ Le match n'a pas encore commencé. Reviens quand c'est fini !",
  notAllowed: "⛔ Seuls l'hôte et les joueurs de la session peuvent demander le bilan.",
  cooldown: (s) => `🐢 Un bilan vient d'être demandé, patiente ${s}s.`,
  failed: (text) => `❌ ${text}`,
  invalidRiotId: "❌ Riot ID invalide. Format attendu : `Pseudo#TAG` (ex. `Nytuo#EUW`). « Erreur de syntaxe : `#` attendu. »",
  accountNotFound: (name, tag, region) => `❌ Compte **${name}#${tag}** introuvable en région \`${region}\`. Vérifie l'orthographe et la région.`,
  linked: (label, region, url) => `✅ Compte lié : **${label}** (\`${region}\`). Tu apparaîtras dans les bilans de tes parties.\nProfil : ${url}\n*Retire-toi quand tu veux avec \`/valounlink\`.*`,
  unlinked: "🗑️ Compte Riot délié, tes données sont supprimées. « `rm -rf` sur tes données, et cette fois c'était voulu. »",
  notLinkedInfo: "ℹ️ Aucun compte lié."
};

// ---------- Gamble mode ----------
const gamble = {
  modalTitle: "🎰 Ton pari pour la soirée",
  labels: { rr: "RR gagnés/perdus (ex : +25 ou -18)", wins: "Victoires", losses: "Défaites", kills: "Kills (total)", deaths: "Morts (total)" },
  placeholders: { rr: "+25", wins: "2", losses: "1", kills: "45", deaths: "38" },
  closed: "🔒 Paris fermés : le match a commencé. Pas de `git commit --amend` sur le passé. 🕰️",
  notPlayer: "🎰 Seuls les joueurs de la squad peuvent parier. Vote d'abord !",
  notLinked: "🔗 Lie ton compte avec `/valolink` avant de parier, sinon impossible de vérifier.",
  invalid: (label) => `❌ Valeur invalide pour **${label}** : un nombre entier est attendu. \`NaN\` n'est pas un pari.`,
  saved: (p) => `🎰 Pari enregistré (modifiable jusqu'au match) : **${p.rr >= 0 ? '+' : ''}${p.rr} RR** · **${p.wins}V-${p.losses}D** · **${p.kills}** kills / **${p.deaths}** morts`,
  announce: (userId) => `🎰 <@${userId}> a posé un pari secret. Révélation au bilan.`,
  resultTitle: "🎰 Résultats des paris",
  winner: (entries) => `🏆 Meilleur oracle : ${entries.map(e => `<@${e.userId}>`).join(' ')} avec **${entries[0].score}/100**. Machine learning ou chance ? 🤖`,
  resultBlock: (i, { userId, prediction: p, actual: a, score }) => {
    const signed = (n) => Number.isFinite(n) ? `${n >= 0 ? '+' : ''}${n}` : '?';
    return `**${i + 1}.** <@${userId}> — **${score}/100**\n` +
      `RR ${signed(p.rr)} → ${signed(a.rr)} · V-D ${p.wins}-${p.losses} → ${a.wins}-${a.losses} · K/D ${p.kills}/${p.deaths} → ${a.kills}/${a.deaths}`;
  },
  notScored: (mentions) => `*Paris non vérifiables (aucune partie trouvée) : ${mentions}*`
};

// ---------- Reinforcements ----------
const reinforce = {
  modalTitle: "🚨 Appel à renforts",
  modalLabel: "Combien de joueurs manque-t-il ?",
  title: (n) => `🚨 BESOIN DE ${n} RENFORT${n > 1 ? 'S' : ''}`,
  titleFull: "✅ Renforts au complet",
  description: (requesterId, joined, count, needed) =>
    `<@${requesterId}> signale une perte de nœud dans le cluster. Qui prend le relais ?\n\n**${count}/${needed}** ${joined}`,
  btnJoin: "J'arrive",
  unavailable: "⏳ Les renforts s'appellent après le lancement d'un match à squad complète (pendant 12h).",
  notAllowed: "⛔ Seuls l'hôte et les joueurs de la session peuvent appeler des renforts.",
  cooldown: (s) => `🐢 Un appel vient d'être lancé, patiente ${s}s.`,
  invalid: (max) => `❌ Indique un nombre entre 1 et ${max}.`,
  nobody: "🦗 Personne à ping : ni réserviste, ni joueur sans vote.",
  sent: (n) => `📡 Appel envoyé à ${n} personne(s).`,
  failed: "❌ Impossible d'envoyer l'appel à renforts.",
  expired: "⌛ Cet appel à renforts n'est plus valable.",
  alreadyIn: "ℹ️ Tu es déjà dans la squad.",
  full: "✅ Plus de place, les renforts sont au complet.",
  joined: (userId, requesterId) => `🙋 <@${userId}> arrive en renfort ! <@${requesterId}>, nouveau nœud en ligne. 🟢`
};

module.exports = {
  msg,
  gamble,
  reinforce,
  channel,
  embed,
  stats,
  pick,
  recruitment,
  joined,
  locked,
  lockedSquad,
  cancelled,
  flopTitles,
  flopLines,
  reminders,
  statsBefore,
  statsAfter,
  mvp,
  boulet,
  voteAck
};
