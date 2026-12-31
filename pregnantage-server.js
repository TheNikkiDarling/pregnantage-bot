// Pregnantage Twitch + StreamElements API
// Node.js 20+, Express, PostgreSQL (Supabase).
// Required environment variables: DATABASE_URL and API_SECRET.

const express = require("express");
const { Pool } = require("pg");
const crypto = require("crypto");
const { Profanease, Category } = require("profanease");
const { categorized } = require("profanease/langs/en");
const slurFilter = new Profanease({
  languages: [categorized],
  categories: [Category.SLUR]
});
const app = express();
app.use(express.static("public"));
const PORT = process.env.PORT || 3000;
const SECRET = process.env.API_SECRET;
const DATABASE_URL = process.env.DATABASE_URL;
const babyBattleMoves = {
  "a chaotic little gremlin 👹": {
    name: "Chaos Bite",
    power: 25,
    effect: "drain"
  },
  "a sleepy cuddlebug 😴": {
    name: "Nap Time",
    power: 18,
    effect: "stun"
  },
  "a tiny mastermind 🧠": {
    name: "500 IQ Play",
    power: 24,
    effect: "boost"
  },
  "a drama queen 🎭": {
    name: "Dramatic Breakdown",
    power: 22,
    effect: "stun"
  },
  "a snack enthusiast 🍕": {
    name: "Flying Pizza",
    power: 23,
    effect: "heal"
  },
  "a future Twitch superstar 🎮": {
    name: "Chat Raid",
    power: 26,
    effect: "boost"
  },
  "a mischievous troublemaker 😈": {
    name: "Diaper Ambush",
    power: 25,
    effect: "drain"
  },
  "a sweet little angel 😇": {
    name: "Divine Intervention",
    power: 20,
    effect: "heal"
  },
  "a tiny fashion icon 👑": {
    name: "Slay the Runway",
    power: 23,
    effect: "dodge"
  },
  "an agent of pure chaos 💥": {
    name: "EXPLOSION!",
    power: 30,
    effect: "none"
  },
  "a curious little explorer 🔎": {
    name: "Surprise Discovery",
    power: 22,
    effect: "dodge"
  },
  "a miniature comedian 😂": {
    name: "Dad Joke Attack",
    power: 20,
    effect: "stun"
  },
  "a tiny diva 💅": {
    name: "Hair Flip",
    power: 24,
    effect: "dodge"
  },
  "a suspiciously innocent baby 🥺": {
    name: "Weaponized Cuteness",
    power: 21,
    effect: "stun"
  },
  "a future world conqueror 🌎": {
    name: "Tiny Apocalypse",
    power: 30,
    effect: "boost"
  }
};
function getBabyBattleMove(personality) {
  return babyBattleMoves[personality] || {
    name: "Tiny Tantrum",
    power: 15,
    effect: "none"
  };
}

function createBabyFighter(baby) {
  return {
    twitchId: baby.twitch_id,
    babyNumber: baby.baby_number,
    name: baby.baby_name || `Baby #${baby.baby_number}`,
    personality: baby.personality || "a chaotic little gremlin 👹",
    hp: 100,
    maxHp: 100,
    wins: 0,
    losses: 0,
    stunned: false,
    dodging: false,
    boosted: false
  };
}

function calculateBabyDamage(move) {
  const critical = Math.random() < 0.15;
  const damage = Math.floor(move.power * (0.8 + Math.random() * 0.4));

  return {
    damage: critical ? damage * 2 : damage,
    critical
  };
}

function updateBabyHP(fighter, amount) {
  fighter.hp = Math.max(0, Math.min(fighter.maxHp, fighter.hp + amount));
  return fighter.hp;
}

function executeBabyTurn(attacker, defender) {
  if (attacker.stunned) {
    attacker.stunned = false;
    return {
      message: `${attacker.name} is too stunned to move!`,
      damage: 0
    };
  }

  if (defender.dodging) {
    defender.dodging = false;
    return {
      message: `${defender.name} dodged the attack!`,
      damage: 0
    };
  }

  const move = getBabyBattleMove(attacker.personality);
  const boosted = attacker.boosted === true;

  const attack = calculateBabyDamage({
    ...move,
    power: boosted ? Math.round(move.power * 1.5) : move.power
  });

  attacker.boosted = false;
  updateBabyHP(defender, -attack.damage);

  let effectText = "";

  switch (move.effect) {
    case "drain":
      updateBabyHP(attacker, Math.ceil(attack.damage * 0.3));
      effectText = "stole some HP!";
      break;

    case "heal":
      updateBabyHP(attacker, 18);
      effectText = "healed with a little snack!";
      break;

    case "stun":
      if (Math.random() < 0.3) {
        defender.stunned = true;
        effectText = "stunned the opponent!";
      }
      break;

    case "dodge":
      attacker.dodging = true;
      effectText = "is preparing to dodge the next attack!";
      break;

    case "boost":
      attacker.boosted = true;
      effectText = "powered up for the next attack!";
      break;
  }

  return {
    attacker: attacker.name,
    defender: defender.name,
    move: move.name,
    damage: attack.damage,
    critical: attack.critical,
    effectText,
    defenderHP: defender.hp,
    attackerHP: attacker.hp
  };
}

