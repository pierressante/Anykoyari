import { Injectable } from '@angular/core';
import { BehaviorSubject, firstValueFrom } from 'rxjs';
import { User } from '../models/anykoyari.models';
import { ApiService } from './api.service';

const STORAGE_KEY = 'anykoyari_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private userSubject = new BehaviorSubject<User | null>(this.readStoredUser());
  readonly user$ = this.userSubject.asObservable();

  constructor(private api: ApiService) {}

  get currentUser(): User | null {
    return this.userSubject.value;
  }

  get isLoggedIn(): boolean {
    return !!this.userSubject.value;
  }

  private readStoredUser(): User | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  setUser(user: User | null): void {
    this.userSubject.next(user);
    if (user) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  async lookupUser(email: string): Promise<User | null> {
    try {
      return await firstValueFrom(this.api.get<User>(`/auth/user/${encodeURIComponent(email.trim().toLowerCase())}`));
    } catch {
      return null;
    }
  }

  async login(email: string, name?: string): Promise<User> {
    const user = await firstValueFrom(
      this.api.post<User>('/auth/login', {
        email: email.trim().toLowerCase(),
        name: name?.trim() || '',
      })
    );
    this.setUser(user);
    return user;
  }

  async updateProfile(userId: number, name: string): Promise<User> {
    const user = await firstValueFrom(
      this.api.put<User>(`/auth/profile/${userId}`, { name: name.trim() })
    );
    this.setUser(user);
    return user;
  }

  logout(): void {
    this.setUser(null);
  }
}
