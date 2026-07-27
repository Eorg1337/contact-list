interface Contact {
  id: string;
  name: string;
  position: string;
  phone: string;
}

type FieldType = 'name' | 'position' | 'phone';

type FormFieldName = 'name' | 'position' | 'phone';

type ToastType = 'error' | 'success';

interface FieldConfig {
  name: FormFieldName;
  type: FieldType;
}

type LetterCounts = Record<string, number>;

type ContactGroups = Record<string, Contact[]>;

const MOCK_CONTACTS: Contact[] = [
  { id: 'mock-1', name: 'Алексеев Алексей Алексеевич', position: 'Старший веб-разработчик', phone: '+7 (916) 111-22-33' },
  { id: 'mock-2', name: 'Борисов Борис Борисович', position: 'Дизайнер интерфейсов', phone: '+7 (925) 222-33-44' },
  { id: 'mock-3', name: 'Васильев Василий Васильевич', position: 'Менеджер проектов', phone: '+7 (999) 333-44-55' },
  { id: 'mock-4', name: 'Григорьев Григорий Григорьевич', position: 'QA инженер', phone: '+7 (903) 444-55-66' },
  { id: 'mock-5', name: 'Дмитриев Дмитрий Дмитриевич', position: 'DevOps специалист', phone: '+7 (911) 555-66-77' },
];

let contacts_list: Contact[] = [];
let active_letter: string | null = null;
let search_text = '';
let highlight_id: string | null = null;

const RU_ALPHABET: string[] = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЩЭЮЯ'.split('');

const FORM_FIELDS: FieldConfig[] = [
  { name: 'name', type: 'name' },
  { name: 'position', type: 'position' },
  { name: 'phone', type: 'phone' },
];

const FORM_FIELD_NAMES: FormFieldName[] = ['name', 'position', 'phone'];

let confirm_cb: (() => void) | null = null;

function getElementById<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

function isContact(value: unknown): value is Contact {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const contact = value as Contact;

  return (
    typeof contact.id === 'string' &&
    typeof contact.name === 'string' &&
    typeof contact.position === 'string' &&
    typeof contact.phone === 'string'
  );
}

function isContactArray(value: unknown): value is Contact[] {
  return Array.isArray(value) && value.every(isContact);
}

function save(): void {
  localStorage.setItem('contacts', JSON.stringify(contacts_list));
}

function load(): void {
  const stored = localStorage.getItem('contacts');

  if (stored) {
    try {
      const parsed: unknown = JSON.parse(stored);
      contacts_list = isContactArray(parsed) ? parsed : MOCK_CONTACTS;
    } catch {
      contacts_list = MOCK_CONTACTS;
    }
  } else {
    contacts_list = MOCK_CONTACTS;
    save();
  }
}

function getLetter(name: string): string {
  if (!name) {
    return '#';
  }

  return name.trim().charAt(0).toUpperCase();
}

function formatPhone(val: string): string {
  if (!val) {
    return '';
  }

  const num = val.replace(/\D/g, '');

  if (num.length === 0) {
    return '';
  }

  let res = '+7 (';

  if (num.length > 1) {
    res += num.substring(1, 4);
  }

  if (num.length > 4) {
    res += ') ' + num.substring(4, 7);
  }

  if (num.length > 7) {
    res += '-' + num.substring(7, 9);
  }

  if (num.length > 9) {
    res += '-' + num.substring(9, 11);
  }

  return res;
}

function setupPhone(input: HTMLInputElement | null): void {
  if (!input) {
    return;
  }

  input.addEventListener('input', () => {
    input.value = formatPhone(input.value);
  });
}

function showToast(msg: string, type: ToastType = 'success'): void {
  const box = getElementById<HTMLDivElement>('toast_box');

  if (!box) {
    return;
  }

  const toast = document.createElement('div');
  toast.className = 'toast-item p-3 rounded text-xs font-bold shadow pointer-events-auto min-w-[200px] ';

  if (type === 'error') {
    toast.className += 'bg-red-100 text-red-800 border border-red-200';
  } else {
    toast.className += 'bg-green-100 text-green-800 border border-green-200';
  }

  toast.textContent = msg;
  box.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 2500);
}

