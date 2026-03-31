let currentPortPlanId = null;
let currentPortActionType = 'start';
let pendingAction = null;

document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('inventoryPortSelect').addEventListener('change', updatePortHint);
    document.getElementById('confirmPortActionBtn').addEventListener('click', confirmPortAction);
    document.getElementById('cancelPortActionBtn').addEventListener('click', function() {
        closeModal('portModal');
    });
    document.getElementById('confirmPlanActionBtn').addEventListener('click', confirmPlanAction);
    document.getElementById('cancelPlanActionBtn').addEventListener('click', function() {
        closeModal('planActionModal');
    });

    renderPlanPage();
});

function renderPlanPage() {
    const plans = window.PDAInventoryStore.getVisiblePlans();
    const activePlan = window.PDAInventoryStore.getActivePlan();
    const planList = document.getElementById('planList');
    const emptyState = document.getElementById('emptyPlanState');
    const countBadge = document.getElementById('planCountBadge');

    countBadge.textContent = plans.length + ' 个';
    renderActivePlanCard(activePlan);

    if (!plans.length) {
        planList.innerHTML = '';
        emptyState.style.display = 'block';
        return;
    }

    emptyState.style.display = 'none';
    planList.innerHTML = plans.map(function(plan) {
        return renderPlanCard(plan, activePlan);
    }).join('');

    Array.from(document.querySelectorAll('.plan-action-btn')).forEach(function(button) {
        if (button.disabled) {
            return;
        }

        button.addEventListener('click', function(event) {
            event.stopPropagation();
            const action = button.dataset.action;
            const planId = button.dataset.planId;
            if (action === 'start') {
                openStartPlanModal(planId);
            } else if (action === 'pause') {
                openPlanActionModal('pause', planId);
            } else if (action === 'resume') {
                openPlanActionModal('resume', planId);
            }
        });
    });

    Array.from(document.querySelectorAll('.plan-card.is-clickable')).forEach(function(card) {
        card.addEventListener('click', function(event) {
            if (event.target.closest('button')) {
                return;
            }
            window.location.href = './盘点作业.html';
        });
    });

    Array.from(document.querySelectorAll('.plan-port-chip.is-editable, .active-port-trigger')).forEach(function(trigger) {
        trigger.addEventListener('click', function(event) {
            event.stopPropagation();
            openChangePortModal(trigger.dataset.planId);
        });
    });
}

function renderActivePlanCard(activePlan) {
    const card = document.getElementById('activePlanCard');
    const summary = document.getElementById('activePlanSummary');

    if (!activePlan) {
        card.style.display = 'none';
        summary.innerHTML = '';
        return;
    }

    card.style.display = 'block';
    summary.innerHTML = `
        <div class="summary-row"><span class="summary-label">盘点计划号：</span><strong class="summary-value">${activePlan.planNo}</strong></div>
        <div class="summary-row"><span class="summary-label">盘点范围：</span><span class="summary-value">${activePlan.scope}</span></div>
        <div class="summary-row"><span class="summary-label">负责人：</span><span class="summary-value">${activePlan.owner}</span></div>
        <div class="summary-row"><span class="summary-label">当前盘点口：</span><button type="button" class="active-port-trigger" data-plan-id="${activePlan.id}">${activePlan.selectedPort || '未选择'}</button></div>
    `;
}