function runBabyBattleRound(battle) {
  const firstAttack = executeBabyTurn(battle.fighter1, battle.fighter2);
  battle.log.push(firstAttack);

  if (battle.fighter2.hp <= 0) {
    battle.winner = battle.fighter1;
    battle.status = "completed";
    return battle;
  }

  const secondAttack = executeBabyTurn(battle.fighter2, battle.fighter1);
  battle.log.push(secondAttack);

  if (battle.fighter1.hp <= 0) {
    battle.winner = battle.fighter2;
    battle.status = "completed";
    return battle;
  }

  return battle;
}
function runBabyBattle(fighter1, fighter2) {
  const battle = {
    fighter1,
    fighter2,
    log: [],
    winner: null,
    status: "active",
    rounds: 0
  };

  const maxRounds = 20;

  while (battle.status === "active" && battle.rounds < maxRounds) {
    battle.rounds++;
    runBabyBattleRound(battle);
  }

  if (battle.status === "active") {
    if (fighter1.hp > fighter2.hp) {
      battle.winner = fighter1;
    } else if (fighter2.hp > fighter1.hp) {
      battle.winner = fighter2;
    }

    battle.status = battle.winner ? "completed" : "draw";
  }

  return battle;
}
async function getBabyFighters(twitchId) {
  const result = await pool.query(
    `SELECT twitch_id, baby_number, baby_name, personality
     FROM baby_names
     WHERE twitch_id = $1
     ORDER BY baby_number ASC`,
    [twitchId]
  );

  return result.rows.map(createBabyFighter);
}
function normalizeBabyName(value) {
  return String(value)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/0/g, "o")
    .replace(/1/g, "i")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/5/g, "s")
    .replace(/7/g, "t")
    .replace(/@/g, "a")
    .replace(/\$/g, "s")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}
if (!SECRET) {
  console.error("Missing API_SECRET environment variable.");
  process.exit(1);
}
if (!DATABASE_URL) {
  console.error("Missing DATABASE_URL environment variable.");
  process.exit(1);
}

const pool = new Pool({
  connectionString: DATABASE_URL,
  // Supabase pooler connections use TLS.
  ssl: { rejectUnauthorized: false },
  max: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000
});
const blockedBabyNames = `
hate faggots
faggots like you
faggots like
this nigger
allah akbar
full of white trash
all niggers
you nigger
fucking nigger
full of white
is full of white
get raped
shut up nigger
savages
faggots usually
fucking queer
spic cop
the niggers
a fucking queer
faggots usually have
you a fag
faggot ass
up nigger
raped by
you niggers
spic
nigger music
how many niggers
is a fag
how many niggers are
raped
niggers are in my
niggers are in
many niggers are in
many niggers are
many niggers
of fags
wetbacks
faggots
niggers
your faggot
white trash and
wetback
ugly dyke
to rape
the faggots
stupid nigger
spear chucker
slave
savages that
sand nigger
nigger ass
little faggot
kill yourself
kill all
jungle bunny
homo
fuckin faggot
fags are
faggots and
faggot bitch
faggot a
dumb nigger
dumb monkey
coon shit
chink eyed
biggest faggot
fucking faggot
niggers are
like a faggot
you fag
dykes
that nigger
nigger is
my coon
a fag and
nigger
you fucking faggot
still a faggot
inbred
faggot that
blacks
a faggot for
a faggot and
here faggot
your nigger
wit a lame nigga
what a fag
the faggots who
the biggest faggot
raped and
niggas like
nigga you a lame
nigga ask
nigga and his
like da colored
lame nigga you a
is a nigger
him a nigga
faggot and
fag but
chinks in
a nigga ask
a lame nigga you
a fag but
fags
that faggot
chinks
faggot for
bitch made nigga
a bitch made nigga
a nigger
with niggas
trailer park
then faggot
that fag
queers
me faggot
fucking gay
faggots who
faggot smh
faggot
gay ass
is a faggot
you a nigger
faggot if you ever
chink
fag and
`.split("\n").map(term => term.trim()).filter(Boolean);

function isBlockedBabyName(name) {
  if (slurFilter.check(name)) {
    return true;
  }

  const normalized = normalizeBabyName(name);
  const compact = normalized.replace(/\s/g, "");

  return blockedBabyNames.some(term => {
    const blocked = normalizeBabyName(term);
    if (!blocked) return false;

    const blockedCompact = blocked.replace(/\s/g, "");

    return (
      (` ${normalized} `).includes(` ${blocked} `) ||
      compact.includes(blockedCompact)
    );
  });
}
function auth(req, res, next) {
  if (req.query.key !== SECRET) {
    return res.status(403).send("Nope! This command is for the chat baby database. 🔒");
  }
  next();
}

function userParams(req) {
  const id = String(req.query.id || "").trim();
  const name = String(req.query.name || "").trim().replace(/^@/, "");
  if (!id || !name || id.length > 30 || name.length > 25) return null;
  return { id, name };
}

async function ensureUser({ id, name }) {
  const result = await pool.query(
    `INSERT INTO chatters (twitch_id, username, pregnancy_started_at, babies)
     VALUES ($1, $2, NULL, 0)
     ON CONFLICT (twitch_id) DO UPDATE SET username = EXCLUDED.username
     RETURNING twitch_id, username, pregnancy_started_at, babies`,
    [id, name]
  );
  return result.rows[0];
}

// Nine-day pregnancy: delivery unlocks exactly 9 days after start date.
function dueDate(startedAt) {
  return new Date(new Date(startedAt).getTime() + 9 * 24 * 60 * 60 * 1000);
}