function validateField(val: string, type: FieldType): string | null {
  if (!val.trim()) {
    return 'Обязательное поле';
  }

  if (type === 'name') {
    if (val.trim().length < 2) {
      return 'Слишком короткое имя';
    }

    const re = /^[a-zA-Zа-яА-ЯёЁ\s\-]+$/;

    if (!re.test(val.trim())) {
      return 'Только буквы';
    }
  }

  if (type === 'position') {
    if (val.trim().length < 2) {
      return 'Слишком короткая должность';
    }
  }

  if (type === 'phone') {
    const digits = val.replace(/\D/g, '');

    if (digits.length < 11) {
      return 'Неполный номер';
    }
  }

  return null;
}

function checkForm(formId: string): boolean {
  const form = getElementById<HTMLFormElement>(formId);

  if (!form) {
    return false;
  }

  let valid = true;
  const prefix = 'error-';

  FORM_FIELDS.forEach((field) => {
    const input = form.querySelector<HTMLInputElement>(`[name="${field.name}"]`);
    const errEl = getElementById<HTMLParagraphElement>(prefix + field.name);

    if (input && errEl) {
      const err = validateField(input.value, field.type);

      if (err) {
        errEl.textContent = err;
        errEl.classList.remove('hidden');
        input.classList.add('border-red-500');
        valid = false;
      } else {
        errEl.classList.add('hidden');
        input.classList.remove('border-red-500');
      }
    }
  });

  return valid;
}

function clearFormErrors(formId: string): void {
  const form = getElementById<HTMLFormElement>(formId);

  if (!form) {
    return;
  }

  const prefix = 'error-';

  FORM_FIELD_NAMES.forEach((name) => {
    const input = form.querySelector<HTMLInputElement>(`[name="${name}"]`);
    const errEl = getElementById<HTMLParagraphElement>(prefix + name);

    if (input && errEl) {
      errEl.classList.add('hidden');
      input.classList.remove('border-red-500');
    }
  });
}

function openModal(id: string): void {
  const el = getElementById<HTMLElement>(id);

  if (el) {
    el.classList.add('modal-active');
  }
}

function closeModal(id: string): void {
  const el = getElementById<HTMLElement>(id);

  if (el) {
    el.classList.remove('modal-active');
  }
}

function askConfirm(title: string, text: string, cb: () => void): void {
  const confirmTitle = getElementById<HTMLElement>('confirm_title');
  const confirmMsg = getElementById<HTMLElement>('confirm_msg');

  if (confirmTitle) {
    confirmTitle.textContent = title;
  }

  if (confirmMsg) {
    confirmMsg.textContent = text;
  }

  confirm_cb = cb;
  openModal('modal_confirm');
}

function getCounts(): LetterCounts {
  const counts: LetterCounts = {};

  contacts_list.forEach((contact) => {
    const letter = getLetter(contact.name);
    counts[letter] = (counts[letter] || 0) + 1;
  });

  return counts;
}

