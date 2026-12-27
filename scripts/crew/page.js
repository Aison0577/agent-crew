import { draw } from './avatar.js';
const sk={a:'#8a5638',b:'#d9a07c',c:'#5f3a28',d:'#c98a62',e:'#f0c3a4'};
const C={
 Ama:{hat:'#efece6',gloss:1,skin:sk.a,top:'#a98d73',lapel:'#8d725b',inner:'#f3eee4',tie:'#33271f',pants:'#a98d73',shoe:'#3a2a20',fit:'suit'},
 Kojo:{hat:'#2c7a78',knit:1,folded:1,skin:sk.c,top:'#24524f',inner:'#f0e8d8',pants:'#2b2f36',fit:'suit'},
 Zuri:{hat:'#e8743b',skin:sk.b,top:'#e8743b',knitTop:1,pants:'#5a3a2b',fit:'turtle'},
 Milo:{hat:'#8fa58a',skin:sk.e,top:'#7d9478',inner:'#f2ecdf',pants:'#cbbda6',cargo:1,fit:'puffer'},
 Efua:{hat:'#d99a2b',skin:sk.a,top:'#d99a2b',inner:'#fff4dc',pants:'#6a4128',fit:'hoodie'},
 Idris:{hat:'#28337a',turban:1,skin:sk.d,top:'#28337a',lapel:'#1f2862',inner:'#cfd5ee',pants:'#20264a',fit:'coat'},
 Lena:{hat:'#efb6c1',pom:'#fbe3e7',knit:1,skin:sk.e,top:'#eda9b6',inner:'#fff',pants:'#f3ebe4',fit:'hoodie'},
 Tariq:{hat:'#3b3f47',phones:'#f2c14e',skin:sk.c,top:'#4a4f59',inner:'#f2c14e',pants:'#24272d',cargo:1,fit:'hoodie'},
 Nia:{hat:'#b9a4dc',skin:sk.a,top:'#cdbdea',knitTop:1,pants:'#efe9f6',fit:'dress'},
 Otto:{hat:'#f3d365',skin:sk.b,top:'#f3d365',inner:'#fff',pants:'#7a8794',fit:'puffer'},
 Sena:{hat:'#d9c3ac',folded:1,skin:sk.d,top:'#b9946d',lapel:'#a27e59',inner:'#4b5138',pants:'#4b5138',shoe:'#5a3f2b',fit:'coat',scarf:'#8e3b32'},
 Yaw:{hat:'#2f5fd0',gloss:1,phones:'#e9edf5',skin:sk.c,top:'#e9edf5',knitTop:1,pants:'#2f5fd0',fit:'turtle'},
 Kwame:{hat:'#7d2e3a',knit:1,skin:sk.a,top:'#7d2e3a',inner:'#f1e3d3',pants:'#c9b79c',cargo:1,fit:'puffer'},
 Maya:{hat:'#4fb3bf',pom:'#e6f6f7',knit:1,skin:sk.d,top:'#4fb3bf',inner:'#fff',pants:'#2d4a57',fit:'hoodie'},
 Remy:{hat:'#f1ede6',folded:1,skin:sk.e,top:'#31543f',lapel:'#284534',inner:'#f6f1e6',pants:'#31543f',fit:'suit'},
 Abena:{hat:'#c2553a',turban:1,skin:sk.c,top:'#e2b04a',knitTop:1,pants:'#c2553a',fit:'dress'},
 Leo:{hat:'#9aa7b4',phones:'#e8743b',skin:sk.b,top:'#6d7c8b',inner:'#e8743b',pants:'#3a434d',cargo:1,fit:'hoodie'},
 Tess:{hat:'#1f2a37',gloss:1,skin:sk.e,top:'#1f2a37',lapel:'#18212c',inner:'#e8ecf2',tie:'#c2553a',pants:'#1f2a37',fit:'coat'}};
window.crew=()=>Object.entries(C).map(([name,o])=>[name,draw(o)]);
