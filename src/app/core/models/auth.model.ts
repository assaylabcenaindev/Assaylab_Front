export interface LoginRequest {
  email: string;
  password: string;
}

export interface User {
  id: number;
  nombre: string;
  apellido: string;
  correo: string;
  fechaCreacion: Date;
  estaActivo: boolean;
  roles?: string[];
}
