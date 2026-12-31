import { makeBike } from './bike'
import { makeCar } from './car'
export { makePerson } from './person'

export function makeVehicle(kind: 'bike' | 'car', variant = 0) {
  return kind === 'bike' ? makeBike(variant) : makeCar(variant)
}
