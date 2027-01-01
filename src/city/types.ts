export type Point = [number, number]
export type Road = { n: string; k: string; b: boolean; p: Point[]; s: number; w: number }
export type Stop = { name: string; note: string; x: number; z: number; a: number }
export type Lot = [number, number, number, number, number, number, string, string, number]
export type Feature = [string, number, number, number, number, number]
export type CityData = {
  edition: 'illustration' | 'local'
  anchors: Record<string, [number, number, number]>
  views: [number[], number[], number, string][]
  roads: Road[]
  buildings: Lot[]
  bounds: [number, number, number, number]
  places: Feature[]
  areas: Record<string, Point[][][][]>
  banks: Point[][]
  curbs: Point[][]
  cover?: { x: number; z: number; nx: number; nz: number; step: number; classes: number[] }
  hills?: { x: number; z: number; nx: number; nz: number; step: number; heights: number[] }
}
