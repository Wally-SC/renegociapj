/** Cabecalho com a marca, o CNPJ da sessao e a saida. */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';
import { CnpjPipe } from '../pipes/cnpj.pipe';

@Component({
  selector: 'app-topo',
  imports: [RouterLink, CnpjPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="topo">
      <div class="topo__interno">
        <a class="marca" [routerLink]="auth.autenticado() ? '/contratos' : '/entrar'">
          <span>Renegocia</span><span class="marca__pj">PJ</span>
        </a>

        @if (auth.cnpj(); as cnpj) {
          <div class="topo__identificacao">
            <span class="topo__cnpj">{{ cnpj | cnpj }}</span>
            <button class="topo__sair" type="button" (click)="sair()">Sair</button>
          </div>
        }
      </div>
    </div>
  `,
})
export class Topo {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected sair(): void {
    this.auth.sair();
    void this.router.navigate(['/entrar']);
  }
}
