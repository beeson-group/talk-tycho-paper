import assert from 'node:assert/strict';
import test from 'node:test';
import { deckSettled, deckUrl, launch } from '../theme/scripts/chrome.mjs';

// the scenes of the deck, in a slide or in a frame of a slide, each with the index of its slide, whether
// its arrays are loaded, whether its clock runs, and the time of its clock
const scenes = `[...document.querySelectorAll('.reveal .slides > section')].flatMap((slide, h) => {
  const framed = [...slide.querySelectorAll('iframe')].flatMap((frame) => [...frame.contentDocument?.querySelectorAll('tycho-viewer') ?? []]);
  return [...slide.querySelectorAll('tycho-viewer'), ...framed].map((viewer) => ({ h, loaded: (viewer.state ?? null) !== null, playing: viewer.playing, time: viewer.time }));
})`;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// a viewer without kiosk or autoplay is paused until Play is clicked, and a click on stage is one more
// thing to forget. the clock of a scene thus runs from the moment its slide is shown, and only then
test('The clock of a scene runs while its slide is shown, and only then', async () => {
  const browser = await launch({ offline: true });
  try {
    const page = await browser.newPage({ width: 1920, height: 1080, motion: true });
    await page.goto(deckUrl('index.html'));
    await page.waitFor(deckSettled);
    const slides = await page.evaluate(`[...document.querySelectorAll('.reveal .slides > section')].flatMap((slide, h) => slide.matches('.viewer-slide') ? [h] : [])`);
    assert.ok(slides.length > 0, 'a slide with a scene was not found');
    for (const h of slides) {
      await page.evaluate(`Reveal.slide(${h})`);
      let here = [];
      for (let waited = 0; waited < 60000 && !(here.length && here.every((scene) => scene.loaded && scene.playing)); waited += 250) {
        await sleep(250);
        here = (await page.evaluate(scenes)).filter((scene) => scene.h === h);
      }
      assert.ok(here.length > 0, `slide ${h + 1}: a scene was not found`);
      assert.ok(here.every((scene) => scene.playing), `slide ${h + 1}: the clock of its scene is not started with the slide`);
      await sleep(500);
      const later = (await page.evaluate(scenes)).filter((scene) => scene.h === h);
      assert.ok(later.every((scene, i) => scene.time !== here[i].time), `slide ${h + 1}: the time of its scene stands still`);
      const others = (await page.evaluate(scenes)).filter((scene) => scene.h !== h && scene.playing);
      assert.deepEqual(others.map((scene) => scene.h + 1), [], 'the clock of a scene runs on a slide that is not shown');
    }
    await page.evaluate('Reveal.slide(0)');
    await sleep(300);
    assert.deepEqual((await page.evaluate(scenes)).filter((scene) => scene.playing).map((scene) => scene.h + 1), [], 'the clock of a scene runs after its slide is left');
    assert.deepEqual(page.errors, []);
  } finally {
    await browser.close();
  }
});

// in theme/beeson.css the text column of a split slide has a dark background in both modes, which in the
// light mode looks like a black box beside a light screenshot. in the light mode the column is given the
// colors of the page instead
test('The text column of a split slide has the colors of the page in the light mode', async () => {
  const browser = await launch({ offline: true });
  try {
    const page = await browser.newPage({ width: 1920, height: 1080 });
    await page.goto(deckUrl('index.html', 'theme=light'));
    await page.waitFor(deckSettled);
    const columns = await page.evaluate(`(() => {
      const probe = document.createElement('div');
      probe.style.cssText = 'background: var(--bg); color: var(--text)';
      document.querySelector('.reveal').append(probe);
      const page = getComputedStyle(probe);
      const colors = { background: page.backgroundColor, text: page.color };
      probe.remove();
      return [...document.querySelectorAll('.reveal .slides section.split .text-column')].map((column) => {
        const style = getComputedStyle(column);
        return { h: Reveal.getIndices(column.closest('section')).h, background: style.backgroundColor, text: style.color, page: colors };
      });
    })()`);
    assert.ok(columns.length > 0, 'a split slide was not found');
    for (const { h, background, text, page: colors } of columns) {
      assert.equal(background, colors.background, `slide ${h + 1}: the background of its text column`);
      assert.equal(text, colors.text, `slide ${h + 1}: the color of the text of its text column`);
    }
    assert.deepEqual(page.errors, []);
  } finally {
    await browser.close();
  }
});
