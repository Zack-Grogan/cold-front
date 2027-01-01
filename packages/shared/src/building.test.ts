import { describe, expect, it } from "vitest";
import {
  DRY_RACK_CURE_SECONDS,
  UNBOUND_CLAIM_RECLAIM_SECONDS,
  collapseUnsupportedRoofs,
  evaluateEnclosedHeatedTiles,
  findBlockingClaimStake,
  stepStructures,
  tileKey,
  tileToWorld,
  type StructurePiece,
} from "./building.js";

function makePiece(
  overrides: Partial<StructurePiece> & Pick<StructurePiece, "id" | "kind" | "tileX" | "tileZ">
): StructurePiece {
  const pos = tileToWorld(overrides.tileX, overrides.tileZ);
  return {
    material: "wood",
    x: pos.x,
    z: pos.z,
    hp: 180,
    maxHp: 180,
    ownerId: "p1",
    ownerBound: true,
    lastActiveAtMs: 1_000,
    ...overrides,
  };
}

describe("Phase 2 grid building, Claim Stake, enclosed rooms & melting", () => {
  it("heats a fully walled + roofed room with a lit Hearth and drops enclosure when door opens", () => {
    // 1x1 interior tile at (0,0), surrounded by 3 walls + 1 closed door + roof + lit hearth
    const door = makePiece({ id: "d1", kind: "door", tileX: 1, tileZ: 0, isOpen: false });
    const pieces: StructurePiece[] = [
      makePiece({ id: "w1", kind: "wall", tileX: -1, tileZ: 0 }),
      makePiece({ id: "w2", kind: "wall", tileX: 0, tileZ: 1 }),
      makePiece({ id: "w3", kind: "wall", tileX: 0, tileZ: -1 }),
      door,
      makePiece({ id: "r1", kind: "roof", tileX: 0, tileZ: 0 }),
      makePiece({ id: "h1", kind: "hearth", material: "stone", tileX: 0, tileZ: 0, fuelSeconds: 180 }),
    ];

    const heatedClosed = evaluateEnclosedHeatedTiles(pieces);
    expect(heatedClosed.has(tileKey(0, 0))).toBe(true);

    // Opening the door immediately leaks heat out
    door.isOpen = true;
    const heatedOpen = evaluateEnclosedHeatedTiles(pieces);
    expect(heatedOpen.size).toBe(0);
  });

  it("collapses roofs when supporting walls drop below 2", () => {
    const pieces: StructurePiece[] = [
      makePiece({ id: "w1", kind: "wall", tileX: -1, tileZ: 0 }),
      makePiece({ id: "r1", kind: "roof", tileX: 0, tileZ: 0 }),
    ];

    const collapsed = collapseUnsupportedRoofs(pieces);
    expect(collapsed).toEqual(["r1"]);
    expect(pieces.length).toBe(1);
  });

  it("enforces Claim Stake party permissions and 30-min Unbound guest reclaim rule", () => {
    const stake = makePiece({
      id: "stake-1",
      kind: "claim_stake",
      tileX: 0,
      tileZ: 0,
      ownerId: "guest-1",
      ownerBound: false,
      partyId: "party-A",
      lastActiveAtMs: 0,
    });

    // Party member is allowed immediately
    expect(findBlockingClaimStake({ x: 4, z: 4 }, [stake], "ally", "party-A", 10_000)).toBeNull();

    // Stranger is blocked before 30 minutes
    expect(findBlockingClaimStake({ x: 4, z: 4 }, [stake], "stranger", undefined, 10_000)?.id).toBe(
      "stake-1"
    );

    // Stranger can reclaim after 30 minutes offline (DECISIONS.md #1)
    expect(
      findBlockingClaimStake(
        { x: 4, z: 4 },
        [stake],
        "stranger",
        undefined,
        UNBOUND_CLAIM_RECLAIM_SECONDS * 1000 + 1
      )
    ).toBeNull();
  });

  it("melts adjacent Snow walls near a lit Hearth and cures cooked meat on a Dry Storage Rack", () => {
    const snowWall = makePiece({
      id: "sw1",
      kind: "wall",
      material: "snow",
      tileX: 1,
      tileZ: 0,
      hp: 10,
      maxHp: 80,
    });
    const hearth = makePiece({
      id: "h1",
      kind: "hearth",
      material: "stone",
      tileX: 0,
      tileZ: 0,
      fuelSeconds: 180,
    });
    const dryRack = makePiece({
      id: "dr1",
      kind: "dry_rack",
      tileX: 5,
      tileZ: 5,
      storage: [{ itemId: "cooked_bear_meat", qty: 1 }],
      cureProgress: 0,
    });

    const structures = [snowWall, hearth, dryRack];
    const res = stepStructures(structures, DRY_RACK_CURE_SECONDS);
    expect(res.meltedIds).toContain("sw1");
    expect(res.curedCount).toBe(1);
    expect(dryRack.storage?.some((s) => s.itemId === "dried_jerky")).toBe(true);
  });
});