function progress(startedAt) {
  const start = new Date(startedAt);
  const now = new Date();
  const due = dueDate(startedAt);

  const elapsedMs = now - start;
  const complete = now >= due;

  const days = Math.floor(elapsedMs / 86400000);
  const hours = Math.floor((elapsedMs % 86400000) / 3600000);
  const minutes = Math.floor((elapsedMs % 3600000) / 60000);

  return {
    complete,
    days: complete ? 9 : days,
    hours: complete ? 0 : hours,
    minutes: complete ? 0 : minutes,
    due
  };
}

app.get("/brawl", auth, async (req, res, next) => {
  try {
    const user = userParams(req);
    if (!user) {
      return res.send("I need your Twitch user ID and username to start a Baby Brawl! 👶");
    }

    const targetName = String(req.query.target || "")
      .trim()
      .replace(/^@/, "");

    if (!targetName || targetName.length > 25) {
      return res.send("Usage: !brawl @opponent");
    }

    const challenger = await ensureUser(user);

    const targetResult = await pool.query(
      "SELECT twitch_id, username FROM chatters WHERE LOWER(username) = LOWER($1) LIMIT 1",
      [targetName]
    );

    if (!targetResult.rowCount) {
      return res.send(`I don't have a record for @${targetName} yet! They need to use a Pregnantage command first.`);
    }

    const opponent = targetResult.rows[0];

    if (challenger.twitch_id === opponent.twitch_id) {
      return res.send("You can't challenge yourself to a Baby Brawl! 🤡");
    }

    const challengerBabies = await getBabyFighters(challenger.twitch_id);
    const opponentBabies = await getBabyFighters(opponent.twitch_id);

    if (!challengerBabies.length) {
      return res.send(`@${challenger.username}, you need a delivered baby before you can brawl! 👶`);
    }

    if (!opponentBabies.length) {
      return res.send(`@${opponent.username} needs a delivered baby before they can brawl!`);
    }

    const client = await pool.connect();

try {
  await client.query("BEGIN");

  const lockIds = [
    challenger.twitch_id,
    opponent.twitch_id
  ].sort();

  await client.query(
    "SELECT pg_advisory_xact_lock(74201, hashtext($1))",
    [lockIds[0]]
  );

  await client.query(
    "SELECT pg_advisory_xact_lock(74201, hashtext($1))",
    [lockIds[1]]
  );

  const activeBattle = await client.query(
    `SELECT id FROM baby_battles
     WHERE status IN ('challenge_pending', 'active')
       AND expires_at > NOW()
       AND (
         challenger_twitch_id = $1
         OR opponent_twitch_id = $1
         OR challenger_twitch_id = $2
         OR opponent_twitch_id = $2
       )
     LIMIT 1`,
    [challenger.twitch_id, opponent.twitch_id]
  );

  if (activeBattle.rowCount) {
    await client.query("ROLLBACK");
    return res.send("One of these chatters is already involved in a Baby Brawl! ⚔️");
  }

  const battleId = crypto.randomUUID();

  await client.query(
    `INSERT INTO baby_battles
     (id, challenger_twitch_id, opponent_twitch_id, status, expires_at)
     VALUES ($1, $2, $3, 'challenge_pending', NOW() + INTERVAL '60 seconds')`,
    [battleId, challenger.twitch_id, opponent.twitch_id]
  );

  await client.query("COMMIT");

} catch (err) {
  await client.query("ROLLBACK");
  throw err;
} finally {
  client.release();
}
    return res.send(
      `⚔️ BABY BRAWL CHALLENGE! @${challenger.username} challenges @${opponent.username}! @${opponent.username}, type !acceptbrawl to accept or !declinebrawl to run away! You have 60 seconds! 👶`
    );

  } catch (err) {
    next(err);
  }
});
app.get("/acceptbrawl", auth, async (req, res, next) => {
  try {
    const user = userParams(req);
    if (!user) {
      return res.send("I need your Twitch user ID and username to accept a Baby Brawl! 👶");
    }

    const result = await pool.query(
  `UPDATE baby_battles
   SET status = 'active', updated_at = NOW()
   WHERE id = (
     SELECT id
     FROM baby_battles
     WHERE opponent_twitch_id = $1
       AND status = 'challenge_pending'
       AND expires_at > NOW()
     ORDER BY created_at DESC
     LIMIT 1
     FOR UPDATE
   )
   AND status = 'challenge_pending'
   AND expires_at > NOW()
   RETURNING *`,
  [user.id]
);
    if (!result.rowCount) {
      return res.send("You don't have an active Baby Brawl challenge to accept! 🤷");
    }

    const battle = result.rows[0];

    const challengerBabies = await getBabyFighters(battle.challenger_twitch_id);
    const opponentBabies = await getBabyFighters(battle.opponent_twitch_id);

    if (!challengerBabies.length || !opponentBabies.length) {
      await pool.query(
        "UPDATE baby_battles SET status = 'cancelled', updated_at = NOW() WHERE id = $1",
        [battle.id]
      );

      return res.send("This Baby Brawl was cancelled because a fighter has no delivered babies! 👶");
    }

    const fighter1 = challengerBabies[Math.floor(Math.random() * challengerBabies.length)];
    const fighter2 = opponentBabies[Math.floor(Math.random() * opponentBabies.length)];

    const battleResult = runBabyBattle(fighter1, fighter2);

    await pool.query(
      `UPDATE baby_battles
       SET challenger_baby_number = $2,
           opponent_baby_number = $3,
           status = $4,
           winner_twitch_id = $5,
           battle_state = $6,
           battle_log = $7,
           updated_at = NOW()
       WHERE id = $1`,
      [
        battle.id,
        fighter1.babyNumber,
        fighter2.babyNumber,
        battleResult.status,
        battleResult.winner ? battleResult.winner.twitchId : null,
        JSON.stringify({
          fighter1: battleResult.fighter1,
          fighter2: battleResult.fighter2,
          rounds: battleResult.rounds
        }),
        JSON.stringify(battleResult.log)
      ]
    );

    if (battleResult.status === "draw") {
      return res.send(
        `🤝 BABY BRAWL DRAW! ${fighter1.name} and ${fighter2.name} exhausted each other!`
      );
    }

    return res.send(
      `🏆 BABY BRAWL WINNER! ${battleResult.winner.name} wins after ${battleResult.rounds} round(s)! 🎉`
    );

  } catch (err) {
    next(err);
  }
});
app.get("/declinebrawl", auth, async (req, res, next) => {
  try {
    const user = userParams(req);
    if (!user) {
      return res.send("I need your Twitch user ID and username to decline a Baby Brawl.");
    }

    const result = await pool.query(
      `UPDATE baby_battles
       SET status = 'declined', updated_at = NOW()
       WHERE id = (
         SELECT id
         FROM baby_battles
         WHERE opponent_twitch_id = $1
           AND status = 'challenge_pending'
           AND expires_at > NOW()
         ORDER BY created_at DESC
         LIMIT 1
       )
       RETURNING id`,
      [user.id]
    );

    if (!result.rowCount) {
      return res.send("You don't have an active Baby Brawl challenge to decline! 🤷");
    }

    return res.send("🏳️ Baby Brawl declined! Someone's afraid of a little diaper warfare! 😂");

  } catch (err) {
    next(err);
  }
});
app.get("/brawlstate", async (req, res, next) => {
  try {
    res.set("Cache-Control", "no-store");

    const result = await pool.query(
      `SELECT id, status, winner_twitch_id, battle_state, battle_log
       FROM baby_battles
       WHERE status IN ('completed', 'draw')
       ORDER BY updated_at DESC
       LIMIT 1`
    );

    if (!result.rowCount) {
      return res.json({ status: "idle" });
    }

    const battle = result.rows[0];
    const state = battle.battle_state || {};
    const winner =
  battle.winner_twitch_id === state.fighter1?.twitchId
    ? state.fighter1.name
    : battle.winner_twitch_id === state.fighter2?.twitchId
      ? state.fighter2.name
      : null;

    const publicFighter = fighter => fighter ? ({
      name: fighter.name,
      personality: fighter.personality,
      babyNumber: fighter.babyNumber,
      hp: fighter.hp,
      maxHp: fighter.maxHp
    }) : null;

 return res.json({
  battleId: battle.id,
  status: battle.status,
  winner,
  fighter1: publicFighter(state.fighter1),
  fighter2: publicFighter(state.fighter2),
  rounds: state.rounds,
  log: battle.battle_log || []
});

  } catch (err) {
    next(err);
  }
});

