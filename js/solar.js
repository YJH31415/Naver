/* Continuous solar position: NOAA-style fractional-year approximation. */
(function(global){
  const RAD=Math.PI/180, DEG=180/Math.PI;
  function position(date,lat,lon){
    const day=(Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate())-Date.UTC(date.getUTCFullYear(),0,0))/86400000;
    const hour=date.getUTCHours()+date.getUTCMinutes()/60+date.getUTCSeconds()/3600;
    const g=2*Math.PI/365*(day-1+(hour-12)/24);
    const eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
    const dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
    const solarMin=(hour*60+eq+4*lon+1440)%1440, ha=(solarMin/4-180)*RAD, phi=lat*RAD;
    const sinAlt=Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.cos(ha);
    const altitude=Math.asin(Math.max(-1,Math.min(1,sinAlt)))*DEG;
    const azimuth=(Math.atan2(Math.sin(ha),Math.cos(ha)*Math.sin(phi)-Math.tan(dec)*Math.cos(phi))*DEG+180+360)%360;
    return {altitude,azimuth};
  }
  global.NaverSolar={position};
})(window);