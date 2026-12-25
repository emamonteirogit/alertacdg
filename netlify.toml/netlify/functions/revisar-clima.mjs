export const handler = async () => {
  try {
    const res = await fetch('https://api.open-meteo.com/v1/forecast?latitude=-32.81&longitude=-61.39&current=temperature_2m,precipitation,weather_code&hourly=precipitation_probability&timezone=America%2FArgentina%2FCordoba&forecast_days=1');
    const data = await res.json();
    const code = data.current?.weather_code;
    const dAR = new Date(new Date().toLocaleString('en-US',{timeZone:'America/Argentina/Cordoba'}));
    const h = dAR.getHours();
    const horaAR = String(h).padStart(2,'0') + ':' + String(dAR.getMinutes()).padStart(2,'0');
    const prob = data.hourly?.precipitation_probability?.[h] ?? 0;
    const esLluvia = (code>=51 && code<=67) || (code>=80 && code<=82) || prob>=60;
    const esTormenta = code>=95 && code<=99;
    if (!esLluvia && !esTormenta) {
      return { statusCode: 200, body: JSON.stringify({ ok:true, mensaje:'Sin alerta', code, prob, hora: horaAR }) };
    }
    const tipo = esTormenta ? 'TORMENTA' : 'LLUVIA';
    const textoCanal = esTormenta
      ? `⛈️ ALERTA: Se viene tormenta en Cañada de Gómez en las próximas horas. Probabilidad ${prob}%. Tomá precauciones.`
      : `🌧️ ALERTA: Probabilidad de lluvia ${prob}% en Cañada de Gómez en las próximas horas. Llevá paraguas.`;
    const mensajeParaVos = `🔔 ${tipo} en Cañada de Gómez\nProbabilidad: ${prob}% - Hora: ${horaAR}\n\nCopiá y pegá esto en tu canal de WhatsApp:\n\n${textoCanal}`;
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: mensajeParaVos })
    });
    return { statusCode: 200, body: JSON.stringify({ ok:true, enviado:true, tipo, prob }) };
  } catch(e){ return { statusCode:500, body: e.message } }
};
export const config = { schedule: "*/15 * * * *" };
