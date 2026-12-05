// Maps an ApiError to { fieldErrors, formError } for the auth forms.
// 422 → Laravel validation errors ({ field: [messages] }), shown next to the fields.
export function getFormErrors(error) {
  if (error?.status === 422 && error.data?.errors) {
    return { fieldErrors: error.data.errors, formError: '' };
  }

  if (error?.status === 429) {
    return {
      fieldErrors: {},
      formError: 'Too many attempts. Please wait a minute and try again.',
    };
  }

  if (error?.status === 403 && error.data?.message) {
    return { fieldErrors: {}, formError: error.data.message };
  }

  return { fieldErrors: {}, formError: 'Something went wrong. Please try again.' };
}

// First message for a field, or undefined.
export function firstError(fieldErrors, field) {
  return fieldErrors[field]?.[0];
}
