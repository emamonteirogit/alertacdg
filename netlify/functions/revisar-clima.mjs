export const handler = async () => {
  try {
    const res = await fetch('https://api.open-meteo.com/v1/forecast?latitude=-32.81&longitude=-61.39&current=temperature_2m,precipitation,weather_code&hourly=temperature_2m,precipitation_probability,weather_code,wind_gusts_10m&timezone=America%2FArgentina%2FCordoba&forecast_days=2');
    const data = await res.json();
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    const LINK = 'https://alertacdg.netlify.app/';

    const dAR = new Date(new Date().toLocaleString('en-US',{timeZone:'America/Argentina/Cordoba'}));
    const hoy = dAR.toISOString().slice(0,10);

    let alerta = null;
    for (let i=0; i<data.hourly.time.length; i++) {
      const fechaHora = data.hourly.time[i];
      const dia = new Date(fechaHora + ':00');
      if (dia < dAR) continue;
      const fecha = fechaHora.slice(0,10);
      const hora = parseInt(fechaHora.slice(11,13));
      const prob = data.hourly.precipitation_probability[i] ?? 0;
      const code = data.hourly.weather_code[i];
      const rafaga = data.hourly.wind_gusts_10m[i] ?? 0;
      const cuando = fecha === hoy ? `hoy a las ${String(hora).padStart(2,'0')}:00 hs` : `mañana a las ${String(hora).padStart(2,'0')}:00 hs`;

      // Prioridad: Granizo > Tormenta eléctrica > Lluvia > Viento
      if (code === 96 || code === 99) {
        alerta = { tipo:'GRANIZO 🧊', emoji:'🧊', prob, cuando, rafaga,
          texto:`🧊 ALERTA GRANIZO: Se espera tormenta con granizo ${cuando} en Cañada de Gómez. Probabilidad ${prob}%.\n\n👉 Guardá el auto bajo techo, entrá mascotas y asegurá ventanas.\n\nVer completo: ${LINK}` };
        break;
      }
      if (code >= 95 && code <= 98) {
        alerta = { tipo:'TORMENTA ELECTRICA ⚡', emoji:'⛈️', prob, cuando, rafaga,
          texto:`⛈️ ALERTA TORMENTA ELÉCTRICA: Se espera tormenta eléctrica ${cuando} en Cañada de Gómez. Probabilidad ${prob}%.\n\n👉 No salgas si no es necesario, desconectá electrodomésticos y no te refugies bajo árboles.\n\nVer completo: ${LINK}` };
        break;
      }
      if ((code>=51 && code<=67) || (code>=80 && code<=82) || prob>=60) {
        alerta = { tipo:'LLUVIA 🌧️', emoji:'🌧️', prob, cuando, rafaga,
          texto:`🌧️ ALERTA LLUVIA: Se espera lluvia ${cuando} en Cañada de Gómez. Probabilidad ${prob}%.\n\n👉 Llevá paraguas y manejá con precaución, calles resbaladizas.\n\nVer completo: ${LINK}` };
        break;
      }
      if (rafaga >= 60) {
        alerta = { tipo:'RAFAGAS 💨', emoji:'💨', prob, cuando, rafaga,
          texto:`💨 ALERTA VIENTO: Se esperan ráfagas de ${Math.round(rafaga)} km/h ${cuando} en Cañada de Gómez.\n\n👉 Asegurá objetos sueltos, tenders y macetas. Cuidado con árboles y postes.\n\nVer completo: ${LINK}` };
        break;
      }
    }

    if (!alerta) return { statusCode: 200, body: JSON.stringify({ ok:true, mensaje:'Sin alerta' }) };

    const msg1 = `🔔 ${alerta.tipo} en Cañada de Gómez\nProbabilidad: ${alerta.prob}% - ${alerta.cuando}${alerta.rafaga>=60 ? ` - Ráfagas ${Math.round(alerta.rafaga)} km/h` : ''}\n\nAbajo te mando el texto limpio para copiar al canal.`;
    const msg2 = alerta.texto;

    const send = async (text) => {
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ chat_id: chatId, text }) });
    };
    await send(msg1);
    await send(msg2);

    return { statusCode: 200, body: JSON.stringify({ ok:true, enviado:true, tipo: alerta.tipo, prob: alerta.prob, cuando: alerta.cuando }) };
  } catch(e){ return { statusCode:500, body: e.message } }
};
export const config = { schedule: "*/15 * * * *" };
