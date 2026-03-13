import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

type HttpError = Error & { status?: number };

export function errorHandler(error: HttpError, _request: Request, response: Response, _next: NextFunction) {
  if (error instanceof ZodError) {
    return response.status(400).json({
      message: "Validation failed.",
      errors: error.flatten()
    });
  }

  if (error.status) {
    return response.status(error.status).json({ message: error.message });
  }

  console.error(error);
  return response.status(500).json({ message: "Internal server error." });
}

export function createHttpError(status: number, message: string) {
  const error = new Error(message) as HttpError;
  error.status = status;
  return error;
}