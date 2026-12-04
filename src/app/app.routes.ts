import { Routes } from '@angular/router';
import { ChatPageComponent } from './features/chat/chat-page/chat-page';
import { ProvidersPageComponent } from './features/providers/providers-page/providers-page';

export const routes: Routes = [
  { path: '', component: ChatPageComponent },
  { path: 'providers', component: ProvidersPageComponent },
  { path: '**', redirectTo: '' }
];
