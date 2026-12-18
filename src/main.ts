import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/animations.css';
import { mountApp } from './app';
import { PUBLIC_URL } from './config';
import { detectStorage } from './core/storage';
import { canUseWebShare, isInWeChat } from './share/share';

const root = document.getElementById('app');
if (root) {
  mountApp(root, {
    storage: detectStorage(),
    publicUrl: PUBLIC_URL,
    canShare: canUseWebShare(),
    inWeChat: isInWeChat(),
  });
}
