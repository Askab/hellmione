// Mirrors the backend rule: Password::min(8)->mixedCase()->numbers()->symbols()
export const PASSWORD_REQUIREMENTS = [
  { id: 'length', label: 'At least 8 characters', test: (value) => value.length >= 8 },
  { id: 'upper', label: 'Contains an uppercase letter (A–Z)', test: (value) => /[A-Z]/.test(value) },
  { id: 'lower', label: 'Contains a lowercase letter (a–z)', test: (value) => /[a-z]/.test(value) },
  { id: 'number', label: 'Contains a number (0–9)', test: (value) => /[0-9]/.test(value) },
  {
    id: 'symbol',
    label: 'Contains a special character (e.g. !@#$%^&*)',
    test: (value) => /[^A-Za-z0-9]/.test(value),
  },
];

export const STRENGTH_LABELS = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong', 'Very strong'];

export function checkRequirements(value) {
  return PASSWORD_REQUIREMENTS.map((requirement) => ({
    ...requirement,
    met: requirement.test(value),
  }));
}

// 0–5: number of met requirements, +1 bonus for 12+ characters (capped at 5).
// "Strong" (4) and above means every requirement is met.
export function passwordStrength(value) {
  if (!value) return 0;

  const met = checkRequirements(value).filter((requirement) => requirement.met).length;
  if (met < PASSWORD_REQUIREMENTS.length) return Math.min(met, 3);

  return value.length >= 12 ? 5 : 4;
}

export function meetsAllRequirements(value) {
  return checkRequirements(value).every((requirement) => requirement.met);
}