app.get("/getpregnant", auth, async (req, res, next) => {
  try {
    const user = userParams(req);
    if (!user) return res.send("I need your Twitch user ID and username to register the chat baby. 🤰");

    const record = await ensureUser(user);

    if (record.pregnancy_started_at) {
      const p = progress(record.pregnancy_started_at);

      return res.send(p.complete
        ? `🤰 @${record.username}, your 9-day pregnancy is complete! Use !deliver to welcome baby #${record.babies + 1}. 👶`
        : `🤰 @${record.username}, you're already pregnant! ${p.days} day(s), ${p.hours} hour(s), and ${p.minutes} minute(s) in. Baby is on the way!`);
    }

    await pool.query(
      "UPDATE chatters SET pregnancy_started_at = $1 WHERE twitch_id = $2",
      [new Date().toISOString(), user.id]
    );

    return res.send(`🤰 @${user.name}, congratulations! You're pregnant! Your 9-day chat baby journey begins now. 👶`);

  } catch (err) { next(err); }
});

const pregnancySymptoms = [
  "is craving an entire Costco. 🛒",
  "has a baby doing parkour in their womb. 🤸",
  "has developed an irrational hatred of pickles. 🥒",
  "is apparently growing a tiny chaos goblin. 👹",
  "has been kicked by their unborn Twitch CEO. 💼",
  "is experiencing aggressive baby fever. 🍼",
  "has a baby demanding premium snacks. 🍕",
  "has discovered their baby is plotting world domination. 🌎",
  "is communicating with pigeons due to pregnancy hormones. 🐦",
  "has a baby practicing WWE moves. 🤼"
];
const pregnancyMoods = [
  "is feeling mischievous and plotting something. 😈",
  "is demanding snacks RIGHT NOW. 🍕",
  "is having a dramatic main-character moment. 🎭",
  "is apparently training for the baby Olympics. 🏅",
  "is feeling suspiciously peaceful. Don't trust it. 😇",
  "is plotting world domination. 🌎",
  "is throwing a tiny tantrum. 😭",
  "is practicing their evil laugh. 👹",
  "is craving chaos and attention. 💥",
  "is feeling like royalty today. 👑"
];
app.get("/pregnantage", auth, async (req, res, next) => {
  try {
    const user = userParams(req);
    if (!user) return res.send("Couldn't identify that chatter.");

    const record = await ensureUser(user);

    if (!record.pregnancy_started_at) {
      return res.send(`@${record.username} is not currently pregnant. Lifetime babies: ${record.babies}. Try !getpregnant! 🤰`);
    }

    const p = progress(record.pregnancy_started_at);
    const symptom = pregnancySymptoms[Math.floor(Math.random() * pregnancySymptoms.length)];
    const moodSeed = [...record.username].reduce((sum, char) => sum + char.charCodeAt(0), 0) + p.days;
    const mood = pregnancyMoods[moodSeed % pregnancyMoods.length];

    return res.send(p.complete
      ? `🎉 @${record.username} has completed their 9-day pregnancy! Baby is due! Use !deliver to add baby #${record.babies + 1} to the family. 👶`
      : `🤰 @${record.username} has been pregnant for ${p.days} day(s), ${p.hours} hour(s), and ${p.minutes} minute(s)! Baby #${record.babies + 1} is cooking. 👶 Meanwhile, @${record.username} ${symptom} Today's baby mood: @${record.username} ${mood}`);

  } catch (err) { next(err); }
});

