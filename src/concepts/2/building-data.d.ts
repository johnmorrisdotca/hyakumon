export type Point = [x: number, y: number];
export type Point3 = [x: number, y: number, z: number];
export type Rectangle = [Point, Point, Point, Point];
export type Box = [left: number, top: number, right: number, bottom: number];

export type ExhibitKind = "gallery" | "tower" | "samurai" | "hall" | "pavilion";
export type GroundKind = "garden" | "court" | "plaza";
export type RoomKind = ExhibitKind | GroundKind | "concourse" | "entrance" | "vestibule" | "shop" | "book" |
  "cafe" | "cloak" | "info" | "toilets" | "accessible" | "corridor" | "stair" | "lift" | "reserve";

export interface Room {
  id: string;
  kind: RoomKind;
  polygon: Rectangle;
  path?: string;
  works?: number;
  number?: number;
  family?: string;
  wing?: string;
  part?: number;
}

export interface Door {
  id: string;
  rooms: [string, string];
  at: Point;
  along: "x" | "y";
  width: number;
  height: number;
  kind: "passage" | "door" | "entry" | "exit" | "garden";
}

export interface Wall {
  from: Point;
  to: Point;
  thickness: number;
  height: number;
  rooms: [string, ...string[]];
  openings: string[];
}

interface Core {
  id: string;
  kind: "stair" | "lift";
  polygon: Rectangle;
  shafts?: { use: "car" | "service"; polygon: Rectangle }[];
  opening?: Rectangle;
  clearWidth?: number;
}

export interface Floor {
  level: number;
  z: number;
  height: number;
  slab: number;
  rooms: Room[];
  doors: Door[];
  cores: Core[];
  grounds: Room[];
  columns: { at: Point; width: number }[];
  outline: Point[][];
  area: number;
  slabOpenings: Rectangle[];
  walls: Wall[];
  roof: Rectangle[];
}

export interface Building {
  units: "m";
  grid: number;
  floors: [Floor, ...Floor[]];
  links: { core: string; kind: "stair" | "lift"; from: number; to: number }[];
  wings: Record<string, { depth: number; floors: number; placement: Record<string, { level: number; row: number; side: number }>; reserve: number }>;
  area: number;
}
