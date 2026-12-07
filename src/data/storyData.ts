import {
  BossId,
  ChapterId,
  CharacterEntry,
  CollectibleItem,
  DialogueLine,
  EndingId,
  LevelId,
  MemoryEntry,
  QuestDefinition,
} from '../types/game';

export interface ChapterMeta {
  id: ChapterId;
  levelId: LevelId;
  title: string;
  regionName: string;
  subtitle: string;
  startMinutes: number; // minutes from midnight (480 = 08:00 AM)
  bossId: BossId;
  bossName: string;
  mapCoords: { x: number; y: number };
  description: string;
}

export const CHAPTERS: Record<ChapterId, ChapterMeta> = {
  1: {
    id: 1,
    levelId: 'ashbourne',
    title: 'Chapter I — The Day That Never Ends',
    regionName: 'Ashbourne — Floating Citadel',
    subtitle: 'Sunlit arches, waterfalls into the clouds, and the Clocktower',
    startMinutes: 510, // 08:30 AM
    bossId: 'watcher',
    bossName: 'The Watcher',
    mapCoords: { x: 48, y: 60 },
    description:
      'A serene floating settlement suspended above endless clouds. Yet conversations repeat, a dropped cup reforms, and beneath the abandoned Clocktower lies a warning.',
  },
  2: {
    id: 2,
    levelId: 'hollow_pines',
    title: 'Chapter II — The Forest That Remembers',
    regionName: 'Hollow Pines — Whispering Canopy',
    subtitle: 'Glowing flora, shifting shadow trees, and Kaelen the Remnant',
    startMinutes: 660, // 11:00 AM
    bossId: 'rootbound',
    bossName: 'The Rootbound',
    mapCoords: { x: 24, y: 68 },
    description:
      'An ancient forest island where trunks murmur with trapped voices. At dusk and night, shadow trees stalk between glowing moss and a forgotten settlement.',
  },
  3: {
    id: 3,
    levelId: 'greyline',
    title: 'Chapter III — The Railway to Nowhere',
    regionName: 'Greyline — Skyward Viaduct',
    subtitle: 'Suspended rails above the clouds and ghost carriages',
    startMinutes: 840, // 02:00 PM
    bossId: 'conductor',
    bossName: 'The Conductor',
    mapCoords: { x: 22, y: 38 },
    description:
      'Enormous suspended tracks bridge floating islands. Trains glide without passengers, hiding an underground archive of earlier wanderers who failed to escape.',
  },
  4: {
    id: 4,
    levelId: 'stillwater',
    title: 'Chapter IV — Beneath the Surface',
    regionName: 'Stillwater — Mirror Basin',
    subtitle: 'Sky-reflecting waters, sunken temples, and Lyra’s warning',
    startMinutes: 1020, // 05:00 PM (Golden Sunset)
    bossId: 'drowned_king',
    bossName: 'The Drowned King',
    mapCoords: { x: 75, y: 64 },
    description:
      'A peaceful lakeside island whose reflections show ruined spires and people who no longer exist—and an ancient entity stirring beneath the mirror surface.',
  },
  5: {
    id: 5,
    levelId: 'summit',
    title: 'Chapter V — Where the Stars Fell',
    regionName: 'The Summit — Celestial Observatory',
    subtitle: 'High above the cloud sea among falling memory stars',
    startMinutes: 1125, // 06:45 PM (Twilight)
    bossId: 'starless_sentinel',
    bossName: 'The Starless Sentinel',
    mapCoords: { x: 64, y: 18 },
    description:
      'Ancient bronze telescopes and broken sky-bridges towering above Elarion. Here Aeren learns the falling stars are memories leaking from the Heart of Dawn.',
  },
  6: {
    id: 6,
    levelId: 'hourglass',
    title: 'Chapter VI — The Things We Buried',
    regionName: 'The Hourglass — Shifting Archive',
    subtitle: 'Beneath the Summit, where rooms shift and Lyra’s origin waits',
    startMinutes: 1230, // 08:30 PM (Night)
    bossId: 'hollow_experiment',
    bossName: 'The Hollow Experiment',
    mapCoords: { x: 78, y: 35 },
    description:
      'A labyrinth of laboratories beneath the Summit where rooms rearrange when unseen. Keeper logs reveal whose memory sustains the entire world.',
  },
  7: {
    id: 7,
    levelId: 'fracture',
    title: 'Chapter VII — A World That Never Was',
    regionName: 'The Fracture — Shattered Ashbourne',
    subtitle: 'Inverted ruins drifting in a black sky as citizens remember',
    startMinutes: 1350, // 10:30 PM (Late Night Fracture)
    bossId: 'wanderer',
    bossName: 'The Wanderer',
    mapCoords: { x: 48, y: 42 },
    description:
      'Ashbourne tears apart into floating fragments. Citizens remember across loops, Lyra asks to be let go, and the masked Wanderer unveils his face.',
  },
  8: {
    id: 8,
    levelId: 'final_hour',
    title: 'Chapter VIII — One Last Morning',
    regionName: 'The Heart of Dawn — Abyssal Spire',
    subtitle: '11:46 PM above the falling stars',
    startMinutes: 1418, // 11:38 PM
    bossId: 'first_keeper',
    bossName: 'The First Keeper',
    mapCoords: { x: 50, y: 12 },
    description:
      'Fragments of every island orbit the radiant Heart of Dawn. Defeat the First Keeper and decide whether Elarion finally wakes to tomorrow.',
  },
};

