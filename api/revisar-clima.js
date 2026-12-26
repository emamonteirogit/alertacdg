export default async function handler(req, res){
  try{
    const LAT=-32.81, LON=-61.39;
    const url=`https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&hourly=precipitation_probability,precipitation,weathercode,windgusts_10m&timezone=America%2FArgentina%2FCordoba&forecast_days=2`;
    const r=await fetch(url);
    const j=await r.json();
    const ahora=new Date();
    let alerta=null;
    for(let i=0;i<j.hourly.time.length;i++){
      const t=new Date(j.hourly.time[i]);
      if(t < ahora) continue;
      if(t - ahora > 24*3600*1000) break;
      const prob=j.hourly.precipitation_probability[i]||0;
      const code=j.hourly.weathercode[i];
      const gust=j.hourly.windgusts_10m[i]||0;
      let tipo=null;
      if([95,96,99].includes(code)) tipo='TORMENTA ELECTRICA ⛈️';
      else if([85,86].includes(code)) tipo='GRANIZO 🧊';
      else if(prob>=60 && [61,63,65,80,81,82].includes(code)) tipo='LLUVIA 🌧️';
      else if(prob>=60) tipo='LLUVIA 🌧️';
      else if(gust>=70) tipo='RAFAGAS FUERTES 💨';
      if(tipo){
        alerta={tipo, prob, cuando:t.toLocaleString('es-AR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})};
        break;
      }
    }
    if(!alerta) return res.status(200).json({ok:true, mensaje:'Sin alerta'});
    const texto=`⚠️ ALERTA CAÑADA DE GÓMEZ ${alerta.tipo}\n${alerta.cuando} - Prob: ${alerta.prob}%\nSi tenés que salir, llevá paraguas y manejá con cuidado.\n👉 https://alertacdgok.vercel.app`;
    const tg=await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:process.env.TELEGRAM_CHAT_ID, text:texto})});
    return res.status(200).json({ok:true, enviado:tg.ok, ...alerta});
  }catch(e){ return res.status(500).json({ok:false, error:String(e)}); }
}
