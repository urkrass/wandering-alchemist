// North-up rectangle shared by the chart and its renderer. The walkable limits
// are ±18 m, with extra room here for the enlarged minimap player marker.
export const mapBounds={west:-20.5,east:20.5,north:-19.7,south:19.7};
export const chartWidth=410,chartHeight=394;
export const chartX=x=>(x-mapBounds.west)*(chartWidth/(mapBounds.east-mapBounds.west));
export const chartY=z=>(z-mapBounds.north)*(chartHeight/(mapBounds.south-mapBounds.north));
