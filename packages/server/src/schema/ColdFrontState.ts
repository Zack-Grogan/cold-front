import { ArraySchema, MapSchema, Schema, type } from "@colyseus/schema";
import { WORLD_SIZE } from "@cold-front/shared";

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
  @type("number") heat = 85;
  @type("boolean") nearFire = false;
  @type("boolean") isFrozen = false;
}

export class ColdFrontState extends Schema {
  @type("number") worldSize = WORLD_SIZE;
  @type({ map: PlayerState }) players = new MapSchema<PlayerState>();
  @type([FireState]) fires = new ArraySchema<FireState>();
}
