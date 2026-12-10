const selected = new URLSearchParams(location.search).get('book');
const book = [...document.querySelectorAll('.book')].find(link =>
  new URL(link.href).searchParams.get('book') === selected
);
if (book) {
  const title = book.querySelector('strong').textContent + ' CBT';
  document.title = title + ' · 개인 공부 서재';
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
  frame.src = './books/' + selected + '/index.html';
}
