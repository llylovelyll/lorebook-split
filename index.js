const list = () => document.getElementById('world_popup_entries_list');
const isOpen = e => {
    const c = e.querySelector('.inline-drawer-content');
    return !!c && getComputedStyle(c).display !== 'none';
};
const toggle = e => e.querySelector('.inline-drawer-toggle')?.click();

function sync() {
    let any = false;
    list()?.querySelectorAll('.world_entry').forEach(e => {
        const open = isOpen(e);
        any ||= open;
        e.classList.toggle('lbs-open', open);
        const state = e.querySelector('select[name="entryStateSelector"]')?.value;
        const off = !!e.querySelector('[name="entryKillSwitch"].fa-toggle-off');
        const label = off ? 'выключена' : state === 'constant' ? 'всегда в памяти' : state === 'vectorized' ? 'по смыслу' : 'по ключу';
        const head = e.querySelector('.inline-drawer-header');
        if (head && head.dataset.lbs !== label) head.dataset.lbs = label;
        const edit = e.querySelector('.world_entry_edit');
        if (edit && !edit.querySelector(':scope > .lbs-more')) {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'menu_button lbs-more';
            b.textContent = 'Настройки записи';
            b.onclick = () => e.classList.toggle('lbs-full', edit.classList.toggle('lbs-all'));
            edit.append(b);
        }
    });
    list()?.classList.toggle('lbs-empty', !any);
}

jQuery(() => {
    const root = list();
    if (!root) return;
    let timer;
    new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(sync, 60); })
        .observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });

    // клик по названию открывает запись; открытая всегда одна
    root.addEventListener('click', ev => {
        const entry = ev.target.closest('.world_entry');
        if (!entry) return;
        const onTitle = ev.target.matches('textarea[name="comment"]');
        const onArrow = ev.target.closest('.inline-drawer-toggle');
        if (onTitle && !isOpen(entry)) return toggle(entry); // это тоже клик по стрелке, попадёт в ветку ниже
        if (onArrow && !isOpen(entry)) root.querySelectorAll('.world_entry.lbs-open').forEach(o => o !== entry && toggle(o));
    }, true);
});

// редактор едет за прокруткой, чтобы не уезжать вверх на длинном списке
jQuery(() => {
    const panel = document.getElementById('WorldInfo');
    panel?.addEventListener('scroll', () => {
        const l = list();
        if (!l || l.querySelector('.lbs-all')) return;
        const top = Math.max(0, panel.getBoundingClientRect().top - l.getBoundingClientRect().top);
        l.style.setProperty('--lbs-top', `${top}px`);
    }, true);
});

// стартовый экран со всеми лорбуками
import { world_names, selected_world_info, loadWorldInfo } from '../../../world-info.js';

jQuery(() => {
    const panel = document.getElementById('WorldInfo');
    const holder = document.getElementById('wi-holder');
    if (!panel || !holder) return;
    const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' });

    const home = el('div', 'lbs-start');
    const search = el('input', 'text_pole lbs-search');
    search.placeholder = 'Найти во всех лорбуках';
    const grid = el('div', 'lbs-grid');
    home.append(search, grid);
    const back = el('button', 'menu_button lbs-back', '← Все лорбуки');
    back.type = 'button';
    holder.before(back, home);

    const pick = (select, name) => [...select.options].find(o => o.textContent === name);
    const openBook = name => {
        const s = $('#world_editor_select');
        s.val(pick(s[0], name)?.value).trigger('change');
        back.textContent = `← Все лорбуки  /  ${name}`;
        panel.classList.remove('lbs-home');
    };
    const setActive = (name, on) => {
        const option = pick(document.getElementById('world_info'), name);
        if (!option) return;
        option.selected = on;
        $('#world_info').trigger('change');
    };

    let run = 0;
    async function render() {
        const id = ++run;
        const q = search.value.trim().toLowerCase();
        const books = await Promise.all((world_names ?? []).map(async name => [name, await loadWorldInfo(name)]));
        if (id !== run) return;
        const cards = [];
        for (const [name, data] of books) {
            const all = Object.values(data?.entries ?? {}).sort((a, b) => (a.displayIndex ?? 0) - (b.displayIndex ?? 0));
            const found = q ? all.filter(e => `${e.comment} ${e.key} ${e.content}`.toLowerCase().includes(q)) : all;
            if (q && !found.length && !name.toLowerCase().includes(q)) continue;
            const on = selected_world_info.includes(name);
            const card = el('div', 'lbs-card' + (on ? ' lbs-on' : ''));
            const open = el('button', 'lbs-open-book');
            open.type = 'button';
            open.append(el('b', '', name), el('small', '', `Записей: ${all.length}`));
            found.slice(0, 3).forEach(e => open.append(el('span', '', e.comment || String(e.key?.[0] ?? 'без названия'))));
            if (found.length > 3) open.append(el('small', '', `и ещё ${found.length - 3}`));
            open.onclick = () => openBook(name);
            const label = el('label', 'lbs-switch');
            const box = el('input');
            box.type = 'checkbox';
            box.checked = on;
            box.onchange = () => { setActive(name, box.checked); card.classList.toggle('lbs-on', box.checked); };
            label.append(box, el('span', '', 'в чате'));
            card.append(open, label);
            cards.push(card);
        }
        const add = el('button', 'lbs-card lbs-new', 'Новый лорбук');
        add.type = 'button';
        add.onclick = () => { panel.classList.remove('lbs-home'); document.getElementById('world_create_button').click(); };
        grid.replaceChildren(...cards, add);
    }

    const showHome = () => { panel.classList.add('lbs-home'); render(); };
    back.onclick = showHome;
    search.oninput = render;
    // при каждом открытии панели начинаем со списка лорбуков
    document.querySelector('#WI-SP-button .drawer-toggle')?.addEventListener('click', () => setTimeout(showHome, 50));
    showHome();
});