function renderPlanCard(plan, activePlan) {
    const statusClassMap = {
        '待执行': 'pending',
        '执行中': 'running',
        '已暂停': 'paused'
    };
    const cardClass = plan.status === '执行中'
        ? 'plan-card is-running is-clickable'
        : (plan.status === '已暂停' ? 'plan-card is-paused' : 'plan-card');

    const canActivate = !activePlan || activePlan.id === plan.id;
    let actionButton = '';
    let actionNote = '';

    if (plan.status === '待执行') {
        actionButton = `<button class="plan-action-btn start" data-action="start" data-plan-id="${plan.id}" ${canActivate ? '' : 'disabled'}>开始盘点</button>`;
        if (!canActivate && activePlan) {
            actionNote = `<div class="action-note">当前已有执行中的盘点计划 ${activePlan.planNo}，请先暂停后再开始新的盘点计划。</div>`;
        }
    }

    if (plan.status === '执行中') {
        actionButton = `<button class="plan-action-btn pause" data-action="pause" data-plan-id="${plan.id}">暂停盘点</button>`;
    }

    if (plan.status === '已暂停') {
        actionButton = `<button class="plan-action-btn resume" data-action="resume" data-plan-id="${plan.id}" ${canActivate ? '' : 'disabled'}>继续盘点</button>`;
        if (!canActivate && activePlan) {
            actionNote = `<div class="action-note">当前已有执行中的盘点计划 ${activePlan.planNo}，请先暂停后再继续该计划。</div>`;
        }
    }

    return `
        <div class="${cardClass}">
            <div class="plan-card-header">
                <div class="plan-title">${plan.planNo}</div>
                <div class="plan-badges">
                    <span class="status-badge ${statusClassMap[plan.status] || ''}">${plan.status}</span>
                </div>
            </div>
            <div class="plan-field-list">
                <div class="plan-field-row">
                    <span class="plan-field-label">盘点范围：</span>
                    <span class="plan-field-value">${plan.scope}</span>
                </div>
                <div class="plan-field-row">
                    <span class="plan-field-label">负责人：</span>
                    <span class="plan-field-value">${plan.owner}</span>
                </div>
                <div class="plan-field-row">
                    <span class="plan-field-label">计划盘点时间：</span>
                    <span class="plan-field-value">${plan.plannedTime}</span>
                </div>
            </div>
            ${plan.selectedPort ? (plan.status === '执行中'
                ? `<button type="button" class="plan-port-chip is-editable" data-plan-id="${plan.id}">当前盘点口：${plan.selectedPort}</button>`
                : `<span class="plan-port-chip">当前盘点口：${plan.selectedPort}</span>`) : ''}
            ${plan.status === '执行中' ? '<div class="plan-entry-tip">点击卡片可进入该盘点计划的作业页面</div>' : ''}
            <div class="plan-action-row">${actionButton}</div>
            ${actionNote}
        </div>
    `;
}

function openStartPlanModal(planId) {
    const activePlan = window.PDAInventoryStore.getActivePlan();
    if (activePlan && activePlan.id !== planId) {
        alert('当前已有执行中的盘点计划，请先暂停后再开始新的盘点计划。');
        return;
    }

    const plan = window.PDAInventoryStore.getPlanById(planId);
    if (!plan) {
        return;
    }

    currentPortPlanId = planId;
    currentPortActionType = 'start';
    document.getElementById('portModalTitle').textContent = '选择盘点口';
    document.getElementById('portPlanName').textContent = plan.planNo + ' / ' + plan.scope;

    const select = document.getElementById('inventoryPortSelect');
    select.innerHTML = plan.ports.map(function(port) {
        const suffix = port.availableMaterialCount > 0
            ? '（可盘点' + port.availableMaterialCount + '个物料）'
            : '（暂无可盘点物料）';
        return `<option value="${port.code}">${port.code}${suffix}</option>`;
    }).join('');

    const preferredPort = plan.ports.find(function(port) {
        return port.availableMaterialCount > 0;
    });
    if (preferredPort) {
        select.value = preferredPort.code;
    }

    updatePortHint();
    showModal('portModal');
}

function openChangePortModal(planId) {
    const plan = window.PDAInventoryStore.getPlanById(planId);
    if (!plan || plan.status !== '执行中') {
        return;
    }

    currentPortPlanId = planId;
    currentPortActionType = 'change';
    document.getElementById('portModalTitle').textContent = '修改盘点口';
    document.getElementById('portPlanName').textContent = plan.planNo + ' / ' + plan.scope;

    const select = document.getElementById('inventoryPortSelect');
    select.innerHTML = plan.ports.map(function(port) {
        const suffix = port.availableMaterialCount > 0
            ? '（可盘点' + port.availableMaterialCount + '个物料）'
            : '（暂无可盘点物料）';
        return `<option value="${port.code}">${port.code}${suffix}</option>`;
    }).join('');

    select.value = plan.selectedPort || ((plan.ports[0] && plan.ports[0].code) || '');
    updatePortHint();
    showModal('portModal');
}

