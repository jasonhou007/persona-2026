import { INTERLUDES, QUESTION_COUNT, QUESTIONS } from './content/questions';
import { assess, isCompleteAnswers } from './core/assessment';
import { clearProgress, clearResult, loadProgress, loadResult, saveProgress, saveResult, type StorageLike } from './core/storage';
import type { Assessment, Progress, StoredResult } from './core/types';
import { QR_MATRIX } from './generated/qr';
import { renderCardDataUrl } from './share/card-render';
import { copyText, downloadDataUrl, shareCard } from './share/share';
import { buildShareText, resolveShareUrl } from './share/text';
import { showToast } from './ui/toast';
import { homeView } from './ui/views/home';
import { interludeView } from './ui/views/interlude';
import { cardModalView, textModalView } from './ui/views/modal';
import { quizView } from './ui/views/quiz';
import { resultView } from './ui/views/result';

export interface AppDeps {
  storage: StorageLike | null;
  publicUrl: string | null;
  canShare: boolean;
  inWeChat: boolean;
}

type Screen =
  | { name: 'home' }
  | { name: 'quiz'; index: number }
  | { name: 'interlude'; afterQuestion: 5 | 10 }
  | { name: 'result'; assessment: Assessment };

interface State {
  screen: Screen;
  answers: (number | undefined)[];
  savedResult: StoredResult | null;
  progress: Progress | null;
  storageOk: boolean;
}

type Modal = { kind: 'card'; dataUrl: string; title: string } | { kind: 'text'; text: string } | null;

