import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { GoogleSignInComponent } from './core/google-sign-in.component';

@Component({
  selector: 'app-root',
  imports: [CommonModule, RouterOutlet, GoogleSignInComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  readonly auth = inject(AuthService);
}
