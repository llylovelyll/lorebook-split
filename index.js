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
        const edit = e.querySelector('.world_entry_edit');
        if (edit && !edit.querySelector(':scope > .lbs-more')) {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'menu_button lbs-more';
            b.textContent = 'Все настройки';
            b.onclick = () => edit.classList.toggle('lbs-all');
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
        .observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });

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