/** 整个应用唯一的副作用入口：状态机 + 事件委托。 */
export function mountApp(root: HTMLElement, deps: AppDeps): void {
  const savedResult = loadResult(deps.storage);
  const progress = loadProgress(deps.storage);
  const answers = new Array<number | undefined>(QUESTION_COUNT).fill(undefined);
  if (progress) progress.answers.forEach((a, i) => (answers[i] = a));

  const state: State = {
    screen: { name: 'home' },
    answers,
    savedResult,
    progress,
    storageOk: deps.storage !== null,
  };
  let modal: Modal = null;
  let lastFocus: HTMLElement | null = null;

  root.innerHTML = '';
  const screens = document.createElement('div');
  screens.className = 'app-screens';
  const modalRoot = document.createElement('div');
  modalRoot.className = 'modal-root';
  root.append(screens, modalRoot);

  const shareUrl = () => resolveShareUrl(deps.publicUrl, typeof location !== 'undefined' ? location : undefined);
  const currentAssessment = (): Assessment | null => {
    if (state.screen.name === 'result') return state.screen.assessment;
    return state.savedResult ? assess(state.savedResult.answers) : null;
  };

  function render(): void {
    switch (state.screen.name) {
      case 'home':
        screens.innerHTML = homeView({ hasResult: state.savedResult !== null, progressIndex: state.progress?.index ?? null });
        break;
      case 'quiz':
        screens.innerHTML = quizView({
          question: QUESTIONS[state.screen.index],
          index: state.screen.index,
          total: QUESTION_COUNT,
          selected: state.answers[state.screen.index],
        });
        break;
      case 'interlude': {
        const after = state.screen.afterQuestion;
        const interlude = INTERLUDES.find((x) => x.afterQuestion === after);
        screens.innerHTML = interlude ? interludeView(interlude) : '';
        break;
      }
      case 'result':
        screens.innerHTML = resultView({ assessment: state.screen.assessment, storageOk: state.storageOk, canShare: deps.canShare });
        break;
    }
  }

  function go(screen: Screen): void {
    state.screen = screen;
    render();
    window.scrollTo(0, 0);
    const focusTarget = screens.querySelector<HTMLElement>('.question, .persona-title, [data-action="continue"]');
    focusTarget?.focus({ preventScroll: true });
  }

  function persistProgress(index: number): void {
    if (index <= 0) {
      clearProgress(deps.storage);
      state.progress = null;
      return;
    }
    const next: Progress = { v: 1, index, answers: state.answers.slice(0, index) as number[] };
    state.progress = next;
    if (!saveProgress(deps.storage, next)) state.storageOk = false;
  }

  function startQuiz(): void {
    state.answers.fill(undefined);
    clearResult(deps.storage);
    clearProgress(deps.storage);
    state.savedResult = null;
    state.progress = null;
    go({ name: 'quiz', index: 0 });
  }

  function chooseOption(option: number): void {
    if (state.screen.name !== 'quiz') return;
    const index = state.screen.index;
    const question = QUESTIONS[index];
    if (!question || option < 0 || option >= question.options.length) return;
    state.answers[index] = option;
    const next = index + 1;
    if (next >= QUESTION_COUNT) {
      complete();
      return;
    }
    persistProgress(next);
    const interlude = INTERLUDES.find((x) => x.afterQuestion === next);
    go(interlude ? { name: 'interlude', afterQuestion: interlude.afterQuestion } : { name: 'quiz', index: next });
  }

  function complete(): void {
    const completeAnswers = state.answers.slice();
    if (!isCompleteAnswers(completeAnswers)) return;
    const ok = saveResult(deps.storage, completeAnswers);
    clearProgress(deps.storage);
    state.progress = null;
    if (!ok) state.storageOk = false;
    state.savedResult = loadResult(deps.storage) ?? { v: 1, answers: completeAnswers, completedAt: new Date().toISOString() };
    go({ name: 'result', assessment: assess(completeAnswers) });
  }

  function renderModal(): void {
    if (modal === null) {
      modalRoot.innerHTML = '';
      return;
    }
    modalRoot.innerHTML =
      modal.kind === 'card'
        ? cardModalView(modal.dataUrl, { title: modal.title, inWeChat: deps.inWeChat, canDownload: true })
        : textModalView(modal.text);
  }

  function focusModal(): void {
    lastFocus = document.activeElement as HTMLElement | null;
    modalRoot.querySelector<HTMLElement>('[data-action="close-modal"]')?.focus();
  }

  function openModal(next: Modal): void {
    modal = next;
    renderModal();
    focusModal();
  }

  function closeModal(): void {
    modal = null;
    renderModal();
    lastFocus?.focus?.({ preventScroll: true });
  }

  function trapFocus(event: KeyboardEvent): void {
    const focusables = modalRoot.querySelectorAll<HTMLElement>('button, [href], textarea, [tabindex]:not([tabindex="-1"])');
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function tryRenderCard(a: Assessment): string | null {
    try {
      return renderCardDataUrl(a, { publicUrl: deps.publicUrl, qr: QR_MATRIX });
    } catch {
      return null;
    }
  }

  async function doCopy(): Promise<void> {
    const a = currentAssessment();
    if (!a) return;
    const text = buildShareText(a, { url: shareUrl() });
    const result = await copyText(text);
    if (result === 'failed') {
      openModal({ kind: 'text', text });
      return;
    }
    showToast(root, '已复制，去粘贴给朋友吧');
  }

  async function doShare(): Promise<void> {
    const a = currentAssessment();
    if (!a) return;
    const text = buildShareText(a, { url: shareUrl() });
    const dataUrl = tryRenderCard(a);
    const result = await shareCard(dataUrl, text, '2026 人设鉴定所');
    if (result === 'failed') {
      const copied = await copyText(text);
      showToast(root, copied === 'failed' ? '当前浏览器不支持分享，请截图或复制文字' : '已复制文字结果，可直接粘贴分享');
    }
  }

  function doDownload(): void {
    if (modal?.kind !== 'card') return;
    const a = currentAssessment();
    const filename = `2026年度人设鉴定书-${a?.serial ?? ''}.jpg`;
    if (!downloadDataUrl(modal.dataUrl, filename)) showToast(root, '无法自动保存，请长按图片保存');
    else if (deps.inWeChat) showToast(root, '如未开始下载，请长按图片保存');
  }

  root.addEventListener('click', (event) => {
    const target = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-action]');
    if (!target || !root.contains(target)) return;
    const action = target.dataset.action;
    switch (action) {
      case 'start':
      case 'retake':
        startQuiz();
        break;
      case 'resume':
        if (state.progress) go({ name: 'quiz', index: state.progress.index });
        break;
      case 'view-result':
        if (state.savedResult) go({ name: 'result', assessment: assess(state.savedResult.answers) });
        break;
      case 'option':
        chooseOption(Number(target.dataset.index));
        break;
      case 'back':
        if (state.screen.name === 'quiz' && state.screen.index > 0) go({ name: 'quiz', index: state.screen.index - 1 });
        break;
      case 'home':
        go({ name: 'home' });
        break;
      case 'continue':
        if (state.screen.name === 'interlude') go({ name: 'quiz', index: state.screen.afterQuestion });
        break;
      case 'card': {
        const a = currentAssessment();
        if (!a) break;
        const dataUrl = tryRenderCard(a);
        if (dataUrl) openModal({ kind: 'card', dataUrl, title: a.persona.title });
        else showToast(root, '当前浏览器无法生成图片，可用「复制结果」分享');
        break;
      }
      case 'copy':
        void doCopy();
        break;
      case 'share':
        void doShare();
        break;
      case 'download':
        doDownload();
        break;
      case 'close-modal':
        closeModal();
        break;
    }
  });

  document.addEventListener('keydown', (event) => {
    if (modal !== null) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeModal();
      } else if (event.key === 'Tab') {
        trapFocus(event);
      }
      return;
    }
    if (state.screen.name === 'quiz' && !event.metaKey && !event.ctrlKey && !event.altKey) {
      const n = Number(event.key);
      if (n >= 1 && n <= 4) {
        event.preventDefault();
        chooseOption(n - 1);
      }
    }
  });

  render();
}
