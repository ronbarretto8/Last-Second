import {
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
  cycleClock: string;
  loopInstability: number;
  mapCoords: { x: number; y: number }; // Percentage on region map
  description: string;
}

export const CHAPTERS: Record<ChapterId, ChapterMeta> = {
  1: {
    id: 1,
    levelId: 'ashbourne',
    title: 'Chapter I — A Normal Day',
    regionName: 'Ashbourne — The Hometown',
    subtitle: 'Morning routine before the Lantern Festival',
    cycleClock: '08:15 AM',
    loopInstability: 0.05,
    mapCoords: { x: 46, y: 58 },
    description:
      'An isolated mountain town bathed in golden autumn light. Yet the square clock never moves past 11:47, and Morrow senses ripples beneath the cobblestones.',
  },
  2: {
    id: 2,
    levelId: 'greyline',
    title: 'Chapter II — The Dog That Remembers',
    regionName: 'Greyline — The Railway',
    subtitle: 'Abandoned freight yard and northern tunnel',
    cycleClock: '11:42 AM',
    loopInstability: 0.2,
    mapCoords: { x: 24, y: 42 },
    description:
      'Rusting trestles and forgotten coal cars above the gorge. When the northern tunnel collapses, Morrow bends the second hand backward.',
  },
  3: {
    id: 3,
    levelId: 'hollow_pines',
    title: 'Chapter III — The Town Beneath the Town',
    regionName: 'Hollow Pines — The Forest',
    subtitle: 'Old trails, survey camps, and Mara’s archive trail',
    cycleClock: '02:30 PM',
    loopInstability: 0.32,
    mapCoords: { x: 28, y: 74 },
    description:
      'Dense timberland hiding survey markers from decades past. Ghostly golden footprints appear wherever Morrow tracks the prior timeline.',
  },
  4: {
    id: 4,
    levelId: 'stillwater',
    title: 'Chapter IV — The Things We Leave Behind',
    regionName: 'Stillwater — The Lakeside',
    subtitle: 'Docks, Lighthouse, and submerged ruins',
    cycleClock: '05:18 PM',
    loopInstability: 0.45,
    mapCoords: { x: 74, y: 66 },
    description:
      'Cold mountain water lapping against cedar docks. Beneath the surface lie structures from an older Ashbourne—and Daniel Vane’s recorded confession.',
  },
  5: {
    id: 5,
    levelId: 'summit',
    title: 'Chapter V — The Man Who Stopped Tomorrow',
    regionName: 'The Summit — The Observatory',
    subtitle: 'Radio ridge, Observatory dome, and Daniel’s workshop',
    cycleClock: '07:54 PM',
    loopInstability: 0.62,
    mapCoords: { x: 64, y: 20 },
    description:
      'High above the pine line, Dr. Silas Wren watches the valley repeat. Here Elias uncovers why the town cannot reach midnight.',
  },
  6: {
    id: 6,
    levelId: 'fracture',
    title: 'Chapter VI — The Other Ashbourne',
    regionName: 'The Fracture — Broken Ashbourne',
    subtitle: 'Overlapping decades and flooded streets',
    cycleClock: '10:09 PM',
    loopInstability: 0.82,
    mapCoords: { x: 48, y: 42 },
    description:
      'Time fractures across the town square: water fills the cobblestones while fragments of 1988, 2004, and tonight drift mid-air.',
  },
  7: {
    id: 7,
    levelId: 'ashbourne_dawn',
    title: 'Chapter VII — The Last Good Morning',
    regionName: 'Ashbourne — Quiet Dawn',
    subtitle: 'One final morning with the town and Morrow',
    cycleClock: '07:10 AM',
    loopInstability: 0.35,
    mapCoords: { x: 46, y: 58 },
    description:
      'Before entering the Hourglass, Elias walks a quiet Ashbourne—knowing each time Morrow saved him, the dog surrendered another piece of his own memory.',
  },
  8: {
    id: 8,
    levelId: 'hourglass',
    title: 'Chapter VIII — 11:47',
    regionName: 'The Hourglass — Central Core',
    subtitle: 'The final cycle beneath the mountain',
    cycleClock: '11:46 PM',
    loopInstability: 0.98,
    mapCoords: { x: 82, y: 34 },
    description:
      'Deep beneath Ashbourne, rotating containment rings hum over a fracturing sky. At 11:47 PM, Elias must choose what becomes of yesterday.',
  },
};

