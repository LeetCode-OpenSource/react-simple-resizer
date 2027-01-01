const assert = require('assert');
const { JSDOM } = require('jsdom');

const { window } = new JSDOM('<div id="root"></div>', {
  pretendToBeVisual: true,
});
global.window = window;
global.document = window.document;
global.navigator = window.navigator;
// Let the React 17 scheduler use timers instead of a persistent Node port.
global.MessageChannel = undefined;
global.requestAnimationFrame = window.requestAnimationFrame.bind(window);
global.cancelAnimationFrame = window.cancelAnimationFrame.bind(window);

// jsdom has no layout. Give each mounted child a distinct width.
window.HTMLElement.prototype.getBoundingClientRect = function () {
  return { width: Number(this.dataset.width) };
};

const React = require('react');
const ReactDOM = require('react-dom');
const { Container, Section, Bar } = require('../dist');
const h = React.createElement;

async function test() {
  const ref = React.createRef();
  const root = document.getElementById('root');
  const widths = [];
  const section = (width) =>
    h(Section, {
      'data-width': width,
      onSizeChanged: (value) => widths.push(value),
    });
  try {
    ReactDOM.render(
      h(
        React.StrictMode,
        null,
        h(
          Container,
          { ref },
          section(200),
          h(Bar, { size: 10, 'data-width': 10 }),
          section(300),
        ),
      ),
      root,
    );
    await new Promise(requestAnimationFrame);
    assert.deepStrictEqual(widths, [200, 300]);

    const resizer = ref.current.getResizer();
    assert.strictEqual(resizer.getResult().sizeInfoArray.length, 3);
    resizer.moveBar(0, { withOffset: 50 });
    ref.current.applyResizer(resizer);
    await new Promise(requestAnimationFrame);
    assert.deepStrictEqual(widths, [200, 300, 250, 250]);
  } finally {
    ReactDOM.unmountComponentAtNode(root);
    window.close();
  }
}

test().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