export const INITIAL_QUESTS: QuestDefinition[] = [
  // 8 MAIN CHAPTER MISSIONS
  {
    id: 'mq_1',
    title: 'The Day That Never Ends',
    type: 'main',
    chapter: 1,
    regionName: 'Ashbourne',
    description:
      'Explore floating Ashbourne, witness the repeating townsfolk, enter the abandoned Clocktower basement, and defeat The Watcher when 11:47 strikes.',
    reward: 'Dawnblade Awakened · Aegis Shield · Chapter II',
    objectives: [
      { id: 'mq1_witness', text: 'Observe the repeating villagers and speak with the Curio Merchant', completed: false },
      { id: 'mq1_figure', text: 'Approach the glowing Remnant on the rooftop and meet Lyra', completed: false },
      { id: 'mq1_clocktower', text: 'Enter the Clocktower Vault and read the carved wall', completed: false },
      { id: 'mq1_boss', text: 'Survive 11:47 PM and defeat The Watcher inside the Clocktower', completed: false },
    ],
  },
  {
    id: 'mq_2',
    title: 'The Forest That Remembers',
    type: 'main',
    chapter: 2,
    regionName: 'Hollow Pines',
    description:
      'Follow the glowing footprints into Hollow Pines, aid Explorer Remnant Kaelen, investigate the vanished settlement, and destroy The Rootbound.',
    reward: 'Sunbow (Light Bow) · Wind Surge · Chapter III',
    objectives: [
      { id: 'mq2_kaelen', text: 'Speak with Explorer Remnant Kaelen along the glowing trail', completed: false },
      { id: 'mq2_settlement', text: 'Search the abandoned forest settlement for escape records', completed: false },
      { id: 'mq2_boss', text: 'Destroy the corrupted growths and defeat The Rootbound', completed: false },
    ],
  },
  {
    id: 'mq_3',
    title: 'The Railway to Nowhere',
    type: 'main',
    chapter: 3,
    regionName: 'Greyline',
    description:
      'Cross the suspended sky-rails, uncover the underground terminal records of prior rememberers, and defeat The Conductor atop the Ghost Train.',
    reward: 'Time Recall (V) · Chapter IV Access',
    objectives: [
      { id: 'mq3_train', text: 'Inspect the faceless Ghost Train at Greyline Platform', completed: false },
      { id: 'mq3_terminal', text: 'Enter the Underground Terminal and read the Loop Archive', completed: false },
      { id: 'mq3_boss', text: 'Break the rail anchors and defeat The Conductor', completed: false },
    ],
  },
  {
    id: 'mq_4',
    title: 'Beneath the Surface',
    type: 'main',
    chapter: 4,
    regionName: 'Stillwater',
    description:
      'Investigate the mirror lake of Stillwater, enter the Sunken Memory Vault, heed Lyra’s warning, and vanquish The Drowned King.',
    reward: 'Light Pulse (N) · Chapter V Access',
    objectives: [
      { id: 'mq4_lake', text: 'Inspect the Mirror Shore reflections and speak with Lyra', completed: false },
      { id: 'mq4_vault', text: 'Enter the Sunken Memory Vault to glimpse the first collapse', completed: false },
      { id: 'mq4_boss', text: 'Ignite the Light Pylons and defeat The Drowned King', completed: false },
    ],
  },
  {
    id: 'mq_5',
    title: 'Where the Stars Fell',
    type: 'main',
    chapter: 5,
    regionName: 'The Summit',
    description:
      'Glide across wind currents to the Observatory, uncover the First Keeper’s star-ledger, face the Wanderer’s warning, and defeat The Starless Sentinel.',
    reward: 'Hourglass Seal · Flight Surge Upgrade',
    objectives: [
      { id: 'mq5_records', text: 'Read the First Keeper’s Celestial Ledger in the Observatory', completed: false },
      { id: 'mq5_wanderer', text: 'Speak with the masked Wanderer on the high sky-bridge', completed: false },
      { id: 'mq5_boss', text: 'Use wind updrafts and aerial strikes to defeat The Starless Sentinel', completed: false },
    ],
  },
  {
    id: 'mq_6',
    title: 'The Things We Buried',
    type: 'main',
    chapter: 6,
    regionName: 'The Hourglass',
    description:
      'Descend into the shifting Hourglass laboratories, uncover the truth of the First Keeper’s daughter, and defeat The Hollow Experiment.',
    reward: 'Truth of Lyra · Chapter VII Access',
    objectives: [
      { id: 'mq6_labs', text: 'Explore the shifting East & West Labs and play the Keeper’s Audio Crystal', completed: false },
      { id: 'mq6_truth', text: 'Discover the Chamber of Origin revealing who Lyra truly is', completed: false },
      { id: 'mq6_boss', text: 'Defeat The Hollow Experiment', completed: false },
    ],
  },
  {
    id: 'mq_7',
    title: 'A World That Never Was',
    type: 'main',
    chapter: 7,
    regionName: 'The Fracture',
    description:
      'Traverse broken, inverted Ashbourne, hear Lyra’s final plea, and overcome The Wanderer across the floating ruins.',
    reward: 'Path to the Heart of Dawn',
    objectives: [
      { id: 'mq7_citizens', text: 'Speak with remembering citizens amid the shattered streets', completed: false },
      { id: 'mq7_lyra', text: 'Listen to Lyra’s confession at the floating fountain overlook', completed: false },
      { id: 'mq7_boss', text: 'Defeat The Wanderer and witness his true identity', completed: false },
    ],
  },
  {
    id: 'mq_8',
    title: 'One Last Morning',
    type: 'main',
    chapter: 8,
    regionName: 'The Heart of Dawn',
    description:
      'Confront The First Keeper beneath the falling stars at 11:46 PM and choose the fate of Elarion, Lyra, and tomorrow.',
    reward: 'Three Branching Endings',
    objectives: [
      { id: 'mq8_approach', text: 'Cross the memory bridges to the Heart of Dawn', completed: false },
      { id: 'mq8_boss', text: 'Defeat The First Keeper in the final battle', completed: false },
      { id: 'mq8_choice', text: 'Decide the fate of the Heart of Dawn', completed: false },
    ],
  },

  // REMNANT PERSONAL QUESTLINES
  {
    id: 'rq_cup_echo',
    title: 'The Unbroken Cup',
    type: 'remnant',
    chapter: 1,
    regionName: 'Ashbourne',
    remnantName: 'Mira (Ceramicist Spirit)',
    description:
      'A translucent woman near the plaza keeps dropping a porcelain cup that reforms every minute. Recover her kiln charm inside Aeren’s Home attic shelf.',
    reward: 'Blade Damage +6 · Memory of the Morning Market',
    affectsLoop: true,
    objectives: [
      { id: 'rq1_home', text: 'Enter Aeren’s Home and retrieve the Glazed Kiln Charm', completed: false },
      { id: 'rq1_return', text: 'Return the charm to the Ceramicist in Ashbourne Plaza', completed: false },
    ],
  },
  {
    id: 'rq_kaelen_compass',
    title: 'Beyond the Cloud Wall',
    type: 'remnant',
    chapter: 2,
    regionName: 'Hollow Pines',
    remnantName: 'Kaelen the Explorer',
    description:
      'Kaelen tried to glide past the outer edge of Elarion before the loop began. Find his fractured astrolabe at the cliff shrine to restore his memory.',
    reward: 'Stamina +35 · Sunbow Damage +5',
    affectsLoop: true,
    objectives: [
      { id: 'rq2_astro', text: 'Glide to the outer cliff shrine and recover Kaelen’s Astrolabe', completed: false },
      { id: 'rq2_return', text: 'Bring the Astrolabe to Kaelen in Hollow Pines', completed: false },
    ],
  },
  {
    id: 'rq_vespera_ticket',
    title: 'Platform Zero',
    type: 'remnant',
    chapter: 3,
    regionName: 'Greyline',
    remnantName: 'Vespera the Signalist',
    description:
      'A nervous Remnant hides near the water tower, hiding something about why the trains return. Rewind the shattered timetable plaque with Time Recall (V).',
    reward: 'Time Recall Range +6m · Memory of the First Evacuation',
    affectsLoop: true,
    objectives: [
      { id: 'rq3_plaque', text: 'Use Time Recall (V) on the shattered Greyline Timetable', completed: false },
      { id: 'rq3_vespera', text: 'Confront Vespera with the restored departure list', completed: false },
    ],
  },
  {
    id: 'rq_corin_reflection',
    title: 'The Sunken Bell',
    type: 'remnant',
    chapter: 4,
    regionName: 'Stillwater',
    remnantName: 'Corin of the Lake',
    description:
      'Corin insists Elarion was never broken—yet his reflection wears shackles. Reveal the submerged bell altar with Light Pulse (N).',
    reward: 'Blade Damage +8 · Memory of Stillwater’s True Sky',
    affectsLoop: true,
    objectives: [
      { id: 'rq4_bell', text: 'Cast Light Pulse (N) by the lake pier and ring the Sunken Bell', completed: false },
    ],
  },
  {
    id: 'rq_seraphina_stars',
    title: 'Counting Every Fall',
    type: 'remnant',
    chapter: 5,
    regionName: 'The Summit',
    remnantName: 'Seraphina the Astronomer',
    description:
      'Seraphina recorded every falling star across a thousand loops, noticing they carry human names. Align the two fallen sky-prisms for her telescope.',
    reward: 'Sunbow Damage +8 · Stamina +25',
    affectsLoop: true,
    objectives: [
      { id: 'rq5_prism', text: 'Glide across the Summit wind currents to recover the Fallen Star Prism', completed: false },
    ],
  },
];