function drawLetters(): void {
  const ruBox = getElementById<HTMLDivElement>('ru_letters');

  if (!ruBox) {
    return;
  }

  const counts = getCounts();

  ruBox.innerHTML = '';

  RU_ALPHABET.forEach((letter) => {
    const count = counts[letter] || 0;
    const btn = document.createElement('button');
    btn.className = 'text-xs px-2 py-1 rounded border ';

    if (count > 0) {
      if (active_letter === letter) {
        btn.className += 'bg-blue-500 border-blue-500 text-white font-bold';
      } else {
        btn.className += 'bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-700';
      }

      btn.innerHTML = `${letter} <span class="text-[10px] opacity-80">(${count})</span>`;
      btn.onclick = () => {
        active_letter = active_letter === letter ? null : letter;
        drawAll();
      };
    } else {
      btn.className += 'bg-gray-50 border-gray-100 text-gray-300 cursor-not-allowed';
      btn.innerHTML = `${letter} <span class="text-[10px] opacity-50">(0)</span>`;
    }

    ruBox.appendChild(btn);
  });
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function drawList(): void {
  const box = getElementById<HTMLDivElement>('list_items');
  const badge = getElementById<HTMLSpanElement>('filter_badge');
  const text = getElementById<HTMLDivElement>('showing_text');

  if (!box || !badge || !text) {
    return;
  }

  if (active_letter) {
    badge.textContent = 'Буква: ' + active_letter;
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }

  let filtered = contacts_list.slice();

  if (active_letter) {
    filtered = filtered.filter((contact) => getLetter(contact.name) === active_letter);
  }

  filtered.sort((a, b) => a.name.localeCompare(b.name, 'ru'));

  text.textContent = 'Показано: ' + filtered.length + ' из ' + contacts_list.length;

  if (filtered.length === 0) {
    box.innerHTML = '<div class="p-8 text-center text-gray-400 text-sm">Нет контактов</div>';
    return;
  }

  const groups: ContactGroups = {};

  filtered.forEach((contact) => {
    const letter = getLetter(contact.name);

    if (!groups[letter]) {
      groups[letter] = [];
    }

    groups[letter].push(contact);
  });

  box.innerHTML = '';

  Object.keys(groups)
    .sort()
    .forEach((letter) => {
      const header = document.createElement('div');
      header.className = 'bg-gray-50 px-4 py-1 text-xs font-bold text-gray-500 border-y border-gray-100';
      header.textContent = letter;
      box.appendChild(header);

      groups[letter].forEach((contact) => {
        const row = document.createElement('div');
        const isHighlight = highlight_id === contact.id;

        row.className = 'p-3 flex items-center justify-between hover:bg-gray-50 ';

        if (isHighlight) {
          row.className += 'contact-highlight';
        }

        row.innerHTML = `
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-8 h-8 rounded bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center flex-shrink-0">
              ${getInitials(contact.name)}
            </div>
            <div class="min-w-0">
              <div class="text-sm font-bold text-gray-900 truncate">${contact.name}</div>
              <div class="text-xs text-gray-500 truncate">${contact.position}</div>
              <div class="text-xs text-gray-500 sm:hidden font-semibold mt-0.5">${contact.phone}</div>
            </div>
          </div>
          <div class="flex items-center gap-3">
            <span class="hidden sm:inline text-xs font-semibold text-gray-600 bg-gray-100 px-2 py-0.5 rounded">${contact.phone}</span>
            <button class="del_btn p-1 text-gray-400 hover:text-red-600 text-sm" title="Удалить">
              X
            </button>
          </div>
        `;

        const deleteButton = row.querySelector<HTMLButtonElement>('.del_btn');

        if (deleteButton) {
          deleteButton.onclick = () => {
            clickDel(contact.id);
          };
        }

        box.appendChild(row);
      });
    });

  if (highlight_id) {
    setTimeout(() => {
      highlight_id = null;
    }, 1500);
  }
}

function drawSearch(): void {
  const box = getElementById<HTMLDivElement>('search_results');
  const countEl = getElementById<HTMLSpanElement>('search_count');

  if (!box || !countEl) {
    return;
  }

  if (!search_text.trim()) {
    box.innerHTML = '<div class="p-8 text-center text-gray-400 text-sm">Введите текст для поиска</div>';
    countEl.textContent = '0';
    return;
  }

  const query = search_text.toLowerCase().trim();
  const queryDigits = query.replace(/\D/g, '');

  const results = contacts_list.filter((contact) => {
    const nameMatch = contact.name.toLowerCase().includes(query);
    const posMatch = contact.position.toLowerCase().includes(query);
    const phoneMatch = contact.phone.includes(query);
    const digitsMatch = queryDigits.length > 0 && contact.phone.replace(/\D/g, '').includes(queryDigits);

    return nameMatch || posMatch || phoneMatch || digitsMatch;
  });

  countEl.textContent = String(results.length);

  if (results.length === 0) {
    box.innerHTML = '<div class="p-8 text-center text-gray-400 text-sm">Ничего не найдено</div>';
    return;
  }

  box.innerHTML = '';

  results.forEach((contact) => {
    const row = document.createElement('div');
    row.className = 'p-3 flex items-center justify-between hover:bg-gray-50';
    row.innerHTML = `
      <div class="min-w-0">
        <div class="text-sm font-bold text-gray-900 truncate">${contact.name}</div>
        <div class="text-xs text-gray-500 truncate">${contact.position} &bull; ${contact.phone}</div>
      </div>
      <button class="se_del p-1 text-gray-400 hover:text-red-600 text-sm">
        X
      </button>
    `;

    const deleteButton = row.querySelector<HTMLButtonElement>('.se_del');

    if (deleteButton) {
      deleteButton.onclick = () => {
        clickDel(contact.id);
      };
    }

    box.appendChild(row);
  });
}

function drawAll(): void {
  const total = getElementById<HTMLSpanElement>('total_count');

  if (total) {
    total.textContent = String(contacts_list.length);
  }

  drawLetters();
  drawList();
  drawSearch();
}

function submitAdd(e: SubmitEvent): void {
  e.preventDefault();

  if (!checkForm('addForm')) {
    showToast('В форме есть ошибки', 'error');
    return;
  }

  const form = e.target;

  if (!(form instanceof HTMLFormElement)) {
    return;
  }

  const nameInput = form.querySelector<HTMLInputElement>('[name="name"]');
  const positionInput = form.querySelector<HTMLInputElement>('[name="position"]');
  const phoneInput = form.querySelector<HTMLInputElement>('[name="phone"]');

  if (!nameInput || !positionInput || !phoneInput) {
    return;
  }

  const name = nameInput.value.trim();
  const position = positionInput.value.trim();
  const phone = phoneInput.value.trim();
  const id = 'c-' + Date.now();
  const newContact: Contact = { id, name, position, phone };

  contacts_list.push(newContact);
  highlight_id = id;

  save();
  showToast('Контакт добавлен');
  form.reset();
  clearFormErrors('addForm');
  drawAll();
}

function clickDel(id: string): void {
  const contact = contacts_list.find((item) => item.id === id);

  if (!contact) {
    return;
  }

  askConfirm('Удалить контакт?', 'Вы хотите удалить ' + contact.name + '?', () => {
    contacts_list = contacts_list.filter((item) => item.id !== id);
    save();
    showToast('Контакт удален');
    closeModal('modal_confirm');
    drawAll();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  load();

  setupPhone(getElementById<HTMLInputElement>('phoneInput'));

  const addForm = getElementById<HTMLFormElement>('addForm');
  const clearAllButton = getElementById<HTMLButtonElement>('clear_all');
  const resetFilterButton = getElementById<HTMLButtonElement>('reset_filter');
  const searchButton = getElementById<HTMLButtonElement>('search_btn');
  const searchQuery = getElementById<HTMLInputElement>('search_query');
  const confirmNoButton = getElementById<HTMLButtonElement>('confirm_no');
  const confirmYesButton = getElementById<HTMLButtonElement>('confirm_yes');

  if (addForm) {
    addForm.addEventListener('submit', submitAdd);
  }

  if (clearAllButton) {
    clearAllButton.onclick = () => {
      if (contacts_list.length === 0) {
        return;
      }

      askConfirm('Удалить все?', 'Вы хотите удалить все контакты?', () => {
        contacts_list = [];
        active_letter = null;
        save();
        showToast('Все контакты удалены');
        closeModal('modal_confirm');
        drawAll();
      });
    };
  }

  if (resetFilterButton) {
    resetFilterButton.onclick = () => {
      active_letter = null;
      drawAll();
    };
  }

  if (searchButton && searchQuery) {
    searchButton.onclick = () => {
      search_text = '';
      searchQuery.value = '';
      openModal('modal_search');
      searchQuery.focus();
    };
  }

  if (searchQuery) {
    searchQuery.oninput = (event: Event) => {
      const target = event.target;

      if (target instanceof HTMLInputElement) {
        search_text = target.value;
        drawSearch();
      }
    };
  }

  document.querySelectorAll<HTMLButtonElement>('.close_modal_btn').forEach((button) => {
    button.onclick = (event: MouseEvent) => {
      const target = event.target;

      if (!(target instanceof HTMLElement)) {
        return;
      }

      const modal = target.closest<HTMLElement>('.fixed');

      if (modal) {
        closeModal(modal.id);
      }
    };
  });

  if (confirmNoButton) {
    confirmNoButton.onclick = () => {
      closeModal('modal_confirm');
    };
  }

  if (confirmYesButton) {
    confirmYesButton.onclick = () => {
      if (confirm_cb) {
        confirm_cb();
      }
    };
  }

  window.onclick = (event: MouseEvent) => {
    const target = event.target;

    if (target instanceof HTMLElement && target.classList.contains('fixed')) {
      closeModal(target.id);
    }
  };

  drawAll();
});
