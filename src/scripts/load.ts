import { loadSavedGameStates } from "./gameStates";
import { loadSavedPins } from "./scrollables";
import { loadSavedUpgrades } from "./upgrades";

// Runs before main.tsx

loadSavedPins()
loadSavedUpgrades()
loadSavedGameStates()