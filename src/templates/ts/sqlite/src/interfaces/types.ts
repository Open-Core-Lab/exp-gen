export interface User {
  id?: number;
  name: string;
  email: string;
  password?: string;
  age?: number;
  created_at?: string;
  updated_at?: string;
}

export interface JwtUser {
  id: number;
  email: string;
}