export const INITIAL_QUESTS: QuestDefinition[] = [
  // MAIN MISSIONS
  {
    id: 'mq_1',
    title: 'An Ordinary Morning',
    type: 'main',
    chapter: 1,
    regionName: 'Ashbourne',
    description:
      'Wake up in the Vane house, care for Morrow, inspect the garage, and walk into town before tonight’s Lantern Festival.',
    reward: 'Chapter II Access · Lantern Pier Key',
    objectives: [
      { id: 'mq1_feed', text: 'Feed Morrow at his bowl beside the porch', completed: false },
      { id: 'mq1_garage', text: 'Check the workbay at Vane’s Garage', completed: false },
      { id: 'mq1_square', text: 'Speak with Mara Whitlock in the Town Square', completed: false },
      { id: 'mq1_lantern', text: 'Attend the Lantern Festival by the pier (Triggers 11:47)', completed: false },
    ],
  },
  {
    id: 'mq_2',
    title: 'Echoes on the Line',
    type: 'main',
    chapter: 2,
    regionName: 'Greyline Railway',
    description:
      'Investigate why Morrow pulled you toward the northern rail gorge. Survive the tunnel collapse and unlock Temporal Recall.',
    reward: 'Ability Unlocked: Temporal Recall (Q)',
    objectives: [
      { id: 'mq2_station', text: 'Inspect the abandoned Greyline ticket office', completed: false },
      { id: 'mq2_tunnel', text: 'Enter the North Tunnel and survive the rockslide with Morrow', completed: false },
      { id: 'mq2_bridge', text: 'Use Temporal Recall (Q) to restore the collapsed trestle walkway', completed: false },
    ],
  },
  {
    id: 'mq_3',
    title: 'Beneath the Canopy',
    type: 'main',
    chapter: 3,
    regionName: 'Hollow Pines',
    description:
      'Follow the temporal traces through Hollow Pines to find the hidden survey bunker and Mara’s earliest photographs.',
    reward: 'Ability Unlocked: Echo Tracking (R) & Instinct (T)',
    objectives: [
      { id: 'mq3_echo', text: 'Activate Echo Tracking (R) to follow the golden trail', completed: false },
      { id: 'mq3_totem', text: 'Use Instinct (T) near the stones to reveal the 3 forest symbols', completed: false },
      { id: 'mq3_bunker', text: 'Unlock the Survey Bunker hatch and recover Archive Folder 07', completed: false },
    ],
  },
  {
    id: 'mq_4',
    title: 'What the Lake Kept',
    type: 'main',
    chapter: 4,
    regionName: 'Stillwater',
    description:
      'Cross the submerged shoreline of Stillwater Lake, align the Lighthouse beacon, and recover Daniel Vane’s tape recordings.',
    reward: 'Ability Unlocked: Temporal Pulse (G)',
    objectives: [
      { id: 'mq4_pulse', text: 'Use Temporal Pulse (G) at the dock to materialize the sunken boardwalk', completed: false },
      { id: 'mq4_lighthouse', text: 'Command Morrow to Interact (5) with the Lighthouse turbine switch', completed: false },
      { id: 'mq4_tape', text: 'Listen to Daniel Vane’s Hourglass Tape in the boathouse', completed: false },
    ],
  },
  {
    id: 'mq_5',
    title: 'The Architect of 11:47',
    type: 'main',
    chapter: 5,
    regionName: 'The Summit',
    description:
      'Climb to the mountain Observatory, bypass the security conduits, and confront Dr. Silas Wren.',
    reward: 'Hourglass Access Keycard',
    objectives: [
      { id: 'mq5_workshop', text: 'Unlock Daniel’s hidden Summit Workshop', completed: false },
      { id: 'mq5_conduit', text: 'Power the Observatory bridge using Recall & Morrow Interact', completed: false },
      { id: 'mq5_wren', text: 'Confront Dr. Silas Wren inside the Observatory Dome', completed: false },
    ],
  },
  {
    id: 'mq_6',
    title: 'Through the Flooded Square',
    type: 'main',
    chapter: 6,
    regionName: 'The Fracture',
    description:
      'Navigate the fractured, flooded version of Ashbourne by chaining Temporal Pulse, Recall, and Echo Tracking.',
    reward: 'Recall Window +3s · Pulse Range Upgrade',
    objectives: [
      { id: 'mq6_bridges', text: 'Use Temporal Pulse (G) to cross the flooded square rooftops', completed: false },
      { id: 'mq6_bell', text: 'Rewind the shattered Clocktower bell with Temporal Recall (Q)', completed: false },
      { id: 'mq6_rift', text: 'Follow Morrow through the stabilizing temporal rift', completed: false },
    ],
  },
  {
    id: 'mq_7',
    title: 'The Last Good Morning',
    type: 'main',
    chapter: 7,
    regionName: 'Ashbourne Dawn',
    description:
      'Spend one final quiet morning in Ashbourne before entering the facility. Hear Daniel’s last recording.',
    reward: 'Full Memory Resonance (Unlocks Ending C option)',
    objectives: [
      { id: 'mq7_walk', text: 'Share a quiet moment with Morrow by petting him (F) at the overlook', completed: false },
      { id: 'mq7_tape', text: 'Play Daniel’s Final Recording in the Vane Garage', completed: false },
      { id: 'mq7_gate', text: 'Descend to the Hourglass Facility entrance behind the Chapel', completed: false },
    ],
  },
  {
    id: 'mq_8',
    title: 'The Last Second',
    type: 'main',
    chapter: 8,
    regionName: 'The Hourglass',
    description:
      'Reach the central Hourglass chamber before the reconstruction collapses completely and decide Ashbourne’s fate.',
    reward: 'Story Resolution',
    objectives: [
      { id: 'mq8_rods', text: 'Use Temporal Recall (Q) on the fallen Containment Stabilizer', completed: false },
      { id: 'mq8_catwalk', text: 'Reveal the invisible Core Catwalk with Temporal Pulse (G)', completed: false },
      { id: 'mq8_anchor', text: 'Have Morrow Interact (5) with the Anchor Pedestal & confront Wren', completed: false },
    ],
  },

  // 8 NAMED SIDE QUESTS
  {
    id: 'sq_missing_photo',
    title: 'The Missing Photograph',
    type: 'side',
    chapter: 1,
    regionName: 'Ashbourne',
    description:
      'Mara Whitlock misplaced a 1998 town photograph showing a Border Collie beside the old clock tower. Search behind the Chapel.',
    reward: 'Memory: Mara’s 1998 Snapshot · +10 Bond',
    affectsEnding: true,
    objectives: [
      { id: 'sq1_find', text: 'Use Instinct (T) or search behind the Chapel bench for the lost photo', completed: false },
      { id: 'sq1_return', text: 'Bring the photograph back to Mara Whitlock', completed: false },
    ],
  },
  {
    id: 'sq_broken_clock',
    title: 'The Broken Clock',
    type: 'side',
    chapter: 1,
    regionName: 'Ashbourne',
    description:
      'Mayor Hollis insists the Town Square clock tower just needs a gear alignment, though every watch in town stops at 11:47.',
    reward: 'Chrono Gear Charm · +8 Bond',
    objectives: [
      { id: 'sq5_inspect', text: 'Inspect the base panel of the Town Square Clock Tower', completed: false },
      { id: 'sq5_report', text: 'Share your mechanic’s findings with Mayor Hollis', completed: false },
    ],
  },
  {
    id: 'sq_forgotten_signal',
    title: 'The Forgotten Signal',
    type: 'side',
    chapter: 2,
    regionName: 'Greyline Railway',
    description:
      'A faint emergency broadcast loops over the Greyline dispatch radio. Trace the frequency to the hillside relay mast.',
    reward: 'Memory: Evacuation Broadcast · +10 Bond',
    affectsEnding: true,
    objectives: [
      { id: 'sq3_mast', text: 'Climb to the Greyline Relay Mast and tune the receiver', completed: false },
    ],
  },
  {
    id: 'sq_footprints_pines',
    title: 'Footprints in the Pines',
    type: 'side',
    chapter: 3,
    regionName: 'Hollow Pines',
    description:
      'Morrow keeps whining toward a collapsed hunter’s cabin off the main trail. Track the vanished rescue team.',
    reward: 'Instinct Range Upgrade · +12 Bond',
    affectsEnding: true,
    objectives: [
      { id: 'sq2_cabin', text: 'Reach the abandoned forest cabin and retrieve the rescue collar tag', completed: false },
    ],
  },
  {
    id: 'sq_lighthouse_keeper',
    title: 'The Lighthouse Keeper',
    type: 'side',
    chapter: 4,
    regionName: 'Stillwater',
    description:
      'Old Keeper Vance left a journal locked inside the Stillwater pier chest before the lake froze in time.',
    reward: 'Memory: The Night the Water Rose · +10 Bond',
    objectives: [
      { id: 'sq7_journal', text: 'Find Keeper Vance’s logbook beside the Stillwater Lighthouse', completed: false },
    ],
  },
  {
    id: 'sq_fathers_workshop',
    title: 'A Father’s Workshop',
    type: 'side',
    chapter: 5,
    regionName: 'The Summit',
    description:
      'Daniel Vane kept a locked toolbox in his mountain workshop with a handwritten note for Elias’s 25th birthday.',
    reward: 'Recall Upgrade (+3s Rewind) · +15 Bond',
    affectsEnding: true,
    objectives: [
      { id: 'sq4_toolbox', text: 'Open Daniel’s workbench drawer inside the Summit Workshop', completed: false },
    ],
  },
  {
    id: 'sq_last_letter',
    title: 'The Last Letter',
    type: 'side',
    chapter: 7,
    regionName: 'Ashbourne Dawn',
    description:
      'Clara at the Ashbourne Cafe wrote an unsent letter to her brother before the original disaster. Deliver it to the memorial bench.',
    reward: 'Memory: Clara’s Gratitude · +12 Bond',
    affectsEnding: true,
    objectives: [
      { id: 'sq6_get', text: 'Speak with Clara at the Cafe in Chapter 7', completed: false },
      { id: 'sq6_place', text: 'Place the letter at the Lakeside Memorial Bench in Ashbourne', completed: false },
    ],
  },
  {
    id: 'sq_before_we_forget',
    title: 'Before We Forget',
    type: 'side',
    chapter: 7,
    regionName: 'Ashbourne Dawn',
    description:
      'Morrow is losing fragments of his earliest days with Elias. Visit the Vane porch swing together so he remembers where home is.',
    reward: 'Unbreakable Tether · +20 Bond',
    affectsEnding: true,
    objectives: [
      { id: 'sq8_porch', text: 'Bring Morrow to the Vane house porch and pet him (F)', completed: false },
    ],
  },
];

