// [STY-01] Shard AI Storyteller (Shard Heat scaling, 7 paced events, calm vs pressure windows, offline base dampening)
// [SYS-WEATHER-01] Day/night thermal curve (-5 C afternoon -> -25 C night -> dawn) & whiteout fog (8 m / 11 m goggles)
// [ONB-02] First-Night open survival arc (15-18 min cycle to Dawn Summary)

export type DayPhase = "afternoon" | "dusk" | "night" | "dawn";

export type WeatherKind = "clear" | "snowing" | "wind_squall" | "whiteout";

export type StorytellerEventKind =
  | "mild_afternoon"
  | "snowhare_burst"
  | "wind_squall"
  | "supply_drop"
  | "bear_hunt"
  | "whiteout_blizzard"
  | "ice_stalker_hunt";

export interface StorytellerState {
  elapsedSeconds: number;
  dayNumber: number;
  dayPhase: DayPhase;
  ambientTempC: number;
  weather: WeatherKind;
  windX: number;
  windZ: number;
  visibilityRadius: number; // 45 clear, 22 squall, 8 whiteout (+3 with Snow Goggles)
  shardHeat: number; // 0..100 pressure score
  activeEvent: StorytellerEventKind;
  eventTitle: string;
  eventRemainingSeconds: number;
  dawnReached: boolean;
}

export const DAY_CYCLE_SECONDS = 16 * 60; // 16 minutes per full first-night cycle (Compendium §11)

export function createStorytellerState(): StorytellerState {
  return {
    elapsedSeconds: 0,
    dayNumber: 1,
    dayPhase: "afternoon",
    ambientTempC: -5,
    weather: "clear",
    windX: 0.4,
    windZ: 0.2,
    visibilityRadius: 45,
    shardHeat: 15,
    activeEvent: "mild_afternoon",
    eventTitle: "Mild Afternoon — Gather wood & build before dusk",
    eventRemainingSeconds: 90,
    dawnReached: false,
  };
}

/**
 * Computes Shard Heat (0..100) from active players, built structures, and offline base ratio.
 * Lowers event pressure when most bases belong to offline players.
 */
export function computeShardHeat(
  activeHumans: number,
  totalStructures: number,
  offlineBaseRatio: number
): number {
  const raw = 15 + activeHumans * 8 + totalStructures * 0.8;
  const offlineDampener = 1 - Math.min(0.45, Math.max(0, offlineBaseRatio) * 0.45);
  return Math.max(10, Math.min(100, Math.round(raw * offlineDampener)));
}

export interface StorytellerTickOutput {
  triggeredEvent?: StorytellerEventKind;
  dawnJustArrived: boolean;
}

/**
 * Steps the day/night thermal curve and Shard AI Storyteller pacing loop.
 */
export function stepStoryteller(
  state: StorytellerState,
  dtSeconds: number,
  activeHumans: number,
  totalStructures: number,
  offlineBaseRatio = 0
): StorytellerTickOutput {
  if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) {
    return { dawnJustArrived: false };
  }

  const prevPhase = state.dayPhase;
  state.elapsedSeconds += dtSeconds;
  state.shardHeat = computeShardHeat(activeHumans, totalStructures, offlineBaseRatio);

  const cycleProgress = (state.elapsedSeconds % DAY_CYCLE_SECONDS) / DAY_CYCLE_SECONDS;
  state.dayNumber = Math.floor(state.elapsedSeconds / DAY_CYCLE_SECONDS) + 1;

  // Phase & thermal curve (-5 C afternoon -> -14 C dusk -> -25 C night -> -10 C dawn)
  if (cycleProgress < 0.28) {
    state.dayPhase = "afternoon";
    state.ambientTempC = -5 - Math.round((cycleProgress / 0.28) * 5);
  } else if (cycleProgress < 0.45) {
    state.dayPhase = "dusk";
    state.ambientTempC = -10 - Math.round(((cycleProgress - 0.28) / 0.17) * 8);
  } else if (cycleProgress < 0.88) {
    state.dayPhase = "night";
    state.ambientTempC = -25;
  } else {
    state.dayPhase = "dawn";
    state.ambientTempC = -10;
  }

  let dawnJustArrived = false;
  if (prevPhase !== "dawn" && state.dayPhase === "dawn") {
    state.dawnReached = true;
    dawnJustArrived = true;
  }

  // Event pacing (alternating pressure & recovery windows)
  state.eventRemainingSeconds -= dtSeconds;
  let triggeredEvent: StorytellerEventKind | undefined;

  if (state.eventRemainingSeconds <= 0) {
    triggeredEvent = pickNextStorytellerEvent(state);
    state.activeEvent = triggeredEvent;
    applyEventEffects(state, triggeredEvent);
  }

  return { triggeredEvent, dawnJustArrived };
}

