// The model, passenger choreography and seat picker share the same plan.
// +X is towards the driver, +Z is the kerb side. Index 8 is the rear door.
export const throughSeats = [2, 3]
export const exchangeSeats = [7, 11, 12]
export const defaultSeat = 10
export const floor = 0.7285
export const handholds = Array.from({ length: 9 }, (_, j) => -3.06 + j * 0.653)
export const cabinSeats = Array.from({ length: 14 }, (_, i) => {
  const id = i + 1
  const row = Math.floor(i / 2)
  const z = i % 2 ? 0.828 : -0.828
  return {
    id,
    x: -3.48 + row * 0.916,
    z,
    label: String(7 - row) + (z > 0 ? 'B' : 'A'),
    free: !throughSeats.includes(id) && !exchangeSeats.includes(id),
  }
}).filter((seat) => seat.id !== 8)
export type CabinSeat = (typeof cabinSeats)[number]
export const openSeats = cabinSeats.filter((seat) => seat.free)
export const firstSeat = openSeats.find((seat) => seat.id === defaultSeat)!
