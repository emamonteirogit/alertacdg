export const handler = async () => {
  try {
    const res = await fetch('https://api.open-meteo.com/v1/forecast?latitude=-32.81&longitude=-61.39&current=temperature_2m,precipitation,weather_code&hourly=temperature_2m,precipitation_probability,weather_code&timezone=America%2FArgentina%2FCordoba&forecast_days=2');
    const data = await res.json();
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    const dAR = new Date(new Date().toLocaleString('en-US',{timeZone:'America/Argentina/Cordoba'}));
    const hoy = dAR.toISOString().slice(0,10);
    const horaActual = dAR.getHours();

    // Buscar la próxima hora con alerta
    let alerta = null;
    for (let i=0; i<data.hourly.time.length; i++) {
      const fechaHora = data.hourly.time[i]; // 2026-12-25T16:00
      const fecha = fechaHora.slice(0,10);
      const hora = parseInt(fechaHora.slice(11,13));
      const dia = new Date(fechaHora + ':00');
      // Solo desde ahora en adelante, y hasta mañana
      if (dia < dAR) continue;
      const prob = data.hourly.precipitation_probability[i] ?? 0;
      const code = data.hourly.weather_code[i];
      const esTormenta = code>=95 && code<=99;
      const esLluvia = (code>=51 && code<=67) || (code>=80 && code<=82) || prob>=60;
      if (esTormenta || esLluvia) {
        const esHoy = fecha === hoy;
        const cuando = esHoy ? `hoy a las ${String(hora).padStart(2,'0')}:00 hs` : `mañana a las ${String(hora).padStart(2,'0')}:00 hs`;
        alerta = { prob, code, esTormenta, cuando, hora };
        break;
      }
    }

    if (!alerta) {
      return { statusCode: 200, body: JSON.stringify({ ok:true, mensaje:'Sin alerta' }) };
    }

    const tipoTxt = alerta.esTormenta ? 'TORMENTA ⛈️' : 'LLUVIA 🌧️';
    const emoji = alerta.esTormenta ? '⛈️' : '🌧️';
    const textoLimpio = alerta.esTormenta
      ? `${emoji} ALERTA: Se espera tormenta ${alerta.cuando} en Cañada de Gómez. Probabilidad ${alerta.prob}%. Tomá precauciones.`
      : `${emoji} ALERTA: Se espera lluvia ${alerta.cuando} en Cañada de Gómez. Probabilidad ${alerta.prob}%. Llevá paraguas.`;

    // Mensaje 1: aviso para vos
    const msg1 = `🔔 ${tipoTxt} en Cañada de Gómez\nProbabilidad: ${alerta.prob}% - ${alerta.cuando}\n\nAbajo te mando el texto limpio para copiar al canal.`;
    // Mensaje 2: solo texto limpio para copiar
    const msg2 = textoLimpio;

    const send = async (text) => {
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text })
      });
    };
    await send(msg1);
    await send(msg2);

    return { statusCode: 200, body: JSON.stringify({ ok:true, enviado:true, tipo: tipoTxt, prob: alerta.prob, cuando: alerta.cuando }) };
  } catch(e){ return { statusCode:500, body: e.message } }
};
export const config = { schedule: "*/15 * * * *" };
