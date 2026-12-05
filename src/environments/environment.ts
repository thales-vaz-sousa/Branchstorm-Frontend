export interface AppEnvironment {
  readonly production: boolean;
  readonly appName: string;
  readonly apiUrl: string;
  readonly docsUrl: string;
  readonly useMocks: boolean;
  /** OAuth Client ID (Web) do Google Cloud. Vazio desliga o login com Google. É público, não é segredo. */
  readonly googleClientId: string;
}

export const environment: AppEnvironment = {
  production: true,
  appName: 'Branchstorm',
  apiUrl: 'https://branchstorm.onrender.com',
  docsUrl: 'https://docs.branchstorm.tech',
  // Temporário: até o gateway sair do spin-down, o site usa o mock no navegador
  // (faixa "Modo demonstração" fica visível). Voltar para false quando o
  // back-end estiver no ar em https://api.branchstorm.tech.
  useMocks: true,
  googleClientId: '665259068496-f184nqk67gio263l7jvdjre387fpqc4h.apps.googleusercontent.com',
};
