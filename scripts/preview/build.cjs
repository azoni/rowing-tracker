// Render actual components against in-memory fixtures; never import App.js/Firebase.
// With --page: a small build in artifacts/preview-page that works at any address, for showing the design to someone.
const path = require('node:path');
const fs = require('node:fs');
const webpack = require('webpack');
const repo = path.resolve(__dirname, '../..');
const modules = path.join(repo, 'node_modules');
const page = process.argv.includes('--page');
const output = path.join(repo, page ? 'artifacts/preview-page' : 'artifacts/preview');
const mode = page ? 'production' : 'development';
const ABOUT = 'A clickable preview of the redesigned Row Crew app with a made-up crew. Home shows a shared rowing boat on its way around the world, Activity tells who rowed, Crew shows who is in the boat this week, and You shows your own progress. A switch at the top shows the front page visitors see before they sign in. A rowing tracker for a group of friends, in deep blue with a cedar boat and painted oar blades.';
process.env.BABEL_ENV = mode;
process.env.NODE_ENV = mode;
webpack({
  mode, devtool: false, context: repo,
  entry: path.join(__dirname, 'fixture.jsx'),
  output: { path: output, filename: 'app.js' },
  performance: { hints: false },
  resolve: { modules: [modules], extensions: ['.js', '.jsx', '.json'] },
  resolveLoader: { modules: [modules] },
  module: { rules: [
    { test: /\.[jt]sx?$/, exclude: /node_modules/, use: { loader: 'babel-loader', options: { presets: [[path.join(modules, 'babel-preset-react-app'), { runtime: 'automatic' }]], babelrc: false, configFile: false } } },
    { test: /\.css$/, use: ['style-loader', 'css-loader'] },
    { test: /\.(png|jpe?g|svg|webp|gif)$/, type: 'asset/resource' },
  ] },
  plugins: [
    // Some windows talk to Firestore themselves. Here they get a stand-in that does nothing.
    new webpack.NormalModuleReplacementPlugin(/^(\.\.\/firebase|firebase\/firestore)$/, path.join(__dirname, 'no-firebase.js')),
    ...(page ? [new webpack.NormalModuleReplacementPlugin(/\/shareCard$/, path.join(__dirname, 'no-share.js'))] : []),
    new webpack.DefinePlugin({ 'process.env.NODE_ENV': JSON.stringify(mode), 'process.env.PUBLIC_URL': JSON.stringify(page ? '.' : '') }),
  ],
}, (error, stats) => {
  if (error) { console.error(error); process.exitCode = 1; return; }
  console.log(stats.toString({ colors: false, all: false, errors: true, warnings: true, timings: true }));
  if (stats.hasErrors()) { process.exitCode = 1; return; }
  // The page only needs its badge pictures and brings its options along, because some hosts drop them from the address.
  // They also refuse questions like "Delete this row?". Nothing is saved, so the answer is always yes.
  if (page) fs.cpSync(path.join(repo, 'public/images/crew-medals.webp'), path.join(output, 'images/crew-medals.webp'));
  else fs.cpSync(path.join(repo, 'public'), output, { recursive: true });
  fs.writeFileSync(path.join(output, 'index.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Row Crew preview</title>
${page ? `<meta name="claude:search" content="${ABOUT}">
` : ''}<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<style>html{background:#0B2530}</style></head>
<body><div id="root"></div>${page ? `
<script>window.ROWCREW_PREVIEW = 'crew=big&admin=1'; window.confirm = () => true; try { localStorage.length; } catch { Object.defineProperty(window, 'localStorage', { value: { getItem: () => null, setItem() {} } }); }</script>` : ''}
<script src="${page ? '.' : ''}/app.js"></script></body></html>
`);
  console.log(page ? `Page built in ${output}` : 'Synthetic preview built. Run node scripts/preview/server.cjs');
});
