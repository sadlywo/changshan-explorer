export const monuments = [
  'wenchang',
  'heritage',
  'beimen',
  'pagoda',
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
]
export const models = process.argv.includes('--landmarks')
  ? monuments
  : ['bike', 'car', 'bun', 'pie', 'tower-preview', 'district', ...monuments]