export const CHARACTERS: CharacterEntry[] = [
  {
    id: 'elias',
    name: 'Elias Vane',
    role: 'Protagonist · Town Mechanic',
    unlockedAtChapter: 1,
    summary:
      'Twenty-four years old, observant and guarded. Raised in Ashbourne after his father Daniel disappeared six years ago. Only feels truly unguarded around Morrow.',
  },
  {
    id: 'morrow',
    name: 'Morrow',
    role: 'Companion · Border Collie Mix',
    unlockedAtChapter: 1,
    summary:
      'Originally trained as a mountain rescue dog, Morrow survived an experimental temporal resonance procedure under Daniel Vane. He remembers every reset—at the cost of his own oldest memories.',
  },
  {
    id: 'mara',
    name: 'Mara Whitlock',
    role: 'Town Archivist',
    unlockedAtChapter: 1,
    summary:
      'Ashbourne’s elderly historian. Her darkroom boxes hold photographs of different Ashbournes spanning decades—and the same Border Collie stands silently in the background of each.',
  },
  {
    id: 'clara',
    name: 'Clara Mercer',
    role: 'Owner of Timberline Cafe',
    unlockedAtChapter: 1,
    summary:
      'Warm, tireless, and quietly grieving a brother lost years ago. Notices that her coffee pot boils at the exact same minute every morning.',
  },
  {
    id: 'hollis',
    name: 'Mayor Arthur Hollis',
    role: 'Mayor of Ashbourne',
    unlockedAtChapter: 1,
    summary:
      'Proud of Ashbourne’s lantern traditions, stubbornly brushing off the town’s repeating anomalies as simple clockwork wear.',
  },
  {
    id: 'leo',
    name: 'Leo Finch',
    role: 'Local Kid',
    unlockedAtChapter: 1,
    summary:
      'Has nightmares every night about a white sky at 11:47 PM, though he believes it is only a story.',
  },
  {
    id: 'daniel',
    name: 'Daniel Vane',
    role: 'Elias’s Missing Father · Lead Engineer',
    unlockedAtChapter: 4,
    summary:
      'Co-designer of Project Hourglass. When he realized Silas Wren intended to freeze Ashbourne permanently, Daniel bonded the anchor tether to Morrow so Elias could one day break the loop.',
  },
  {
    id: 'wren',
    name: 'Dr. Silas Wren',
    role: 'Director of Project Hourglass',
    unlockedAtChapter: 5,
    summary:
      'A brilliant physicist unable to survive the grief of losing his daughter Claire in the original 11:47 collapse. He keeps the reconstructed town alive inside an endless repeating day.',
  },
];

