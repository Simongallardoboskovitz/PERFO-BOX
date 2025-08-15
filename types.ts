export type BoundingBox = [number, number, number, number]; // [x, y, width, height]

export interface DetectedObject {
  bbox: BoundingBox;
  class: string;
  score: number;
}
