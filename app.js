const MOCK_CONTACTS = [
    { id: 'mock-1', name: 'Алексеев Алексей Алексеевич', position: 'Старший веб-разработчик', phone: '+7 (916) 111-22-33' },
    { id: 'mock-2', name: 'Борисов Борис Борисович', position: 'Дизайнер интерфейсов', phone: '+7 (925) 222-33-44' },
    { id: 'mock-3', name: 'Васильев Василий Васильевич', position: 'Менеджер проектов', phone: '+7 (999) 333-44-55' },
    { id: 'mock-4', name: 'Григорьев Григорий Григорьевич', position: 'QA инженер', phone: '+7 (903) 444-55-66' },
    { id: 'mock-5', name: 'Дмитриев Дмитрий Дмитриевич', position: 'DevOps специалист', phone: '+7 (911) 555-66-77' }
];

let contacts_list = [];
let active_letter = null;
let search_text = '';
let highlight_id = null;

const RU_ALPHABET = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЩЭЮЯ'.split('');

function save() {
    localStorage.setItem('contacts', JSON.stringify(contacts_list));
}

function load() {
    const stored = localStorage.getItem('contacts');
    if (stored) {
        try {
            contacts_list = JSON.parse(stored);
        } catch (e) {
            contacts_list = MOCK_CONTACTS;
        }
    } else {
        contacts_list = MOCK_CONTACTS;
        save();
    }
}

function getLetter(name) {
    if (!name) return '#';
    return name.trim().charAt(0).toUpperCase();
}

