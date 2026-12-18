import { Injectable } from '@angular/core';
import { ModalController, ToastController } from '@ionic/angular/lazy';
import { LoginModalComponent } from '../components/login-modal/login-modal.component';

@Injectable({ providedIn: 'root' })
export class UiService {
  constructor(
    private toastCtrl: ToastController,
    private modalCtrl: ModalController
  ) {}

  async showToast(message: string, color: 'primary' | 'success' | 'warning' | 'danger' = 'primary'): Promise<void> {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2400,
      position: 'bottom',
      color,
    });
    await toast.present();
  }

  async promptLogin(): Promise<boolean> {
    const modal = await this.modalCtrl.create({
      component: LoginModalComponent,
      breakpoints: [0, 0.65, 0.9],
      initialBreakpoint: 0.65,
    });
    await modal.present();
    const { data } = await modal.onWillDismiss();
    return Boolean(data);
  }
}
