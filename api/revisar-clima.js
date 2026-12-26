export default async function handler(req, res){
  try{
    const LAT=-32.81, LON=-61.39;
    const url=`https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&hourly=precipitation_probability,precipitation,weathercode,windgusts_10m,wind_speed_10m,temperature_2m&daily=temperature_2m_max,temperature_2m_min&timezone=America%2FArgentina%2FCordoba&forecast_days=2`;
    const r=await fetch(url);
    const j=await r.json();
    // Fecha de hoy en Cañada de Gómez
    const hoy = new Date().toLocaleDateString('en-CA',{timeZone:'America/Argentina/Cordoba'});
    let maxProb=0, horaMaxProb='', sumaLluvia=0, hayGranizo=false, horaGranizo='', hayElectrica=false, horaElectrica='', maxRafaga=0, horaRafaga='', tempMax=j.daily.temperature_2m_max[0], tempMin=j.daily.temperature_2m_min[0], horasLluvia=[];
    for(let i=0;i<j.hourly.time.length;i++){
      if(!j.hourly.time[i].startsWith(hoy)) continue;
      const hora=j.hourly.time[i].slice(11,16);
      const prob=j.hourly.precipitation_probability[i]||0;
      const code=j.hourly.weathercode[i];
      const gust=j.hourly.windgusts_10m[i]||0;
      const prec=j.hourly.precipitation[i]||0;
      if(prob>maxProb){ maxProb=prob; horaMaxProb=hora; }
      if(prob>=50) horasLluvia.push(hora);
      sumaLluvia+=prec;
      if([96,99].includes(code) && !hayGranizo){ hayGranizo=true; horaGranizo=hora; }
      if([95,96,99].includes(code) && !hayElectrica){ hayElectrica=true; horaElectrica=hora; }
      if(gust>maxRafaga){ maxRafaga=gust; horaRafaga=hora; }
    }
    // Armar mensaje
    let lineas=[];
    lineas.push(`🌤️ PRONÓSTICO CAÑADA DE GÓMEZ - HOY ${hoy.split('-').reverse().join('/')}`);
    lineas.push(`🌡️ Máx ${Math.round(tempMax)}° / Mín ${Math.round(tempMin)}°`);
    // Lluvia
    if(maxProb>=50) lineas.push(`🌧️ Lluvia: SÍ - Máx ${maxProb}% a las ${horaMaxProb} hs. Total aprox ${sumaLluvia.toFixed(1)} mm. Horas con lluvia: ${horasLluvia.join(', ')} hs`);
    else if(maxProb>=20) lineas.push(`🌦️ Lluvia: POSIBLE - Máx ${maxProb}% a las ${horaMaxProb} hs`);
    else lineas.push(`☀️ Lluvia: NO - Máx ${maxProb}%`);
    // Granizo
    if(hayGranizo) lineas.push(`🧊 Granizo: POSIBLE a las ${horaGranizo} hs`);
    else lineas.push(`🧊 Granizo: NO`);
    // Eléctrica
    if(hayElectrica) lineas.push(`⛈️ Tormenta eléctrica: POSIBLE a
