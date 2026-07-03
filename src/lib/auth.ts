export function setAuthToken(token: string, remember: boolean = false) {
  localStorage.setItem('auth_token', token)
  if (remember) {
    localStorage.setItem('remember_me', 'true')
    document.cookie = `auth_token=${token}; path=/; max-age=${60 * 60 * 24 * 30}`
  } else {
    localStorage.removeItem('remember_me')
    document.cookie = `auth_token=${token}; path=/; max-age=${60 * 60 * 24}`
  }
}

export function getAuthToken(): string | null {
  return localStorage.getItem('auth_token')
}

export function removeAuthToken() {
  localStorage.removeItem('auth_token')
  localStorage.removeItem('remember_me')
  document.cookie = 'auth_token=; path=/; max-age=0'
}

export function isAuthenticated(): boolean {
  return !!getAuthToken()
}
