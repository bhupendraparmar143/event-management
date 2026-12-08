export const extractApiErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (!error) return fallback;
  const responseData = error.response?.data;
  if (responseData?.message) {
    return responseData.message;
  }
  if (error.message === 'Network Error') {
    return 'Unable to connect to the server. Please check your connection.';
  }
  return error.message || fallback;
};

export const extractFieldErrors = (error) => {
  const list = error?.response?.data?.errors;
  if (!Array.isArray(list)) return {};
  return list.reduce((acc, item) => {
    if (item?.field && item?.message) {
      acc[item.field] = item.message;
    }
    return acc;
  }, {});
};
