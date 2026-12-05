/* Continuous solar + local-weather reflection model for widget glass only. */
(function(global){
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
  const mix=(a,b,t)=>a+(b-a)*t;
  const hsl=(h,s,l,a=1)=>`hsla(${((h%360)+360)%360},${clamp(s,0,100)}%,${clamp(l,0,100)}%,${clamp(a)})`;
  const profiles={weather:[1,.95],stock:[.76,.72],clock:[.84,.55],currency:[.68,.78],calendar:[.58,.64],air:[.72,.76],news:[.48,.84]};
  let weather={cloud:0,humidity:50,visibility:10000,precipitation:0,rain:0,snowfall:0,code:0,isDay:1};
  let latest=null,raf=0,lastFrame=0,renderState=[];
  function setWeather(next){weather={...weather,...next};if(latest)latest=compute(latest.sun,weather);}
  function condition(code){
    if(code===45||code===48)return {fog:1,cloud:.9,wet:.15,snow:0,storm:0};
    if(code>=51&&code<=57)return {fog:0,cloud:.82,wet:.45,snow:0,storm:0};
    if((code>=61&&code<=67)||(code>=80&&code<=82))return {fog:0,cloud:.9,wet:.85,snow:0,storm:0};
    if((code>=71&&code<=77)||(code>=85&&code<=86))return {fog:0,cloud:.88,wet:.35,snow:1,storm:0};
    if(code>=95)return {fog:0,cloud:.96,wet:.8,snow:0,storm:1};
    if(code===3)return {fog:0,cloud:1,wet:0,snow:0,storm:0};
    if(code===2)return {fog:0,cloud:.55,wet:0,snow:0,storm:0};
    if(code===1)return {fog:0,cloud:.22,wet:0,snow:0,storm:0};
    return {fog:0,cloud:0,wet:0,snow:0,storm:0};
  }
  function compute(sun,w){
    const alt=Number(sun.altitude)||0,az=Number(sun.azimuth)||0,rad=az*Math.PI/180;
    /* Smooth twilight/daylight curve: no altitude band switches. */
    const daylight=smooth(-9,9,alt);
    const cloud=clamp((Number(w.cloud)||0)/100);
    const humidity=clamp((Number(w.humidity)||0)/100);
    const visibility=clamp((Number(w.visibility)||10000)/24000);
    const rainAmount=Math.max(Number(w.precipitation)||0,Number(w.rain)||0);
    const rain=clamp(rainAmount/3);
    const snow=clamp((Number(w.snowfall)||0)/1.5);
    const wx=condition(Number(w.code)||0);
    const cloudInfluence=clamp(cloud*.72+wx.cloud*.28);
    const haze=clamp((1-visibility)*.68+humidity*.22+wx.fog*.42);
    const wet=clamp(rain*.72+wx.wet*.28);
    const direct=daylight*Math.pow(1-cloudInfluence,1.8)*(1-haze*.55)*(1-wet*.35)*(1-wx.storm*.28);
    const diffuse=clamp((.12+.78*cloudInfluence+.28*haze+.18*wet+.16*snow)*(.22+.78*daylight)+.12*(1-daylight));
    const warm=1-smooth(5,42,alt);
    const sunHue=mix(205,31,warm);
    const skyHue=mix(218,196,cloudInfluence);
    const nightHue=220;
    let hue=mix(nightHue,mix(skyHue,sunHue,direct),daylight);
    hue=mix(hue,198,haze*.34);
    hue=mix(hue,202,wet*.22);
    hue=mix(hue,196,snow*.32);
    hue=mix(hue,278,wx.storm*.16);
    const saturation=clamp((42+48*direct+22*cloudInfluence)*(1-haze*.42)*(1-wet*.12),24,92);
    const lightness=clamp(.46+.12*daylight+.07*diffuse-.055*wet-.035*wx.storm,.38,.72);
    const alpha=clamp(.42+.38*direct+.32*diffuse,.38,.96);
    const color=hsl(hue,saturation,lightness,alpha);
    const diffuseColor=hsl(mix(218,194,cloudInfluence),clamp(34+38*cloudInfluence+16*haze,25,82),clamp(68-10*wet-7*snow,48,76),.72);
    const x=50+Math.sin(rad)*38,y=50-Math.cos(rad)*34;
    return {sun:{altitude:alt,azimuth:az},x,y,color,diffuseColor,opacity:alpha,direct,diffuse,angle:(az+180)%360,cloud:cloudInfluence,haze,wet,snow,daylight};
  }
  function paint(now){
    if(!latest)return;
    const dt=Math.min(.12,(now-lastFrame)/1000||.016);lastFrame=now;
    const k=1-Math.exp(-dt*2.8);
    document.querySelectorAll('.glass-card').forEach(card=>{
      const key=[...card.classList].find(c=>c.endsWith('-widget'))?.replace('-widget','')||'weather';
      const [strength,width]=profiles[key]||[.6,.6],target=latest;
      let state=renderState.find(x=>x.card===card);
      if(!state){state={card,x:target.x,y:target.y,opacity:0};renderState.push(state);}
      state.x=mix(state.x,target.x,k);state.y=mix(state.y,target.y,k);
      state.opacity=mix(state.opacity,target.opacity*strength,k);
      card.style.setProperty('--reflection-x',state.x.toFixed(2)+'%');
      card.style.setProperty('--reflection-y',state.y.toFixed(2)+'%');
      card.style.setProperty('--reflection-color',target.color);
      card.style.setProperty('--diffuse-color',target.diffuseColor);
      card.style.setProperty('--reflection-opacity',state.opacity.toFixed(3));
      card.style.setProperty('--direct-opacity',(target.direct*strength).toFixed(3));
      card.style.setProperty('--diffuse-opacity',(target.diffuse*.42*strength).toFixed(3));
      card.style.setProperty('--highlight-angle',target.angle+'deg');
      card.style.setProperty('--highlight-width',(16+width*38)+'%');
    });
    raf=requestAnimationFrame(paint);
  }
  function update(sun){latest=compute(sun,weather);latest.sun=sun;if(!raf)raf=requestAnimationFrame(paint);return latest;}
  global.NaverGlass={setWeather,update};
})(window);