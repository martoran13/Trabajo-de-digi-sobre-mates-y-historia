// Función de Netlify: /.netlify/functions/ocr
// Lee el texto de una foto de apuntes con Gemini a través de Netlify AI Gateway (no necesita clave propia).
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({});
const MODELO = "gemini-3.8-flash";
const MAX_BYTES = 2 * 1024 * 1024; // límite de lo que se recibe: 2 MB
const MENSAJE_ERROR = "La lectura no está disponible ahora";

const INSTRUCCION =
  "Transcribe todo el texto de esta foto de apuntes de un alumno de 4.º de ESO (puede ser de Matemáticas o de Historia). " +
  "Copia el texto tal cual, en español y en el mismo orden, sin resumir, sin explicar y sin añadir nada. " +
  "Respeta los saltos de línea y las listas. Escribe las fórmulas en texto sencillo (por ejemplo: x² + 3x − 4 = 0, √(b² − 4ac), 2ˣ). " +
  "Si una palabra no se lee, escribe [?]. Si no hay texto en la foto, responde solo: SIN TEXTO";

function responder(status, objeto) {
  return new Response(JSON.stringify(objeto), {
    status: status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

export default async function (req) {
  if (req.method !== "POST") {
    return responder(405, { mensaje: "Método no permitido." });
  }

  const cuerpo = await req.text();
  if (cuerpo.length > MAX_BYTES) {
    return responder(413, { mensaje: "La foto pesa demasiado. Prueba con otra foto." });
  }

  let datos;
  try {
    datos = JSON.parse(cuerpo || "{}");
  } catch (e) {
    return responder(400, { mensaje: "No he entendido la foto. Prueba con otra." });
  }

  const imagen = typeof datos.imagen === "string" ? datos.imagen : "";
  if (!imagen) {
    return responder(400, { mensaje: "No he recibido ninguna foto." });
  }
  // Solo JPEG en data URL; el base64 de un JPEG empieza siempre por "/9j/".
  if (!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(imagen)) {
    return responder(415, { mensaje: "Solo se admiten fotos en formato JPEG." });
  }

  try {
    const r = await ai.models.generateContent({
      model: MODELO,
      contents: [{
        role: "user",
        parts: [
          { inlineData: { mimeType: "image/jpeg", data: imagen.slice(imagen.indexOf(",") + 1) } },
          { text: INSTRUCCION }
        ]
      }],
      config: { temperature: 0, maxOutputTokens: 4000 }
    });
    const texto = String(r.text || "").trim();
    if (!texto || texto === "SIN TEXTO") {
      return responder(200, { mensaje: "No he podido leer texto en esa foto. Prueba con otra más nítida." });
    }
    return responder(200, { texto: texto });
  } catch (e) {
    const limite = e && (e.status === 429 || /429|quota|rate/i.test(String(e.message)));
    return responder(limite ? 429 : 502, {
      mensaje: limite ? "Hay muchas fotos ahora mismo. Espera un momento y vuelve a intentarlo." : MENSAJE_ERROR
    });
  }
}
