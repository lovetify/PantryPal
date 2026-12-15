/* Original inline vectors. All artwork scales with the page and works offline. */
const Art=(()=>{
  const paths={
    compass:'<circle cx="12" cy="12" r="9.2"/><path d="M16.6 7.4 14 14l-6.6 2.6L10 10z"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4m8-4v4M8 15h2m4 0h2"/>',
    organizer:'<rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="2.5" width="6" height="5" rx="1.5" fill="white"/><path d="M9 12h6m-6 4h5"/>',
    report:'<path d="M4 20V10m7.5 10V4M19 20v-7" stroke-width="3.2"/>',
    help:'<circle cx="12" cy="12" r="9.3"/><path d="M9.1 9a3 3 0 1 1 4.4 2.7c-1.2.6-1.5 1-1.5 2M12 17h.01" stroke-width="2"/>',
    down:'<path d="m6 9 6 6 6-6"/>',arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',back:'<path d="M20 12H4m6-6-6 6 6 6"/>',
    search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
    time:'<circle cx="12" cy="12" r="9.3"/><path d="M12 6v6l4 2"/>',
    pin:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
    bookmark:'<path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-4.3Z"/>',
    spark:'<path d="M10 4c1 6 2.3 7.5 8 9-5.7 1.3-7 3-8 9-1.1-6-2.4-7.7-8-9 5.6-1.5 7-3 8-9Z"/><path d="M18 1v6m-3-3h6" stroke-width="2"/>',
    users:'<circle cx="9" cy="8" r="3.2"/><path d="M2 20v-1a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v1m-1-15a3.2 3.2 0 0 1 0 6m3 3q4 1 4 6"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',plus:'<path d="M12 4v16M4 12h16"/>',
    download:'<path d="M12 3v12M7 10l5 5 5-5M4 15v5h16v-5"/>',
    print:'<path d="M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11.5h1"/>',
    settings:'<path d="M3 7h5m4 0h9M3 17h9m4 0h5"/><circle cx="10" cy="7" r="2.5"/><circle cx="14" cy="17" r="2.5"/>',
    heart:'<path d="M12 21 4 13C-2 6 6 0 12 6c6-6 14 0 8 7Z"/>'
  };
  function icon(type,size=19,filled=false) {
    return `<svg class="icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24"
      fill="${filled?"currentColor":"none"}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
      stroke-linejoin="round">${paths[type]||'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>'}</svg>`;
  }
  const g=(object,x,y,k=1,r=0)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">${object}</g>`;
  const svg=(w,h,content,css="")=>`<svg class="${css}" aria-hidden="true" viewBox="0 0 ${w} ${h}"
    fill="none" stroke="#244b3c" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"
    xmlns="http://www.w3.org/2000/svg">${content}</svg>`;
  const shadow=(x,y,w,h)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" stroke="none" fill="#224938" opacity=".12"/>`;
  const heart=(color="#ff8fa6")=>`<path d="M0 18C-6 14-25 2-20-10Q-14-23 0-12Q13-24 20-10C26 2 6 15 0 18Z" fill="${color}"/>`;
  const star='<path d="M0-12Q1-2 10 0Q1 2 0 12Q-1 2-10 0Q-1-2 0-12Z" fill="#ffda72"/>';
  const leaf='<path d="M0 0Q-28-27 2-54Q26-22 0 0" fill="#70bd6d"/><path d="M0 1V-35M0-14l-8-10m8 4 7-10" stroke-width="2"/>';
  const greens=g(leaf,0,0,1,-33)+g(leaf,0,0,1.25,1)+g(leaf,0,0,1,35);
  const apple=`<path d="M0-21Q-27-35-29-7C-31 8-18 34 0 26C20 34 31 7 29-8Q25-33 0-21Z" fill="#ff7976"/>
    <path fill="#e85253" stroke="none" d="M-4 25Q23 16 22-20Q35-9 21 15Q11 30-4 25"/>
    <path d="M-1-17Q1-30-8-39"/><path d="M0-25Q2-42 21-39Q17-22 0-25Z" fill="#6db867"/>
    <path d="M-19-6q0-5 6-8" stroke="#ffded1" stroke-width="4"/>`;
  const bread=`<rect x="-17" y="-73" width="34" height="146" rx="17" fill="#ffce7c"/>
    <path d="M-2-70Q14-71 14-54V54Q12 68 0 70Q7 63 6 45V-47Q7-65-2-70" stroke="none" fill="#ef9e53"/>
    <path d="m-16-40 18-10m-18 31L2-29M-16 3 2-7M-16 25 2 15M-16 47 2 37" stroke="#a46236" stroke-width="3"/>`;
  function tin(color,symbol) {
    return `<path d="M-27-32H27V31Q0 40-27 31Z" fill="${color}"/>
      <path d="M13-30h12v60l-12 3Z" fill="#123" opacity=".1" stroke="none"/>
      <path d="M-28 26Q0 34 28 26v7Q0 41-28 33ZM-28-33h56v7Q0-18-28-26Z" fill="#fff8e5"/>
      <ellipse cx="0" cy="-34" rx="28" ry="6.5" fill="#fffdf0"/>
      <ellipse cx="0" cy="-34" rx="16" ry="2" stroke-width="1.6" fill="#bcd0cc"/>`+g(symbol,0,2,.75);
  }
  const carrot=`<path fill="#63b46a" d="M-6-28Q-31-53-19-56Q-15-59-7-48Q-11-70 0-70Q9-71 7-49Q16-63 22-55Q27-47 6-28"/>
    <path d="M-20-22Q-21-36 0-36Q21-35 19-21L5 37Q0 48-6 37Z" fill="#ff9b52"/>
    <path d="m-19-16 12 2m22 9L4-4M-11 9l8 2" stroke="#bc5322"/>`;
  const crate=`<path d="M-74-37H74L69 35Q69 41 63 41H-63Q-69 41-69 35Z" fill="#efb878"/>
    <path d="M-74-35h34l-2 76h-21q-6 0-6-6Z" fill="#d59256"/>
    <path d="M-40-35H74v70q0 6-6 6H-42Z" fill="#ffd39c"/>
    <path d="M-40-36h114l-12 21H-51Z" fill="#e7a867" stroke="none"/>
    <path d="M-40-38H74l13 19H-28ZM-40-38H-74l-14 18h35Z" fill="#ffe0b4"/>
    <path d="M-61 3h10M-61 9h7" stroke-width="2.3"/>`+g(heart(),16,10,.99,-5);
  const carton=`<path fill="#f7fcfa" d="M-25-26l15-19h26l9 19v63h-50Z"/>
    <path fill="#90c8f8" d="M-25-26h50v62h-50Z"/><path fill="#fff5d7" d="M-25-26h16v62h-16Z"/>
    <path d="M-10-45l1 19m-16 0h50M-10-45v-7h26v7Z" fill="#fff"/>`+g(heart("white"),8,4,.55);
  const tote=g(greens,13,0,.82,14)+g(bread,-21,-5,.83,-18)+g(apple,9,-9,.81)
    +`<path d="M-51-14H47L56 49Q56 56 48 56H-48Q-55 56-55 49Z" fill="#fff6da"/>
    <path d="M-49-12l10 11-3 53h-9Z" fill="#f1cc97" stroke="none"/>
    <path d="M-25-7V6c0 34 49 34 49 0V-7" stroke-width="5"/>`+g(heart(),0,31,.77);
  const produce=g(greens,-27,2,.93,-18)+g(carrot,22,6,.94,26)+g(apple,-6,-4,.87)
    +`<path d="M-61 7H61L50 46Q49 48 46 48H-46Q-50 48-51 44Z" fill="#edac68"/>
    <rect x="-62" y="5" width="124" height="12" rx="4" fill="#ffd391"/>
    <path d="M-55 32H55M-37 17l4 31m70-31-4 31"/>`+g(heart("#ffe9e4"),0,28,.57);
  const truck=`<path d="M20-20h29q5 0 7 4L77 8v29H20Z" fill="#86c39a"/>
    <rect x="-74" y="-47" width="100" height="84" rx="9" fill="#fff6de"/>
    <path d="M38-9h11l15 19H38Z" fill="#bfe7ff"/><path d="M38 18h6M-85-22h-10m10 17h-19m19 17h-8"/>
    <g fill="#33574b"><circle cx="-43" cy="36" r="15"/><circle cx="48" cy="36" r="15"/></g>
    <g fill="#fff"><circle cx="-43" cy="36" r="7"/><circle cx="48" cy="36" r="7"/></g>`+g(heart(),-23,-5,1.22,-8);
  const scenes=[
    g(tote,148,79,.94,-4)+g(apple,208,108,.66,12),
    g(tin("#fff3c2",apple),128,82,1.15,-10)+g(tin("#ff9ba6",heart("#fff4e2")),186,88,1.1,9),
    g(produce,145,81,1.07)+g(apple,207,112,.66,10),
    g(truck,157,74,.96),g(carton,122,84,.98,-8)+g(tote,177,83,.82,6),
    g(greens,170,109,1.43,18)+g(tin("#a1caf4",heart("#fff7ce")),132,87,1.16,-8)+g(apple,180,104,.82)
  ];
  function card(i) {
    return svg(300,150,shadow(154,131,83,6)+g(star,65,89,.72,6)+g(star,229,43,.77,-8)
      +g(heart(),81,31,.42,-19)+g(heart("#fff8f0"),243,85,.33,15)+scenes[i],"cardArt");
  }
  function brand() {
    return svg(50,52,g(leaf,24,22,.37,-42)+g(leaf,25,20,.44,43)+
      '<path d="M6 18h38l3 24q1 6-5 6H8q-6 0-5-6Z" fill="#8ad6a2"/>'+g(heart("#fff9e9"),25,33,.55));
  }
  function banner() {
    const cloud='<path fill="#fffefa" stroke="none" d="M0 0Q0-18 22-17Q29-53 60-39Q72-35 76-20Q97-25 100 0Z"/>';
    const bush='<path stroke="none" fill="#94d5a2" d="M-72 0Q-83-30-46-34Q-40-80 0-80Q48-82 46-38Q79-33 74 0Z"/>';
    const hills=`<g stroke="none"><path fill="#c2eace" d="M0 216Q85 128 233 142Q386 157 455 80Q519 28 593 66V216Z"/>
      <path fill="#afe2bb" d="M100 216Q226 136 434 138Q516 138 601 103V216Z"/></g>`;
    return svg(580,210,hills+g(cloud,90,80,.66)+g(cloud,385,63,.79)+g(cloud,506,99,.43)
      +g(bush,540,211,1.03)+g(bush,92,215,.62)+g(greens,530,219,1.37,-15)
      +g(leaf,483,218,1,-31)+g(greens,145,217,.95,-25)
      +shadow(318,193,158,11)+g(bread,244,97,1.15,-24)+g(greens,354,113,1.48,14)+g(carton,287,90,1.1,-8)
      +g(carrot,395,107,1.11,35)+g(apple,323,94,1.08,5)+g(tin("#9ac9ff",heart("#fff1c7")),365,108,.9,14)
      +g(crate,316,149,1.23)+g(apple,211,165,1.02,-12)+g(tin("#FFABA6",heart("#fff9e3")),425,158,.97,8)
      +g(star,146,112,.94,-8)+g(star,476,86,.96,12)+g(star,322,26,.68)
      +g(heart(),169,51,.64,-17)+g(heart(),498,132,.56,17)
      +'<path d="M242 29l-2-11m9 14 7-10m-52 75-14-6m13 16-9 3" stroke-width="3"/>',"bannerArt");
  }
  return {icon,brand,card,banner};
})();
