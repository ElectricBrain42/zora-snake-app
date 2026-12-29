// goal: eat | fav | ball | swim. n: how many. time: seconds for three and two paws (medium pace).
const WORLDS={
  wiese:{name:'Wiese',key:'schlangenhund',things:['lupine'],endless:0},
  wald:{name:'Wald',key:'schlangenhund-wald',things:['fir','fir','oak'],endless:22},
  strand:{name:'Strand',key:'schlangenhund-strand',things:['rock','rock','umbrella'],endless:9,sea:true},
};
const LEVELS=[
  {world:'wiese',goal:'eat',n:8,things:0,time:[17,27],tip:'Los, Zora hat Hunger!'},
  {world:'wiese',goal:'fav',n:4,things:4,time:[16,26],tip:'Käse, Quark und körniger Frischkäse. Lecker!'},
  {world:'wiese',goal:'ball',n:5,things:8,time:[20,32],tip:'Mit dem Ball flitzt Zora los, und Leckerlis zählen doppelt.'},
  {world:'wiese',goal:'eat',n:15,things:10,squirrel:true,time:[34,54],tip:'Das Eichhörnchen klaut Leckerlis. Lauf hin und verjage es!'},
  {world:'wald',goal:'eat',n:12,things:14,time:[27,44],tip:'Achtung, Bäume!'},
  {world:'wald',goal:'fav',n:6,things:16,squirrel:true,time:[25,40],tip:'Im Wald ist das Eichhörnchen zu Hause.'},
  {world:'wald',goal:'ball',n:8,things:20,time:[31,49],tip:'Flitzen zwischen den Bäumen: gut lenken!'},
  {world:'wald',goal:'eat',n:22,things:22,squirrel:true,ball:true,time:[40,64],tip:'Die große Waldrunde.'},
  {world:'strand',goal:'swim',n:90,things:4,time:[26,42],tip:'Zora liebt es zu schwimmen. Ab ins Wasser!'},
  {world:'strand',goal:'eat',n:15,things:7,time:[34,55],tip:'Manche Leckerlis schwimmen im Meer.'},
  {world:'strand',goal:'fav',n:8,things:9,ball:true,time:[32,51],tip:'Picknick am Strand mit allen Leibspeisen.'},
  {world:'strand',goal:'eat',n:28,things:10,ball:true,time:[46,74],tip:'Die letzte Etappe des großen Spaziergangs!'},
];
const goalText=l=>({eat:`Friss ${l.n} Leckerlis.`,fav:`Friss ${l.n} Leibspeisen.`,ball:`Hol ${l.n} Tennisbälle.`,swim:`Schwimm ${l.n} Felder weit.`})[l.goal];
const goalLabel={eat:'Leckerlis',fav:'Leibspeisen',ball:'Bälle',swim:'Felder'};
