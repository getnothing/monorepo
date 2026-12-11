// Progressive enhancement only: the copy buttons stay hidden without JavaScript or the Clipboard API.
const status = document.querySelector('.copy-status');

if (navigator.clipboard) {
  for (const button of document.querySelectorAll('.code-copy')) {
    button.hidden = false;
    let timer;
    button.addEventListener('click', async () => {
      const code = button.parentElement?.querySelector('code')?.textContent ?? '';
      try {
        await navigator.clipboard.writeText(code);
        button.dataset.copied = '';
        if (status) status.textContent = 'Copied';
      } catch {
        if (status) status.textContent = 'Could not copy. Select the text and copy it manually.';
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        delete button.dataset.copied;
        if (status) status.textContent = '';
      }, 2000);
    });
  }
}