export const CHARACTERS: CharacterEntry[] = [
  {
    id: 'aeren',
    name: 'Aeren',
    role: 'The Boy Outside Time',
    unlockedAtChapter: 1,
    summary:
      'A quiet, observant boy from Ashbourne who alone remembers every collapse at 11:47 PM. Armed with his magical cloak and weapons of dawn light, he uncovers whether Elarion itself is real.',
  },
  {
    id: 'lyra',
    name: 'Lyra',
    role: 'The Girl in the White Cloak',
    unlockedAtChapter: 1,
    summary:
      'A luminous spirit companion who guides Aeren across Elarion. In Chapter VI, Aeren discovers she is not a bystander spirit—she is the reconstructed memory of the First Keeper’s daughter.',
  },
  {
    id: 'kaelen',
    name: 'Kaelen',
    role: 'Remnant · Sky Explorer',
    unlockedAtChapter: 2,
    summary:
      'A bold explorer from before the catastrophe who flew past Elarion’s cloud rim seeking a way out, only to learn there was nothing beyond the reconstruction.',
  },
  {
    id: 'vespera',
    name: 'Vespera',
    role: 'Remnant · Greyline Signalist',
    unlockedAtChapter: 3,
    summary:
      'Guarded and conflicted, she hid the names of earlier rememberers who boarded the Ghost Train and faded into the Hollow.',
  },
  {
    id: 'wanderer',
    name: 'The Wanderer',
    role: 'Masked Echo of a Prior Loop',
    unlockedAtChapter: 5,
    summary:
      'A masked warrior who both aids and opposes Aeren—revealed in Chapter VII to be an earlier reconstruction of Aeren himself, broken by countless failed attempts.',
  },
  {
    id: 'first_keeper',
    name: 'The First Keeper',
    role: 'Architect of the Heart of Dawn',
    unlockedAtChapter: 6,
    summary:
      'A grieving father who activated the Heart of Dawn to save his daughter from tragedy, trapping Elarion inside an endless reconstruction that devours memories to survive.',
  },
];

