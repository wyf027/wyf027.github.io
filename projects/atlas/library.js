const books = [...document.querySelectorAll('.book')];
const filters = document.querySelectorAll('.toolbar button');
const search = document.querySelector('input');
const empty = document.querySelector('#empty');
let category = '';

function update() {
  const query = search.value.trim().toLowerCase().replace(/[《》\s]/g, '');
  let count = 0;
  for (const book of books) {
    const text = book.textContent.toLowerCase().replace(/\s/g, '');
    book.hidden = (category !== '' && book.dataset.group !== category) || !text.includes(query);
    if (!book.hidden) count++;
  }
  document.querySelector('output').textContent = '共 ' + count + ' 本';
  empty.hidden = count !== 0;
  filters.forEach(button => button.setAttribute('aria-pressed', button.value === category));
}

filters.forEach(button => button.addEventListener('click', () => {
  category = button.value;
  update();
}));
search.addEventListener('input', update);
empty.querySelector('button').addEventListener('click', () => {
  category = search.value = '';
  update();
  search.focus();
});
document.querySelector('.toolbar').hidden = search.parentElement.hidden = false;
window.addEventListener('pageshow', update);
update();
