import assert from 'node:assert/strict';
import test from 'node:test';
import { deckSettled, deckUrl, launch } from '../theme/scripts/chrome.mjs';

// the turning groups of the diagram of media/cr3bp-frame.js on the slide shown, each with the largest
// distance of a corner of its bounding box from the point about which it turns, and the distance of
// this point from the nearest edge of the slide, both in px
const turning = `(async () => {
  const slide = Reveal.getCurrentSlide();
  const edge = slide.getBoundingClientRect();
  const angle = (group) => Math.atan2(group.getScreenCTM().b, group.getScreenCTM().a);
  const groups = [...slide.querySelectorAll('.cr3bp-svg [transform*="rotate"]')].map((group) => [group, angle(group)]);
  await new Promise((done) => setTimeout(done, 150));
  return groups.flatMap(([group, before]) => {
    let opacity = 1;
    for (let node = group; node.localName !== 'svg'; node = node.parentNode) opacity *= Number(node.getAttribute('opacity') ?? 1);
    const box = group.getBBox();
    if (Math.abs(angle(group) - before) < 1e-6 || opacity < 0.01 || !(box.width || box.height)) return [];
    const matrix = group.getScreenCTM();
    const at = (x, y) => new DOMPoint(x, y).matrixTransform(matrix);
    const center = at(0, 0);
    const corners = [[box.x, box.y], [box.x + box.width, box.y], [box.x, box.y + box.height], [box.x + box.width, box.y + box.height]];
    return [{
      name: group.getAttribute('class') ?? 'masses',
      radius: Math.max(...corners.map(([x, y]) => Math.hypot(at(x, y).x - center.x, at(x, y).y - center.y))),
      room: Math.min(center.x - edge.left, edge.right - center.x, center.y - edge.top, edge.bottom - center.y),
    }];
  });
})()`;

// a group that is turned by its transform is composited by Firefox as a turned rectangle, its bounding
// box. when a corner of this rectangle leaves the slide, which clips its content, Firefox renders the
// group through a clip mask at every frame, and frames are dropped on a display with many pixels. a
// group of which only the scale changes, as the axes in the zoom of the stage manifolds, is not turned,
// and it is clipped without a mask
test('A turning group of the CR3BP diagram stays within its slide', async () => {
  const browser = await launch({ offline: true });
  try {
    const page = await browser.newPage({ width: 1920, height: 1080, motion: true });
    await page.goto(deckUrl('index.html'));
    await page.waitFor(deckSettled);
    const slides = await page.evaluate(`[...document.querySelectorAll('.reveal .slides section')].filter((slide) => slide.querySelector('.cr3bp-frame')).map((slide) => Reveal.getIndices(slide))`);
    let seen = 0;
    for (const { h, v } of slides) {
      await page.evaluate(`Reveal.slide(${h}, ${v}, -1)`);
      do {
        await new Promise((done) => setTimeout(done, 400));
        for (const { name, radius, room } of await page.evaluate(turning)) {
          seen++;
          const { f } = await page.evaluate('Reveal.getIndices()');
          assert.ok(radius <= room, `slide ${h + 1}, step ${f + 1}: the group ${name} turns with a corner ${Math.round(radius)} px from its center, which is ${Math.round(room)} px from the edge of the slide`);
        }
      } while (await page.evaluate('Reveal.availableFragments().next && Reveal.nextFragment()'));
    }
    assert.ok(seen > 0, 'a turning group was not found');
    assert.deepEqual(page.errors, []);
  } finally {
    await browser.close();
  }
});

// reveal.js does not lay out a slide far from the one shown, and such a slide has no size. a diagram
// built then has the fallback size of its drawing, and its labels and its manifolds would be placed for
// another size than the one of its box. the hash of a slide past the last one opens the last slide
test('The CR3BP diagram has the size of its box after the deck is opened on a later slide', async () => {
  const browser = await launch({ offline: true });
  try {
    const page = await browser.newPage({ width: 1920, height: 1080, motion: true });
    await page.goto(deckUrl('index.html', '', '/999'));
    await page.waitFor(deckSettled);
    const slides = await page.evaluate(`[...document.querySelectorAll('.reveal .slides section')].filter((slide) => slide.querySelector('.cr3bp-frame')).map((slide) => Reveal.getIndices(slide))`);
    assert.ok(slides.length > 0, 'a diagram was not found');
    for (const { h, v } of slides) {
      await page.evaluate(`Reveal.slide(${h}, ${v})`);
      await new Promise((done) => setTimeout(done, 400));
      const sizes = await page.evaluate(`[...Reveal.getCurrentSlide().querySelectorAll('.cr3bp-frame')].map((el) => ({ drawn: el.querySelector('.cr3bp-svg').getAttribute('viewBox'), box: '0 0 ' + el.offsetWidth + ' ' + el.offsetHeight }))`);
      for (const { drawn, box } of sizes) assert.equal(drawn, box, `slide ${h + 1}: the drawing has the size ${drawn}, and its box ${box}`);
    }
    assert.deepEqual(page.errors, []);
  } finally {
    await browser.close();
  }
});
