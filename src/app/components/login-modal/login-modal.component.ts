import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule, ModalController } from '@ionic/angular/lazy';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule],
  template: `
    <ion-header>
      <ion-toolbar class="ak-toolbar">
        <ion-title class="ak-heading" style="color: #e07c54;">Sign In / Join</ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="dismiss(false)">
            <ion-icon name="close-outline"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div style="text-align: center; margin: 12px 0 20px;">
        <img src="assets/images/logo.png" alt="Anykoyari" style="height: 48px; margin-bottom: 8px;" />
        <p style="color: #666; font-size: 0.92rem; margin: 0;">
          Enter your email to sign in or create your Anykoyari account.
        </p>
      </div>

      <ion-item fill="outline" style="margin-bottom: 14px; --border-radius: 12px;">
        <ion-label position="stacked">Email Address</ion-label>
        <ion-input
          type="email"
          [(ngModel)]="email"
          placeholder="you@example.com"
          (ionChange)="onEmailChange()"
        ></ion-input>
      </ion-item>

      <ion-item
        *ngIf="needsName"
        fill="outline"
        style="margin-bottom: 14px; --border-radius: 12px;"
      >
        <ion-label position="stacked">Your Name (new account)</ion-label>
        <ion-input
          type="text"
          [(ngModel)]="name"
          placeholder="e.g. Maria Clara"
        ></ion-input>
      </ion-item>

      <p *ngIf="error" style="color: #c62828; font-size: 0.88rem; margin: 4px 0 12px;">
        {{ error }}
      </p>

      <ion-button
        expand="block"
        shape="round"
        color="primary"
        [disabled]="loading"
        (click)="submit()"
        style="margin-top: 8px; height: 46px; font-weight: 700;"
      >
        {{ loading ? 'Please wait...' : (needsName ? 'Create Account & Continue' : 'Continue') }}
      </ion-button>
    </ion-content>
  `,
})
export class LoginModalComponent {
  email = '';
  name = '';
  needsName = false;
  loading = false;
  error = '';

  constructor(private modalCtrl: ModalController, private auth: AuthService) {}

  onEmailChange(): void {
    this.error = '';
  }

  async submit(): Promise<void> {
    const email = this.email.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      this.error = 'Please enter a valid email address.';
      return;
    }

    this.loading = true;
    this.error = '';
    try {
      if (!this.needsName) {
        const existing = await this.auth.lookupUser(email);
        if (existing) {
          this.auth.setUser(existing);
          await this.modalCtrl.dismiss(true);
          return;
        }
        this.needsName = true;
        this.loading = false;
        return;
      }

      if (!this.name.trim()) {
        this.error = 'Please enter your name to create an account.';
        this.loading = false;
        return;
      }

      await this.auth.login(email, this.name.trim());
      await this.modalCtrl.dismiss(true);
    } catch (err: any) {
      this.error = err?.error?.error || 'Could not sign in. Make sure the SQL backend is running.';
    } finally {
      this.loading = false;
    }
  }

  dismiss(loggedIn: boolean): void {
    this.modalCtrl.dismiss(loggedIn);
  }
}