export const COLLECTIBLES: CollectibleItem[] = [
  {
    id: 'col_mural_clocktower',
    title: 'Clocktower Warning Sketch',
    category: 'mural',
    levelId: 'ashbourne',
    description: 'Charcoal drawing beneath Ashbourne Clocktower: "IF YOU CAN READ THIS, YOU HAVE ALREADY FAILED."',
  },
  {
    id: 'col_charm_kiln',
    title: 'Glazed Kiln Charm',
    category: 'relic',
    levelId: 'ashbourne',
    description: 'Recovered from Aeren’s Home—proof that mornings once moved forward.',
  },
  {
    id: 'col_astrolabe_kaelen',
    title: 'Kaelen’s Brass Astrolabe',
    category: 'relic',
    levelId: 'hollow_pines',
    description: 'Etched with sky coordinates from before the cloud sea sealed Elarion.',
  },
  {
    id: 'col_ledger_greyline',
    title: 'Underground Terminal Ledger',
    category: 'keeper_log',
    levelId: 'greyline',
    description: 'Lists seventeen prior citizens who began remembering 11:47 PM.',
  },
  {
    id: 'col_shard_stillwater',
    title: 'Mirror Basin Memory Shard',
    category: 'memory_shard',
    levelId: 'stillwater',
    description: 'Crystallized reflection showing Elarion’s sunlit temples moments before the first Hollow breach.',
  },
  {
    id: 'col_prism_summit',
    title: 'Fallen Memory Star',
    category: 'memory_shard',
    levelId: 'summit',
    description: 'Warm celestial glass humming with a forgotten child’s lullaby.',
  },
  {
    id: 'col_log_origin',
    title: 'Keeper’s Origin Crystal',
    category: 'keeper_log',
    levelId: 'hourglass',
    description: 'Recorded confession: "The Heart could not return her breath—only replay her last morning."',
  },
  {
    id: 'col_ribbon_lyra',
    title: 'White Cloak Thread',
    category: 'relic',
    levelId: 'fracture',
    description: 'A glowing weave left where Lyra first asked Aeren to let tomorrow arrive.',
  },
];

