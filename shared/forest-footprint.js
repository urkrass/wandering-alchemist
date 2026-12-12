// Trunks, in metres. Keep the low herbs and fallen leaves traversable.
export const woodlandTrees = [
  [22,13.09,1,'oak'],
  [18.2,10.8,.93,'plane'], [20.8,9.8,1.02,'cedar'], [25.1,10.8,1.25,'cypress'],
  [27.1,11.8,1.08,'plane'], [25.9,13.8,.84,'cedar'], [26.1,16.3,.74,'plane'],
  [25,18.1,.68,'cypress'], [16.7,16.65,.84,'plane'], [21.35,17.1,.9,'cypress'],
  [11.8,23.4,.78,'olive'], [25.8,23.9,.76,'olive'],
  [27.45,20.5,1.17,'cypress'], [21.3,27.2,.8,'plane'], [15.9,27.1,.9,'cypress'],
  [17.8,27.4,.78,'olive'], [10.6,26.7,1.06,'cypress']
];

// Three existing trees from the village backdrop now stand on accessible land.
const trunks = [...woodlandTrees, [23,11,.94], [20,18,1.2], [17,22,.95]]
  .map(([x,z,s,type])=>[x,z,type==='oak' ? .56**2 : (.29*s+.19)**2]);
export function forestBlocked(x,z){
  return x>10&&z>9&&trunks.some(([tx,tz,r2])=>(x-tx)**2+(z-tz)**2<r2);
}
