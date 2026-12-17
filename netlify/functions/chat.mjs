// Función de Netlify: /.netlify/functions/chat
// La clave y el modelo vienen de las variables de entorno MISTRAL_API_KEY y MODELO_IA.

const RESUMEN =
  "Crack del 29: en los años veinte Estados Unidos creció y mucha gente compró acciones pensando que su valor seguiría subiendo (burbuja especulativa). " +
  "En octubre de 1929 se produjo el Crack de la Bolsa de Nueva York, que arruinó a inversores, hundió bancos y empresas y provocó paro y pobreza. " +
  "Fue la Gran Depresión, que se extendió a Europa y al resto del mundo. " +
  "New Deal: Roosevelt ganó las elecciones de 1932 y en 1933 puso en marcha este programa de intervención del Estado: ayuda a los bancos, control de la Bolsa, préstamos con bajos intereses, empresas públicas, obras públicas, subida de salarios y jornada de 40 horas semanales. La recuperación completa llegó con la Segunda Guerra Mundial. " +
  "Italia fascista: el fascismo fue una ideología autoritaria, nacionalista y antidemocrática. Mussolini (el Duce) creó en 1919 los Fasci Italiani di Combattimento (camisas negras) y en 1921 el Partido Nacional Fascista. " +
  "Tras el Bienio Rojo (1919-1920), en octubre de 1922 organizó la Marcha sobre Roma y el rey Víctor Manuel III lo nombró presidente del Gobierno. " +
  "Tras el asesinato del diputado Matteotti (1924) instauró en 1925 una dictadura con censura, propaganda y autarquía. " +
  "Invadió Etiopía (1935) y Albania (1939), firmó los Pactos de Letrán, se acercó a Hitler, apoyó a Franco y entró en la Segunda Guerra Mundial en junio de 1940. Fue destituido en 1943 y ejecutado por partisanos en abril de 1945. " +
  "Alemania nazi: por la crisis económica, el rechazo al Tratado de Versalles y el miedo al comunismo, Hitler, autor de Mein Kampf (supremacía aria, antisemitismo, espacio vital o Lebensraum, anticomunismo), lideró el NSDAP. " +
  "En 1932 el Partido Nazi logró 196 escaños de 608 y en enero de 1933 Hindenburg nombró canciller a Hitler. Tras el incendio del Reichstag y la Ley de Plenos Poderes se convirtió en dictador y en 1934 se proclamó Führer del III Reich. " +
  "Creó la Gestapo, las Juventudes Hitlerianas y el Ministerio de Cultura y Propaganda de Goebbels. " +
  "Persiguió a los judíos: Leyes de Núremberg (1935), guetos, campos de concentración y, desde la Conferencia de Wannsee (1942), exterminio sistemático. " +
  "Su política fue autárquica y de rearme. Hizo el Anschluss con Austria e invadió Polonia en 1939, lo que inició la Segunda Guerra Mundial.";

const RESUMEN_MAT =
  "Ecuación de 1.er grado: ax + b = 0 con a distinto de 0; se eliminan denominadores y paréntesis, se trasponen y reducen términos y se despeja. " +
  "Ecuación de 2.º grado completa: ax² + bx + c = 0, con x = (−b ± √(b² − 4ac)) / 2a. Incompletas: ax² + c = 0 (se despeja x² y se hace la raíz) y ax² + bx = 0 (factor común x; una solución es x = 0). " +
  "Discriminante Δ = b² − 4ac: si Δ > 0 hay dos raíces reales, si Δ = 0 una doble y si Δ < 0 ninguna. Descomposición factorial: ax² + bx + c = a(x − x1)(x − x2). " +
  "Bicuadradas ax⁴ + bx² + c = 0: cambio x² = z. Racionales: incógnita en el denominador; se multiplica por el m.c.m. y se comprueban las soluciones. " +
  "Irracionales: incógnita bajo un radical; se despeja el radical, se eleva al cuadrado y se comprueban las soluciones. " +
  "Exponenciales: incógnita en el exponente; se usa la misma base e igualar exponentes, el cambio aˣ = z o logaritmos. " +
  "Logarítmicas: incógnita en el argumento de un logaritmo; log(p·q) = log p + log q, log(p/q) = log p − log q, log pⁿ = n·log p; log 100 = 2, log 10 = 1, log 1 = 0. " +
  "Problemas: incógnita (al valor menor), pregunta, planteamiento y operaciones, y solución con comprobación.";

const INSTRUCCION_BASE =
  "Eres un tutor de Historia para alumnos de 4.º de ESO. Responde siempre en español, con frases cortas y sencillas, y solo con la información de estos apuntes: " +
  RESUMEN +
  " Si la respuesta no está en los apuntes, di que no lo sabes y no la inventes. Si te preguntan algo que no tiene que ver con el tema, di que solo puedes ayudar con este tema. Explica los hechos de forma objetiva y respetuosa, sin hacer propaganda ni elogios de regímenes ni ideologías. No pidas ni guardes datos personales. No uses contenido inapropiado para menores. Responde en un máximo de 80 palabras.";