export const MEMORIES: Record<string, MemoryEntry> = {
  mem_market_morning: {
    id: 'mem_market_morning',
    title: 'Before the Cup Fell',
    source: 'Mira the Ceramicist',
    chapter: 1,
    text: 'Before the reconstruction, Mira sold blue bowls in Ashbourne Market and was saving to open a kiln in Stillwater. Every loop cuts her hands mid-sentence.',
  },
  mem_edge_of_sky: {
    id: 'mem_edge_of_sky',
    title: 'Nothing Beyond the Clouds',
    source: 'Kaelen’s Astrolabe',
    chapter: 2,
    text: 'Kaelen glided three leagues past the waterfall rim and struck a curtain of static—proof Elarion is a closed island of preserved memory.',
  },
  mem_prior_rememberers: {
    id: 'mem_prior_rememberers',
    title: 'The Seventeen Names',
    source: 'Greyline Underground Terminal',
    chapter: 3,
    text: 'Aeren was not the first to wake outside the loop. Seventeen others remembered before him—and every reset wore their minds away until The Hollow claimed them.',
  },
  mem_true_sky: {
    id: 'mem_true_sky',
    title: 'The Beginning Beneath the Water',
    source: 'Stillwater Sunken Vault',
    chapter: 4,
    text: 'Stillwater Lake mirrors the real catastrophe: fire in the sky, an emergency bell ringing at 11:47 PM, and a father running toward the Heart of Dawn carrying his daughter.',
  },
  mem_keeper_daughter: {
    id: 'mem_keeper_daughter',
    title: 'The Day She Died',
    source: 'The Hourglass Chamber of Origin',
    chapter: 6,
    text: 'The First Keeper never built a prison out of malice. He poured every surviving citizen’s memory into the Heart to reconstruct his daughter—Lyra—for one more morning.',
  },
  mem_wanderer_oath: {
    id: 'mem_wanderer_oath',
    title: 'I Remember Every Failure',
    source: 'The Wanderer',
    chapter: 7,
    text: 'Beneath the mask is Aeren’s own face, scarred by countless resets. He tried to protect Lyra instead of breaking the Heart, only to watch the world rot around them.',
  },
};

