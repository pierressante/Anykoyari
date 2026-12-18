import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';

@Component({
  selector: 'app-our-story',
  standalone: true,
  imports: [CommonModule, RouterModule, IonicModule],
  template: `
    <ion-header>
      <ion-toolbar class="ak-toolbar">
        <ion-buttons slot="start">
          <ion-back-button defaultHref="/tabs/home"></ion-back-button>
        </ion-buttons>
        <ion-title class="ak-heading" style="color: #e07c54;">Our Story</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div style="max-width: 720px; margin: 0 auto;">
        <div class="story-hero">
          <span class="ak-pill-badge">Handmade in the Philippines</span>
          <h1 class="ak-heading" style="color: #e07c54; margin: 12px 0 8px;">Anykoyari by j</h1>
          <p style="color: #555; line-height: 1.7;">
            Every figurine and crochet piece is crafted slowly by hand in small batches—bringing warmth,
            personality, and a little bit of whimsy into everyday spaces.
          </p>
        </div>

        <ion-card style="border-radius: 18px; margin: 16px 0;">
          <ion-card-header>
            <ion-card-title>Why Small-Batch Matters</ion-card-title>
          </ion-card-header>
          <ion-card-content style="line-height: 1.65; color: #444;">
            <p>
              From sculpting air-dry clay details to stitching soft yarn plushies and accessories,
              no two pieces are 100% identical—each one carries its own handmade charm.
            </p>
            <p style="margin-top: 10px;">
              Many of our items are customizable so you can pick your favorite palette or add a personal note for gifts.
            </p>
          </ion-card-content>
        </ion-card>

        <ion-button routerLink="/tabs/shop" expand="block" shape="round" color="primary" style="margin-top: 16px;">
          Explore the Shop
        </ion-button>
      </div>
    </ion-content>
  `,
  styles: [`
    .story-hero {
      text-align: center;
      padding: 20px 12px;
      background: #fdf3f4;
      border-radius: 20px;
      border: 1px solid rgba(194, 164, 221, 0.35);
    }
  `],
})
export class OurStoryPage {}
