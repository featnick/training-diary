/* Texas Method plan calculations and diary integration. */
const TexasPlan = (() => {
    const lifts = ['Приседания', 'Жим лёжа', 'Становая тяга'];
    const options = {
        pull: ['Становая тяга с плинтов (ниже колена)', 'Тяга трэп-грифа', 'Румынская тяга', 'Становая тяга рывковым хватом на прямых ногах', 'Обратная гиперэкстензия', 'Glute Ham Raise (GHR)'],
        back: ['Подтягивания', 'Тяга верхнего блока', 'Вертикальная тяга в хамере', 'Тяга Пендли', 'Тяга в наклоне', 'Горизонтальная тяга блока'],
        press: ['Жим штанги стоя', 'Жим гантелей сидя', 'Армейский жим гирь', 'Отжимания в стойке на руках', 'Z-жим'],
        core: ['Скручивания лёжа на полу', 'Копенгагенская планка', 'Молитва в блоке', 'Подъём ног в висе', 'Скручивания на фитболе']
    };
    const round = n => Math.round((n + Number.EPSILON) / 2.5) * 2.5;
    const exercise = (name, sets, reps, weight = null, rpe = '', test = false) =>
        ({ name, sets, reps: String(reps), weight, rpe, test });

    function workout(config, phase, week, day) {
        const peak = phase === 'peak';
        const intermediate = config.peak === 'intermediate';
        if (day < 1 || day > 3 || week < 1 || week > (peak ? (intermediate ? 4 : 3) : 12)) return [];
        if (peak && (config.peak === 'none' || !config.peakWeights)) return [];
        const weights = peak ? config.peakWeights : config.weights;
        const result = [];
        const add = (index, sets, reps, weight, rpe = '', test = false) =>
            result.push(exercise(lifts[index], sets, reps, weight, rpe, test));
        const extra = (name, sets, reps, rpe) => {
            if (name) result.push(exercise(name, sets, reps, null, rpe));
        };
        const core = (reps) => extra(config.core || options.core[0], 3, reps, '9');
        const arms = (reps) => {
            if (config.arms) {
                for (const name of ['Сгибание рук на бицепс', 'Разгибание рук на трицепс']) {
                    const item = exercise(name, 5, reps, null, '8–9');
                    item.superset = 'arms';
                    result.push(item);
                }
            }
        };
        if (!peak) {
            const heavy = weights.map(w => round(w + (week - 1) * 2.5 - 10));
            const volume = heavy.slice(0, 2).map(w => round(w * .9));
            if (day === 1) {
                add(0, 5, 5, volume[0]); add(1, 5, 5, volume[1]);
                extra(config.pull, 2, 5, '8'); arms('8–12'); core('5–8');
            } else if (day === 2) {
                add(0, 2, 5, round(volume[0] * .8)); add(1, 3, 5, round(volume[1] * .8));
                extra(config.back, 3, '8–12', '8–9'); extra(config.press, 2, '5–8', '8');
            } else {
                heavy.forEach((w, i) => add(i, 1, 5, w)); core('9–12');
            }
            return result;
        }
        const heavy = weights.map(w => round(w + week * 2.5));
        const volume = heavy.slice(0, 2).map(w =>
            (!intermediate && week === 3) || (intermediate && week === 4) ? w : round(w * .9));
        const testWeek = intermediate ? 4 : 3;
        if (week === testWeek && day === 3) {
            lifts.forEach((name, i) => add(i, 1, 1, null, '', true));
            return result;
        }
        if (day === 1) {
            const sets = intermediate ? [4, 3, 3, 2][week - 1] : [3, 3, 2][week - 1];
            const reps = intermediate ? [4, 3, 2, 1][week - 1] : [3, 2, 1][week - 1];
            add(0, sets, reps, volume[0]); add(1, sets, reps, volume[1]);
            if (week === 3 && intermediate) add(2, 3, 2, null, '7');
            if (week === 3 && !intermediate) add(2, 2, 1, heavy[2]);
            if (week === 4 && intermediate) add(2, 2, 1, heavy[2]);
            if (week === 1 || week === 2) {
                extra(config.pull, intermediate && week === 2 ? 3 : 2, intermediate && week === 2 ? 3 : (week === 1 ? 3 : 2), week === 1 ? '8' : '7');
                if (week === 1 || intermediate) { arms(intermediate ? '8–12' : '5–8'); core('5–8'); }
            }
        } else if (day === 2) {
            const short = week === testWeek;
            const reps = intermediate ? [4, 4, 3, 1][week - 1] : [5, 5, 1][week - 1];
            add(0, short && intermediate ? 3 : 2, reps, round(volume[0] * .8));
            add(1, week === 1 || (!intermediate && week === 3) ? 2 : 3, reps, round(volume[1] * .8));
            if (week === 1 || week === 2) {
                extra(config.back, 3, intermediate ? '8–12' : '5–8', '8–9');
                if (week === 1 || intermediate) extra(config.press, 2, '5–8', week === 1 ? '8' : '7');
            }
        } else {
            const sets = intermediate ? [2, 3, 3][week - 1] : [2, 3][week - 1];
            const reps = intermediate ? [3, 2, 2][week - 1] : [3, 1][week - 1];
            heavy.forEach((w, i) => add(i, sets, reps, w));
            if (week === 1 || (week === 2 && intermediate)) core('9–12');
        }
        return result;
    }
    return { lifts, options, round, workout };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = TexasPlan;

if (typeof document !== 'undefined') (() => {
    const el = id => document.getElementById(id);
    const pad = n => String(n).padStart(2, '0');
    const localDate = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const addDays = (date, count) => {
        const d = new Date(date + 'T12:00:00');
        d.setDate(d.getDate() + count);
        return localDate(d);
    };
    const choices = { pull: 'texasPull', back: 'texasBack', press: 'texasPress', core: 'texasCore' };
    let week = 1, day = 1, phase = 'base', logContext = null;
    const config = () => data.config.texas;
    const peakWeeks = c => c.peak === 'intermediate' ? 4 : 3;
    const logFor = (c, p, w, d) => data.diary.find(e => e.texas &&
        e.texas.cycleId === c.id && e.texas.phase === p && e.texas.week === w && e.texas.day === d);

    Object.entries(choices).forEach(([key, id]) => {
        const select = el(id);
        if (key !== 'core') select.add(new Option('Не добавлять', ''));
        TexasPlan.options[key].forEach(name => select.add(new Option(name, name)));
    });
    function togglePeak() {
        const enabled = el('texasPeak').value !== 'none';
        el('texasPeakFields').hidden = !enabled;
        ['peakSquat', 'peakBench', 'peakDead'].forEach(id => {
            el(id).required = enabled;
            el(id).disabled = !enabled;
        });
    }
    function fillSettings(c) {
        el('texasStart').value = c ? c.start : localDate(new Date());
        ['texasSquat', 'texasBench', 'texasDead'].forEach((id, i) => el(id).value = c ? c.weights[i] : '');
        Object.entries(choices).forEach(([key, id]) => {
            el(id).value = c ? (c[key] || '') : (key === 'core' ? TexasPlan.options.core[0] : '');
        });
        el('texasArms').checked = !!(c && c.arms);
        el('texasPeak').value = c ? c.peak : 'none';
        ['peakSquat', 'peakBench', 'peakDead'].forEach((id, i) => el(id).value = c?.peakWeights?.[i] || '');
        togglePeak();
    }
    function selectFirstPending() {
        const c = config();
        phase = 'base'; week = 1; day = 1;
        for (const p of ['base', ...(c.peak !== 'none' ? ['peak'] : [])]) {
            const count = p === 'base' ? 12 : peakWeeks(c);
            for (let w = 1; w <= count; w++) for (let d = 1; d <= 3; d++) {
                if (!logFor(c, p, w, d)) { phase = p; week = w; day = d; return; }
            }
        }
    }
    function renderPlan() {
        const c = config();
        el('texasPlan').hidden = !c;
        if (!c) return;
        el('texasPhase').value = phase;
        el('texasPhase').querySelector('[value="peak"]').disabled = c.peak === 'none';
        const count = phase === 'base' ? 12 : peakWeeks(c);
        el('texasWeek').replaceChildren();
        for (let i = 1; i <= count; i++) el('texasWeek').add(new Option('Неделя ' + i, i));
        el('texasWeek').value = week;
        el('texasDays').replaceChildren();
        for (let d = 1; d <= 3; d++) {
            const button = document.createElement('button');
            const done = !!logFor(c, phase, week, d);
            button.type = 'button';
            button.className = d === day ? 'selected' : '';
            button.textContent = 'День ' + d + (done ? ' ✓' : '');
            button.setAttribute('aria-pressed', String(d === day));
            button.onclick = () => { day = d; renderPlan(); };
            el('texasDays').append(button);
        }
        const plan = TexasPlan.workout(c, phase, week, day);
        const target = el('texasWorkout');
        target.replaceChildren();
        const title = document.createElement('h3');
        title.textContent = phase === 'peak' ? 'День ' + day + ' · пикирование' :
            ['Объёмный день', 'Лёгкий день', 'Тяжёлый день'][day - 1];
        target.append(title);
        const date = addDays(c.start, ((phase === 'peak' ? 12 : 0) + week - 1) * 7 + (day - 1) * 2);
        const dateLabel = document.createElement('p');
        dateLabel.className = 'texas-muted';
        dateLabel.textContent = 'Плановая дата · ' + formatDateSafe(date);
        target.append(dateLabel);
        const list = document.createElement('div');
        list.className = 'texas-exercises';
        plan.forEach(ex => {
            const row = document.createElement('div');
            const name = document.createElement('strong');
            const detail = document.createElement('span');
            name.textContent = ex.name;
            if (ex.superset) {
                row.classList.add('texas-superset');
                const badge = document.createElement('small');
                badge.textContent = 'Суперсет · бицепс + трицепс';
                name.append(document.createElement('br'), badge);
            }
            detail.textContent = ex.test ? 'Тест 1ПМ' :
                ex.sets + ' × ' + ex.reps + (ex.weight !== null ? ' · ' + ex.weight + ' кг' : '') + (ex.rpe ? ' · RPE ' + ex.rpe : '');
            row.append(name, detail);
            list.append(row);
        });
        target.append(list);
        const button = document.createElement('button');
        button.className = 'btn';
        const entry = logFor(c, phase, week, day);
        button.textContent = entry ? 'Изменить запись' : 'Записать тренировку';
        button.onclick = () => openLog({
            cycleId: c.id, phase, week, day, plan, date, entryId: entry?.id
        });
        target.append(button);
    }
    function saveSettings(newCycle) {
        const form = el('texasForm');
        if (!form.reportValidity()) return;
        const weights = ['texasSquat', 'texasBench', 'texasDead'].map(id => Number(el(id).value));
        if (weights.some(w => !Number.isFinite(w) || w <= 10)) {
            showToast('Укажите 5ПМ больше 10 кг для расчёта нагрузки.');
            return;
        }
        const peak = el('texasPeak').value;
        const previous = config();
        const c = {
            id: previous && !newCycle ? previous.id : genId(),
            programId: previous && !newCycle ? previous.programId : null,
            start: el('texasStart').value, weights, peak,
            peakWeights: peak === 'none' ? null : ['peakSquat', 'peakBench', 'peakDead'].map(id => Number(el(id).value)),
            arms: el('texasArms').checked
        };
        Object.entries(choices).forEach(([key, id]) => c[key] = el(id).value);
        data.config.texas = c;
        saveData();
        el('texasSettings').open = false;
        selectFirstPending();
        renderPlan();
        showToast('Настройки Техасского метода сохранены');
    }
    el('texasPeak').onchange = togglePeak;
    el('texasForm').onsubmit = e => { e.preventDefault(); saveSettings(false); };
    el('texasNewCycle').onclick = () => saveSettings(true);
    el('texasPhase').onchange = e => { phase = e.target.value; week = 1; day = 1; renderPlan(); };
    el('texasWeek').onchange = e => { week = Number(e.target.value); day = 1; renderPlan(); };

    function ensureProgram(c) {
        let program = data.programs.find(p => p.id === c.programId);
        const days = [1, 2, 3].map(d => {
            const names = new Set();
            for (const p of ['base', ...(c.peak !== 'none' ? ['peak'] : [])]) {
                TexasPlan.workout(c, p, 1, d).forEach(ex => names.add(ex.name));
            }
            return { dayName: 'День ' + d, exercises: [...names] };
        });
        if (!program) {
            program = { id: genId(), name: 'Техасский метод', days };
            data.programs.push(program);
            c.programId = program.id;
        } else program.days = days;
        return program.id;
    }
    function openLog(context) {
        logContext = context;
        const entry = data.diary.find(e => e.id === context.entryId);
        el('texasLogTitle').textContent = (entry ? 'Изменить запись' : 'Запись тренировки') +
            ' · Неделя ' + context.week + ', день ' + context.day;
        el('texasLogDate').value = entry?.date || context.date;
        el('texasLogNote').value = entry?.note || '';
        const container = el('texasLogExercises');
        container.replaceChildren();
        context.plan.forEach((ex, exIndex) => {
            const section = document.createElement('section');
            section.className = 'texas-log-exercise';
            if (ex.superset) section.classList.add('texas-superset');
            section.dataset.exIndex = exIndex;
            const heading = document.createElement('strong');
            heading.textContent = ex.name + (ex.test ? ' · Тест 1ПМ' : ex.rpe ? ' · RPE ' + ex.rpe : '');
            section.append(heading);
            if (ex.superset) {
                const badge = document.createElement('p');
                badge.className = 'texas-muted';
                badge.textContent = 'Суперсет · чередуйте упражнения с отдыхом';
                section.append(badge);
            }
            const old = entry?.exercises.find(item => item.exerciseName === ex.name);
            for (let i = 0; i < ex.sets; i++) {
                const saved = old?.sets.find((s, index) => (s.plannedIndex ?? index) === i);
                const row = document.createElement('div');
                row.className = 'texas-set';
                row.dataset.setIndex = i;
                const checkLabel = document.createElement('label');
                checkLabel.className = 'texas-check';
                const check = document.createElement('input');
                check.type = 'checkbox'; check.checked = !entry || !!saved;
                checkLabel.append(check, document.createTextNode(' № ' + (i + 1)));
                row.append(checkLabel);
                const fields = [
                    ['weight', 'кг', saved?.weight ?? ex.weight ?? '', '0', '0.1'],
                    ['reps', 'повторы', saved?.reps ?? (parseInt(ex.reps, 10) || 1), '1', '1'],
                    ['rpe', 'RPE', saved?.rpe ?? '', '1', '0.5']
                ];
                fields.forEach(([key, label, value, min, step]) => {
                    const field = document.createElement('label');
                    field.textContent = label;
                    const input = document.createElement('input');
                    input.type = 'number'; input.dataset.field = key; input.value = value;
                    input.min = min; input.step = step;
                    if (key === 'rpe') input.max = '10';
                    else input.required = true;
                    field.append(input); row.append(field);
                });
                const update = () => row.querySelectorAll('input[type="number"]').forEach(input => input.disabled = !check.checked);
                check.onchange = update; update();
                section.append(row);
            }
            container.append(section);
        });
        openModal('texasLogModal');
    }
    el('texasLogClose').onclick = () => closeModal('texasLogModal');
    el('texasLogForm').onsubmit = e => {
        e.preventDefault();
        if (!logContext) return;
        const exercises = [];
        el('texasLogExercises').querySelectorAll('.texas-log-exercise').forEach(section => {
            const sets = [];
            section.querySelectorAll('.texas-set').forEach(row => {
                if (!row.querySelector('[type="checkbox"]').checked) return;
                const value = key => row.querySelector('[data-field="' + key + '"]').value;
                const set = { weight: Number(value('weight')), reps: Number(value('reps')), plannedIndex: Number(row.dataset.setIndex) };
                if (value('rpe')) set.rpe = Number(value('rpe'));
                sets.push(set);
            });
            const planned = logContext.plan[Number(section.dataset.exIndex)];
            if (sets.length) exercises.push({ exerciseName: planned.name, sets, ...(planned.superset ? { superset: planned.superset } : {}) });
        });
        if (!exercises.length) { showToast('Отметьте хотя бы один подход'); return; }
        const ctx = logContext;
        const entry = data.diary.find(item => item.id === ctx.entryId);
        const c = config();
        const programId = entry?.programId || ensureProgram(c);
        const values = {
            date: el('texasLogDate').value, programId, dayIndex: ctx.day - 1, exercises,
            note: el('texasLogNote').value.trim(), rpe: entry?.rpe || '',
            texas: { cycleId: ctx.cycleId, phase: ctx.phase, week: ctx.week, day: ctx.day, plan: ctx.plan }
        };
        if (entry) Object.assign(entry, values);
        else data.diary.push({ id: genId(), ...values });
        saveData(); renderDiary(); renderPrograms(); populateExerciseSelect();
        closeModal('texasLogModal'); logContext = null;
        renderPlan(); showToast('Тренировка сохранена в дневник');
    };
    const originalEdit = window.editDiaryEntry;
    window.editDiaryEntry = id => {
        const entry = data.diary.find(e => e.id === id);
        if (!entry?.texas) return originalEdit(id);
        openLog({ ...entry.texas, entryId: id, date: entry.date });
    };
    const originalDelete = window.deleteDiaryEntry;
    window.deleteDiaryEntry = id => { originalDelete(id); renderPlan(); };
    fillSettings(config());
    if (config()) { el('texasSettings').open = false; selectFirstPending(); renderPlan(); }
})();
