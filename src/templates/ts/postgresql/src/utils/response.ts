export interface ErrorLike {
  status?: number;
  message?: string;
}

export const successResponse = (data: unknown = {}, message = "Success") => ({
  status: 200,
  success: true,
  message,
  data,
});

export const errorResponse = (
  error: ErrorLike | unknown = {},
  message = "Error"
) => {
  const errorObject =
    typeof error === "object" && error !== null
      ? (error as ErrorLike)
      : {};
  return {
    status: errorObject.status || 500,
    success: false,
    message,
    error: errorObject.message || message,
  };
};
