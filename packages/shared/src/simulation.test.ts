import { describe, expect, it } from "vitest";
import { addItem, countItem } from "./items.js";
import { ColdFrontSimulation } from "./simulation.js";

describe("ColdFrontSimulation end-to-end (Phases 1-4)", () => {
  it("rebalances bots as humans join and supports gathering, crafting, campfire & wrap stealing", () => {
    const sim = new ColdFrontSimulation({ seed: 101, minTotalSurvivors: 6 });
    expect(sim.survivors.size).toBe(6); // 6 bots initially

    const p1 = sim.addHumanSurvivor("human-1", "Zack");
    const p2 = sim.addHumanSurvivor("human-2", "Rival");
    expect(sim.survivors.size).toBe(6); // 2 humans + 4 bots

    // Pitch Carried Wrap and let rival steal it via F (DECISIONS.md #9)
    p1.x = 5;
    p1.z = 5;
    p1.facing = 0;
    expect(sim.pitchCarriedWrap(p1.id).ok).toBe(true);
    expect(sim.pitchedWraps.length).toBe(1);

    p2.x = sim.pitchedWraps[0].x;
    p2.z = sim.pitchedWraps[0].z;
    const stealRes = sim.interact(p2.id);
    expect(stealRes.action).toBe("steal_wrap");
    expect(sim.pitchedWraps.length).toBe(0);
    expect(countItem(p2.inventory, "carried_wrap")).toBe(2);

    // Place campfire when dry, refuse when soaked
    p1.wetness = 0;
    expect(sim.placeCampfire(p1.id).ok).toBe(true);
    p1.wetness = 80;
    expect(sim.placeCampfire(p1.id).ok).toBe(false);
  });

  it("supports building an enclosed heated hut, party sharing, raiding & Map Note persistence on death", () => {
    const sim = new ColdFrontSimulation({ seed: 202, minTotalSurvivors: 4 });
    const p1 = sim.addHumanSurvivor("p1", "Builder", true);
    const p2 = sim.addHumanSurvivor("p2", "Ally", true);
    const raider = sim.addHumanSurvivor("p3", "Raider", false);

    // Party creation & join
    const party = sim.createParty(p1.id);
    expect(party).not.toBeNull();
    expect(sim.joinPartyByCode(p2.id, party!.code)?.memberIds.length).toBe(2);

    // Give p1 materials to build a 1x1 hut + Hearth + Claim Stake
    addItem(p1.inventory, "wood", 20);
    addItem(p1.inventory, "stone", 10);
    p1.x = 0;
    p1.z = 0;

    expect(sim.buildStructure(p1.id, "claim_stake", "wood", 0, 0).ok).toBe(true);
    expect(sim.buildStructure(p1.id, "wall", "wood", -2, 0).ok).toBe(true);
    expect(sim.buildStructure(p1.id, "wall", "wood", 0, 2).ok).toBe(true);
    expect(sim.buildStructure(p1.id, "wall", "wood", 0, -2).ok).toBe(true);
    expect(sim.buildStructure(p1.id, "door", "wood", 2, 0).ok).toBe(true);
    expect(sim.buildStructure(p1.id, "roof", "wood", 0, 0).ok).toBe(true);
    expect(sim.buildStructure(p1.id, "hearth", "stone", 0, 0).ok).toBe(true);

    expect(sim.heatedTiles.has("0,0")).toBe(true);

    // Raider cannot build inside p1's Claim Stake radius
    addItem(raider.inventory, "wood", 10);
    raider.x = 4;
    raider.z = 0;
    expect(sim.buildStructure(raider.id, "wall", "wood", 4, 0).ok).toBe(false);

    // Map Notes survive death (DECISIONS.md #10)
    expect(sim.addMapNote(p1.id, 12, -8, "Bear cave")).toBe(true);
    p1.health = 1;
    raider.x = p1.x + 1;
    raider.z = p1.z;
    sim.performAttack(raider.id, p1.x, p1.z);
    expect(p1.deaths).toBe(1);
    expect(p1.mapNotes.length).toBe(1);
    expect(p1.mapNotes[0].text).toBe("Bear cave");

    // Persistence snapshot round-trip
    const exported = sim.exportPersistenceSnapshot();
    const sim2 = new ColdFrontSimulation({ seed: 202, minTotalSurvivors: 4 });
    sim2.importPersistenceSnapshot(exported);
    expect(sim2.structures.length).toBe(sim.structures.length);
    expect(sim2.heatedTiles.has("0,0")).toBe(true);
  });

  it("supports ranged snowballs extinguishing enemy Firebrands and bows hitting targets", () => {
    const sim = new ColdFrontSimulation({ seed: 303, minTotalSurvivors: 2 });
    const p1 = sim.addHumanSurvivor("p1", "Thrower");
    const p2 = sim.addHumanSurvivor("p2", "Torch");

    p1.x = 18;
    p1.z = 0;
    p2.x = 22;
    p2.z = 0;

    addItem(p2.inventory, "firebrand", 1);
    sim.equipItem(p2.id, "firebrand");
    expect(p2.firebrandLit).toBe(true);

    sim.equipItem(p1.id, "snowball");
    sim.performAttack(p1.id, p2.x, p2.z);

    // Advance simulation until snowball impacts p2 (away from fires)
    for (let i = 0; i < 6; i++) sim.step(0.05);
    expect(p2.wetness).toBeGreaterThanOrEqual(14.5);
    expect(p2.firebrandLit).toBe(false);

    // Equip Bow + Arrow and hit p2 from afar
    addItem(p1.inventory, "bow", 1);
    addItem(p1.inventory, "arrow", 4);
    sim.equipItem(p1.id, "bow");
    p1.attackCooldown = 0;
    const hpBefore = p2.health;
    sim.performAttack(p1.id, p2.x, p2.z);
    for (let i = 0; i < 6; i++) sim.step(0.05);
    expect(p2.health).toBeLessThan(hpBefore);
  });
});