function formatPhone(val) {
    if (!val) return '';
    const num = val.replace(/\D/g, '');
    if (num.length === 0) return '';
    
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

function setupPhone(input) {
    input.addEventListener('input', () => {
        input.value = formatPhone(input.value);
    });
}

function showToast(msg, type) {
    const box = document.getElementById('toast_box');
    if (!box) return;
    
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

function validateField(val, type) {
    if (!val.trim()) {
        return 'Обязательное поле';
    }
    if (type === 'name') {
        if (val.trim().length < 2) return 'Слишком короткое имя';
        const re = /^[a-zA-Zа-яА-ЯёЁ\s\-]+$/;
        if (!re.test(val.trim())) return 'Только буквы';
    }
    if (type === 'position') {
        if (val.trim().length < 2) return 'Слишком короткая должность';
    }
    if (type === 'phone') {
        const digits = val.replace(/\D/g, '');
        if (digits.length < 11) return 'Неполный номер';
    }
    return null;
}

function checkForm(formId) {
    const form = document.getElementById(formId);
    let valid = true;
    const prefix = 'error-';
    
    const fields = [
        { name: 'name', type: 'name' },
        { name: 'position', type: 'position' },
        { name: 'phone', type: 'phone' }
    ];
    
    fields.forEach(f => {
        const input = form.querySelector(`[name="${f.name}"]`);
        const errEl = document.getElementById(prefix + f.name);
        if (input && errEl) {
            const err = validateField(input.value, f.type);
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

function clearFormErrors(formId) {
    const form = document.getElementById(formId);
    const prefix = 'error-';
    const fields = ['name', 'position', 'phone'];
    fields.forEach(name => {
        const input = form.querySelector(`[name="${name}"]`);
        const errEl = document.getElementById(prefix + name);
        if (input && errEl) {
            errEl.classList.add('hidden');
            input.classList.remove('border-red-500');
        }
    });
}

let confirm_cb = null;

function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('modal-active');
}

function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('modal-active');
}

function askConfirm(title, text, cb) {
    document.getElementById('confirm_title').textContent = title;
    document.getElementById('confirm_msg').textContent = text;
    confirm_cb = cb;
    openModal('modal_confirm');
}

function getCounts() {
    const counts = {};
    contacts_list.forEach(c => {
        const l = getLetter(c.name);
        counts[l] = (counts[l] || 0) + 1;
    });
    return counts;
}

function drawLetters() {
    const ruBox = document.getElementById('ru_letters');
    if (!ruBox) return;
    
    const counts = getCounts();
    
    ruBox.innerHTML = '';
    RU_ALPHABET.forEach(l => {
        const count = counts[l] || 0;
        const btn = document.createElement('button');
        btn.className = 'text-xs px-2 py-1 rounded border ';
        
        if (count > 0) {
            if (active_letter === l) {
                btn.className += 'bg-blue-500 border-blue-500 text-white font-bold';
            } else {
                btn.className += 'bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-700';
            }
            btn.innerHTML = `${l} <span class="text-[10px] opacity-80">(${count})</span>`;
            btn.onclick = () => {
                if (active_letter === l) {
                    active_letter = null;
                } else {
                    active_letter = l;
                }
                drawAll();
            };
        } else {
            btn.className += 'bg-gray-50 border-gray-100 text-gray-300 cursor-not-allowed';
            btn.innerHTML = `${l} <span class="text-[10px] opacity-50">(0)</span>`;
        }
        ruBox.appendChild(btn);
    });
}

function drawList() {
    const box = document.getElementById('list_items');
    const badge = document.getElementById('filter_badge');
    const text = document.getElementById('showing_text');
    if (!box || !badge || !text) return;
    
    if (active_letter) {
        badge.textContent = 'Буква: ' + active_letter;
        badge.classList.remove('hidden');
    } else {
        badge.classList.add('hidden');
    }
    
    let filtered = contacts_list.slice();
    if (active_letter) {
        filtered = filtered.filter(c => getLetter(c.name) === active_letter);
    }
    
    filtered.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
    
    text.textContent = 'Показано: ' + filtered.length + ' из ' + contacts_list.length;
    
    if (filtered.length === 0) {
        box.innerHTML = '<div class="p-8 text-center text-gray-400 text-sm">Нет контактов</div>';
        return;
    }
    
    const groups = {};
    filtered.forEach(c => {
        const l = getLetter(c.name);
        if (!groups[l]) groups[l] = [];
        groups[l].push(c);
    });
    
    box.innerHTML = '';
    
    Object.keys(groups).sort().forEach(l => {
        const header = document.createElement('div');
        header.className = 'bg-gray-50 px-4 py-1 text-xs font-bold text-gray-500 border-y border-gray-100';
        header.textContent = l;
        box.appendChild(header);
        
        groups[l].forEach(c => {
            const row = document.createElement('div');
            const isHighlight = highlight_id === c.id;
            
            row.className = 'p-3 flex items-center justify-between hover:bg-gray-50 ';
            if (isHighlight) {
                row.className += 'contact-highlight';
            }
            
            row.innerHTML = `
                <div class="flex items-center gap-3 min-w-0">
                    <div class="w-8 h-8 rounded bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center flex-shrink-0">
                        ${c.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()}
                    </div>
                    <div class="min-w-0">
                        <div class="text-sm font-bold text-gray-900 truncate">${c.name}</div>
                        <div class="text-xs text-gray-500 truncate">${c.position}</div>
                        <div class="text-xs text-gray-500 sm:hidden font-semibold mt-0.5">${c.phone}</div>
                    </div>
                </div>
                <div class="flex items-center gap-3">
                    <span class="hidden sm:inline text-xs font-semibold text-gray-600 bg-gray-100 px-2 py-0.5 rounded">${c.phone}</span>
                    <button class="del_btn p-1 text-gray-400 hover:text-red-600 text-sm" title="Удалить">
                        X
                    </button>
                </div>
            `;
            
            row.querySelector('.del_btn').onclick = () => {
                clickDel(c.id);
            };
            
            box.appendChild(row);
        });
    });
    
    if (highlight_id) {
        setTimeout(() => {
            highlight_id = null;
        }, 1500);
    }
}

function drawSearch() {
    const box = document.getElementById('search_results');
    const countEl = document.getElementById('search_count');
    if (!box || !countEl) return;
    
    if (!search_text.trim()) {
        box.innerHTML = '<div class="p-8 text-center text-gray-400 text-sm">Введите текст для поиска</div>';
        countEl.textContent = '0';
        return;
    }
    
    const query = search_text.toLowerCase().trim();
    const queryDigits = query.replace(/\D/g, '');
    
    const results = contacts_list.filter(c => {
        const nameMatch = c.name.toLowerCase().includes(query);
        const posMatch = c.position.toLowerCase().includes(query);
        const phoneMatch = c.phone.includes(query);
        const digitsMatch = queryDigits && c.phone.replace(/\D/g, '').includes(queryDigits);
        
        return nameMatch || posMatch || phoneMatch || digitsMatch;
    });
    
    countEl.textContent = results.length;
    
    if (results.length === 0) {
        box.innerHTML = '<div class="p-8 text-center text-gray-400 text-sm">Ничего не найдено</div>';
        return;
    }
    
    box.innerHTML = '';
    results.forEach(c => {
        const row = document.createElement('div');
        row.className = 'p-3 flex items-center justify-between hover:bg-gray-50';
        row.innerHTML = `
            <div class="min-w-0">
                <div class="text-sm font-bold text-gray-900 truncate">${c.name}</div>
                <div class="text-xs text-gray-500 truncate">${c.position} &bull; ${c.phone}</div>
            </div>
            <button class="se_del p-1 text-gray-400 hover:text-red-600 text-sm">
                ❌
            </button>
        `;
        
        row.querySelector('.se_del').onclick = () => {
            clickDel(c.id);
        };
        
        box.appendChild(row);
    });
}

function drawAll() {
    const total = document.getElementById('total_count');
    if (total) total.textContent = contacts_list.length;
    
    drawLetters();
    drawList();
    drawSearch();
}

function submitAdd(e) {
    e.preventDefault();
    if (!checkForm('addForm')) {
        showToast('В форме есть ошибки', 'error');
        return;
    }
    
    const form = e.target;
    const name = form.querySelector('[name="name"]').value.trim();
    const pos = form.querySelector('[name="position"]').value.trim();
    const phone = form.querySelector('[name="phone"]').value.trim();
    
    const id = 'c-' + Date.now();
    const new_c = { id, name, position: pos, phone };
    
    contacts_list.push(new_c);
    highlight_id = id;
    
    save();
    showToast('Контакт добавлен');
    form.reset();
    clearFormErrors('addForm');
    drawAll();
}

function clickDel(id) {
    const c = contacts_list.find(item => item.id === id);
    if (!c) return;
    
    askConfirm('Удалить контакт?', 'Вы хотите удалить ' + c.name + '?', () => {
        contacts_list = contacts_list.filter(item => item.id !== id);
        save();
        showToast('Контакт удален');
        closeModal('modal_confirm');
        drawAll();
    });
}

document.addEventListener('DOMContentLoaded', () => {
    load();
    
    setupPhone(document.getElementById('phoneInput'));
    
    document.getElementById('addForm').addEventListener('submit', submitAdd);
    
    document.getElementById('clear_all').onclick = () => {
        if (contacts_list.length === 0) return;
        askConfirm('Удалить все?', 'Вы хотите удалить все контакты?', () => {
            contacts_list = [];
            active_letter = null;
            save();
            showToast('Все контакты удалены');
            closeModal('modal_confirm');
            drawAll();
        });
    };
    
    document.getElementById('reset_filter').onclick = () => {
        active_letter = null;
        drawAll();
    };
    
    document.getElementById('search_btn').onclick = () => {
        search_text = '';
        document.getElementById('search_query').value = '';
        openModal('modal_search');
        document.getElementById('search_query').focus();
    };
    
    document.getElementById('search_query').oninput = e => {
        search_text = e.target.value;
        drawSearch();
    };
    
    document.querySelectorAll('.close_modal_btn').forEach(btn => {
        btn.onclick = e => {
            const modal = e.target.closest('.fixed');
            if (modal) closeModal(modal.id);
        };
    });
    
    document.getElementById('confirm_no').onclick = () => {
        closeModal('modal_confirm');
    };
    
    document.getElementById('confirm_yes').onclick = () => {
        if (confirm_cb) confirm_cb();
    };
    
    window.onclick = e => {
        if (e.target.classList.contains('fixed')) {
            closeModal(e.target.id);
        }
    };
    
    drawAll();
});
