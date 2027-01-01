import { ArraySchema, MapSchema, Schema, type } from "@colyseus/schema";
import { HEALTH_MAX, HEAT_START, WORLD_SIZE } from "@cold-front/shared";

export class FireState extends Schema {
  @type("string") id = "";
  @type("number") x = 0;
  @type("number") z = 0;
  @type("number") warmRadius = 4.5;
}

export class PlayerState extends Schema {
  @type("string") id = "";
  @type("string") name = "";
  @type("string") color = "#2e86de";
  @type("number") x = 0;
  @type("number") z = 0;
  @type("number") rotationY = 0;
  @type("number") heat = HEAT_START;
  @type("boolean") nearFire = false;
  @type("boolean") isFrozen = false;
  @type("number") hp = HEALTH_MAX;
  @type("number") maxHp = HEALTH_MAX;
  @type("boolean") hasMoveTarget = false;
  @type("number") moveTargetX = 0;
  @type("number") moveTargetZ = 0;
  @type("number") attackCooldown = 0;
  @type("number") qCooldown = 0;
  @type("number") wCooldown = 0;
  @type("number") eCooldown = 0;
  @type("number") rCooldown = 0;
  @type("number") sprintRemaining = 0;
  @type("number") wrapRemaining = 0;
}

export class ColdFrontState extends Schema {
  @type("number") worldSize = WORLD_SIZE;
  @type({ map: PlayerState }) players = new MapSchema<PlayerState>();
  @type([FireState]) fires = new ArraySchema<FireState>();
}
