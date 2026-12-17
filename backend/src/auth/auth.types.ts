/** Utilisateur authentifié, injecté dans les routes par `@CurrentUser()`. */
export interface User {
  username: string;
}

/**
 * Augmentation de module : indique à `@nestjs/authentication` le type de
 * l'utilisateur, et qu'aucun jeton de rafraîchissement n'est émis.
 */
declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: User;
    refreshTokens: false;
  }
}
