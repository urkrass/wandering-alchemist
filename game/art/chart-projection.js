// One scale for map baking, the atlas, pocket map and quest illustrations.
// Leave room for the player pin just beyond both 26 m field boundaries.
export const mapBounds={west:-29.5,east:29.5,north:-28.3,south:28.3};
const unitsPerMetre=10;
export const chartWidth=(mapBounds.east-mapBounds.west)*unitsPerMetre;
export const chartHeight=(mapBounds.south-mapBounds.north)*unitsPerMetre;
export const chartX=x=>(x-mapBounds.west)*unitsPerMetre;
export const chartY=z=>(z-mapBounds.north)*unitsPerMetre;