function updatePortHint() {
    const hint = document.getElementById('portHint');
    const confirmBtn = document.getElementById('confirmPortActionBtn');
    const portCode = document.getElementById('inventoryPortSelect').value;
    const plan = currentPortPlanId ? window.PDAInventoryStore.getPlanById(currentPortPlanId) : null;
    if (!plan || !portCode) {
        hint.className = 'port-hint';
        hint.textContent = '请选择盘点口';
        confirmBtn.disabled = true;
        return;
    }

    const port = (plan.ports || []).find(function(item) {
        return item.code === portCode;
    });

    if (!port || port.availableMaterialCount <= 0) {
        hint.className = 'port-hint warning';
        hint.textContent = window.PDAInventoryStore.getPortAvailabilityText(plan.id, portCode);
        confirmBtn.disabled = true;
        return;
    }

    hint.className = 'port-hint info';
    hint.textContent = window.PDAInventoryStore.getPortAvailabilityText(plan.id, portCode);
    confirmBtn.disabled = false;
}

function confirmPortAction() {
    if (!currentPortPlanId) {
        return;
    }

    const portCode = document.getElementById('inventoryPortSelect').value;
    const result = currentPortActionType === 'change'
        ? window.PDAInventoryStore.changePlanPort(currentPortPlanId, portCode)
        : window.PDAInventoryStore.startPlan(currentPortPlanId, portCode);
    if (!result.ok) {
        if (result.reason === 'another-active' && result.activePlan) {
            alert('当前已有执行中的盘点计划 ' + result.activePlan.planNo + '，请先暂停后再开始新的盘点计划。');
            closeModal('portModal');
            renderPlanPage();
            return;
        }
        if (result.reason === 'empty-port') {
            updatePortHint();
            return;
        }
        alert(currentPortActionType === 'change' ? '修改盘点口失败，请重试。' : '开始盘点失败，请重试。');
        return;
    }

    closeModal('portModal');
    if (currentPortActionType === 'change') {
        renderPlanPage();
        return;
    }
    window.location.href = './盘点作业.html';
}

function openPlanActionModal(action, planId) {
    const plan = window.PDAInventoryStore.getPlanById(planId);
    if (!plan) {
        return;
    }

    if (action === 'resume' && !window.PDAInventoryStore.canActivatePlan(planId)) {
        const activePlan = window.PDAInventoryStore.getActivePlan();
        if (activePlan) {
            alert('当前已有执行中的盘点计划 ' + activePlan.planNo + '，请先暂停后再继续该计划。');
        }
        return;
    }

    pendingAction = { action: action, planId: planId };
    document.getElementById('planActionTitle').textContent = action === 'pause' ? '确认暂停盘点' : '确认继续盘点';
    document.getElementById('planActionMessage').textContent = action === 'pause'
        ? '确认暂停计划“' + plan.planNo + '”吗？暂停后，对应盘点口将不再出库托盘出来盘点。'
        : '确认继续计划“' + plan.planNo + '”吗？继续后将恢复该计划在' + (plan.selectedPort || '原盘点口') + '的盘点作业。';
    showModal('planActionModal');
}

function confirmPlanAction() {
    if (!pendingAction) {
        return;
    }

    const action = pendingAction.action;
    const planId = pendingAction.planId;
    let result = null;

    if (action === 'pause') {
        result = window.PDAInventoryStore.pausePlan(planId);
        closeModal('planActionModal');
        pendingAction = null;
        if (!result.ok) {
            alert('暂停盘点失败，请重试。');
            return;
        }
        renderPlanPage();
        return;
    }

    if (action === 'resume') {
        result = window.PDAInventoryStore.resumePlan(planId);
        closeModal('planActionModal');
        pendingAction = null;
        if (!result.ok) {
            if (result.reason === 'another-active' && result.activePlan) {
                alert('当前已有执行中的盘点计划 ' + result.activePlan.planNo + '，请先暂停后再继续该计划。');
                renderPlanPage();
                return;
            }
            alert('继续盘点失败，请重试。');
            return;
        }
        window.location.href = './盘点作业.html';
    }
}

function showModal(id) {
    document.getElementById(id).classList.add('active');
}

function closeModal(id) {
    document.getElementById(id).classList.remove('active');
    if (id === 'portModal') {
        currentPortPlanId = null;
        currentPortActionType = 'start';
    }
}