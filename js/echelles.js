/* echelles.js — un dé, des serpents et des échelles, chacun son tour.

   On lance le dé, le pion avance. Une échelle le fait monter, un serpent le
   fait redescendre. C'est toute la règle : le jeu sert à jouer ensemble et
   à attendre son tour.

   ---- Pourquoi le tour se voit partout ----

   Attendre est plus facile quand on sait ce qu'on attend. Le dé prend la
   couleur de la personne qui joue, son pion est entouré, et chaque joueur
   lit où il en est : « à toi », « ensuite » ou « attend ». Chaque couleur a
   aussi son signe : aucun pion ne se reconnaît à sa seule couleur.

   Le dé ne répond pas pendant qu'un pion avance, ni tant qu'on continue de
   le toucher : un geste de trop ne prend pas le tour du suivant.

   ---- Ce qui n'y est pas ----

   Ni gagnant, ni classement, ni score. La partie continue jusqu'à ce que
   tout le monde soit à l'arrivée. Il ne faut pas tomber juste pour finir, et
   un six ne fait pas rejouer : l'ordre des tours ne change jamais. */
(function (global) {
  'use strict';

  /* Les noms et les teintes de Briques. */
  const couleurs=[
    ['Rouge','#ec504b','<circle r="9.5"/>'],
    ['Bleu','#368aeb','<path d="M-8.5-8.5h17v17h-17z"/>'],
    ['Vert','#30af6c','<path d="M0-10.5 10.5 8h-21z"/>'],
    ['Jaune','#ffd44a','<path d="M0-12 3.2-4.4 11.4-3.7 5.2 1.7 7.1 9.7 0 5.4-7.1 9.7-5.2 1.7-11.4-3.7-3.2-4.4z"/>'],
    ['Violet','#9869df','<path d="M0-12 9.5 0 0 12-9.5 0z"/>'],
    ['Orange','#fa923a','<path d="M-3.8-10.5h7.6v6.7h6.7v7.6h-6.7v6.7h-7.6v-6.7h-6.7v-7.6h6.7z"/>']
  ].map(([nom,teinte,signe])=>({nom,teinte,signe,claire:eclaircir(teinte)}));

  /* Les plateaux. Les cases se comptent depuis le bas à gauche, une ligne
     sur deux dans l'autre sens. Une échelle ou un serpent n'arrive jamais
     au départ d'un autre : un lancer ne fait qu'un seul voyage. */
  const plateaux=[
    {total:20,c:5,l:4,liens:{4:15,2:10,17:8,12:9}},
    {total:36,c:6,l:6,liens:{3:14,8:19,21:32,17:4,24:12,34:23}},
    {total:64,c:8,l:8,liens:{4:19,9:26,21:38,33:50,43:58,17:2,22:7,36:20,56:39,62:45}}
  ];

  const ENCRE='#142438', C=100;
  const teintesSerpent=[['#4dbd9c','#1f6f59'],['#ee93b1','#93405f'],['#a596ea','#54459c'],['#f0b04f','#8a5a10'],['#74b8ec','#2a628f']];

  function eclaircir(hex){
    return '#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*.75+64).toString(16).padStart(2,'0')).join('');
  }

  /* ============ Les pictogrammes des commandes ============
     Ceux qui existent dans Briques et Dessin sont repris au trait près. */
  const formes={
    ajouter:'M12 5v14M5 12h14', grille:'M4 4h16v16H4z M4 12h16 M12 4v16',
    taille:'M3 9V3h6M3 3l7 7M21 15v6h-6M21 21l-7-7M15 3h6v6M3 15v6h6',
    aide:'M9 9a3 3 0 1 1 4 2.8c-1 .4-1 1-1 2.2M12 18v.1 M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0',
    fermer:'M6 6l12 12M6 18 18 6', conserver:'M4 12l5 5L20 6', rejouer:'M4 4v6h6 M4.6 10a8 8 0 1 1-.4 4',
    chiffres:'M4 8l2.5-2v12 M11 8.5a2.8 2.8 0 1 1 5 1.8L11 18h5.5 M20 18v.1',
    joueurs:'M12 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0 M2 20c0-8 13-8 13 0 M15.5 4.4a3.5 3.5 0 0 1 0 6.2 M18 14c2.6.9 4 2.9 4 6',
    de:'M4 4h16v16H4z M8.5 8.5v.1 M12 12v.1 M15.5 15.5v.1',
    echelle:'M7 3v18 M17 3v18 M7 7h10 M7 12h10 M7 17h10',
    serpent:'M4 20h10a3.5 3.5 0 0 0 0-7h-4a3.5 3.5 0 0 1 0-7h6 M20 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
    arrivee:'M6 21V4 M6 4h12l-3 4 3 4H6'
  };
  function icone(nom){
    return '<svg class="ico" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+formes[nom]+'"/></svg>';
  }
  function bouton(id,nom,picto,texte=true){
    return '<button type="button" class="bt" data-action="'+id+'" aria-label="'+nom+'" title="'+nom+'">'+icone(picto)+(texte?'<span>'+nom+'</span>':'')+'</button>';
  }
  function creerEl(nom,classe,texte){
    const e=document.createElement(nom);
    if(classe)e.className=classe;
    if(texte!==undefined)e.textContent=texte;
    return e;
  }

  /* ============ Les dessins ============
     Tout est en SVG : net à toutes les tailles, et rien à télécharger. */

  const r1=v=>Math.round(v*10)/10;

  /* Le milieu d'une case. */
  function centre(p,n){
    const l=Math.floor((n-1)/p.c),k=(n-1)%p.c;
    return [((l%2?p.c-1-k:k)+.5)*C,(p.l-l-.5)*C];
  }

  /* Le corps du serpent ondule. Le pion suit cette même courbe : il glisse
     vraiment dessus. */
  function courbe([x0,y0],[x1,y1]){
    const d=Math.hypot(x1-x0,y1-y0),nx=(y0-y1)/d,ny=(x1-x0)/d;
    const ondes=Math.max(1,Math.round(d/170)),ampleur=Math.min(24,d*.13);
    return t=>{
      const o=Math.sin(t*Math.PI*2*ondes)*ampleur*Math.min(1,5*t,5*(1-t));
      return [x0+(x1-x0)*t+nx*o,y0+(y1-y0)*t+ny*o];
    };
  }
  function dessinSerpent(a,b,i){
    const f=courbe(a,b),[clair,fonce]=teintesSerpent[i%teintesSerpent.length];
    const gauche=[],droite=[],taches=[],N=44;
    let tete='';
    for(let k=0;k<=N;k++){
      const t=k/N,[x,y]=f(t),[xa,ya]=f(Math.max(0,t-.01)),[xb,yb]=f(Math.min(1,t+.01));
      const d=Math.hypot(xb-xa,yb-ya)||1,ux=(xb-xa)/d,uy=(yb-ya)/d;
      /* La queue s'affine. */
      const e=1+12*Math.min(1,(1-t)*3);
      gauche.push(r1(x-uy*e)+' '+r1(y+ux*e));droite.unshift(r1(x+uy*e)+' '+r1(y-ux*e));
      if(k%5===4&&t<.86)taches.push('<circle cx="'+r1(x)+'" cy="'+r1(y)+'" r="'+r1(e*.4)+'"/>');
      if(!k)tete='<g transform="translate('+r1(x)+' '+r1(y)+') rotate('+r1(Math.atan2(-uy,-ux)*180/Math.PI)+')">'+
        '<path d="M24 0h13m6-5-6 5 6 5" fill="none" stroke="#d64541" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'+
        '<ellipse cx="6" rx="23" ry="19" fill="'+clair+'" stroke="'+fonce+'" stroke-width="4"/>'+
        '<g fill="#fff" stroke="'+fonce+'" stroke-width="2"><circle cx="11" cy="-9" r="6.5"/><circle cx="11" cy="9" r="6.5"/></g>'+
        '<g fill="'+ENCRE+'"><circle cx="13" cy="-9" r="3"/><circle cx="13" cy="9" r="3"/></g></g>';
    }
    return '<path d="M'+gauche.concat(droite).join('L')+'z" fill="'+clair+'" stroke="'+fonce+'" stroke-width="4" stroke-linejoin="round"/>'+
      '<g fill="#ffffffb0">'+taches.join('')+'</g>'+tete;
  }
  function dessinEchelle([x0,y0],[x1,y1]){
    const d=Math.hypot(x1-x0,y1-y0),ux=(x1-x0)/d,uy=(y1-y0)/d,nx=-uy*17,ny=ux*17;
    const trait=(ax,ay,bx,by)=>'M'+r1(ax)+' '+r1(ay)+'L'+r1(bx)+' '+r1(by);
    let barreaux='',montants='';
    const n=Math.round(d/33);
    for(let k=0;k<=n;k++){
      const x=x0+(x1-x0)*k/n,y=y0+(y1-y0)*k/n;
      barreaux+=trait(x-nx,y-ny,x+nx,y+ny);
    }
    for(const s of [-1,1])montants+=trait(x0+nx*s-ux*18,y0+ny*s-uy*18,x1+nx*s+ux*18,y1+ny*s+uy*18);
    return '<g fill="none" stroke-linecap="round"><path d="'+barreaux+montants+'" stroke="#7a4a20" stroke-width="11"/>'+
      '<path d="'+barreaux+'" stroke="#e0a562" stroke-width="5"/><path d="'+montants+'" stroke="#c98744" stroke-width="5"/></g>';
  }
  /* Les pieds du pion sont au point 0,0. */
  function dessinPion({teinte,signe}){
    return '<path d="M-22-3c0-13 13-15 13-32H9c0 17 13 19 13 32 0 5-44 5-44 0z" fill="'+teinte+'" stroke="'+ENCRE+'" stroke-width="3.5" stroke-linejoin="round"/>'+
      '<circle cy="-52" r="21" fill="'+teinte+'" stroke="'+ENCRE+'" stroke-width="3.5"/><circle cy="-52" r="15.5" fill="#fff"/>'+
      '<g transform="translate(0 -52)" fill="'+ENCRE+'">'+signe+'</g>';
  }
  function pionSeul(i){
    return '<svg class="pion-seul-e" viewBox="-26 -76 52 80" aria-hidden="true" focusable="false">'+dessinPion(couleurs[i])+'</svg>';
  }
  /* Des silhouettes grises : à ce moment, personne n'a encore de couleur. */
  function silhouettes(n){
    return '<svg class="gens-e" viewBox="0 0 '+n*20+' 24" aria-hidden="true" focusable="false" fill="currentColor">'+
      Array.from({length:n},(_,i)=>'<g transform="translate('+(i*20+10)+' 0)"><circle cy="6.5" r="5"/><path d="M-8 24c0-14 16-14 16 0z"/></g>').join('')+'</svg>';
  }
  const points={1:[4],2:[2,6],3:[2,4,6],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
  /* Un dé posé montre sa face. Un dé à lancer se voit de trois quarts : on
     ne prend pas le résultat d'avant pour le sien. */
  function dessinDe(valeur){
    if(!valeur)return '<g stroke="'+ENCRE+'" stroke-width="4" stroke-linejoin="round"><path d="M50 6 90 27 50 48 10 27z" fill="#fff"/>'+
      '<path d="M10 27 50 48v46L10 73z" fill="#e8edf3"/><path d="M90 27 50 48v46l40-21z" fill="#d2dbe5"/></g><g fill="'+ENCRE+'">'+
      '<ellipse cx="50" cy="27" rx="7.5" ry="4.7"/><ellipse cx="22" cy="46" rx="4.5" ry="6.5"/><ellipse cx="38" cy="75" rx="4.5" ry="6.5"/>'+
      '<ellipse cx="61" cy="80" rx="4.5" ry="6.5"/><ellipse cx="70" cy="60.5" rx="4.5" ry="6.5"/><ellipse cx="79" cy="41" rx="4.5" ry="6.5"/></g>';
    return '<rect x="6" y="6" width="88" height="88" rx="19" fill="#fff" stroke="'+ENCRE+'" stroke-width="4"/><g fill="'+ENCRE+'">'+
      points[valeur].map(k=>'<circle cx="'+(26+k%3*24)+'" cy="'+(26+Math.floor(k/3)*24)+'" r="9"/>').join('')+'</g>';
  }
  function dessinCases(p){
    let cases='';
    for(let n=1;n<=p.total;n++){
      const [x,y]=centre(p,n);
      cases+='<rect x="'+(x-50)+'" y="'+(y-50)+'" width="100" height="100" fill="'+(n===1?'#a9dfb6':n===p.total?'#ffc94d':n%2?'#fff3cf':'#c2dcf2')+'"/>';
    }
    const [xa,ya]=centre(p,p.total),[xd,yd]=centre(p,1);
    return cases+'<g class="lignes-e">'+
      Array.from({length:p.c-1},(_,i)=>'<path d="M'+(i+1)*C+' 0V'+p.l*C+'"/>').join('')+
      Array.from({length:p.l-1},(_,i)=>'<path d="M0 '+(i+1)*C+'H'+p.c*C+'"/>').join('')+'</g>'+
      '<path d="M'+(xa-15)+' '+(ya+24)+'v-50h38l-10 13 10 13h-38" fill="#d64541" stroke="'+ENCRE+'" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>'+
      '<g class="noms-e"><text class="depart-e" x="'+(xd+44)+'" y="'+(yd-24)+'">Départ</text><text x="'+xa+'" y="'+(ya+42)+'">Arrivée</text></g>';
  }
  /* Au bout de chaque rangée, le chemin monte d'une ligne. */
  function dessinFleches(p){
    let d='';
    for(let n=p.c;n<p.total;n+=p.c){
      const [x,y]=centre(p,n);
      d+='M'+(x+30)+' '+(y-30)+'v-34m-10 11 10-11 10 11';
    }
    return '<g class="fleches-e"><path d="'+d+'"/><path d="'+d+'"/></g>';
  }
  function dessinLiens(p){
    let echelles='',serpents='',i=0;
    for(const a in p.liens){
      const b=p.liens[a],de=centre(p,+a),vers=centre(p,b);
      if(b>a)echelles+=dessinEchelle(de,vers);else serpents+=dessinSerpent(de,vers,i++);
    }
    return echelles+serpents;
  }

  function vignette(c,w,h){
    c.save();c.scale(w/32,h/32);
    c.lineCap=c.lineJoin='round';
    const tracer=(couleur,epais,faire)=>{c.strokeStyle=couleur;c.lineWidth=epais;c.beginPath();faire();c.stroke();};
    const echelle=()=>{
      c.moveTo(5,28);c.lineTo(9,4);c.moveTo(12.5,28);c.lineTo(16.5,4);
      for(const y of [9,15,21]){const x=5+(28-y)/6;c.moveTo(x,y);c.lineTo(x+7.5,y);}
    };
    const serpent=()=>{c.moveTo(24,8);c.bezierCurveTo(31,13,17,16,22,21);c.bezierCurveTo(25,24,27,25,24,28);};
    tracer('#7a4a20',3.2,echelle);tracer('#e0a562',1.6,echelle);
    tracer('#1f6f59',5.2,serpent);tracer('#4dbd9c',3.4,serpent);
    c.fillStyle='#4dbd9c';c.strokeStyle='#1f6f59';c.lineWidth=1;
    c.beginPath();c.ellipse(23.5,7,4.6,3.9,.5,0,Math.PI*2);c.fill();c.stroke();
    c.fillStyle=ENCRE;for(const x of [21.8,25.2]){c.beginPath();c.arc(x,6.2,.9,0,Math.PI*2);c.fill();}
    c.restore();
  }

  /* L'image du menu : un coin de plateau, deux pions et le dé. */
  function image(){
    const p={total:12,c:4,l:3,liens:{2:7,12:5}};
    const pion=(n,i,s)=>{const [x,y]=centre(p,n);return '<g transform="translate('+x+' '+(y+34)+') scale('+s+')">'+dessinPion(couleurs[i])+'</g>';};
    let cases='';
    for(let n=1;n<=12;n++){const [x,y]=centre(p,n);cases+='<rect x="'+(x-50)+'" y="'+(y-50)+'" width="100" height="100" fill="'+(n%2?'#ffffff':'#c2dcf2')+'" stroke="#4f6680" stroke-width="3"/>';}
    return Menu.trace('<rect width="480" height="340" fill="#FFF4D6"/><g transform="translate(24 20)">'+cases+
      dessinEchelle(centre(p,2),centre(p,7))+dessinSerpent(centre(p,11),centre(p,8),0)+pion(3,1,1.05)+pion(9,0,1.05)+'</g>'+
      '<g transform="translate(352 222) rotate(9 50 50)">'+dessinDe(5)+'</g>');
  }

  /* La partie reste en mémoire pendant les changements de jeu. */
  let session=null;

  function creer(hote){
    const prefs=Memoire.lireObjet('echelles-options')||{};
    const options={
      taille:plateaux.some(p=>p.total===prefs.taille)?prefs.taille:36,
      numeros:prefs.numeros!==false,reperes:prefs.reperes===true
    };
    function garderOptions(){Memoire.ecrireObjet('echelles-options',options);}

    hote.innerHTML=`
      <div class="echelles">
        <div class="atelier-e">
          <div class="barre-e">
            ${bouton('nouveau','Nouveau','ajouter')}
            ${bouton('taille','Taille','taille')}
            <span class="espace-e"></span>
            ${bouton('aide','Aide','aide',false)}
          </div>
          <div class="table-e"><svg class="plateau-e" role="img" focusable="false"></svg></div>
          <div class="info-e" role="status" aria-atomic="true"><strong></strong> <span></span></div>
        </div>
        <aside class="boite-e" aria-label="Joueurs et dé">
          <div class="titre-e"><strong>Joueurs</strong><span></span></div>
          <div class="joueurs-e"></div>
          <button type="button" class="de-e" data-action="lancer"><svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"></svg><span></span></button>
          <div class="guides-e">
            ${bouton('numeros','Numéros','chiffres')}
            ${bouton('reperes','Repères','grille')}
          </div>
        </aside>
        <dialog class="panneau choix-e" aria-labelledby="titre-e"><div class="panneau-corps"></div>
          <div class="panneau-pied"><button type="button" class="btn pousse" data-action="fermer">${icone('fermer')}Fermer</button></div>
        </dialog>
      </div>`;
    const $=q=>hote.querySelector(q),btn=id=>$('[data-action="'+id+'"]');
    const cadre=$('.echelles'),svg=$('.plateau-e'),zone=$('.joueurs-e'),de=$('.de-e'),dessinDuDe=de.querySelector('svg');
    const dialogue=$('dialog'),corps=$('.panneau-corps');
    const calme=global.matchMedia('(prefers-reduced-motion: reduce)');

    /* ---- La partie ----
       « nombre » : combien de joueurs, 0 tant qu'on ne l'a pas dit.
       « ordre » : les couleurs choisies, dans l'ordre où elles jouent.
       « cases » : la case de chacune. « coup » : le lancer en cours. */

    let partie=session||{total:options.taille,nombre:0,ordre:[],cases:[],tour:0,commencee:false};
    session=null;
    let plateau=null,coup=null,demande=0,poses=[],pions=[],cible=null,attente=0;

    const nomDe=k=>couleurs[partie.ordre[k]].nom;
    const arrive=k=>partie.cases[k]===partie.total;
    const prets=()=>partie.nombre>0&&partie.ordre.length===partie.nombre;
    const fini=()=>partie.commencee&&partie.ordre.every((_,k)=>arrive(k));
    const enCours=()=>partie.commencee&&!fini();
    function suivant(k){
      for(let i=1;i<=partie.ordre.length;i++){
        const s=(k+i)%partie.ordre.length;
        if(!arrive(s))return s;
      }
      return k;
    }

    /* La même équipe rejoue sans rien refaire. */
    function recommencer(){
      achever();
      partie={total:options.taille,nombre:partie.nombre,ordre:partie.ordre,cases:partie.ordre.map(()=>1),tour:0,commencee:false};
      construire();maj();
    }
    function changerJoueurs(){
      achever();
      partie.nombre=0;partie.ordre=[];
      recommencer();
    }
    function choisirNombre(n){
      partie.nombre=n;maj();
    }
    function basculer(i){
      if(prets())return;
      const k=partie.ordre.indexOf(i);
      if(k>=0){partie.ordre.splice(k,1);partie.cases.splice(k,1);}
      else{partie.ordre.push(i);partie.cases.push(1);}
      /* Le dé apparaît sous le doigt qui vient de choisir la dernière
         couleur : un double toucher ne doit pas le lancer. */
      if(prets())attente=performance.now()+600;
      construirePions();maj();
    }

    /* ---- Le plateau ---- */

    function construire(){
      plateau=plateaux.find(p=>p.total===partie.total);
      svg.setAttribute('viewBox','-6 -6 '+(plateau.c*C+12)+' '+(plateau.l*C+12));
      const chiffre={20:25,36:28,64:33}[partie.total];
      let numeros='';
      for(let n=1;n<=partie.total;n++){
        const [x,y]=centre(plateau,n);
        numeros+='<text x="'+(x-43)+'" y="'+(y-43+chiffre*.76)+'">'+n+'</text>';
      }
      svg.innerHTML='<rect x="-4" y="-4" width="'+(plateau.c*C+8)+'" height="'+(plateau.l*C+8)+'" rx="10" fill="#7a8fa6"/>'+
        dessinCases(plateau)+dessinLiens(plateau)+dessinFleches(plateau)+'<g class="numeros-e" font-size="'+chiffre+'">'+numeros+'</g>'+
        '<rect class="cible-e" width="90" height="90" rx="10"/><g class="pions-e"></g>';
      cible=svg.querySelector('.cible-e');
      construirePions();
    }
    function construirePions(){
      const g=svg.querySelector('.pions-e');
      g.innerHTML=partie.ordre.map(i=>'<g class="pion-e"><ellipse class="halo-e" cy="-3" rx="33" ry="15"/>'+dessinPion(couleurs[i])+'</g>').join('');
      pions=[...g.children];
      poses=rangement();
      poses.forEach(poser);
    }
    function poser([x,y,s],k){
      pions[k].setAttribute('transform','translate('+r1(x)+' '+r1(y)+') scale('+s.toFixed(3)+')');
    }
    /* Plusieurs pions sur une case se serrent pour rester tous visibles. */
    const groupes={1:[[0,36]],2:[[-22,34],[22,34]],3:[[-24,40],[24,40],[0,8]],4:[[-22,6],[22,6],[-22,42],[22,42]]};
    const echelles={1:1,2:.8,3:.66,4:.62};
    function rangement(){
      return partie.cases.map((n,k)=>{
        const memes=partie.cases.map((m,i)=>m===n?i:-1).filter(i=>i>=0),t=memes.length;
        const [x,y]=centre(plateau,n),[dx,dy]=groupes[t][memes.indexOf(k)];
        return [x+dx,y+dy,echelles[t]];
      });
    }

    /* ---- Lancer, avancer, monter ou glisser ----
       Le résultat est connu dès le lancer. Ce qu'on voit ensuite n'est
       qu'une suite d'étapes, qu'on peut terminer d'un coup : une fenêtre
       ouverte au milieu d'un trajet ne laisse jamais un pion entre deux
       cases. */

    function lancer(){
      if(coup){coup.insiste=true;return;}
      if(!prets()||fini()||performance.now()<attente)return;
      partie.commencee=true;
      const k=partie.tour,depart=partie.cases[k],valeur=1+Math.floor(Math.random()*6);
      const touche=Math.min(partie.total,depart+valeur),fin=plateau.liens[touche]||touche;
      coup={k,valeur,touche,fin,passe:false};
      const nom=nomDe(k),pas=touche-depart,anime=!calme.matches;
      const la=n=>{const [x,y]=centre(plateau,n);return [x,y+36];};
      const etapes=[];

      let face=0;
      etapes.push({duree:anime?720:120,avant(){maj('lance le dé…');},image(u){
        if(!anime)return;
        const f=Math.floor(u*9);
        if(f!==face){face=f;dessinDuDe.innerHTML=dessinDe(1+(f*2+valeur)%6);}
        dessinDuDe.style.transform='rotate('+r1(Math.sin(u*Math.PI*5)*22*(1-u))+'deg) translateY('+r1(-14*Math.sin(u*Math.PI))+'%)';
      }});
      /* Le temps de lire le dé avant que le pion parte. */
      etapes.push({duree:520,avant(){
        dessinDuDe.style.transform='';dessinDuDe.innerHTML=dessinDe(valeur);
        maj('avance de '+pas+(pas>1?' cases.':' case.'));
        pions[k].parentNode.append(pions[k]);
        if(options.reperes)viser(touche);
      }});
      for(let n=depart+1;n<=touche;n++){
        let a=null;const b=la(n);
        etapes.push({duree:330,avant(){a=poses[k];},image(u){
          const v=anime?u*u*(3-2*u):Number(u===1);
          poses[k]=[a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v-(anime?26*Math.sin(u*Math.PI):0),a[2]+(1-a[2])*v];
          poser(poses[k],k);
        }});
      }
      if(fin!==touche){
        const monte=fin>touche,a=centre(plateau,touche),b=centre(plateau,fin);
        const f=monte?t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]:courbe(a,b);
        etapes.push({duree:260});
        etapes.push({duree:monte?1000:1150,avant(){
          viser(options.reperes?fin:0);
          maj(monte?'monte à l’échelle !':'glisse sur le serpent !');
          Son[monte?'echelle':'serpent']();
        },image(u){
          /* On monte barreau après barreau, on glisse d'un trait. */
          const v=!anime?Number(u===1):monte?(Math.floor(u*5)+Math.min(1,u*5%1*1.6))/5:u*u*(3-2*u);
          const [x,y]=f(Math.min(1,v));
          poses[k]=[x,y+36,1];poser(poses[k],k);
        }});
      }
      let avant=null,vers=null;
      etapes.push({duree:200,avant(){
        partie.cases[k]=fin;avant=poses.slice();vers=rangement();
        if(fin===partie.total){maj('est à l’arrivée !');Son.bravo();}
      },image(u){
        const v=anime?u:1;
        poses=vers.map((b,i)=>b.map((x,j)=>avant[i][j]+(x-avant[i][j])*v));
        poses.forEach(poser);
      }});
      etapes.push({duree:fin===partie.total?1100:250});
      etapes.push({duree:400,avant:passer,passage:true});
      derouler(etapes);
    }
    function derouler(etapes){
      let i=0,debut=-1,neuve=true;
      const image=t=>{
        const e=etapes[i];
        if(debut<0)debut=t;
        if(neuve){neuve=false;if(e.avant)e.avant();}
        /* Qui continue de toucher le dé attend un peu plus : le suivant
           ne se fait pas prendre son tour. */
        if(e.passage&&coup.insiste&&partie.tour!==coup.k)debut=t;
        coup.insiste=false;
        const u=Math.min(1,(t-debut)/e.duree);
        if(e.image)e.image(u);
        /* L'étape suivante part de la fin prévue, pas de l'image affichée :
           un appareil lent garde le même rythme. */
        if(u===1){i++;debut=t-debut-e.duree<120?debut+e.duree:t;neuve=true;}
        if(i<etapes.length)demande=requestAnimationFrame(image);
        else conclure();
      };
      demande=requestAnimationFrame(image);
    }
    /* Le dé change de couleur, mais n'est prêt qu'un instant plus tard. */
    function passer(){
      if(!coup||coup.passe)return;
      coup.passe=true;
      partie.cases[coup.k]=coup.fin;
      if(!fini())partie.tour=suivant(coup.k);
      viser(0);maj();
    }
    function conclure(){
      demande=0;
      if(!coup)return;
      passer();coup=null;
      dessinDuDe.style.transform='';
      poses=rangement();poses.forEach(poser);
      maj();
    }
    function achever(){
      if(demande)cancelAnimationFrame(demande);
      conclure();
    }
    function viser(n){
      cible.classList.toggle('vue-e',!!n);
      if(!n)return;
      const [x,y]=centre(plateau,n);
      cible.setAttribute('x',x-45);cible.setAttribute('y',y-45);
    }

    /* ---- Ce qui s'affiche ---- */

    function maj(action){
      const p=partie,n=p.ordre.length,bouge=!!coup&&!coup.passe;
      const joueur=prets()&&!fini()?p.tour:-1;
      cadre.classList.toggle('en-choix',!prets());
      cadre.classList.toggle('avec-numeros',options.numeros);
      cadre.classList.toggle('avec-reperes',options.reperes);
      btn('numeros').setAttribute('aria-pressed',String(options.numeros));
      btn('reperes').setAttribute('aria-pressed',String(options.reperes));
      pions.forEach((e,k)=>e.classList.toggle('joue-e',n>1&&k===joueur));
      if(!bouge&&joueur>=0)pions[joueur].parentNode.append(pions[joueur]);

      const tour=p.nombre>1?'Joueur '+(n+1):'';
      $('.titre-e strong').textContent=prets()?'Joueurs':!p.nombre?'Combien de joueurs ?':tour?tour+', choisis ta couleur':'Choisis ta couleur';
      $('.titre-e span').textContent=prets()?n+(n>1?' joueurs':' joueur'):'';
      if(prets())montrerTours(joueur);else if(p.nombre)montrerChoix();else montrerNombres();

      const c=joueur>=0?couleurs[p.ordre[joueur]]:null;
      const strong=$('.info-e strong'),span=$('.info-e span');
      let qui=c?c.nom:'',quoi;
      if(action)quoi=action;
      else if(fini()){qui='Bravo !';quoi=(n>1?'Tout le monde est à l’arrivée.':'Te voilà à l’arrivée.')+' Choisis Nouveau pour rejouer.';}
      else if(!p.nombre){qui='Combien de joueurs ?';quoi='Tu peux jouer seul ou jusqu’à quatre.';}
      else if(!prets()){qui=tour;quoi=tour?', choisis ta couleur.':'Choisis ta couleur.';}
      else if(!p.commencee)quoi=n>1?'commence. Lance le dé quand tout le monde est prêt.':', lance le dé.';
      else quoi=', c’est ton tour. Lance le dé.';
      if(qui&&quoi[0]===','){qui+=',';quoi=quoi.slice(2);}
      if(strong.textContent+span.textContent!==qui+quoi){strong.textContent=qui;span.textContent=quoi;}

      de.style.setProperty('--joueur',c?c.claire:'');
      de.classList.toggle('pret-e',!!c);
      /* « disabled » ferait perdre le clavier à chaque lancer. */
      de.setAttribute('aria-disabled',String(!c||!!coup));
      de.querySelector('span').textContent=c?c.nom+(bouge?' joue':', lance le dé'):fini()?'Partie finie':'Lancer le dé';
      if(!bouge)dessinDuDe.innerHTML=dessinDe(0);

      svg.setAttribute('aria-label','Plateau de '+p.total+' cases. '+p.ordre.map((i,k)=>couleurs[i].nom+(arrive(k)?' à l’arrivée':' case '+p.cases[k])).join(', '));
    }
    /* Le panneau ne montre qu'une chose à la fois : le nombre de joueurs,
       puis les couleurs, puis les seuls pions qui jouent. Au clavier, on
       passe d'une étape à l'autre sans repartir du haut de la page. */
    function remplir(etat,role,nom,large,etroit,faire){
      if(zone.dataset.etat===etat)return;
      const clavier=zone.contains(document.activeElement);
      zone.dataset.etat=etat;zone.textContent='';zone.className='joueurs-e';
      zone.setAttribute('role',role);zone.setAttribute('aria-label',nom);
      zone.style.setProperty('--large',large);zone.style.setProperty('--etroit',etroit);
      faire();
      if(clavier)(prets()?de:zone.firstElementChild).focus({preventScroll:true});
    }
    function montrerNombres(){
      remplir('nombres','group','Nombre de joueurs',2,4,()=>{
        for(let n=1;n<=4;n++){
          const b=creerEl('button','joueur-e nombre-e');
          b.type='button';b.innerHTML='<b>'+n+'</b>'+silhouettes(n);
          b.setAttribute('aria-label',n+(n>1?' joueurs':' joueur'));
          b.onclick=()=>choisirNombre(n);
          zone.append(b);
        }
      });
    }
    function montrerChoix(){
      remplir('choix','group','Choisir sa couleur',3,6,()=>{
        couleurs.forEach((c,i)=>{
          const b=creerEl('button','joueur-e');
          b.type='button';b.innerHTML=pionSeul(i)+'<span>'+c.nom+'</span><i aria-hidden="true"></i>';
          b.style.setProperty('--joueur',c.claire);
          b.onclick=()=>basculer(i);
          zone.append(b);
        });
      });
      [...zone.children].forEach((b,i)=>{
        const k=partie.ordre.indexOf(i);
        b.setAttribute('aria-pressed',String(k>=0));
        b.setAttribute('aria-label',couleurs[i].nom+(k>=0?', joueur '+(k+1):''));
        b.lastElementChild.textContent=k>=0?k+1:'';
      });
    }
    /* Pendant la partie : qui joue, qui vient ensuite, qui attend. */
    function montrerTours(joueur){
      const n=partie.ordre.length;
      remplir('tours'+partie.ordre.join(),'list','Ordre des tours',n===4?2:n,n,()=>{
        partie.ordre.forEach(i=>{
          const e=creerEl('div','joueur-e');
          e.setAttribute('role','listitem');
          e.innerHTML=pionSeul(i)+'<span>'+couleurs[i].nom+'</span><small></small>';
          e.style.setProperty('--joueur',couleurs[i].claire);
          zone.append(e);
        });
      });
      if(n<4)zone.classList.add('peu-e');
      const apres=joueur>=0?suivant(joueur):-1;
      [...zone.children].forEach((e,k)=>{
        const actuel=k===joueur;
        e.classList.toggle('actuel-e',actuel);
        e.classList.toggle('arrive-e',arrive(k)&&!actuel);
        e.lastElementChild.textContent=actuel?'à toi':arrive(k)?'arrivée':k===apres?'ensuite':'attend';
      });
    }

    /* ---- Les fenêtres ---- */

    function ouvrir(titre,aide){
      achever();
      corps.textContent='';
      const h=creerEl('h2','',titre);h.id='titre-e';
      const grille=creerEl('div','grille-e');
      corps.append(h,creerEl('p','aide',aide),grille);corps.scrollTop=0;
      if(!dialogue.open)dialogue.showModal();
      return grille;
    }
    function carte(parent,nom,action,{actif,visuel,picto}={}){
      const b=creerEl('button','bt');b.type='button';
      if(visuel)b.append(visuel);
      if(picto)b.insertAdjacentHTML('beforeend',icone(picto));
      b.append(creerEl('span','',nom));
      if(actif!==undefined)b.setAttribute('aria-pressed',String(!!actif));
      b.onclick=()=>{action();dialogue.close();};parent.append(b);
      return b;
    }
    /* Une partie se joue à plusieurs : un toucher au mauvais endroit ne doit
       pas l'effacer. */
    function nouveau(){
      if(!partie.commencee){changerJoueurs();return;}
      const continuer=enCours();
      const grille=ouvrir(continuer?'Recommencer la partie ?':'Nouvelle partie','Rejouer garde les mêmes joueurs et les mêmes couleurs.');
      grille.classList.add('destinations-e');
      grille.classList.toggle('trois-e',continuer);
      if(continuer)carte(grille,'Continuer la partie',()=>{},{picto:'conserver'});
      carte(grille,'Rejouer',recommencer,{picto:'rejouer'});
      carte(grille,'Changer les joueurs',changerJoueurs,{picto:'joueurs'});
      grille.firstElementChild.focus();
    }
    function choisirTaille(){
      const grille=ouvrir('Taille du plateau',enCours()?'Changer de taille recommence la partie.':'Un petit plateau donne une partie plus courte.');
      plateaux.forEach(p=>{
        const v=creerEl('span','mini-e');
        v.style.setProperty('--c',p.c);
        for(let i=0;i<p.total;i++)v.append(creerEl('i'));
        carte(grille,p.total+' cases',()=>{
          if(p.total===partie.total)return;
          options.taille=p.total;garderOptions();recommencer();
        },{actif:p.total===partie.total,visuel:v});
      });
    }
    function aide(){
      ouvrir('Jouer aux serpents et aux échelles','Lance le dé quand c’est ton tour, jusqu’à l’arrivée.');
      for(const [picto,titre,texte] of [
        ['joueurs','Joueurs','Choisis le nombre de joueurs, de un à quatre. Chacun touche ensuite sa couleur : le chiffre donne l’ordre des tours. Nouveau permet de changer les joueurs.'],
        ['de','Dé','Le dé prend ta couleur quand c’est ton tour. Touche-le : ton pion avance tout seul. Ensuite, attends que ta couleur revienne.'],
        ['echelle','Échelle','Ton pion s’arrête en bas d’une échelle ? Il monte.'],
        ['serpent','Serpent','Ton pion s’arrête sur la tête d’un serpent ? Il glisse jusqu’à la queue.'],
        ['arrivee','Arrivée','La partie continue jusqu’à ce que tout le monde soit à l’arrivée.'],
        ['grille','Repères','La case où ton pion va s’arrêter est entourée, et des flèches montrent le sens du chemin.']]){
        const l=creerEl('div','geste-e'),v=creerEl('span'),p=creerEl('p');
        v.innerHTML=icone(picto);p.append(creerEl('strong','',titre),texte);l.append(v,p);corps.append(l);
      }
      for(const t of ['Avec Taille, choisis 20, 36 ou 64 cases. Numéros affiche ou cache les chiffres du plateau.',
        'Trois petits sons accompagnent l’échelle, le serpent et l’arrivée. Ils se règlent ou se coupent dans Réglages.'])corps.append(creerEl('p','',t));
    }

    const actions={
      lancer,nouveau,aide,taille:choisirTaille,fermer:()=>dialogue.close(),
      numeros:()=>{options.numeros=!options.numeros;garderOptions();basculerAffichage();},
      reperes:()=>{options.reperes=!options.reperes;garderOptions();if(!options.reperes)viser(0);basculerAffichage();}
    };
    /* Sans passer par maj : elle effacerait la phrase d'un coup en cours. */
    function basculerAffichage(){
      cadre.classList.toggle('avec-numeros',options.numeros);
      cadre.classList.toggle('avec-reperes',options.reperes);
      btn('numeros').setAttribute('aria-pressed',String(options.numeros));
      btn('reperes').setAttribute('aria-pressed',String(options.reperes));
    }
    cadre.onclick=e=>{
      const b=e.target.closest('[data-action]');
      if(b)actions[b.dataset.action]();
    };
    $('.table-e').oncontextmenu=e=>e.preventDefault();

    construire();maj();
    /* Le plateau est un SVG : il prend seul la taille de sa place. */
    return {statique:true,mesurer(){},arreter:achever,detruire(){achever();session=partie;}};
  }
  global.Jeux.echelles={nom:'Échelles',reglages:[],description:'Lancer le dé, chacun son tour.',vignette,image,creer};
})(window);
