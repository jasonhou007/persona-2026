import { describe, expect, it } from 'vitest';
import { QUESTIONS } from '../src/content/questions';
import { PERSONAS } from '../src/content/personas';
import { assess } from '../src/core/assessment';
import { bitsFromIndex, strategyAnswers } from '../test-utils/persona-strategies';
import { homeView } from '../src/ui/views/home';
import { quizView } from '../src/ui/views/quiz';
import { interludeView } from '../src/ui/views/interlude';
import { resultView } from '../src/ui/views/result';
import { cardModalView, textModalView } from '../src/ui/views/modal';
import { escapeHtml } from '../src/ui/dom';

describe('homeView', () => {
  it('shows brand, tagline, start button and the privacy line when empty', () => {
    const html = homeView({ hasResult: false, progressIndex: null });
    expect(html).toContain('<h1');
    expect(html).toContain('2026 人设鉴定所');
    expect(html).toContain('15 道题 · 1 分钟 · 测你的 2026 年度人设');
    expect(html).toContain('data-action="start"');
    expect(html).toContain('不收集任何个人信息');
    expect(html).not.toContain('data-action="view-result"');
    expect(html).not.toContain('data-action="resume"');
  });
  it('offers view-result and retake when a result exists, plus resume when in progress', () => {
    const html = homeView({ hasResult: true, progressIndex: 6 });
    expect(html).toContain('data-action="view-result"');
    expect(html).toContain('data-action="retake"');
    expect(html).toContain('data-action="resume"');
    expect(html).toContain('第 7 题'); // progressIndex 是下一题的 0 起下标
    expect(html).not.toContain('data-action="start"');
  });
});

describe('quizView', () => {
  it('renders the question, 4 options, progress and back', () => {
    const html = quizView({ question: QUESTIONS[7], index: 7, total: 15, selected: undefined });
    expect(html).toContain('第 8 题 / 共 15 题');
    expect(html).toContain(QUESTIONS[7].text);
    expect((html.match(/data-action="option"/g) ?? []).length).toBe(4);
    expect(html).toContain('甲');
    expect(html).toContain('乙');
    expect(html).toContain('丙');
    expect(html).toContain('丁');
    expect(html).toContain('data-action="back"');
    expect((html.match(/aria-pressed="false"/g) ?? []).length).toBe(4);
    expect(html).toContain('tabindex="-1"');
  });
  it('marks the previously selected option with aria-pressed', () => {
    const html = quizView({ question: QUESTIONS[2], index: 2, total: 15, selected: 1 });
    expect(html).toContain('aria-pressed="true"');
    expect((html.match(/aria-pressed="false"/g) ?? []).length).toBe(3);
  });
  it('uses home instead of back on the first question', () => {
    const html = quizView({ question: QUESTIONS[0], index: 0, total: 15, selected: undefined });
    expect(html).toContain('data-action="home"');
    expect(html).not.toContain('data-action="back"');
  });
  it('sets the progress bar from the question index', () => {
    const html = quizView({ question: QUESTIONS[9], index: 9, total: 15, selected: undefined });
    expect(html).toContain('style="--progress:66%"');
  });
});

describe('interludeView', () => {
  it('renders the step, the interlude text and a continue button', () => {
    const html = interludeView({ afterQuestion: 5, text: '初步判断，你不是机器人。' });
    expect(html).toContain('初步判断，你不是机器人');
    expect(html).toContain('鉴定进度 1/3');
    expect(html).toContain('data-action="continue"');
    expect(interludeView({ afterQuestion: 10, text: '人设轮廓已经出现' })).toContain('鉴定进度 2/3');
  });
});

