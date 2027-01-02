export const monuments = [
  'wenchang',
  'heritage',
  'beimen',
  'pagoda',
  'post',
  'park',
  'wenfeng',
  'studio',
  'department',
  'academy',
  'library',
  'citrus',
  'dechuan',
  'tashanGate',
  'huoran',
  'expo',
  'lize',
  'tangxi',
  'station',
  'gym',
  'mall',
  'huayan',
  'cheng',
  'wugu',
]
export const models = process.argv.includes('--landmarks')
  ? monuments
  : ['bike', 'car', 'bus', 'bun', 'pie', 'tower-preview', 'district', 'walker', 'elder', ...monuments]