function pickNextStorytellerEvent(state: StorytellerState): StorytellerEventKind {
  // Alternate pressure events with calm/opportunity windows
  const wasPressure =
    state.activeEvent === "wind_squall" ||
    state.activeEvent === "whiteout_blizzard" ||
    state.activeEvent === "bear_hunt" ||
    state.activeEvent === "ice_stalker_hunt";

  if (wasPressure) {
    return state.dayPhase === "night" ? "supply_drop" : "snowhare_burst";
  }

  if (state.dayPhase === "afternoon") {
    return state.shardHeat >= 35 ? "wind_squall" : "supply_drop";
  }
  if (state.dayPhase === "dusk") {
    return "bear_hunt";
  }
  if (state.dayPhase === "night") {
    return state.activeEvent === "whiteout_blizzard"
      ? "ice_stalker_hunt"
      : "whiteout_blizzard";
  }
  return "mild_afternoon";
}

function applyEventEffects(
  state: StorytellerState,
  event: StorytellerEventKind
): void {
  switch (event) {
    case "mild_afternoon":
      state.weather = "clear";
      state.visibilityRadius = 45;
      state.windX = 0.3;
      state.windZ = 0.1;
      state.eventRemainingSeconds = 75;
      state.eventTitle = "Clear Cold — Gather supplies & warm up";
      break;
    case "snowhare_burst":
      state.weather = "clear";
      state.visibilityRadius = 42;
      state.windX = 0.4;
      state.windZ = 0.2;
      state.eventRemainingSeconds = 60;
      state.eventTitle = "Snowhare Migration — Fresh prey in the timberline";
      break;
    case "wind_squall":
      state.weather = "wind_squall";
      state.visibilityRadius = 22;
      state.windX = 2.6;
      state.windZ = 1.2;
      state.eventRemainingSeconds = 40; // 40 s squall per Compendium §10
      state.eventTitle = "Wind Squall (40 s) — Arrows drift, open fires flicker";
      break;
    case "supply_drop":
      state.weather = "snowing";
      state.visibilityRadius = 30;
      state.windX = 1.0;
      state.windZ = -0.6;
      state.eventRemainingSeconds = 65;
      state.eventTitle = "Glacier Supply Drop — Salvage beacon spotted on map";
      break;
    case "bear_hunt":
      state.weather = "snowing";
      state.visibilityRadius = 26;
      state.windX = 1.3;
      state.windZ = 0.8;
      state.eventRemainingSeconds = 65;
      state.eventTitle = "Polar Bear Stalking — Cooking scents draw predators";
      break;
    case "whiteout_blizzard":
      state.weather = "whiteout";
      state.visibilityRadius = 8; // 8 m clear sightline (+3 m Snow Goggles)
      state.windX = 4.0;
      state.windZ = 2.0;
      state.eventRemainingSeconds = 70;
      state.eventTitle = "Whiteout Blizzard — 8 m sightline, get indoors or huddle";
      break;
    case "ice_stalker_hunt":
      state.weather = "whiteout";
      state.visibilityRadius = 8;
      state.windX = 3.2;
      state.windZ = -1.6;
      state.eventRemainingSeconds = 75;
      state.eventTitle = "Ice Stalker Prowling — Stay near lit Hearths & fires";
      break;
  }
}
