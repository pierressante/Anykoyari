import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular/lazy';
import { UiService } from '../../services/ui.service';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule],
  template: `
    <ion-header>
      <ion-toolbar class="ak-toolbar">
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/home"></ion-back-button>
        </ion-buttons>
        <ion-title class="ak-heading" style="color: #e07c54;">Contact Us</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div style="max-width: 720px; margin: 0 auto;">
        <ion-card style="border-radius: 18px; background: #fdf3f4; box-shadow: none; border: 1px solid rgba(194,164,221,0.35);">
          <ion-card-content>
            <h2 style="margin: 0 0 6px; font-weight: 800; color: #1c0533;">Have a custom idea?</h2>
            <p style="margin: 0; color: #555;">Send us a message about custom clay figurines, crochet gifts, or order inquiries.</p>
          </ion-card-content>
        </ion-card>

        <ion-item fill="outline" style="margin: 14px 0 10px; --border-radius: 12px;">
          <ion-label position="stacked">Your Name *</ion-label>
          <ion-input [(ngModel)]="name"></ion-input>
        </ion-item>
        <ion-item fill="outline" style="margin-bottom: 10px; --border-radius: 12px;">
          <ion-label position="stacked">Email *</ion-label>
          <ion-input type="email" [(ngModel)]="email"></ion-input>
        </ion-item>
        <ion-item fill="outline" style="margin-bottom: 14px; --border-radius: 12px;">
          <ion-label position="stacked">Message *</ion-label>
          <ion-textarea [(ngModel)]="message" rows="4"></ion-textarea>
        </ion-item>

        <ion-button expand="block" shape="round" color="primary" (click)="send()">
          Send Message
        </ion-button>
      </div>
    </ion-content>
  `,
})
export class ContactPage {
  name = '';
  email = '';
  message = '';

  constructor(private ui: UiService) {}

  async send(): Promise<void> {
    if (!this.name.trim() || !this.email.trim() || !this.message.trim()) {
      await this.ui.showToast('Please complete all fields.', 'warning');
      return;
    }
    this.name = '';
    this.email = '';
    this.message = '';
    await this.ui.showToast('Message sent! We will reply soon.', 'success');
  }
}
