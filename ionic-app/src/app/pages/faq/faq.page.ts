import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular/lazy';

@Component({
  selector: 'app-faq',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule],
  template: `
    <ion-header>
      <ion-toolbar class="ak-toolbar">
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/home"></ion-back-button>
        </ion-buttons>
        <ion-title class="ak-heading" style="color: #e07c54;">FAQ</ion-title>
      </ion-toolbar>
      <ion-toolbar class="ak-toolbar">
        <ion-searchbar [(ngModel)]="query" placeholder="Search questions..."></ion-searchbar>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div style="max-width: 720px; margin: 0 auto;">
        <ion-accordion-group>
          <ion-accordion *ngFor="let f of filteredFaqs" [value]="f.q">
            <ion-item slot="header" color="light">
              <ion-label class="ion-text-wrap" style="font-weight: 700;">{{ f.q }}</ion-label>
            </ion-item>
            <div class="ion-padding" slot="content" style="color: #444; line-height: 1.6;">
              {{ f.a }}
            </div>
          </ion-accordion>
        </ion-accordion-group>
      </div>
    </ion-content>
  `,
})
export class FaqPage {
  query = '';
  faqs = [
    {
      q: 'How long does it take to make custom orders?',
      a: 'Made-to-order clay and crochet pieces typically take 3–7 business days before shipping, depending on complexity.',
    },
    {
      q: 'How should I care for air-dry clay figurines?',
      a: 'Keep them away from direct water and prolonged humidity. Dust gently with a soft dry brush or cloth.',
    },
    {
      q: 'What payment methods do you accept?',
      a: 'We accept GCash, Maya, Bank Transfer, and Cash on Delivery (COD) for eligible areas.',
    },
    {
      q: 'How can I track my order?',
      a: 'Go to the Account tab and enter your Order Reference (e.g. AKJ-...) and email in the Track an Order section.',
    },
  ];

  get filteredFaqs() {
    const q = this.query.trim().toLowerCase();
    if (!q) return this.faqs;
    return this.faqs.filter((f) => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q));
  }
}
