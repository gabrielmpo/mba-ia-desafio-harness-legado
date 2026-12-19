export type DomainErrorCode =
  | 'forbidden'
  | 'validation_error'
  | 'not_found'
  | 'invalid_transition'
  | 'file_too_large'
  | 'unsupported_type'
  | 'email_taken'
  | 'invalid_credentials'
  | 'unauthorized'

export class DomainError extends Error {
  constructor(
    public readonly code: DomainErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'DomainError'
  }
}
