export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public errors?: string[] | undefined,
  ) {
    super(message);
    this.name = "AppError";
  }
}
