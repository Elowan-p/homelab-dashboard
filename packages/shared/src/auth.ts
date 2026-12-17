export interface LoginRequestDto {
  username: string;
  password: string;
}

export interface LoginResponseDto {
  accessToken: string;
  expiresIn: number;
  username: string;
}

export interface CurrentUserDto {
  username: string;
}
