// Standardised success response shape
export class ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T | null;

  constructor(message: string, data: T | null = null) {
    this.success = true;
    this.message = message;
    this.data = data;
  }

  static ok<T>(message: string, data?: T): ApiResponse<T> {
    return new ApiResponse<T>(message, data ?? null);
  }
}
