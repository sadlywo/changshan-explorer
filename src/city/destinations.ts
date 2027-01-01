type Triple = [number, number, number]
type Destination = {
  key: string
  name: string
  note: string
  /** Spawn offset in lot space and initial upward camera pitch. */
  arrival: Triple
  /** Opening shot. Heights are relative to the building's plinth. */
  eye: Triple
  look: Triple
  fov: number
  /** Radius around the landmark where a souvenir can be made. */
  stamp: Triple
}
export const destinations: Destination[] = [
  {
    key: 'tashanGate',
    name: '塔山公园大门',
    note: '穿过侧门，沿花坛两旁石阶上山',
    arrival: [-4.45, 14, 0.175],
    eye: [-4.5, 2.15, 17],
    look: [0, 4.59, 0],
    fov: 46,
    stamp: [0, 1, 6.2],
  },
  {
    key: 'huoran',
    name: '豁然亭',
    note: '走进六角亭，回望文峰塔',
    arrival: [0, 11, 0.136],
    eye: [-0.6, 2.45, 11],
    look: [0, 3.45, 0],
    fov: 47,
    stamp: [0, 0, 3.6],
  },
  {
    key: 'academy',
    name: '常山书画院',
    note: '循竹篱看院门，留意檐下题字',
    arrival: [0, 14.5, 0.156],
    eye: [-2.8, 1.82, 13.68],
    look: [0, 3.26, 6.01],
    fov: 46,
    stamp: [0, 8.17, 2.65],
  },
  {
    key: 'library',
    name: '人民路老图书馆',
    note: '从街角看两翼，檐下有还书箱',
    arrival: [0, 31.3, 0.32],
    eye: [-2.55, 3.51, 41.7],
    look: [0, 12.13, -2],
    fov: 55,
    stamp: [0, 2.26, 4.1],
  },
  {
    key: 'citrus',
    name: '胡柚交易中心',
    note: '文峰西路旧楼，门口有当季胡柚',
    arrival: [0, 26.33, 0.356],
    eye: [-2.31, 2.36, 33.62],
    look: [0, 11.94, 4],
    fov: 55,
    stamp: [0, 10.85, 4.25],
  },
  {
    key: 'dechuan',
    name: '德川行',
    note: '从东门穿堂入院，沿中轴参观货栈',
    arrival: [0, 23.25, 0.222],
    eye: [3.8, 2.05, 23.34],
    look: [0, 3.35, 15.8],
    fov: 53,
    stamp: [0, 9, 4.63],
  },
  {
    key: 'expo',
    name: '文化博览中心',
    note: '走到椭圆天井，抬头看胡柚花形屋顶',
    arrival: [0, 68, 0.095],
    eye: [11, 112, 115],
    look: [0, 8, 1],
    fov: 51,
    stamp: [0, 3, 12.8],
  },
  {
    key: 'tangxi',
    name: '傥溪桥',
    note: '走过红砂岩拱桥，到桥心看两侧水面',
    arrival: [0, 34, -0.095],
    eye: [-46, -0.83, 10.4],
    look: [0, -2.3, 0],
    fov: 49,
    stamp: [0, 0, 6],
  },
  {
    key: 'lize',
    name: '里择祠',
    note: '看抱鼓石，穿过门厅进天井',
    arrival: [0, 30, 0.114],
    eye: [-4.5, 2.6, 32],
    look: [0, 3.8, 14],
    fov: 49,
    stamp: [0, 11.5, 4.6],
  },
]
