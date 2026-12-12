// Keep the installed desktop host alive while this window is using the library.
if (location.origin === 'http://127.0.0.1:43871') {
  let connection = new EventSource('/desktop-session');
  window.addEventListener('pagehide', () => connection.close());
  window.addEventListener('pageshow', event => {
    if (event.persisted) connection = new EventSource('/desktop-session');
  });
}
const selected = new URLSearchParams(location.search).get('book');
const books = new Map([...document.querySelectorAll('.book')].map(link =>
  [new URL(link.href).searchParams.get('book'), link]
));
const book = books.get(selected);
const picker = document.querySelector('.theme-picker');
picker.querySelector('select').onchange = event => window.LearningTheme.select(event.target.value);
window.LearningTheme.refresh();
const recentKey = 'learning-base:last-book';
document.querySelector('#collection-size').textContent = '소장 도서 ' + books.size + '권';

function updateShortcut() {
  const shortcut = document.querySelector('#book-shortcut');
  let recent;
  try { recent = books.get(localStorage.getItem(recentKey)); } catch { /* Storage is optional. */ }
  shortcut.href = recent ? recent.href : '#civil-heading';
  const label = recent ? recent.querySelector('strong').textContent + ' 다시 열기' : '책 고르기';
  const arrow = document.createElement('span');
  arrow.setAttribute('aria-hidden', 'true');
  arrow.textContent = recent ? '↗' : '↓';
  shortcut.replaceChildren(label, arrow);
}

if (book) {
  document.querySelector('#reader nav').append(picker);
  try { localStorage.setItem(recentKey, selected); } catch { /* The book still opens. */ }
  const guide = book.hasAttribute('data-guide');
  const title = book.querySelector('strong').textContent + (guide ? '' : ' CBT');
  document.title = title + ' · 러닝베이스';
  document.querySelector('.masthead').hidden = true;
  document.querySelector('#library').hidden = true;
  document.querySelector('#reader').hidden = false;
  document.querySelector('#subject').textContent = title;
  const frame = document.querySelector('iframe');
  frame.title = title;
  frame.addEventListener('load', () => {
    if (!window.LibraryBackup) return;
    frame.contentDocument.addEventListener('click', async event => {
      const link = event.target.closest('a[download]');
      if (!link || !link.href.startsWith('blob:')) return;
      event.preventDefault();
      const blob = await frame.contentWindow.fetch(link.href);
      window.LibraryBackup.save(link.download, await blob.text());
    }, true);
  });
  frame.src = guide ? './guides/index.html?book=' + selected : './books/' + selected + '/index.html';
} else {
  updateShortcut();
  window.addEventListener('pageshow', updateShortcut);
  window.addEventListener('storage', updateShortcut);
}
