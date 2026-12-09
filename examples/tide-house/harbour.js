// Original harbour illustration in four screen-print colours; paths are fixed artwork.
export function drawHarbour(canvas, read) {
  const c = canvas.getContext("2d");
  const w=1200,h=450;
  const p={paper:"#e5d7af",pale:"#f1e1ba",sun:"#d98f52",mist:"#98b5a4",water:"#799a90",middle:"#4e7873",dark:"#264c52",ink:"#193b45",red:"#a3543b",sand:"#c4aa7c"};
  let seed=7823;
  const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function path(ctx, d, fill, stroke, width=1) {
    const shape=new Path2D(d);
    if (fill) {ctx.fillStyle=fill;ctx.fill(shape);}
    if (stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(shape);}
  }
  function circle(ctx,x,y,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
  const background=document.createElement("canvas"); background.width=w;background.height=h;
  const b=background.getContext("2d");
  b.fillStyle=p.paper;b.fillRect(0,0,w,h);
  circle(b,880,108,43,p.sun);
  for(let i=0;i<95;i++){
    let x=noise()*w,y=noise()*170;
    b.fillStyle=i%3===0?"#c9b68e":"#eedeaf";b.fillRect(x,y,8+noise()*50,.6+noise());
  }
  path(b,"M0 142L70 134 109 142 170 131 212 144 265 137 305 147 346 136 396 144 470 131 494 131 550 120 592 124 635 116 672 128 714 134 759 128 786 140 818 133 860 140 898 133 926 144 970 129 994 134 1048 117 1079 120 1119 108 1144 116 1200 103V191H0Z",p.mist);
  path(b,"M0 151L110 142 168 158 231 149 272 155 327 146 370 153 447 145 489 151 552 141 598 147 653 139 735 158 782 145 844 153 919 144 976 152 1044 138 1103 143 1200 124V183H0Z","#789a89");
  b.fillStyle=p.water;b.fillRect(0,160,w,290);
  path(b,"M0 172Q305 164 480 177T930 171T1200 175V189Q1020 181 846 188T442 188T0 195Z","#87a799");
  for(let i=0;i<1100;i++){
    const y=162+noise()*288, x=noise()*w, length=2+noise()*(6+(y-155)/6);
    b.fillStyle=i%6===0?"#476f6e":(i%2===0?"#abc0a5":"#6d9388");
    b.fillRect(x,y,length,.35+noise()*1.4);
  }
  path(b,"M438 271Q520 264 582 254T721 249L680 254 734 255 643 259 674 263 562 265 590 268Z","#a7b69b");
  path(b,"M442 267L487 259 514 257 529 248 541 249 547 240 555 236 562 242 573 236 580 239 600 239 606 234 622 234 644 225 653 230 660 226 667 229 683 227 697 231 710 230 730 237 745 237 768 244 709 247 635 254 559 254 530 261Z",p.dark);
  path(b,"M500 259L545 249 564 245 581 245 614 241 593 247 572 249 585 251 556 250Z",p.sand);
  // Foreground headland, cliff fractures, bent grasses, and cottages.
  path(b,"M0 218L58 211 84 198 116 201 140 192 183 192 202 178 246 178 261 164 292 166 321 177 338 177 355 188 369 192 397 192 411 203 427 204 440 215 425 226 456 237 446 243 471 255 450 266 485 285 461 293 474 309 441 315 437 328 389 340 340 373 290 387 248 400 204 421 162 434 134 450H0Z",p.dark);
  path(b,"M0 218L72 204 94 196 123 199 143 190 180 191 205 175 242 177 257 162 290 162 320 175 335 176 357 187 382 189 400 193 417 204 436 211 400 217 369 213 347 225 317 220 290 239 267 236 238 253 199 251 174 264 132 262 109 272 81 268 61 282 32 282 0 295Z",p.middle);
  const rock="M231 255l45-15-18 16-25 10zm39 8 52-31-19 20-32 16zm-69 37 65-38-10 14-49 30zm126-65 38-14-13 9zm1 28 49-27-14 14-31 19zm52-41 35-6-13 7zm-42 64 76-38-28 22-54 30zm-64 45 55-35-20 21-48 29zm85-33 68-30-20 16-49 23zm55-10 49-15-16 11-40 13z";
  path(b,rock,"#76918a");
  path(b,"M0 366L120 305 160 298 219 276 195 293 160 306 124 324 79 344 126 334 88 354 53 358 17 380 0 381Z","#3a6264");
  for(let i=0;i<140;i++){
    const x=noise()*350,y=209-x*.112+noise()*29;
    path(b,"M"+x+" "+y+"q-2 -6 -1 -10q3 3 4 8l3 -5",null,"#809789",.9);
  }
  function cottage(x,y,s) {
    b.save();b.translate(x,y);b.scale(s,s);
    path(b,"M0 0v-18l16-10 20 10v18z",p.paper);path(b,"M-4 -16l17-16 29 10-4 6-25-8-12 11z",p.red);
    path(b,"M23-26v-12h5v15z",p.ink);b.fillStyle=p.dark;b.fillRect(6,-13,5,7);b.fillRect(23,-11,5,11); b.restore();
  }
  cottage(115,210,0.74);cottage(147,202,0.94);cottage(309,182,0.58);
  // Tower built in successive painted planes.
  path(b,"M219 183L237 78H263L271 177 250 185Z",p.pale);
  path(b,"M256 78H263L271 177 257 182Z",p.sand);
  path(b,"M232 112L243 108 267 105 268 120 240 126 229 129Z",p.red);
  path(b,"M221 169L257 162 270 160 271 171 256 177 221 181Z",p.red);
  path(b,"M232 77L264 72 269 76 266 81 232 84Z",p.ink);
  path(b,"M234 73V57L249 53 263 54 263 73 247 78Z",p.pale);
  path(b,"M233 73V57m5-1v18m12-20v20m11-20v18",null,p.ink,2);
  path(b,"M228 58L249 43 268 52 267 55 246 58 230 63Z",p.red);
  path(b,"M249 44v-8m-19 37 35-5v5l-35 6z",null,p.ink,1.6);
  path(b,"M232 180v-14q1-10 9-10l-1 23zm9-37 1-9 4-2-1 9zm5-40 1-8 4-1-1 8z",p.ink);
  path(b,"M199 187l2-16 15-11 16 7v14z",p.paper);path(b,"M198 171l16-15 22 8-3 6-18-7-14 13z",p.red);
  for(const [x,y] of [[711,86],[740,70],[782,83],[1011,64],[1034,59]]){
    path(b,"M"+x+" "+y+"q10 -3 14 4q2 -6 11 -9",null,p.dark,1.5);
  }
  // Print grain is baked once so it stays still while boats, spray, and light move.
  for(let i=0;i<57000;i++){
    b.fillStyle=i%2?"rgba(25,58,62,.085)":"rgba(255,242,203,.14)";
    b.fillRect(noise()*w,noise()*h, .4+noise()*1.4,.45+noise()*1.15);
  }
  let boatX=840, boatY=298;
  const waves=Array.from({length:54},()=>({x:noise()*w,y:178+noise()*265,phase:noise()*8,len:6+noise()*19}));
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  let last=0,frame=0;
  function paint(ms){
    frame=requestAnimationFrame(paint);
    if(document.hidden || ms-last < (reduced?250:34))return;
    last=ms;
    const t=reduced?0:ms/1000, {leg,angle,lit}=read();
    c.drawImage(background,0,0);
    if(lit){
      const destination=[513,785,1080][angle] ?? 785;
      path(c,"M248 65L"+(destination-64)+" 355 "+(destination+35)+" 344Z","rgba(245,218,139,.20)");
      circle(c,249,66,4,"#fff0b5");
    }
    for(const wave of waves) {
      const x=wave.x+Math.sin(t*.45+wave.phase)*3;
      path(c,"M"+x+" "+wave.y+"q"+wave.len*.45+" 2 "+wave.len+" -1",null,"rgba(225,219,178,.44)",.9);
    }
    const goal=leg<0?[533,281]:[[925,327],[765,291],[1046,314]][leg];
    boatX+= (goal[0]-boatX)*(reduced?1:.045); boatY+=(goal[1]-boatY)*(reduced?1:.045);
    c.save();c.translate(boatX,boatY+Math.sin(t*1.2)*2);c.rotate(Math.sin(t+1)*.018);
    path(c,"M-61 4Q-15 11 52 0L40 13Q3 20 -45 15Z",p.ink);
    path(c,"M-45 13Q0 20 39 12L31 17H-33Z",p.red);
    path(c,"M-5 4v-85",null,p.ink,2);
    path(c,"M-9 -75L-12 0 -49 4Q-28 -29 -9 -75Z",p.pale);
    path(c,"M-2 -77L37 -4 1 -2Z",p.red);
    path(c,"M-1 -80l19 4-18 6z",p.ink);
    path(c,"M-52 5l46-84L44 2",null,p.ink,.8);
    c.restore();
  }
  frame=requestAnimationFrame(paint);
  window.addEventListener("pagehide",e=>{if(!e.persisted)cancelAnimationFrame(frame);},{once:true});
}
