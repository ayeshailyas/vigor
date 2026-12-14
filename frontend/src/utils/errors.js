// What to tell someone when saving fails. The API's own messages are written to be shown.
export function errorMessage(failure) {
  return failure.status || failure.isInvalid ? failure.message : "Couldn't reach the server. Try again in a moment.";
}
