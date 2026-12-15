/** Mirrors the API's password rules so problems show before submitting. */
export function passwordProblems(password: string): string | null {
  if (password.length < 8) return "Use at least 8 characters";
  if (password.length > 72) return "Use at most 72 characters";
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) return "Use upper- and lowercase letters and a number";
  return null;
}
