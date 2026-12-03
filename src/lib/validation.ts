const PROFILE_NAME_MAX_LENGTH = 12

export const normalizeProfileName = (profileName: string) => profileName.trim()

export const getProfileNameRequirements = (profileName: string) => {
  const normalizedName = normalizeProfileName(profileName)

  return {
    required: normalizedName.length > 0,
    maxLength: Array.from(normalizedName).length <= PROFILE_NAME_MAX_LENGTH,
  }
}

export const getRegistrationPasswordRequirements = (password: string) => ({
  minLength: Array.from(password).length >= 8,
  uppercase: /[A-Z]/.test(password),
  lowercase: /[a-z]/.test(password),
  number: /[0-9]/.test(password),
  maxLength: Array.from(password).length <= 72,
})

export const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)

export const passwordsMatch = (password: string, confirmation: string) =>
  password === confirmation