export const COLLECTIBLES: CollectibleItem[] = [
  {
    id: 'col_photo_1998',
    title: 'Photograph: Town Square, 1998',
    category: 'photograph',
    levelId: 'ashbourne',
    description: 'Faded Polaroid behind the Chapel showing a young Border Collie watching the clock tower.',
  },
  {
    id: 'col_shard_greyline',
    title: 'Temporal Shard: North Tunnel',
    category: 'shard',
    levelId: 'greyline',
    description: 'A warm glass-like sliver humming at 60 Hz where the rockslide first rewound.',
  },
  {
    id: 'col_rec_bunker',
    title: 'Archive Reel #07: Project Hourglass',
    category: 'recording',
    levelId: 'hollow_pines',
    description: 'Daniel Vane’s field notes on temporal anchor resonance in canine subjects.',
  },
  {
    id: 'col_rec_lake',
    title: 'Daniel’s Tape: The Price of Time',
    category: 'recording',
    levelId: 'stillwater',
    description: 'Recorded at Stillwater docks: "Silas won’t stop at midnight. Only Morrow can feel the seams."',
  },
  {
    id: 'col_photo_workshop',
    title: 'Blueprint: Hourglass Anchor Collar',
    category: 'photograph',
    levelId: 'summit',
    description: 'Hand-annotated collar schematic from Daniel’s workshop desk.',
  },
  {
    id: 'col_shard_fracture',
    title: 'Temporal Shard: Submerged Square',
    category: 'shard',
    levelId: 'fracture',
    description: 'A crystallized second from the 11:47 detonation.',
  },
  {
    id: 'col_rec_final',
    title: 'Daniel’s Final Tape: To My Son',
    category: 'recording',
    levelId: 'ashbourne_dawn',
    description: 'The truth about Morrow’s fading memories and how to release the anchor.',
  },
  {
    id: 'col_shard_core',
    title: 'Claire’s Brass Locket',
    category: 'shard',
    levelId: 'hourglass',
    description: 'Stopped at 11:47 PM inside the Hourglass chamber.',
  },
];

