import { NextFunction, Request, Response } from 'express'
import { DomainError, DomainErrorCode } from '../domain/errors'

const STATUS_BY_CODE: Record<DomainErrorCode, number> = {
  forbidden: 403,
  validation_error: 422,
  not_found: 404,
  invalid_transition: 409,
  file_too_large: 413,
  unsupported_type: 415,
  email_taken: 409,
  invalid_credentials: 401,
  unauthorized: 401,
}

export function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next)
  }
}

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({ error: 'not_found', message: 'Rota não encontrada' })
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof DomainError) {
    return res.status(STATUS_BY_CODE[err.code]).json({ error: err.code, message: err.message })
  }
  if (isRecord(err) && err.name === 'MulterError' && typeof err.message === 'string') {
    return res.status(422).json({ error: 'validation_error', message: err.message })
  }
  if (isRecord(err) && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'bad_request', message: 'JSON inválido' })
  }
  console.log('erro inesperado', err)
  res.status(500).json({ error: 'internal_error', message: 'Erro interno' })
}
