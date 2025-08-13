declare module 'input' {
  export function text(message: string): Promise<string>;
  export function password(message: string): Promise<string>;
}