export const MEMORIES: Record<string, MemoryEntry> = {
  mem_1998_photo: {
    id: 'mem_1998_photo',
    title: 'The Dog in Every Decade',
    source: 'Mara Whitlock’s Archive',
    chapter: 1,
    text: 'On the back of the 1998 photograph, in Daniel’s handwriting: "He found me before the mountain fell. If the town forgets, he won’t."',
  },
  mem_evac_signal: {
    id: 'mem_evac_signal',
    title: '11:47 Evacuation Warning',
    source: 'Greyline Relay Mast',
    chapter: 2,
    text: 'Static clears for four seconds: "All Ashbourne residents evacuate south of Stillwater—seismic breach beneath Sector 4—"',
  },
  mem_daniel_tape: {
    id: 'mem_daniel_tape',
    title: 'Project Hourglass Origin',
    source: 'Stillwater Boathouse Tape',
    chapter: 4,
    text: 'Daniel’s voice trembles over lapping water: "We built the Hourglass to save Claire before 11:47. Instead we tore the valley out of tomorrow. Morrow is the living anchor holding the seam."',
  },
  mem_wren_grief: {
    id: 'mem_wren_grief',
    title: 'Why the Sun Never Rises',
    source: 'The Summit Observatory',
    chapter: 5,
    text: 'Wren refused to bury his daughter in an unchangeable past. Every 11:47 reset costs the valley stability—and fractures reality further.',
  },
  mem_clara_letter: {
    id: 'mem_clara_letter',
    title: 'Unbroken Promises',
    source: 'Clara Mercer',
    chapter: 7,
    text: '"Even if tomorrow hurts, it’s still ours to live." Clara finally sets down the weight she has carried across a thousand identical mornings.',
  },
  mem_morrow_sacrifice: {
    id: 'mem_morrow_sacrifice',
    title: 'The Cost of Saving Elias',
    source: 'Daniel’s Final Tape',
    chapter: 7,
    text: 'Each time Morrow rewinds time to protect Elias, his temporal tether burns away his oldest memories. He is forgetting everything except Elias’s voice.',
  },
};