app.get("/deliver", auth, async (req, res, next) => {
  try {
    const user = userParams(req);
    if (!user) return res.send("Couldn't identify that chatter.");

    const record = await ensureUser(user);

    if (!record.pregnancy_started_at) {
      return res.send(`@${record.username}, no pregnancy to deliver! Use !getpregnant first. 🤰`);
    }

    const p = progress(record.pregnancy_started_at);

    if (!p.complete) {
      return res.send(`🚫 @${record.username}, not yet! You're ${p.days} day(s), ${p.hours} hour(s), and ${p.minutes} minute(s) pregnant. Delivery unlocks after 9 days. 👶`);
    }

    const isSubscriber = await isTwitchSubscriber(user.id);
    const isTwins = Math.random() < 0.05;
const babyCount = isTwins ? 2 : 1;
const babyPersonalities = [
  "a chaotic little gremlin 👹",
  "a sleepy cuddlebug 😴",
  "a tiny mastermind 🧠",
  "a drama queen 🎭",
  "a snack enthusiast 🍕",
  "a future Twitch superstar 🎮",
  "a mischievous troublemaker 😈",
  "a sweet little angel 😇",
  "a tiny fashion icon 👑",
  "an agent of pure chaos 💥",
  "a curious little explorer 🔎",
  "a miniature comedian 😂",
  "a tiny diva 💅",
  "a suspiciously innocent baby 🥺",
  "a future world conqueror 🌎"
];

const getRandomPersonality = () =>
  babyPersonalities[Math.floor(Math.random() * babyPersonalities.length)];
    const randomNames = [
      "Luna", "Poppy", "Mochi", "Daisy", "Clover",
      "Pickles", "Waffles", "Noodle", "Biscuit", "Tater Tot",
      "Zephyr", "Onyx", "Rune", "Echo", "Solstice",
      "Bubbles", "Sprout", "Tofu", "Peaches", "Muffin",
      "Goblin", "Beans", "Crumpet", "Jellybean", "Button"
    ];

    const getRandomName = () =>
  randomNames[Math.floor(Math.random() * randomNames.length)];

    const result = await pool.query(
      `UPDATE chatters
 SET pregnancy_started_at = NULL, babies = babies + $2
 WHERE twitch_id = $1 AND pregnancy_started_at IS NOT NULL
 RETURNING username, babies`,
[user.id, babyCount]
    );

    if (!result.rowCount) {
      return res.send(`@${record.username}, that pregnancy has already been delivered. 🤱`);
    }

    const updated = result.rows[0];

   const firstBabyNumber = updated.babies - babyCount + 1;
const deliveredBabies = [];
const deliveryId = crypto.randomUUID();
for (let i = 0; i < babyCount; i++) {
  const babyNumber = firstBabyNumber + i;
  const personality = getRandomPersonality();
  const babyName = isSubscriber ? null : getRandomName();

  await pool.query(
    `INSERT INTO baby_names
 (twitch_id, baby_number, baby_name, can_custom_name, personality, delivery_id)
 VALUES ($1, $2, $3, $4, $5, $6)
 ON CONFLICT (twitch_id, baby_number) DO NOTHING`,
[user.id, babyNumber, babyName, isSubscriber, personality, deliveryId]
  );

  deliveredBabies.push({ babyNumber, babyName, personality });
}

    const babyDetails = deliveredBabies
  .map(baby =>
    isSubscriber
      ? `Baby #${baby.babyNumber}: ${baby.personality}`
      : `Baby #${baby.babyNumber}, named ${baby.babyName}: ${baby.personality}`
  )
  .join(" | ");

if (isTwins) {
  return res.send(
    `🎊 SURPRISE! @${updated.username} had TWINS! 👶👶 ${babyDetails} ${isSubscriber ? "💖 Subscriber perk: name each baby with !namebaby <name>!" : ""} Ready to get pregnant again? !getpregnant 🤱`
  );
}

return res.send(
  `🎊 IT'S A BABY! @${updated.username} delivered ${babyDetails}! ${isSubscriber ? "💖 Subscriber perk: choose your baby's name with !namebaby <name>!" : ""} Ready to get pregnant again? !getpregnant 🤱`
);
  } catch (err) { next(err); }
});
// PRIVATE DIAGNOSTIC ROUTE: Keep for future filter testing.
// Leave the StreamElements !testnamefilter command disabled unless needed.
app.get("/testnamefilter", auth, (req, res) => {
  const name = String(req.query.name || "");
  return res.send(
    isBlockedBabyName(name)
      ? "🚫 BLOCKED - test passed!"
      : "✅ ALLOWED - test passed!"
  );
});
app.get("/namebaby", auth, async (req, res, next) => {
  try {
    const user = userParams(req);
    if (!user) return res.send("Couldn't identify that chatter.");

    const babyName = String(req.query.baby || "").trim();

    if (!babyName || babyName.length > 25) {
      return res.send("Please provide a baby name up to 25 characters!");
    }
if (isBlockedBabyName(babyName)) {
  return res.send("🚫 That baby name isn't allowed. Please choose a different, respectful name! 💖");
}
    const chatter = await pool.query(
      `SELECT babies FROM chatters WHERE twitch_id = $1`,
      [user.id]
    );

    if (chatter.rowCount) {
      for (let i = 1; i <= Number(chatter.rows[0].babies); i++) {
        await pool.query(
          `INSERT INTO baby_names (twitch_id, baby_number, baby_name)
           VALUES ($1, $2, NULL)
           ON CONFLICT (twitch_id, baby_number) DO NOTHING`,
          [user.id, i]
        );
      }
    }

    const result = await pool.query(
      `SELECT baby_number FROM baby_names
       WHERE twitch_id = $1
       AND baby_name IS NULL
       AND can_custom_name = TRUE
       ORDER BY baby_number DESC LIMIT 1`,
      [user.id]
    );

    if (!result.rowCount) {
      return res.send("💖 Only subscribers can choose custom baby names! Non-subscriber babies receive a random name at delivery. 👶");
    }

    const babyNumber = result.rows[0].baby_number;

    await pool.query(
      `UPDATE baby_names SET baby_name = $1
       WHERE twitch_id = $2 AND baby_number = $3`,
      [babyName, user.id, babyNumber]
    );

    return res.send(`🎀 Congratulations @${user.name}! Baby #${babyNumber} has been named ${babyName}! 👶`);
  } catch (err) { next(err); }
});
app.get("/mybabies", auth, async (req, res, next) => {
  try {
    const user = userParams(req);
    if (!user) return res.send("Couldn't identify that chatter.");

    const result = await pool.query(
      `SELECT baby_number, baby_name, personality
       FROM baby_names
       WHERE twitch_id = $1
       ORDER BY baby_number ASC`,
      [user.id]
    );

    if (!result.rowCount) {
      return res.send(`@${user.name}, you haven't welcomed any babies yet! Use !getpregnant to get started. 🤰`);
    }

    const babies = result.rows
      .map(baby => `#${baby.baby_number} ${baby.baby_name || "Unnamed"} (${baby.personality || "Personality unknown"})`)
      .join(", ");

    return res.send(`👶 @${user.name}'s Baby Collection: ${babies} | Total: ${result.rowCount} babies! 🎀`);
  } catch (err) { next(err); }
});
app.get("/babyfamily", auth, async (req, res, next) => {
  try {
    const user = userParams(req);
    if (!user) return res.send("Couldn't identify that chatter.");

    const result = await pool.query(
      `SELECT baby_number, baby_name, personality, delivery_id
       FROM baby_names
       WHERE twitch_id = $1
       ORDER BY baby_number ASC`,
      [user.id]
    );

    if (!result.rowCount) {
      return res.send(`@${user.name}, you don't have a family tree yet! 🤰`);
    }

    const authResult = await pool.query(
      `SELECT broadcaster_id FROM twitch_auth WHERE id = 1`
    );

    if (!authResult.rowCount) {
      throw new Error("Twitch account is not connected.");
    }

    const broadcasterId = authResult.rows[0].broadcaster_id;
    const token = await getTwitchAccessToken();

    const deliveries = new Map();

for (const baby of result.rows) {
  const key = baby.delivery_id || `single-${baby.baby_number}`;

  if (!deliveries.has(key)) {
    deliveries.set(key, []);
  }

  deliveries.get(key).push(baby);
}

const babyLines = [];
const deliveryGroups = [...deliveries.values()];

deliveryGroups.forEach((babies, index) => {
  const isLastDelivery = index === deliveryGroups.length - 1;
  const branch = isLastDelivery ? "└──" : "├──";
  const childBranch = isLastDelivery ? "    " : "│   ";

  if (babies.length > 1) {
    babyLines.push(`${branch} 👶 Twins!`);

    babies.forEach((baby, babyIndex) => {
      const babyBranch = babyIndex === babies.length - 1 ? "└──" : "├──";

      babyLines.push(
        `${childBranch}${babyBranch} #${baby.baby_number} ${baby.baby_name || "Unnamed"} (${baby.personality || "Personality unknown"})`
      );
    });
  } else {
    const baby = babies[0];

    babyLines.push(
      `${branch} #${baby.baby_number} ${baby.baby_name || "Unnamed"} (${baby.personality || "Personality unknown"})`
    );
  }
});

    const messages = [];
    let currentMessage = `👶 @${user.name}'s Baby Family\n`;

    for (const line of babyLines) {
      if ((currentMessage + line + "\n").length > 450) {
        messages.push(currentMessage);
        currentMessage = `👶 @${user.name}'s Family (continued)\n`;
      }

      currentMessage += line + "\n";
    }

    if (currentMessage.trim()) {
      messages.push(currentMessage);
    }

    for (let i = 0; i < messages.length; i++) {
      const response = await fetch(
        "https://api.twitch.tv/helix/chat/messages",
        {
          method: "POST",
          headers: {
            "Client-ID": process.env.TWITCH_CLIENT_ID,
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            broadcaster_id: broadcasterId,
            sender_id: broadcasterId,
            message: messages[i]
          })
        }
      );

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Twitch chat message failed: ${error}`);
      }

      if (i < messages.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 1100));
      }
    }

    return res.send(`@${user.name}'s family tree has been posted! 👶`);
  } catch (err) { next(err); }
});
app.get("/babyboard", auth, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT username, babies
       FROM chatters
       WHERE babies > 0
       ORDER BY babies DESC, username ASC
       LIMIT 10`
    );

    if (!result.rowCount) {
      return res.send("🏆 The Baby Leaderboard is empty! Be the first to deliver with !deliver! 👶");
    }

    const board = result.rows
      .map((user, index) => `${index + 1}. ${user.username}: ${user.babies}`)
      .join(" | ");

    return res.send(`🏆 BABY LEADERBOARD: ${board} 👶`);
  } catch (err) { next(err); }
});
app.get("/abort", auth, async (req, res, next) => {
  try {
    const user = userParams(req);
    if (!user) return res.send("Couldn't identify that chatter.");
    const record = await ensureUser(user);
    if (!record.pregnancy_started_at) return res.send(`@${record.username} isn't currently pregnant. 🤷`);
    await pool.query(
      "UPDATE chatters SET pregnancy_started_at = NULL WHERE twitch_id = $1",
      [user.id]
    );
    return res.send(`🍼 @${user.name}'s chat pregnancy has been reset. Baby count remains ${record.babies}.`);
  } catch (err) { next(err); }
});

