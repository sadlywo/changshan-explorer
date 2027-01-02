import { destinations } from './destinations'
import { local, type Network } from './network'
import type { CityData } from './types'
type View = CityData['views'][number]
type Position = [number, number, number]
type Vista = { key: string; stop: number; view: View }
export function scenicViews(net: Network): Vista[] {
  const at = (
    key: string,
    stop: number,
    title: string,
    eye: Position,
    look: Position,
    fov: number,
  ): Vista => {
    const origin = net.sites[key]
    const transform = ([u, h, v]: Position) => {
      const p = local(origin.x, origin.z, origin.a, u, v)
      return [p.x, h + net.elevation(key), p.z]
    }
    return { key, stop, view: [transform(eye), transform(look), fov, title] }
  }
  const existing = (key: string, stop: number, i: number) => ({ key, stop, view: net.data.views[i] })
  return [
    at('wenchang', 18, '文昌阁', [-31, 8, 53], [0, 23.04, 0], 46),
    at('beimen', 4, '观澜门', [-7, 3.3, 31], [0, 7.4, 6.5], 47),
    at('heritage', 17, '方文彬故居', [0, 1.72, 5.97], [0, 2.6, -2.5], 64),
    at('pagoda', 5, '文峰塔', [8.7, 2.5, 23], [0, 12, 0], 59),
    at('wenfeng', 6, '文峰广场', [3.97, 1.77, -2.34], [0, 4.59, -12.4], 57),
    ...(net.sites.oldtown ? [at('oldtown', 19, '红旗街', [11, 2.35, 11.7], [-4, 3.7, 0], 54)] : []),
    ...(net.sites.post
      ? [
          at(
            'post',
            net.stops.findIndex((q) => q.name === '邮政钟楼'),
            '邮政钟楼',
            [-14, 5.65, 35],
            [0.5, 13.15, 6],
            57,
          ),
        ]
      : []),
    ...(net.data.edition === 'illustration'
      ? [at('corner', 21, '百货大楼', [16.8, 2.7, 13.67], [1.5, 6.7, -2], 54)]
      : []),
    ...destinations
      .filter((d) => net.extraStops.has(d.key))
      .map((d) => at(d.key, net.extraStops.get(d.key)!, d.name, d.eye, d.look, d.fov)),
    existing('bridge', 8, 0),
    existing('baima', 0, 3),
    at('park', 1, '白马公园', [7.2, 1.77, -0.87], [4.32, 1.42, -7.57], 49),
  ]
}
