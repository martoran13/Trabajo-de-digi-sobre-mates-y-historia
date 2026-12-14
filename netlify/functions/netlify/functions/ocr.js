// Función de Netlify: /.netlify/functions/ocr
// La clave y el modelo vienen de las variables de entorno MISTRAL_API_KEY y MODELO_OCR.

const MAX_BYTES = 2 * 1024 * 1024; // límite de lo que se recibe: 2 MB
const MENSAJE_ERROR = "La lectura no está disponible ahora";

function responder(status, objeto) {
  return {
    statusCode: status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(objeto)
  };
}

exports.handler = async function (event) {
  if (event.httpMethod !== "POST") {
    return responder(405, { mensaje: "Método no permitido." });
  }

  const clave = process.env.MISTRAL_API_KEY;
  const modelo = process.env.MODELO_OCR;
  if (!clave || !modelo) {
    return responder(500, { mensaje: MENSAJE_ERROR });
  }

  if ((event.body || "").length > MAX_BYTES) {
    return responder(413, { mensaje: "La foto pesa demasiado. Prueba con otra foto." });
  }

  let datos;
  try {
    datos = JSON.parse(event.body || "{}");
  } catch (e) {
    return responder(400, { mensaje: "No he entendido la foto. Prueba con otra." });
  }

  const imagen = typeof datos.imagen === "string" ? datos.imagen : "";
  if (!imagen) {
    return responder(400, { mensaje: "No he recibido ninguna foto." });
  }
  if (imagen.length > MAX_BYTES) {
    return responder(413, { mensaje: "La foto pesa demasiado. Prueba con otra foto." });
  }
  // Solo JPEG en data URL; el base64 de un JPEG empieza siempre por "/9j/".
  if (!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(imagen)) {
    return responder(415, { mensaje: "Solo se admiten fotos en formato JPEG." });
  }

  try {
    const r = await fetch("https://api.mistral.ai/v1/ocr", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + clave
      },
      body: JSON.stringify({
        model: modelo,
        document: { type: "image_url", image_url: imagen }
      })
    });

    // 429 = límite de uso; cualquier otro fallo recibe el mismo mensaje amable.
    if (!r.ok) {
      return responder(r.status === 429 ? 429 : 502, { mensaje: MENSAJE_ERROR });
    }

    const json = await r.json();
    const primera = json && Array.isArray(json.pages) && json.pages[0] ? json.pages[0] : null;
    const texto = primera && typeof primera.markdown === "string"
      ? primera.markdown.replace(/!\[[^\]]*\]\([^)]*\)/g, "").trim()
      : "";
    if (!texto) {
      return responder(200, { mensaje: "No he podido leer texto en esa foto. Prueba con otra más nítida." });
    }
    return responder(200, { texto: texto });
  } catch (e) {
    return responder(502, { mensaje: MENSAJE_ERROR });
  }
};