app.get("/babies", auth, async (req, res, next) => {
  try {
    const user = userParams(req);
    if (!user) return res.send("Couldn't identify that chatter.");
    const record = await ensureUser(user);
    return res.send(`👶 @${record.username} has welcomed ${record.babies} ${record.babies === 1 ? "chat baby" : "chat babies"} total! ${record.pregnancy_started_at ? "Currently pregnant 🤰" : "Family status: ready for another!"}`);
  } catch (err) { next(err); }
});

app.get("/babycount", auth, async (req, res, next) => {
  try {
    const targetName = String(req.query.target || "").trim().replace(/^@/, "");
    if (!targetName || targetName.length > 25) {
      return res.send("Usage: !babycount @viewer");
    }
    const result = await pool.query(
      "SELECT username, babies FROM chatters WHERE LOWER(username) = LOWER($1) LIMIT 1",
      [targetName]
    );
    if (!result.rowCount) {
      return res.send(`I don't have a baby record for @${targetName} yet. They need to use a Pregnantage command first!`);
    }
    const record = result.rows[0];
    return res.send(`👶 @${record.username}'s lifetime baby count is ${record.babies}!`);
  } catch (err) { next(err); }
});

app.get("/", (_req, res) => res.send("Pregnantage API is running. 🤰"));
async function getTwitchAccessToken() {
  const result = await pool.query(
    `SELECT * FROM twitch_auth WHERE id = 1`
  );

  if (!result.rowCount) {
    throw new Error("Twitch account is not connected.");
  }

  const auth = result.rows[0];

  if (new Date(auth.expires_at).getTime() > Date.now() + 5 * 60 * 1000) {
    return auth.access_token;
  }

  const response = await fetch(
    "https://id.twitch.tv/oauth2/token",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: auth.refresh_token,
        client_id: process.env.TWITCH_CLIENT_ID,
        client_secret: process.env.TWITCH_CLIENT_SECRET
      })
    }
  );

  const tokens = await response.json();

  if (!response.ok) {
    throw new Error("Twitch token refresh failed.");
  }

  await pool.query(
    `UPDATE twitch_auth
     SET access_token = $1,
         refresh_token = $2,
         expires_at = NOW() + ($3 * INTERVAL '1 second')
     WHERE id = 1`,
    [
      tokens.access_token,
      tokens.refresh_token || auth.refresh_token,
      tokens.expires_in
    ]
  );

  return tokens.access_token;
}
async function isTwitchSubscriber(userId) {
  const token = await getTwitchAccessToken();

  const authResult = await pool.query(
    `SELECT broadcaster_id FROM twitch_auth WHERE id = 1`
  );

  if (!authResult.rowCount) {
    throw new Error("Twitch account is not connected.");
  }

  const url = new URL("https://api.twitch.tv/helix/subscriptions");
  url.searchParams.set("broadcaster_id", authResult.rows[0].broadcaster_id);
  url.searchParams.set("user_id", String(userId));

  const response = await fetch(url, {
    headers: {
      "Client-ID": process.env.TWITCH_CLIENT_ID,
      "Authorization": `Bearer ${token}`
    }
  });

  if (response.status === 401) {
    throw new Error("Twitch authorization needs to be reconnected.");
  }

  if (!response.ok) {
    throw new Error("Twitch subscription check failed.");
  }

  const data = await response.json();
  return Array.isArray(data.data) && data.data.length > 0;
}
app.get("/auth/twitch", async (req, res, next) => {
  try {
    const clientId = process.env.TWITCH_CLIENT_ID;
    const redirectUri = "https://pregnantage-bot.onrender.com/auth/twitch/callback";

    if (!clientId) {
      return res.send("Twitch Client ID is missing.");
    }

    const state = crypto.randomBytes(32).toString("hex");

    await pool.query(
      `INSERT INTO twitch_oauth_states (state) VALUES ($1)`,
      [state]
    );

    const twitchUrl = new URL("https://id.twitch.tv/oauth2/authorize");
    twitchUrl.searchParams.set("client_id", clientId);
    twitchUrl.searchParams.set("redirect_uri", redirectUri);
    twitchUrl.searchParams.set("response_type", "code");
    twitchUrl.searchParams.set("scope", "channel:read:subscriptions user:write:chat");
    twitchUrl.searchParams.set("state", state);

    return res.redirect(twitchUrl.toString());
  } catch (err) {
    next(err);
  }
});