export const DIALOGUES: Record<string, DialogueLine[]> = {
  intro_wake: [
    {
      speaker: 'Elias Vane',
      role: 'You',
      cameraPreset: 'wide_overlook',
      text: 'Morning already... Morrow? Hey, boy. Rough dreams again?',
    },
    {
      speaker: 'Morrow',
      role: 'Companion',
      cameraPreset: 'closeup_morrow',
      text: '*Soft whine, tail thumping gently against the floorboards as his collar tag glints cyan.*',
    },
    {
      speaker: 'Elias Vane',
      role: 'You',
      cameraPreset: 'closeup_elias',
      text: 'Come on. Let’s get you fed, check the garage, and head into Ashbourne before the Lantern Festival.',
    },
  ],
  npc_clara_ch1: [
    {
      speaker: 'Clara Mercer',
      role: 'Timberline Cafe',
      cameraPreset: 'closeup_npc',
      text: 'Morning, Elias! Coffee’s fresh—though my kitchen clock must’ve jammed at 11:47 again. Funny, Leo swore he saw the sky turn white in a dream last night.',
    },
    {
      speaker: 'Elias Vane',
      role: 'You',
      cameraPreset: 'closeup_elias',
      text: '11:47? My pocket watch stopped at the exact same minute. Might be a power surge from the mountain.',
    },
  ],
  npc_hollis_ch1: [
    {
      speaker: 'Mayor Hollis',
      role: 'Mayor of Ashbourne',
      cameraPreset: 'closeup_npc',
      text: 'Fine morning for the Lantern Festival, Elias! Pay no mind to that stuck town clock—every timepiece in the county seems stubborn today.',
    },
  ],
  npc_leo_ch1: [
    {
      speaker: 'Leo Finch',
      role: 'Town Kid',
      cameraPreset: 'closeup_npc',
      text: 'Hey Elias! Did Morrow hear the siren too? In my dream everyone looked up at the lake, and the whole sky went bright white at 11:47.',
    },
    {
      speaker: 'Morrow',
      role: 'Companion',
      cameraPreset: 'closeup_morrow',
      text: '*Morrow lets out a low, protective bark and presses closer to Elias’s leg.*',
    },
  ],
  npc_mara_ch1: [
    {
      speaker: 'Mara Whitlock',
      role: 'Town Archivist',
      cameraPreset: 'closeup_npc',
      text: 'Elias, thank goodness. Listen to the radio—the same storm advisory has repeated word-for-word since sunrise. And your dog... he’s been staring at the pier like he’s waiting for an explosion.',
    },
    {
      speaker: 'Elias Vane',
      role: 'You',
      cameraPreset: 'closeup_elias',
      text: 'I noticed the clocks too. Wait—you said you lost an old photograph behind the Chapel? I’ll keep an eye out before tonight’s lanterns.',
    },
  ],
  festival_1147: [
    {
      speaker: 'Clara Mercer',
      role: 'Town Square',
      cameraPreset: 'wide_overlook',
      text: 'Look at the lanterns rising over Stillwater! Isn’t Ashbourne breathtaking tonight?',
    },
    {
      speaker: 'Elias Vane',
      role: 'You',
      cameraPreset: 'clock_tower',
      text: 'Wait... why isn’t anyone else hearing that hum? The clock tower—it’s 11:47 PM—',
    },
    {
      speaker: 'Morrow',
      role: 'Companion',
      cameraPreset: 'closeup_morrow',
      text: '*Morrow barks frantically, tugging at Elias’s sleeve as the northern horizon ignites in blinding white fire!*',
    },
  ],
  ch2_wake_reset: [
    {
      speaker: 'Elias Vane',
      role: 'Greyline Gorge',
      cameraPreset: 'closeup_elias',
      text: 'No... I saw the town burn. I felt the blast wave. How am I standing at Greyline Station in broad daylight? Morrow—you’re shaking. You remember it too, don’t you?',
    },
    {
      speaker: 'Morrow',
      role: 'Companion',
      cameraPreset: 'closeup_morrow',
      text: '*Morrow looks directly into Elias’s eyes and trots toward the North Tunnel, glowing faintly around his collar.*',
    },
  ],
  ch2_rockslide_saved: [
    {
      speaker: 'Elias Vane',
      role: 'You',
      cameraPreset: 'closeup_elias',
      text: 'Those boulders—they were falling straight onto me. Then everything spun backward in blue light... Morrow. Did YOU rewind time to save me?',
    },
    {
      speaker: 'Morrow',
      role: 'Companion',
      cameraPreset: 'closeup_morrow',
      text: '*Morrow barks once, steady and loyal. [NEW ABILITY: Press Q for Temporal Recall]*',
    },
  ],
  ch3_mara_archive: [
    {
      speaker: 'Mara Whitlock',
      role: 'Archive Note',
      cameraPreset: 'closeup_npc',
      text: 'Elias, look at these plates from 1988, 2004, and last autumn. Different roofs, different cars... yet in the corner of every single frame sits Morrow. Exactly as he looks today.',
    },
  ],
  ch4_daniel_tape: [
    {
      speaker: 'Daniel Vane (Recording)',
      role: 'Cassette Tape',
      cameraPreset: 'wide_overlook',
      text: 'If you’re hearing this, Elias, then Morrow led you past the water. Project Hourglass wasn’t built to hurt Ashbourne—Silas and I tried to pull one broken evening back from the grave. When it fractured, I anchored the loop to Morrow’s collar so it wouldn’t tear you apart.',
    },
    {
      speaker: 'Elias Vane',
      role: 'You',
      cameraPreset: 'closeup_elias',
      text: 'Dad... you turned Morrow into a living clock to keep me safe.',
    },
  ],
  ch5_wren_confront: [
    {
      speaker: 'Dr. Silas Wren',
      role: 'Observatory Dome',
      cameraPreset: 'closeup_npc',
      text: 'You shouldn’t be up here, Elias. Your father eventually understood: outside this cycle, Claire is dead, and half the mountain is ash. Inside 11:47, everyone wakes up whole.',
    },
    {
      speaker: 'Elias Vane',
      role: 'You',
      cameraPreset: 'closeup_elias',
      text: 'They aren’t living, Silas! The town is tearing in half. Look down at Stillwater—buildings from three decades are colliding!',
    },
    {
      speaker: 'Dr. Silas Wren',
      role: 'Observatory Dome',
      cameraPreset: 'closeup_npc',
      text: 'Then help me stabilize the Hourglass permanently... or watch what happens when a town remembers how to end.',
    },
  ],
  ch7_daniel_final: [
    {
      speaker: 'Daniel Vane (Final Tape)',
      role: 'Vane Garage',
      cameraPreset: 'closeup_elias',
      text: 'One last truth, son. Every time Morrow rewinds seconds to save your life, the Anchor burns through his own oldest memories. He’s been trading away his past so you could reach tonight. Don’t make him carry tomorrow alone.',
    },
    {
      speaker: 'Elias Vane',
      role: 'You',
      cameraPreset: 'closeup_morrow',
      text: 'Morrow... all those times in the tunnel, at the lake... you were forgetting your own life just to keep me alive.',
    },
  ],
  ch8_finale_choice: [
    {
      speaker: 'Dr. Silas Wren',
      role: 'The Hourglass Core',
      cameraPreset: 'hourglass_core',
      text: 'The containment rings are at peak resonance! Lock the Anchor now, Elias—keep Ashbourne safe inside a single golden day forever!',
    },
    {
      speaker: 'Elias Vane',
      role: 'You',
      cameraPreset: 'closeup_morrow',
      text: 'Morrow is shaking. If we don’t release the Anchor, he’ll forget who he is altogether. What do we do?',
      choices: [
        {
          label: 'Destroy the Hourglass Core — Let tomorrow begin (Ending A)',
          endingChoice: 'world_without_yesterday',
        },
        {
          label: 'Allow Wren to seal the Loop — Keep Ashbourne forever at morning (Ending B)',
          endingChoice: 'perfect_loop',
        },
        {
          label: 'Transfer the Temporal Tether onto yourself — Save Morrow whole (Ending C)',
          endingChoice: 'last_memory',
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
  world_without_yesterday: {
    id: 'world_without_yesterday',
    title: 'Ending A — A World Without Yesterday',
    subtitle: 'The Hourglass shatters. Midnight finally arrives.',
    epilogue: [
      'As the central rings collapse in a shower of amber light, the sky above Ashbourne clears to cool, ordinary stars.',
      'For the first time in six years, the town square clock ticks to 11:48 PM—and then to dawn.',
      'The glowing tag on Morrow’s collar goes dark. He tilts his head, confused by the echoes that are no longer there—yet the moment Elias kneels and calls his name, Morrow bounds straight into his arms.',
      'Together, Elias and Morrow walk the quiet gravel road home at sunrise, stepping into an uncertain, real tomorrow.',
    ],
  },
  perfect_loop: {
    id: 'perfect_loop',
    title: 'Ending B — The Perfect Loop',
    subtitle: '11:47 never arrives. Ashbourne remains amber-lit forever.',
    epilogue: [
      'Elias steps back from the core as Silas Wren seals the containment lattice.',
      'Light washes softly over the valley. Clara wakes to boil the exact same pot of coffee. Leo laughs on the porch steps. Nobody cries for anyone they lost.',
      'Elias opens his eyes in his bedroom at 8:15 AM, smiling peacefully, unaware of the thousand days behind him.',
      'Beside the bed, Morrow sits completely still—and turns his gaze straight toward the player, the only one left who still remembers.',
    ],
  },
  last_memory: {
    id: 'last_memory',
    title: 'Ending C — The Last Memory',
    subtitle: 'Elias takes the fracture so Morrow can live free.',
    epilogue: [
      'Having uncovered every trace of his father’s work and earned Morrow’s unbreakable bond, Elias reverses the collar’s polarity onto himself.',
      'The Hourglass unravels cleanly without destroying the valley—carrying Elias’s own temporal presence away with the closing fracture.',
      'At sunrise, Ashbourne wakes free. People feel a strange, gentle ache when they pass Vane’s Garage, though none can explain why.',
      'Out by the quiet cedar docks of Stillwater Lake—the very place Daniel and Elias first rescued him years ago—Morrow sits looking across the sunlit water, waiting peacefully with every memory intact.',
    ],
  },
};
