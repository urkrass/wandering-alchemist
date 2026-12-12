// Small inventory illustrations. Every facet is local to a 64-unit tile so
// the same image can appear in a slot and in its inspector at the same time.
const path=(colour,d)=>`<path fill="#${colour}" d="${d}"/>`;
const line=(colour,width,d)=>`<path fill="none" stroke="#${colour}" stroke-width="${width}" d="${d}"/>`;
const oval=(colour,x,y,rx,ry=rx)=>`<ellipse fill="#${colour}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;
const group=(transform,art)=>`<g transform="${transform}">${art}</g>`;

function magnetite(){
  return path('5e493c','M3 41 10 27 24 23 42 21 55 28 61 41 47 53 25 56 9 50Z')+
    path('b87642','M3 41 10 27 24 23 41 27 31 49 14 49Z')+
    path('f0ce92','M4 40 11 28 19 31 12 41Z M34 45 45 38 54 43 43 50Z')+
    path('a5643d','M47 53 54 39 60 41Z M15 48 34 46 25 55Z')+
    path('1d272f','M19 19 33 8 47 15 55 29 44 41 26 42 17 32Z')+
    path('70889a','M19 19 33 8 39 23Z')+path('445a70','M33 8 47 15 39 23Z')+
    path('3a4959','M19 19 39 23 26 42 17 32Z')+path('26333d','M39 23 44 41 26 42Z')+
    path('53697f','M47 15 55 29 39 23Z')+path('adcbcf','M19 19 33 8 24 19 39 23Z')+
    path('18232e','M9 40 17 30 28 32 35 42 24 50 12 47Z M39 42 48 31 58 35 54 43 46 48Z')+
    path('506377','M9 40 17 30 21 39 12 47Z M39 42 48 31 53 39Z')+
    path('84949e','M17 30 28 32 21 39Z M48 31 58 35 53 39Z')+
    path('dde8e2','M10 39 17 30 24 32 17 32Z M39 42 48 31 45 37Z');
}

function limestone(){
  return path('9b805c','M4 30 17 14 42 10 59 21 57 40 40 53 15 51 4 43Z')+
    path('d0b891','M5 29 37 24 41 51 16 49 5 42Z')+
    path('b8a082','M40 28 58 21 56 39 41 51Z')+
    path('fff3d4','M4 30 17 14 42 10 59 21 39 34 16 35Z')+
    path('e9d6ac','M12 24 18 15 42 11 29 19Z M36 34 45 23 57 21 39 34Z')+
    path('f4e8c8','M5 31 16 35 39 34 37 39 17 41 7 38Z M12 45 25 45 35 42 23 48Z')+
    path('ab8d66','M15 35 19 37 20 42 26 45 17 41Z M37 35 41 32 41 51 34 50 39 46 36 43Z')+
    path('dfcaa9','M40 34 58 22 55 29 40 39Z M41 44 56 33 49 41Z')+
    path('fffdf1','M5 30 16 34 29 32 39 33 50 26 39 36 16 36Z')+
    path('cdb490','M24 26 30 23 34 25 28 27Z M21 21 26 19 24 22Z');
}

function saltCube(x,y,size,angle){
  return group(`translate(${x} ${y}) rotate(${angle}) scale(${size})`,
    path('be7158','M-16-8 0-16 16-9 16 9 0 17-16 9Z')+
    path('ffa98d','M-15-8 0-15 15-9 0 0-15 8Z')+
    path('db8773','M0 0 15-9 15 8 0 16Z')+
    path('f3b498','M-15-8 0 0 0 16-15 8Z')+
    path('ffe6d8','M-16-8 0-16 16-9 0 1Z')+
    path('fffdfa','M-16-8 0-16 5-13-10-7 0-1 16-9 1 1 0 14-1 1Z')+
    path('ffd8c1','M-13-3-5 2-5 10-13 6Z')+path('e99d87','M3 2 12-4 12 5 3 11Z'));
}
function halite(){
  return path('b67d49','M3 43 22 27 53 34 61 46 48 53 22 56 9 51Z')+
    path('e1b170','M3 43 22 27 53 34 61 46 45 45 17 51Z')+
    saltCube(35,23,1.1,11)+saltCube(17,36,.79,-12)+saltCube(43,41,.88,-5)+
    path('fff0d3','M10 47 16 46 14 49Z M22 50 26 47 29 51 24 54Z M54 37 58 37 58 42Z');
}

function gall(x,y,size){
  return group(`translate(${x} ${y}) scale(${size})`,
    path('88421f','M-15-2-10-11 1-15 10-12 15-3 14 6 6 14-4 15-13 9Z')+
    path('c07232','M-15-2-10-11 1-15 10-12 12-2 8 8-2 12-13 9Z')+
    path('e6a049','M-15-2-10-11 1-15 8-11 5 0-8 6-14 3Z')+
    path('ffcd75','M-11-8-3-13 2-10-7-5Z')+
    oval('9d5327',5,-2,4,3.6)+oval('663b26',6,-2,2.3,2.6)+oval('b76b30',-6,1,1.5)+oval('ffe8a2',-8,-6,1.5));
}
function oak(){
  return path('4d6735','M26 39Q10 40 14 33C-1 32 2 19 13 24C4 8 15 11 19 15C21 0 32 4 30 17C44 8 49 19 36 25Q44 32 26 39Z')+
    path('86a644','M25 37Q10 39 14 33C-1 32 2 19 13 24C4 8 15 11 19 15C22 1 31 5 29 15L21 21Z')+
    line('e2c676',1.8,'M24 37 20 19 M22 29 10 27 M22 27 31 20')+
    line('865532',3,'M11 54Q30 35 53 11 M31 35 28 24')+
    gall(44,30,.97)+gall(26,42,1.09);
}

function leaf(x,y,angle,size){
  return group(`translate(${x} ${y}) rotate(${angle}) scale(${size})`,
    path('23634b','M0 0Q-10 0-11-10L-14-15-11-15-13-22-9-21-10-26-6-25 0-34 6-26 10-27 9-21 13-22 11-15 14-15 11-9Q9-1 0 0Z')+
    path('44995d','M0-1Q-9-1-10-10L-13-15-10-15-12-21-8-20-9-26-5-25 0-34 6-26 10-27 8-21 12-22 9-14 12-14 7-6Z')+
    path('8ac95f','M0-2-10-10-13-15-10-15-12-21-8-20-9-26-5-25 0-34 0-18Z')+
    path('bedf73','M0 0-2-12-9-18-2-15 0-31 1-19 7-24 1-16 1-10 9-16 1-7Z'));
}
function mint(){
  return line('367b4f',3.8,'M15 58Q29 39 38 18')+
    leaf(31,32,-19,.88)+leaf(31,32,46,1.13)+leaf(23,47,-33,1.09)+leaf(22,47,73,1.1);
}
function violet(){
  const petal=(angle,colour,highlight)=>group(`rotate(${angle} 31 30)`,
    path('533181','M31 32C23 29 13 18 18 10C21 3 36 2 41 9Q49 18 31 32Z')+
    path(colour,'M31 30C25 28 14 18 19 10C22 4 36 3 41 10Q47 18 31 30Z')+
    path(highlight,'M18 16C15 4 33 1 39 8L30 8 23 12 24 21Z')+
    path('684092','M31 31 24 15 32 26 37 15 35 28Z'));
  return leaf(34,36,125,.95)+leaf(26,34,-143,.92)+
    petal(-40,'7450b4','b48be8')+petal(34,'8054c0','bc93ed')+
    petal(-107,'a16bd4','d7a5f1')+petal(105,'a075d9','ce9ef0')+
    petal(178,'bb87dd','e3b3f1')+
    path('ffe9bf','M24 26 32 29 41 26 35 32 38 40 32 37 26 40 28 32Z')+
    oval('e48228',31,31,4.8,4)+oval('ffda53',30,30,3.7,3.1);
}

// Wide jars hold field preparations. Narrow stoppered bottles identify reagents.
const glass='c5e0d9',edge='476c70',shine='fffdeb';
function jar(dark,body,light,solid=false){
  return path(edge,'M15 10H49V18L46 20V23L54 29V51Q54 60 32 60T10 51V29L18 23V20L15 18Z')+
    path(glass,'M17 12H47V17L44 19V24L52 30V51Q52 58 32 58T12 51V30L20 24V19L17 17Z')+
    path(dark,'M14 36H50V51Q50 56 32 56T14 51Z')+
    path(body,'M14 36H45L42 52Q21 56 14 50Z')+
    (solid ? path(light,'M14 39 20 32 27 31 31 27 42 30 50 37 40 42 27 39 18 44Z')+
      path(body,'M28 35 34 30 39 37Z M18 37 24 33 27 38Z M37 46 45 41 44 47Z') :
      oval(light,32,36,18,4)+oval(body,33,35,14,2))+
    path('985334','M17 7Q31 1 47 7L46 15Q30 20 18 15Z')+
    path('c58348','M17 7L38 8 37 16 18 15Z')+oval('f0b974',32,7,15,3.7)+
    path('598282','M17 18Q32 21 47 18L45 21Q32 25 19 21Z')+
    line(shine,3,'M23 24 16 31V44 M17 48V49')+line('f6f9d2',1.5,'M47 32V43');
}

function bottle(dark,body,light,seal){
  return path(edge,'M22 10H42V17H40V23C41 28 53 28 53 36V52Q53 60 32 60T11 52V36C11 28 23 28 24 23V17H22Z')+
    path(glass,'M24 12H40V16H38V24C40 29 51 30 51 36V51Q51 58 32 58T13 51V36C13 30 24 29 26 24V16H24Z')+
    path(dark,'M15 36H49V51Q49 56 32 56T15 51Z')+
    path(body,'M15 36H43L41 54Q23 56 15 51Z')+oval(light,32,36,17,4)+
    path('976139','M23 5Q31 2 41 5L39 14H25Z')+
    path('d28e4d','M23 5H34L33 13 25 12Z')+oval('f6c578',32,5,9,2.5)+
    path(dark,'M24 16Q32 18 40 16V20Q32 22 24 20Z')+
    path('fbe2a3','M23 37Q32 40 42 37V51Q32 54 23 51Z')+
    path(seal,'M32 39 38 45 32 51 26 45Z')+
    line(shine,3.3,'M28 23C28 30 18 29 18 36V46')+line(shine,1.5,'M46 36V43');
}

function book(cover,spine,light){
  return group('rotate(-12 32 32)',
    path(spine,'M10 14Q10 10 16 10L53 7V52L16 56Q10 56 10 50Z')+
    path('c39660','M14 43 50 40V50L15 54Q8 52 14 43Z')+
    path('ffedbf','M14 43 50 40V47L14 51Z')+
    path(cover,'M10 12Q10 8 16 8L53 5V44L16 48Q10 48 10 52Z')+
    path(spine,'M10 12Q10 8 16 8L19 8V48Q11 47 10 52Z')+
    path(light,'M11 11 15 9 52 6V8L15 11 13 44 11 46Z')+
    line('e8b865',1.8,'M13 17 18 16 M13 39 18 38 M36 15 44 24 36 35 28 26Z')+
    path('ffda88','M36 19 40 25 36 31 32 25Z M41 46 46 45 46 58 44 55 41 58Z'));
}
const drawings={
  'sample-iron':magnetite(), 'sample-chalk':limestone(), 'sample-salt':halite(),
  'sample-oak':oak(), 'sample-violet':violet(), 'sample-mint':mint(),
  'extract-iron':jar('192631','38495b','6d8294',true),
  'extract-chalk':jar('72958c','99bdb0','f2fae1'),
  'extract-salt':jar('aea39a','d5cbb6','fffdf0',true),
  'extract-oak':jar('793e26','bb6225','f3a53f'),
  'extract-violet':jar('552976','9451bc','cf8ae0'),
  'extract-mint':jar('336e4b','87b845','e6eb78'),
  water:bottle('23649a','36a1c9','92e5e5','297ba9'),
  'acetic-acid':bottle('9b4038','ce6254','f49e75','a23a37'),
  ethanol:bottle('4c738b','7db4c3','c8f3f6','4c738b'),
  'ethyl-acetate':bottle('327168','58a785','b3ebaf','327168'),
  limonene:bottle('b86326','ed952c','ffde74','bc531e'),
  linalool:bottle('604582','9573bf','e2abec','765199'),
  vanillin:bottle('905130','bc874e','ffdb84','905130'),
  'field-atlas':book('42846a','264e48','73c998'),
  'cargo-notebook':book('376887','243f58','8abdc8'),
  fragrance:book('985573','743d50','f1a591'),
  'reaction-ledger':book('a75734','733726','f0b573'),
  flask:path(glass,'M23 7H41V12H38V22C60 31 58 58 32 58S4 31 26 22V12H23Z')+
    line(edge,2.8,'M23 7H41V12H38V22C60 31 58 58 32 58S4 31 26 22V12H23Z')+
    path('86b0ac','M14 40Q31 46 50 40C48 61 15 61 14 40Z')+
    line(shine,4,'M28 25Q19 30 18 40 M19 45 20 47')+line('73989a',2,'M26 13H38'),
  receiver:path(glass,'M23 8H41V14H38V23L55 51Q58 58 48 58H16Q6 58 9 51L26 23V14H23Z')+
    line(edge,2.8,'M23 8H41V14H38V23L55 51Q58 58 48 58H16Q6 58 9 51L26 23V14H23Z')+
    path('8eb2aa','M13 53 19 42H45L51 53Z')+
    line(shine,3.4,'M29 17V24L15 49')+line(edge,2,'M37 34H43 M37 40H46 M37 46H50'),
  stand:path('3b5559','M6 47 33 43 57 47V55L28 59 6 55Z')+
    path('7a9895','M6 47 33 43 57 47 28 52Z')+
    line(edge,6,'M20 7V47 M12 23H46L54 17 M46 23 54 29')+
    line('bed1be',1.8,'M19 7V44 M28 22H45')+
    path('ac692f','M13 16H27V30H13Z')+oval('f5be64',19,22,6)+oval('8f4b2e',19,22,2.7),
  condenser:group('rotate(38 32 32)',
    path(glass,'M27 2H37V11H43V17H54V24H43V53H37V62H27V53H21V47H10V40H21V11H27Z')+
    line(edge,2.5,'M27 2H37V11H43V17H54V24H43V53H37V62H27V53H21V47H10V40H21V11H27Z')+
    line('6faaa8',4,'M32 7V57')+line(shine,2.6,'M25 15V49 M38 15V49')),
  'separating-funnel':path(glass,'M25 7H39V12Q56 21 38 40L35 45V60H29V45L26 40Q8 21 25 12Z')+
    line(edge,2.6,'M25 7H39V12Q56 21 38 40L35 45V60H29V45L26 40Q8 21 25 12Z')+
    path('69a69c','M21 27H43L32 44Z')+path('e2a651','M21 20H43L44 26H20Z')+
    line(shine,2.8,'M27 17Q21 22 26 29')+line('845a3e',5,'M25 6H39 M22 49H42')+oval('eda345',32,49,4.8)
};

export function packArt(itemId){
  if(typeof itemId!=='string'||!Object.hasOwn(drawings,itemId))return '';
  return `<svg viewBox="0 0 64 64" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="32" cy="54" rx="24" ry="5" fill="#503a21" opacity=".11"/>
    ${drawings[itemId]}</svg>`;
}
