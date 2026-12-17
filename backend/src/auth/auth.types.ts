// Le dashboard n'a qu'un compte, défini par AUTH_USERNAME / AUTH_PASSWORD_HASH
export interface User {
  username: string;
}

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: User;
    // refreshToken: false dans auth.module.ts : issue() ne renvoie que le jeton d'accès
    refreshTokens: false;
  }
}
