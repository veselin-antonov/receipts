// The account pages: login, register, verify and not-verified. Their
// endpoints send no error code yet (C17), so their failures are told apart by
// HTTP status.
export const auth = {
  forbidden: 'Сървърът отказа достъп (403). Моля опитайте по-късно.',
  wrongCredentials: 'Неправилни имейл и/или парола. Моля опитайте отново.',
  tooManyAttempts:
    'Твърде много неуспешни опити за влизане. Моля опитайте по-късно.',
  unknownError: 'Неизвестна грешка от сървъра. Моля опитайте по-късно.',
  registrationRejected: 'Възникна грешка при регистрацията',
  registrationFailed:
    'Възникна грешка при регистрацията. Моля опитайте отново.',
};