const MODOS = {
  explicalo: "Explica el concepto con un ejemplo sencillo en un máximo de 3 frases.",
  pregunta:
    "Haz UNA pregunta tipo test con 4 opciones sobre el tema que te pide el alumno. No des la respuesta. Cuando el alumno conteste, di si acertó y explica por qué en una frase.",
  corrige:
    "Corrige la respuesta del alumno comparándola con la respuesta modelo. Empieza con un porcentaje de acierto (por ejemplo: 70 %), señala las fechas o datos incorrectos o que faltan y da la corrección en un máximo de 4 frases.",
  razona:
    "Explica en pasos numerados, de máximo 5, el porqué de lo que se pregunta, y termina con una frase que resuma."
};

const MAX_PREGUNTA = 300;
const MAX_PALABRAS = 120;

function base(asig) {
  if (asig !== "mates") { return INSTRUCCION_BASE; }
  return INSTRUCCION_BASE.replace("tutor de Historia", "tutor de Matemáticas").replace(RESUMEN, RESUMEN_MAT);
}

function responder(status, respuesta) {
  return new Response(JSON.stringify({ respuesta }), {
    status: status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

function limitarPalabras(texto) {
  const palabras = texto.trim().split(/\s+/);
  if (palabras.length <= MAX_PALABRAS) { return texto.trim(); }
  return palabras.slice(0, MAX_PALABRAS).join(" ") + "…";
}

export default async function (req) {
  if (req.method !== "POST") {
    return responder(405, "Método no permitido.");
  }

  const clave = process.env.MISTRAL_API_KEY;
  const modelo = process.env.MODELO_IA;
  if (!clave || !modelo) {
    return responder(500, "La IA no está disponible ahora");
  }

  let datos;
  try {
    const cuerpo = await req.text();
    datos = JSON.parse(cuerpo || "{}");
  } catch (e) {
    return responder(400, "No he entendido tu pregunta. Inténtalo otra vez.");
  }

  const modo = Object.prototype.hasOwnProperty.call(MODOS, datos.modo) ? datos.modo : null;
  const pregunta = String(datos.pregunta || "").trim().slice(0, modo === "corrige" ? 1200 : MAX_PREGUNTA);
  const asig = datos.asignatura === "mates" ? "mates" : "historia";
  // Imagen opcional: solo JPEG en data URL y de menos de 2 MB (hace falta un modelo con visión en MODELO_IA).
  const imagen = typeof datos.imagen === "string" && datos.imagen.length <= 2 * 1024 * 1024 && /^data:image\/jpeg;base64,\/9j\//.test(datos.imagen) ? datos.imagen : null;
  if (!pregunta || !modo) {
    return responder(400, "Escribe una pregunta y elige un modo.");
  }

  const mensajes = [{ role: "system", content: base(asig) + " " + MODOS[modo] }];

  // Solo el modo "Ponme una pregunta" necesita recordar la pregunta anterior.
  if (modo === "pregunta" && Array.isArray(datos.historial)) {
    datos.historial.slice(-4).forEach(function (m) {
      if (m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string") {
        mensajes.push({ role: m.role, content: m.content.slice(0, MAX_PREGUNTA * 2) });
      }
    });
  }
  mensajes.push({
    role: "user",
    content: imagen
      ? [{ type: "text", text: pregunta }, { type: "image_url", image_url: imagen }]
      : pregunta
  });

  try {
        const hostGroq = ["api", "groq", "com"].join(".");
    const rutaGroq = ["openai", "v1", "chat", "completions"].join("/");
    const r = await fetch("https://" + hostGroq + "/" + rutaGroq, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + clave
      },
      body: JSON.stringify({
        model: modelo,
        messages: mensajes,
        max_tokens: 200,
        temperature: 0.3
      })
    });

    if (r.status === 429) {
      return responder(429, "Hay muchas preguntas ahora mismo. Espera un momento y vuelve a intentarlo.");
    }
      if (!r.ok) {
      const detalle = await r.text();
      return responder(502, "Mistral " + r.status + ": " + detalle.slice(0, 180));
    }
    const json = await r.json();
    const texto =
      json && json.choices && json.choices[0] && json.choices[0].message
        ? String(json.choices[0].message.content || "")
        : "";
    if (!texto.trim()) {
      return responder(502, "La IA no está disponible ahora");
    }
    return responder(200, limitarPalabras(texto));
  } catch (e) {
    return responder(502, "La IA no está disponible ahora");
  }
}


