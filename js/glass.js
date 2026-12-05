/* Five-layer widget-only glass reflection renderer. Background and search UI are never touched. */
(function(global){
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
  const mix=(a,b,t)=>a+(b-a)*t;
  function hsl(h,s,l,a){return `hsla(${((h%360)+360)%360},${s}%,${l}%,${a})`;}
  const profiles={weather:[1,.9],stock:[.72,.65],clock:[.82,.42],currency:[.62,.72],calendar:[.52,.6],air:[.7,.7],news:[.42,.8]};
  let weather={cloud:0,humidity:50,visibility:10000,precipitation:0,code:0};
  let latest=null,raf=0,lastFrame=0,renderState=[];
  function setWeather(next){weather={...weather,...next};}
  function compute(sun,w){
    const alt=sun.altitude,az=sun.azimuth,rad=az*Math.PI/180;
    const daylight=smooth(-8,12,alt);
    const cloud=clamp((w.cloud||0)/100);
    const direct=daylight*Math.pow(1-cloud,1.7);
    const diffuse=(.12+.72*cloud)*(.35+.65*daylight);
    const humidity=clamp((w.humidity||50)/100);
    const visibility=clamp((w.visibility||10000)/20000);
    const rain=clamp((w.precipitation||0)/3);
    const warm=1-smooth(8,48,alt);
    const hue=mix(205,24,warm)*direct+mix(214,198,cloud)*(1-direct);
    const saturation=mix(27,63,direct)*(1-.22*humidity);
    const lightness=clamp(.48+.19*direct+.08*diffuse-.08*rain,.34,.78);
    const color=hsl(hue,saturation,lightness,.72);
    const x=50+Math.sin(rad)*38,y=50-Math.cos(rad)*34;
    return {x,y,color,opacity:clamp(.20+.48*direct+.24*diffuse,.20,.85),direct,diffuse,angle:(az+180)%360,visibility,rain};
  }
  function paint(now){
    if(!latest)return;
    const dt=Math.min(.08,(now-lastFrame)/1000||.016);lastFrame=now;
    const k=1-Math.exp(-dt*3.2);
    document.querySelectorAll('.glass-card').forEach(card=>{
      const key=[...card.classList].find(c=>c.endsWith('-widget'))?.replace('-widget','')||'weather';
      const [strength,width]=profiles[key]||[.6,.6];
      const target=latest,idx=renderState.findIndex(x=>x.card===card);
      let state=idx<0?{card,x:target.x,y:target.y,opacity:0}:renderState[idx];
      state.x=mix(state.x,target.x,k);state.y=mix(state.y,target.y,k);
      state.opacity=mix(state.opacity,target.opacity*strength,k);
      card.style.setProperty('--reflection-x',state.x.toFixed(2)+'%');
      card.style.setProperty('--reflection-y',state.y.toFixed(2)+'%');
      card.style.setProperty('--reflection-color',target.color);
      card.style.setProperty('--reflection-opacity',state.opacity.toFixed(3));
      card.style.setProperty('--highlight-angle',target.angle+'deg');
      card.style.setProperty('--highlight-width',(18+width*34)+'%');
      card.style.setProperty('--diffuse-opacity',(target.diffuse*.34*strength).toFixed(3));
      card.style.setProperty('--direct-opacity',(target.direct*.42*strength).toFixed(3));
      if(idx<0)renderState.push(state);
    });
    raf=requestAnimationFrame(paint);
  }
  function update(sun){latest=compute(sun,weather);if(!raf)raf=requestAnimationFrame(paint);return latest;}
  global.NaverGlass={setWeather,update};
})(window);