describe('resultView', () => {
  const a = assess(strategyAnswers(bitsFromIndex(13)));
  const html = resultView({ assessment: a, storageOk: true, canShare: true });
  it('shows title, verdict, manual, prophecy, best match, serial and the stamp', () => {
    expect(html).toContain('data-test="persona-title"');
    expect(html.replace('<br class="title-br">', '')).toContain(a.persona.title); // 长称号带窄屏断点
    expect(html).toContain(a.persona.verdict);
    for (const m of a.persona.manual) expect(html).toContain(m);
    expect(html).toContain(a.persona.prophecy);
    expect(html).toContain(PERSONAS[15 - a.persona.index].title);
    expect(html).toContain('data-test="serial"');
    expect(html).toContain(a.serial);
    expect(html).toContain('data-test="stamp"');
    expect(html).toContain('data-test="score-grind"');
    expect(html).toContain('年度人设鉴定书');
  });
  it('offers retake, home, card, copy and (when supported) share', () => {
    for (const action of ['retake', 'home', 'card', 'copy', 'share']) expect(html).toContain(`data-action="${action}"`);
  });
  it('hides share when unsupported and warns when storage is unavailable', () => {
    const html2 = resultView({ assessment: a, storageOk: false, canShare: false });
    expect(html2).not.toContain('data-action="share"');
    expect(html2).toContain('无法保存在本机');
    expect(html).not.toContain('无法保存在本机');
  });
  it('every one of the 16 personas renders with a non-empty title and serial', () => {
    for (let i = 0; i < 16; i++) {
      const r = resultView({ assessment: assess(strategyAnswers(bitsFromIndex(i))), storageOk: true, canShare: false }).replace('<br class="title-br">', '');
      expect(r).toContain(`data-test="persona-title">${PERSONAS[i].title}<`);
      expect(r).toMatch(/data-test="serial">RS-2026-[0-9A-F]{4}</);
      expect(r).toContain(PERSONAS[15 - i].title);
    }
  });
  it('inserts a narrow-screen-only <br class="title-br"> at the semantic break of long titles', () => {
    const long = resultView({ assessment: assess(strategyAnswers(bitsFromIndex(15))), storageOk: true, canShare: false });
    expect(long).toContain('<h1 class="persona-title" id="persona-title" tabindex="-1" data-test="persona-title">六边形<br class="title-br">玄学卷王</h1>');
    const dotted = resultView({ assessment: assess(strategyAnswers(bitsFromIndex(13))), storageOk: true, canShare: false });
    expect(dotted).toContain('赛博卷王·<br class="title-br">开光版');
    const short = resultView({ assessment: assess(strategyAnswers(bitsFromIndex(5))), storageOk: true, canShare: false });
    expect(short).toContain('data-test="persona-title">赛博锦鲤</h1>');
    expect(short).not.toContain('title-br');
  });
});

describe('modal views', () => {
  it('cardModalView shows the image, a long-press hint, a WeChat hint when needed, download and close', () => {
    const html = cardModalView('data:image/jpeg;base64,AAAA', { title: '赛博锦鲤', inWeChat: true, canDownload: true });
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('src="data:image/jpeg;base64,AAAA"');
    expect(html).toContain('alt="2026 年度人设鉴定书：赛博锦鲤"');
    expect(html).toContain('长按');
    expect(html).toContain('在浏览器打开');
    expect(html).toContain('data-action="download"');
    expect(html).toContain('data-action="close-modal"');
    const plain = cardModalView('data:image/jpeg;base64,AAAA', { title: '赛博锦鲤', inWeChat: false, canDownload: false });
    expect(plain).not.toContain('在浏览器打开');
    expect(plain).not.toContain('data-action="download"');
  });
  it('textModalView shows selectable text and a close button', () => {
    const html = textModalView('RS-2026-1234\nhello & <x>');
    expect(html).toContain('role="dialog"');
    expect(html).toContain('readonly');
    expect(html).toContain('hello &amp; &lt;x&gt;');
    expect(html).toContain('data-action="close-modal"');
  });
});

describe('escapeHtml', () => {
  it('escapes the five special characters', () => {
    expect(escapeHtml(`<a href="x" title='y'>&</a>`)).toBe('&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;');
  });
});
