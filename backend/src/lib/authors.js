/**
 * Quien escribe en la app: cada puesto del organigrama, por la cabecera X-Author (decision 30).
 * Sin cabecera escribe el CEO, que es la sesion principal.
 */
export const AUTHORS = ["chairman", "ceo", "cro", "cfo", "pm", "analyst", "operativo", "psicologo", "investigador", "cto"];

/** Plugin de mongoose: quien creo el documento y quien lo cambio por ultima vez. */
export function authored(schema) {
  schema.add({
    createdBy: { type: String, enum: AUTHORS },
    updatedBy: { type: String, enum: AUTHORS },
  });
}

/** Middleware: valida X-Author y firma el cuerpo de cada escritura. */
export function stampAuthor(req, res, next) {
  const author = String(req.get("x-author") || "ceo").toLowerCase();
  if (!AUTHORS.includes(author)) return res.status(400).json({ error: `X-Author desconocido: ${author}. Validos: ${AUTHORS.join(", ")}.` });
  req.author = author;
  if (["POST", "PUT", "PATCH"].includes(req.method) && req.body && typeof req.body === "object") {
    delete req.body.createdBy;
    req.body.updatedBy = author;
    if (req.method === "POST") req.body.createdBy = author;
  }
  next();
}