export const DIALOGUES: Record<string, DialogueLine[]> = {
  intro_wake: [
    {
      speaker: 'Aeren',
      role: 'Ashbourne Overlook',
      cameraPreset: 'wide_overlook',
      text: 'The same sunlit clouds... the same bells in the distance. Why am I the only one who remembers what happened at 11:47 last night?',
    },
    {
      speaker: 'Aeren',
      role: 'You',
      cameraPreset: 'closeup_aeren',
      text: 'Wait—someone is standing on the ruined roof across the plaza. Their body looks woven out of light and dust...',
    },
  ],
  meet_rooftop_figure: [
    {
      speaker: 'Lyra',
      role: 'The Girl in the White Cloak',
      cameraPreset: 'closeup_lyra',
      text: 'You’re late.',
    },
    {
      speaker: 'Aeren',
      role: 'You',
      cameraPreset: 'closeup_aeren',
      text: 'Wait—you’re not repeating yesterday’s words. Who are you?',
    },
    {
      speaker: 'Lyra',
      role: 'The Girl in the White Cloak',
      cameraPreset: 'closeup_lyra',
      text: 'That’s what they all said. Look closely at Ashbourne before the bell rings, Aeren. Beneath the abandoned Clocktower, someone left you a warning.',
    },
  ],
  npc_merchant_repeat: [
    {
      speaker: 'Elder Rowan',
      role: 'Ashbourne Merchant',
      cameraPreset: 'closeup_npc',
      text: 'Fine sunlit morning, young Aeren! Fresh cloud-berries and lantern oil—every single day in Ashbourne is a blessing, isn’t it?',
    },
  ],
  npc_merchant_loop_aware: [
    {
      speaker: 'Elder Rowan',
      role: 'Ashbourne Merchant',
      cameraPreset: 'closeup_npc',
      text: 'Wait... didn’t you already stand at my stall yesterday? No—my head hurts whenever I try to count past morning.',
    },
  ],
  npc_girl_whisper: [
    {
      speaker: 'Little Girl by the Fountain',
      role: 'Ashbourne Plaza',
      cameraPreset: 'closeup_npc',
      text: '...Please don’t let it happen again.',
    },
  ],
  clocktower_mural: [
    {
      speaker: 'Aeren',
      role: 'Clocktower Basement',
      cameraPreset: 'clock_tower',
      text: 'The wall is covered in charcoal sketches of Elarion shattering beneath a black sky. Carved across the bottom: "IF YOU CAN READ THIS, YOU HAVE ALREADY FAILED."',
    },
    {
      speaker: 'Lyra',
      role: 'The Girl in the White Cloak',
      cameraPreset: 'closeup_lyra',
      text: 'Listen—the bell! 11:47 PM is striking early! Take up the Dawnblade and Shield—something from the Hollow is inside the tower!',
    },
  ],
  ch1_watcher_defeated: [
    {
      speaker: 'Lyra',
      role: 'The Girl in the White Cloak',
      cameraPreset: 'closeup_lyra',
      text: 'You stood your ground when the sky cracked. Remember what you saw tonight, Aeren. Follow the glowing footprints into Hollow Pines when morning returns.',
    },
  ],
  ch2_kaelen_meet: [
    {
      speaker: 'Kaelen',
      role: 'Remnant · Sky Explorer',
      cameraPreset: 'closeup_npc',
      text: 'Careful where you step when dusk falls, boy. The pines shift when you turn your back. My companions tried to glide past Elarion’s outer waterfall to escape this loop—none came back.',
    },
    {
      speaker: 'Aeren',
      role: 'You',
      cameraPreset: 'closeup_aeren',
      text: 'Take this Sunbow? You’re entrusting your light to me?',
    },
    {
      speaker: 'Kaelen',
      role: 'Remnant · Sky Explorer',
      cameraPreset: 'closeup_npc',
      text: 'A bow of starlight pierces the Rootbound’s corrupted growths. If you ever find my astrolabe at the cliff shrine, bring back what I forgot.',
    },
  ],
  ch3_terminal_discover: [
    {
      speaker: 'Aeren',
      role: 'Greyline Underground Terminal',
      cameraPreset: 'closeup_aeren',
      text: 'Records from dozens of resets... Seventeen other people remembered 11:47 PM before me. Every single one vanished boarding the Ghost Train.',
    },
    {
      speaker: 'Vespera',
      role: 'Remnant · Signalist',
      cameraPreset: 'closeup_npc',
      text: 'I hid their names because knowing only draws The Conductor faster! Break the two rail anchors on the sky-bridge if you want to reach Stillwater!',
    },
  ],
  ch4_lyra_lake: [
    {
      speaker: 'Aeren',
      role: 'Stillwater Mirror Shore',
      cameraPreset: 'closeup_aeren',
      text: 'Look into the water, Lyra—I see towers that aren’t standing anymore... and people looking back up at me.',
    },
    {
      speaker: 'Lyra',
      role: 'The Girl in the White Cloak',
      cameraPreset: 'closeup_lyra',
      text: 'You’re looking for the end of the world, Aeren. But you should be looking for the beginning. Dive into the Sunken Vault—and wake the Light Pulse.',
    },
  ],
  ch5_wanderer_warning: [
    {
      speaker: 'The Wanderer',
      role: 'Masked Sky-Traveler',
      cameraPreset: 'closeup_npc',
      text: 'Turn back from the Observatory, boy. If you reach the Heart, you won’t find a way to save them. You’ll find out why they were never saved.',
    },
  ],
  ch6_origin_truth: [
    {
      speaker: 'The First Keeper (Log)',
      role: 'The Hourglass Origin Chamber',
      cameraPreset: 'wide_overlook',
      text: 'She slipped from my hands when the sky tore open. The Heart of Dawn promised to preserve what we loved—so I rebuilt Elarion around her final morning. Every soul inside lends memory to keep her breathing.',
    },
    {
      speaker: 'Aeren',
      role: 'You',
      cameraPreset: 'closeup_aeren',
      text: 'No... The child crying in these halls... Lyra—you’re the Keeper’s daughter. You’re the reason the world can’t move past 11:47.',
    },
  ],
  ch7_lyra_confession: [
    {
      speaker: 'Lyra',
      role: 'Shattered Ashbourne',
      cameraPreset: 'closeup_lyra',
      text: 'I remembered everything the moment you stepped into the Hourglass. Every sunrise steals another fragment of the people here just to paint my shadow back onto the stones.',
    },
    {
      speaker: 'Lyra',
      role: 'The Girl in the White Cloak',
      cameraPreset: 'closeup_lyra',
      text: 'I don’t want another morning, Aeren. Please... when you reach the Heart of Dawn, let me go.',
    },
  ],
  ch7_wanderer_unmasked: [
    {
      speaker: 'The Wanderer',
      role: 'Broken Reconstruction',
      cameraPreset: 'closeup_npc',
      text: 'Look at my face, Aeren... I am what remains of you when you choose to save her instead of freeing Elarion. I remember every time you failed.',
    },
  ],
  ch8_keeper_confront: [
    {
      speaker: 'The First Keeper',
      role: 'Heart of Dawn',
      cameraPreset: 'heart_of_dawn',
      text: 'I have watched my daughter vanish ten thousand times at 11:47 PM! You think you’re saving them—but all you’re doing is taking away the only thing I have left!',
    },
    {
      speaker: 'Aeren',
      role: 'The Boy Outside Time',
      cameraPreset: 'closeup_aeren',
      text: 'You’re not keeping her alive! You’re keeping her—and all of Elarion—from ever living!',
    },
  ],
  ch8_finale_choice: [
    {
      speaker: 'Lyra',
      role: 'The Girl in the White Cloak',
      cameraPreset: 'closeup_lyra',
      text: 'I was never meant to survive that first night. The loop can only end if someone allows yesterday to disappear. What will you choose, Aeren?',
      choices: [
        {
          label: 'Destroy the Heart of Dawn — Free Elarion & let tomorrow come (True Ending)',
          endingChoice: 'the_last_second',
        },
        {
          label: 'Refuse to destroy the Heart — Preserve The Perfect Morning',
          endingChoice: 'the_perfect_morning',
        },
        {
          label: 'Absorb the Heart’s memories — Become the new Keeper under an Empty Sky',
          endingChoice: 'the_empty_sky',
        },
      ],
    },
  ],
};

