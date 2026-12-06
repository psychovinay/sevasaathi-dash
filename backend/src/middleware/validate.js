import { AppError } from "../utils/AppError.js";

// Validates req.body (or req.query) against a zod schema; on failure answers 422 with
// per-field messages in the standard error envelope. On success the parsed value
// (trimmed, normalised, defaults applied) replaces the raw input.
export const validate = (schema, source = "body") => (req, _res, next) => {
  const result = schema.safeParse(req[source] ?? {});
  if (!result.success) {
    const details = result.error.issues.map((i) => ({
      field: i.path.join("."),
      message: /received undefined/.test(i.message) ? "This field is required" : i.message,
    }));
    return next(new AppError(details[0]?.message || "Validation failed", 422, details));
  }
  if (source === "query") req.validatedQuery = result.data;
  else req[source] = result.data;
  next();
};
