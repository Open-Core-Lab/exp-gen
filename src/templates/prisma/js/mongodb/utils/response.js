export const successResponse = (data, message = "Success") => ({
  status: 200,
  success: true,
  message,
  data,
});

export const errorResponse = (error, message = "Error") => ({
  status: error?.status || 500,
  success: false,
  message,
  error: error?.message || message,
});

export const getDatabaseErrorStatus = (error) => {
  if (error?.code === "P2002") return 409;
  if (error?.code === "P2023" || error?.code === "P2025") return 404;
  return error?.status || 500;
};