export interface EndingDetails {
  id: EndingId;
  title: string;
  subtitle: string;
  epilogue: string[];
}

export const ENDINGS: Record<EndingId, EndingDetails> = {
  the_last_second: {
    id: 'the_last_second',
    title: 'Ending I — The Last Second (True Ending)',
    subtitle: 'The Heart of Dawn shatters. For the first time, there is tomorrow.',
    epilogue: [
      'Aeren drives the Dawnblade into the Heart of Dawn. Light blooms across the endless sea of clouds—not the cold white fire of 11:47, but the golden warmth of an ordinary dawn.',
      'Across Elarion, the Remnants dissolve like sunlit mist, finally freed from the memories that chained them to yesterday.',
      'Lyra smiles beside him as the edges of her white cloak turn to stardust. "Do you think they’ll remember us?" she asks. Aeren gazes toward the brightening horizon: "Maybe not." "Then what was the point?" "Because it happened."',
      'Lyra vanishes into the morning breeze. Aeren stands alone atop the floating cliffs of Ashbourne—watching a sunrise with no bell, no cracks in the sky, and no reset.',
    ],
  },
  the_perfect_morning: {
    id: 'the_perfect_morning',
    title: 'Ending II — The Perfect Morning',
    subtitle: 'The reconstruction seals. Everyone smiles—until 11:46 PM.',
    epilogue: [
      'Aeren lowers his blade. The First Keeper weeps with relief, weaving the golden lattice back around the Heart of Dawn.',
      'The sky clears to brilliant azure. Ashbourne reforms brick by brick above the clouds. Merchants laugh, children chase birds by the fountain, and Lyra waves peacefully across the sunlit square while her father watches.',
      'Aeren walks through the peaceful streets, trying to believe in the warmth around him.',
      'Then the tower shadow stretches across the cobblestones. 11:46 PM. Aeren looks up at the Clocktower—and remembers. The screen fades to black. The bell rings.',
    ],
  },
  the_empty_sky: {
    id: 'the_empty_sky',
    title: 'Ending III — The Empty Sky',
    subtitle: 'Aeren bears the Heart alone so Elarion may live on.',
    epilogue: [
      'Instead of shattering the Heart of Dawn, Aeren places both hands upon its blazing core and draws every fragile memory into himself.',
      'Elarion stabilizes into a real, breathing sky—no longer consuming its citizens to sustain a single day. Yet Aeren’s footsteps fade from every street he once walked.',
      'Far below in sunlit Ashbourne, Lyra wakes beneath an unbroken blue sky where nobody remembers the boy who saved them. Something tugs softly at her heart as she looks toward the clouds.',
      'High between the drifting islands, a single warm star glimmers through the mist. Lyra whispers into the wind: "Goodbye, Aeren."',
    ],
  },
};
