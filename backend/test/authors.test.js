import { describe, it, expect } from "vitest";
import { stampAuthor } from "../src/lib/authors.js";

const run = (method, author, body = {}) => {
  const req = { method, body, get: (h) => (h === "x-author" ? author : undefined) };
  const res = { code: null, status(c) { this.code = c; return this; }, json() { return this; } };
  let passed = false;
  stampAuthor(req, res, () => (passed = true));
  return { req, res, passed };
};

describe("autor de cada escritura", () => {
  it("firma la creacion y el cambio con el puesto", () => {
    const { req, passed } = run("POST", "CRO", { createdBy: "chairman" });
    expect(passed).toBe(true);
    expect(req.body).toMatchObject({ createdBy: "cro", updatedBy: "cro" });
  });
  it("un cambio solo toca updatedBy", () => {
    const { req } = run("PATCH", "cfo", { amount: 1 });
    expect(req.body).toEqual({ amount: 1, updatedBy: "cfo" });
  });
  it("sin cabecera escribe el CEO", () => {
    expect(run("PUT", undefined).req.body.updatedBy).toBe("ceo");
  });
  it("rechaza un autor desconocido", () => {
    const { res, passed } = run("POST", "hacker");
    expect(passed).toBe(false);
    expect(res.code).toBe(400);
  });
});
