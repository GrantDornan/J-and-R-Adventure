export type SymbolMark = '+' | '−' | '×' | '÷';
interface Station {
  id: string;
  x: number;
  z: number;
  landmark: string;
  mark: SymbolMark;
  trail: boolean;
}

export const stations: readonly Station[] = [
  { id: 'meadow', x: 1.6, z: 31, landmark: 'Wildflower Meadow', mark: '+', trail: true },
  { id: 'fork', x: -6, z: -23, landmark: 'Fernwood fork', mark: '÷', trail: true },
  { id: 'bend', x: -93, z: -89, landmark: 'Western bend', mark: '×', trail: true },
  { id: 'switchback', x: -30, z: -116, landmark: 'Mountain switchback', mark: '−', trail: true },
  { id: 'north', x: -27, z: -147, landmark: 'North ridge trail', mark: '÷', trail: true },
  { id: 'descent', x: 48, z: -80, landmark: 'Lakeside descent', mark: '+', trail: true },
  { id: 'bridge', x: 57, z: 10, landmark: 'Lower bridge', mark: '−', trail: true },
  { id: 'return', x: 41, z: 44, landmark: 'Meadow loop', mark: '×', trail: true },
  { id: 'cabin', x: 29, z: 24, landmark: 'Cabin garden', mark: '×', trail: false },
  { id: 'flowers', x: -9, z: 26, landmark: 'Wildflower field', mark: '−', trail: false },
  { id: 'log', x: -31, z: -12, landmark: 'Beyond the fallen log', mark: '+', trail: false },
  { id: 'grove', x: -79, z: -55, landmark: 'Western pine grove', mark: '÷', trail: false },
  { id: 'ledge', x: -55, z: -135, landmark: 'Mountain shoulder', mark: '−', trail: false },
  { id: 'ferns', x: 38, z: -82, landmark: 'Fern hillside', mark: '×', trail: false },
  { id: 'shore', x: 100, z: -55, landmark: 'North lake shore', mark: '+', trail: false },
  { id: 'riverbank', x: 65, z: 18, landmark: 'East riverbank', mark: '÷', trail: false },
];
export type MathStation = (typeof stations)[number];
