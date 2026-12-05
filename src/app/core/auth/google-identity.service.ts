import { Injectable } from '@angular/core';
import { environment } from '@env/environment';

const GSI_SRC = 'https://accounts.google.com/gsi/client';

interface GoogleCredentialResponse {
  readonly credential: string;
}

interface GoogleAccountsId {
  initialize(config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    ux_mode?: 'popup' | 'redirect';
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
  }): void;
  renderButton(parent: HTMLElement, options: Record<string, string | number>): void;
  disableAutoSelect(): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleAccountsId } };
  }
}

/** Google Identity Services: carrega o script e desenha o botão "Fazer login com o Google". */
@Injectable({ providedIn: 'root' })
export class GoogleIdentityService {
  private scriptPromise: Promise<GoogleAccountsId> | null = null;

  async renderButton(
    host: HTMLElement,
    onCredential: (credential: string) => void,
    locale: string,
  ): Promise<void> {
    const accountsId = await this.load();

    accountsId.initialize({
      client_id: environment.googleClientId,
      callback: (response) => onCredential(response.credential),
      ux_mode: 'popup',
      cancel_on_tap_outside: true,
    });

    host.replaceChildren();
    accountsId.renderButton(host, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'signin_with',
      shape: 'rectangular',
      logo_alignment: 'left',
      width: Math.min(host.clientWidth || 380, 400),
      locale,
    });
  }

  private load(): Promise<GoogleAccountsId> {
    if (window.google?.accounts?.id) {
      return Promise.resolve(window.google.accounts.id);
    }

    this.scriptPromise ??= new Promise<GoogleAccountsId>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = GSI_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () =>
        window.google?.accounts?.id
          ? resolve(window.google.accounts.id)
          : reject(new Error('Google Identity Services indisponível.'));
      script.onerror = () => {
        this.scriptPromise = null;
        reject(new Error('Não foi possível carregar o login do Google.'));
      };
      document.head.appendChild(script);
    });

    return this.scriptPromise;
  }
}