app.get("/auth/twitch/callback", async (req, res, next) => {
  try {
    const code = String(req.query.code || "");
    const state = String(req.query.state || "");
    const redirectUri = "https://pregnantage-bot.onrender.com/auth/twitch/callback";

    if (!code || !state) {
      return res.send("Twitch authorization was not completed.");
    }

    const stateResult = await pool.query(
      `DELETE FROM twitch_oauth_states
       WHERE state = $1
       AND created_at > NOW() - INTERVAL '10 minutes'
       RETURNING state`,
      [state]
    );

    if (!stateResult.rowCount) {
      return res.send("Authorization expired or invalid. Please try again.");
    }

    const tokenResponse = await fetch(
      "https://id.twitch.tv/oauth2/token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: new URLSearchParams({
          client_id: process.env.TWITCH_CLIENT_ID,
          client_secret: process.env.TWITCH_CLIENT_SECRET,
          code,
          grant_type: "authorization_code",
          redirect_uri: redirectUri
        })
      }
    );

    const tokens = await tokenResponse.json();

    if (!tokenResponse.ok) {
      console.error("Twitch token exchange failed.");
      return res.send("Twitch authorization failed. Please try again.");
    }

    if (!tokens.scope || !tokens.scope.includes("channel:read:subscriptions")) {
      return res.send("The required Twitch subscription permission was not granted.");
    }

    const userResponse = await fetch(
      "https://api.twitch.tv/helix/users",
      {
        headers: {
          "Client-ID": process.env.TWITCH_CLIENT_ID,
          "Authorization": `Bearer ${tokens.access_token}`
        }
      }
    );

    const userData = await userResponse.json();

    if (!userResponse.ok || !userData.data || !userData.data.length) {
      console.error("Could not verify Twitch broadcaster.");
      return res.send("Could not verify your Twitch account.");
    }

    const broadcasterId = userData.data[0].id;

    await pool.query(
      `INSERT INTO twitch_auth
       (id, access_token, refresh_token, expires_at, broadcaster_id)
       VALUES (1, $1, $2, NOW() + ($3 * INTERVAL '1 second'), $4)
       ON CONFLICT (id) DO UPDATE SET
         access_token = EXCLUDED.access_token,
         refresh_token = EXCLUDED.refresh_token,
         expires_at = EXCLUDED.expires_at,
         broadcaster_id = EXCLUDED.broadcaster_id`,
      [
        tokens.access_token,
        tokens.refresh_token,
        tokens.expires_in,
        broadcasterId
      ]
    );

    return res.send("🎉 Pregnantage is successfully connected to Twitch! You can close this page.");
  } catch (err) {
    next(err);
  }
});
app.use((err, _req, res, _next) => {
  console.error("Pregnantage request failed:", err.message);
  res.status(500).send("The baby database had a hiccup. Please try again in a moment. 🍼");
});

async function start() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS chatters (
      twitch_id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      pregnancy_started_at TIMESTAMPTZ,
      babies INTEGER NOT NULL DEFAULT 0
    )
  `);
    await pool.query(`
    CREATE TABLE IF NOT EXISTS baby_names (
      twitch_id TEXT NOT NULL REFERENCES chatters(twitch_id),
      baby_number INTEGER NOT NULL,
      baby_name TEXT,
      can_custom_name BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (twitch_id, baby_number)
    )
  `);
  await pool.query(`
  ALTER TABLE baby_names
  ADD COLUMN IF NOT EXISTS personality TEXT
`);
  await pool.query(`
  ALTER TABLE baby_names
  ADD COLUMN IF NOT EXISTS delivery_id UUID
`);
  await pool.query(`
  ALTER TABLE baby_names
  ADD COLUMN IF NOT EXISTS can_custom_name BOOLEAN NOT NULL DEFAULT FALSE
`);
  await pool.query(`
  CREATE TABLE IF NOT EXISTS twitch_auth (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    access_token TEXT NOT NULL,
    refresh_token TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    broadcaster_id TEXT NOT NULL
  )
`);

await pool.query(`
  CREATE TABLE IF NOT EXISTS twitch_oauth_states (
    state TEXT PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )
`);
  await pool.query(`
  CREATE TABLE IF NOT EXISTS baby_battles (
    id UUID PRIMARY KEY,
    challenger_twitch_id TEXT NOT NULL REFERENCES chatters(twitch_id),
    opponent_twitch_id TEXT NOT NULL REFERENCES chatters(twitch_id),
    challenger_baby_number INTEGER,
    opponent_baby_number INTEGER,
    status TEXT NOT NULL DEFAULT 'challenge_pending',
    winner_twitch_id TEXT REFERENCES chatters(twitch_id),
    battle_state JSONB NOT NULL DEFAULT '{}'::jsonb,
    battle_log JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ
  )
`);
  app.listen(PORT, () => console.log(`Pregnantage API listening on port ${PORT}`));
}

start().catch((err) => {
  console.error("Could not connect to the database or initialize it:", err.message);
  process.exit(1);
});
